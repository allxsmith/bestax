/**
 * The inline phase: turns a leaf's text into emphasis, links, code spans and
 * the rest. Code spans, autolinks and raw HTML are read whole as the scan
 * reaches them; emphasis and links wait on two stacks, of delimiter runs and
 * of brackets, until what closes them arrives, as the CommonMark spec's
 * parsing strategy describes.
 *
 * Text that's the end of a stream still arriving is read with `tail` set:
 * markers that don't mean anything yet are held back, emphasis that has
 * opened is drawn to the end, and a link or image whose address hasn't
 * finished is never made.
 */
import type { MdDefinition, MdInline } from './ast';
import { ATTRIBUTE, readDestination, readTitle } from './blocks';
import {
  ENTITY,
  charAt,
  charBefore,
  decodeEntity,
  isEscapable,
  isUnicodePunctuation,
  isUnicodeWhitespace,
  normalizeLabel,
  readLabel,
} from './syntax';
import { parseCounter } from './counters';

export interface InlineOptions {
  /** The link reference definitions, by normalized label. */
  defs: ReadonlyMap<string, MdDefinition>;
  /** The text ends a stream that's still arriving. */
  tail?: boolean;
  /**
   * Collects every label the text looked up, found or not, so a stream knows
   * which blocks to read again when a definition arrives or changes.
   */
  labels?: Set<string>;
}

interface Slot {
  node: MdInline;
  prev: Slot | null;
  next: Slot | null;
  /** A bracket's or delimiter run's text, which later text doesn't join. */
  fixed: boolean;
  removed: boolean;
}

interface Delimiter {
  char: string;
  /** What's left of the run. */
  count: number;
  /** The run's length as written, for the rule of three. */
  length: number;
  canOpen: boolean;
  canClose: boolean;
  slot: Slot;
  prev: Delimiter | null;
  next: Delimiter | null;
}

interface Bracket {
  slot: Slot;
  image: boolean;
  active: boolean;
  prev: Bracket | null;
  /** The delimiter stack's top when the bracket opened. */
  bottom: Delimiter | null;
  /** Where the bracket's text starts. */
  textStart: number;
  /** The nearest link opener below this one, an image's skipped. */
  belowLink: Bracket | null;
}

const PLAIN = /[^\n\\`*_~[\]!<&]+/y;
// eslint-disable-next-line no-control-regex -- an autolink can't hold an ASCII control character, so the range is the rule
const URI_AUTOLINK = /<([A-Za-z][A-Za-z0-9+.-]{1,31}:[^\x00-\x20<>]*)>/y;
const EMAIL_AUTOLINK =
  /<([a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*)>/y;
const OPEN_TAG = new RegExp(
  `<[A-Za-z][A-Za-z0-9-]*${ATTRIBUTE}*[ \\t\\n]*/?>`,
  'y'
);
const CLOSE_TAG = /<\/[A-Za-z][A-Za-z0-9-]*[ \t\n]*>/y;
/** Raw HTML longer than this reads as text, so a tag that never closes costs a bounded scan. */
const LONGEST_TAG = 4096;

/**
 * Takes back what a stream's last characters can't mean yet: a backslash, a
 * run of `*`, `_`, `~` or backticks, a character reference without its `;`,
 * or a `<` that may open an autolink.
 */
export function holdBack(text: string): string {
  // Read backward from the end, each step taking off at least a character or
  // stopping, so a long run costs its length once.
  let end = text.length;
  for (;;) {
    const start = end;
    while (end > 0 && '*_~`'.includes(text[end - 1]!)) end -= 1;
    // An odd run of backslashes ends in one that escapes nothing yet.
    let slashes = 0;
    while (slashes < end && text[end - 1 - slashes] === '\\') slashes += 1;
    if (slashes % 2 === 1) end -= 1;
    let at = end;
    while (at > 0 && end - at < 32 && /[A-Za-z0-9#]/.test(text[at - 1]!)) {
      at -= 1;
    }
    parseCounter.steps += 1 + (start - end) + slashes + (end - at);
    if (at > 0 && text[at - 1] === '&') {
      end = at - 1;
    } else {
      at = end;
      while (at > 0 && end - at < 64 && !/[\s<>]/.test(text[at - 1]!)) at -= 1;
      parseCounter.steps += end - at;
      if (at > 0 && text[at - 1] === '<') end = at - 1;
    }
    if (end === start) return text.slice(0, end);
  }
}

/** The text without the spaces and tabs at its end. */
export function trimEndSpaces(text: string): string {
  let end = text.length;
  while (end > 0 && (text[end - 1] === ' ' || text[end - 1] === '\t')) {
    end -= 1;
  }
  parseCounter.steps += text.length - end;
  return end === text.length ? text : text.slice(0, end);
}

class InlineParser {
  private readonly text: string;
  private pos = 0;
  private head: Slot | null = null;
  private last: Slot | null = null;
  private delimiters: Delimiter | null = null;
  private brackets: Bracket | null = null;
  private backtickRuns: Map<number, number[]> | null = null;
  private readonly runCursor = new Map<number, number>();
  /** Where each marker was last found, and from where it was looked for. */
  private readonly found = new Map<string, { from: number; at: number }>();

  constructor(
    text: string,
    private readonly options: InlineOptions
  ) {
    this.text = text;
  }

  parse(): MdInline[] {
    const { text } = this;
    while (this.pos < text.length) {
      parseCounter.steps += 1;
      const ch = text[this.pos]!;
      switch (ch) {
        case '\n':
          this.lineBreak();
          break;
        case '\\':
          this.backslash();
          break;
        case '`':
          this.backticks();
          break;
        case '*':
        case '_':
        case '~':
          this.delimiterRun(ch);
          break;
        case '[':
          this.openBracket(false);
          break;
        case '!':
          if (text[this.pos + 1] === '[') {
            this.openBracket(true);
          } else {
            this.addText('!');
            this.pos += 1;
          }
          break;
        case ']':
          this.closeBracket();
          break;
        case '<':
          this.angle();
          break;
        case '&':
          this.entity();
          break;
        default: {
          PLAIN.lastIndex = this.pos;
          const match = PLAIN.exec(text)!;
          parseCounter.steps += match[0].length;
          this.addText(match[0]);
          this.pos += match[0].length;
        }
      }
    }
    if (this.options.tail) this.dropOpenBrackets();
    this.processEmphasis(null);
    const nodes = this.takeAll();
    const last = nodes[nodes.length - 1];
    if (this.options.tail && last?.type === 'text') {
      // What's held back can leave the space before it, which the finished
      // paragraph wouldn't end with either.
      last.value = trimEndSpaces(last.value);
    }
    return normalize(nodes, true, this.options.tail === true);
  }

  // The list of slots -----------------------------------------------------

  private append(node: MdInline, fixed = false): Slot {
    const slot: Slot = {
      node,
      prev: this.last,
      next: null,
      fixed,
      removed: false,
    };
    if (this.last) this.last.next = slot;
    else this.head = slot;
    this.last = slot;
    return slot;
  }

  private addText(value: string): void {
    const last = this.last;
    if (last && !last.fixed && last.node.type === 'text') {
      last.node.value += value;
    } else {
      this.append({ type: 'text', value });
    }
  }

  private unlink(slot: Slot): void {
    if (slot.prev) slot.prev.next = slot.next;
    else this.head = slot.next;
    if (slot.next) slot.next.prev = slot.prev;
    else this.last = slot.prev;
    slot.removed = true;
  }

  /** Takes the nodes strictly between two slots, `null` meaning the end, out of the list. */
  private between(from: Slot, to: Slot | null): MdInline[] {
    const nodes: MdInline[] = [];
    for (let at = from.next; at && at !== to; at = at.next) {
      parseCounter.steps += 1;
      nodes.push(at.node);
      at.removed = true;
    }
    from.next = to;
    if (to) to.prev = from;
    else this.last = from;
    return nodes;
  }

  /** Puts a node in after a slot. */
  private insertAfter(slot: Slot, node: MdInline): Slot {
    const inserted: Slot = {
      node,
      prev: slot,
      next: slot.next,
      fixed: true,
      removed: false,
    };
    if (slot.next) slot.next.prev = inserted;
    else this.last = inserted;
    slot.next = inserted;
    return inserted;
  }

  private takeAll(): MdInline[] {
    const nodes: MdInline[] = [];
    for (let at = this.head; at; at = at.next) nodes.push(at.node);
    return nodes;
  }

  private removeDelimiter(delimiter: Delimiter): void {
    if (delimiter.prev) delimiter.prev.next = delimiter.next;
    if (delimiter.next) delimiter.next.prev = delimiter.prev;
    else this.delimiters = delimiter.prev;
  }

  // What the scan meets ---------------------------------------------------

  private lineBreak(): void {
    const last = this.last;
    let hard = false;
    if (last && !last.fixed && last.node.type === 'text') {
      const value = last.node.value;
      let end = value.length;
      while (end > 0 && value[end - 1] === ' ') end -= 1;
      parseCounter.steps += value.length - end;
      if (end < value.length) {
        hard = value.length - end >= 2;
        last.node.value = value.slice(0, end);
        if (end === 0) this.unlink(last);
      }
    }
    // The block phase has already taken the next line's indentation off.
    this.append({ type: hard ? 'hardbreak' : 'softbreak' }, true);
    this.pos += 1;
  }

  private backslash(): void {
    const next = this.text[this.pos + 1];
    if (next === '\n') {
      this.append({ type: 'hardbreak' }, true);
      this.pos += 2;
    } else if (isEscapable(next)) {
      this.addText(next!);
      this.pos += 2;
    } else {
      this.addText('\\');
      this.pos += 1;
    }
  }

  /** The start of the first run of exactly `length` backticks at or after `from`, or -1. */
  private backtickRun(length: number, from: number): number {
    if (!this.backtickRuns) {
      // Every run, indexed once by its length, so finding a closer never
      // rescans the text: a line of unmatched backticks stays linear.
      const runs = new Map<number, number[]>();
      const pattern = /`+/g;
      for (const match of this.text.matchAll(pattern)) {
        parseCounter.steps += match[0].length;
        const list = runs.get(match[0].length) ?? [];
        list.push(match.index);
        runs.set(match[0].length, list);
      }
      this.backtickRuns = runs;
    }
    const list = this.backtickRuns.get(length);
    if (!list) return -1;
    let at = this.runCursor.get(length) ?? 0;
    const was = at;
    while (at < list.length && list[at]! < from) at += 1;
    parseCounter.steps += at - was;
    this.runCursor.set(length, at);
    return at < list.length ? list[at]! : -1;
  }

  private backticks(): void {
    const { text } = this;
    let end = this.pos;
    while (text[end] === '`') end += 1;
    const length = end - this.pos;
    parseCounter.steps += length;
    const close = this.backtickRun(length, end);
    if (close >= 0) {
      this.append(
        { type: 'code', value: codeValue(text.slice(end, close)) },
        true
      );
      this.pos = close + length;
    } else if (this.options.tail) {
      // A code span that hasn't closed yet: code to the end.
      const value = text.slice(end).replace(/\n/g, ' ');
      if (value !== '') this.append({ type: 'code', value }, true);
      this.pos = text.length;
    } else {
      this.addText(text.slice(this.pos, end));
      this.pos = end;
    }
  }

  private delimiterRun(char: string): void {
    const { text } = this;
    let end = this.pos;
    while (text[end] === char) end += 1;
    const length = end - this.pos;
    parseCounter.steps += length;
    if (char === '~' && length > 2) {
      this.addText(text.slice(this.pos, end));
      this.pos = end;
      return;
    }
    const before = charBefore(text, this.pos);
    const after = charAt(text, end);
    const leftFlanking =
      !isUnicodeWhitespace(after) &&
      (!isUnicodePunctuation(after) ||
        isUnicodeWhitespace(before) ||
        isUnicodePunctuation(before));
    const rightFlanking =
      !isUnicodeWhitespace(before) &&
      (!isUnicodePunctuation(before) ||
        isUnicodeWhitespace(after) ||
        isUnicodePunctuation(after));
    let canOpen = leftFlanking;
    let canClose = rightFlanking;
    if (char === '_') {
      canOpen =
        leftFlanking && (!rightFlanking || isUnicodePunctuation(before));
      canClose =
        rightFlanking && (!leftFlanking || isUnicodePunctuation(after));
    }
    const slot = this.append(
      { type: 'text', value: text.slice(this.pos, end) },
      true
    );
    const delimiter: Delimiter = {
      char,
      count: length,
      length,
      canOpen,
      canClose,
      slot,
      prev: this.delimiters,
      next: null,
    };
    if (this.delimiters) this.delimiters.next = delimiter;
    this.delimiters = delimiter;
    this.pos = end;
  }

  private openBracket(image: boolean): void {
    const width = image ? 2 : 1;
    const slot = this.append({ type: 'text', value: image ? '![' : '[' }, true);
    const prev = this.brackets;
    this.brackets = {
      slot,
      image,
      active: true,
      prev,
      bottom: this.delimiters,
      textStart: this.pos + width,
      belowLink: prev && (prev.image ? prev.belowLink : prev),
    };
    this.pos += width;
  }

  private closeBracket(): void {
    const { text, options } = this;
    const opener = this.brackets;
    const after = this.pos + 1;
    if (!opener || !opener.active) {
      if (opener) this.brackets = opener.prev;
      this.addText(']');
      this.pos = after;
      return;
    }

    let target: { url: string; title: string | null; end: number } | null =
      null;
    let pending = false;
    if (text[after] === '(') {
      const inline = this.inlineLink(after);
      if (inline === 'pending') pending = true;
      else target = inline;
    }
    if (!target && !pending) {
      let label: string | null = null;
      let end = after;
      let shortcut = false;
      if (text.startsWith('[]', after)) {
        label = text.slice(opener.textStart, this.pos);
        end = after + 2;
      } else {
        const next = text[after] === '[' ? readLabel(text, after) : null;
        if (next && next.end < 0 && options.tail) {
          // A label still arriving.
          pending = true;
        } else if (next && next.end >= 0) {
          label = next.label;
          end = next.end;
        } else {
          label = text.slice(opener.textStart, this.pos);
          shortcut = true;
        }
      }
      if (label !== null && isLabel(label)) {
        const key = normalizeLabel(label);
        options.labels?.add(key);
        const def = options.defs.get(key);
        if (def) target = { url: def.url, title: def.title, end };
      }
      // At the very end a bracket may still be followed by an address.
      if (options.tail && shortcut && after >= text.length) {
        pending = true;
        target = null;
      }
    }

    if (pending) {
      this.pendingLink(opener);
      return;
    }
    if (!target) {
      this.brackets = opener.prev;
      this.addText(']');
      this.pos = after;
      return;
    }

    this.processEmphasis(opener.bottom);
    const children = this.between(opener.slot, null);
    opener.slot.node = opener.image
      ? {
          type: 'image',
          url: target.url,
          title: target.title,
          alt: plainText(children),
          children,
        }
      : { type: 'link', url: target.url, title: target.title, children };
    this.brackets = opener.prev;
    if (!opener.image) this.deactivateLinks();
    this.pos = target.end;
  }

  /**
   * Reads `(destination "title")` after a link's text. `'pending'` when a
   * stream's text runs out before its `)`.
   */
  private inlineLink(
    start: number
  ): { url: string; title: string | null; end: number } | null | 'pending' {
    const { text } = this;
    const unclosed = () =>
      this.options.tail === true && this.nextIndexOf(')', start) < 0
        ? 'pending'
        : null;
    let index = skipLinkSpace(text, start + 1);
    if (text[index] === ')') return { url: '', title: null, end: index + 1 };
    const destination = readDestination(text, index);
    if (!destination) return unclosed();
    index = skipLinkSpace(text, destination.end);
    if (text[index] === ')') {
      return { url: destination.url, title: null, end: index + 1 };
    }
    if (index > destination.end) {
      const title = readTitle(text, index);
      if (title) {
        const close = skipLinkSpace(text, title.end);
        if (text[close] === ')') {
          return { url: destination.url, title: title.title, end: close + 1 };
        }
      }
    }
    return unclosed();
  }

  /**
   * A link whose address is still arriving: its text stays, without the
   * brackets, and nothing after it shows. An image shows nothing at all, so
   * no request goes out for half an address.
   */
  private pendingLink(opener: Bracket): void {
    this.brackets = opener.prev;
    if (opener.image) {
      this.truncateFrom(opener.slot);
    } else {
      this.unlink(opener.slot);
    }
    this.pos = this.text.length;
  }

  /** Removes a slot and everything after it, with their delimiters. */
  private truncateFrom(slot: Slot): void {
    for (let at: Slot | null = slot; at; at = at.next) {
      parseCounter.steps += 1;
      at.removed = true;
    }
    if (slot.prev) slot.prev.next = null;
    else this.head = null;
    this.last = slot.prev;
    for (let at = this.delimiters; at;) {
      parseCounter.steps += 1;
      const prev = at.prev;
      if (at.slot.removed) this.removeDelimiter(at);
      at = prev;
    }
  }

  /** Hides a stream's brackets that haven't closed: a link's `[`, and an image entirely. */
  private dropOpenBrackets(): void {
    let earliestImage: Bracket | null = null;
    for (let at = this.brackets; at; at = at.prev) {
      parseCounter.steps += 1;
      if (at.image) earliestImage = at;
    }
    if (earliestImage) this.truncateFrom(earliestImage.slot);
    for (let at = this.brackets; at; at = at.prev) {
      parseCounter.steps += 1;
      if (!at.slot.removed) this.unlink(at.slot);
    }
    this.brackets = null;
  }

  /**
   * No links inside links: once one forms, the link openers around it can't
   * make one, and the inner link wins. Image openers stay open, since an
   * image's description can hold a link. The walk steps only from link
   * opener to link opener and stops at the first already closed, which an
   * earlier link reached along with every one below it, so each opener is
   * stepped over once in all, however many images sit between them.
   */
  private deactivateLinks(): void {
    const top = this.brackets;
    let at = top && (top.image ? top.belowLink : top);
    while (at && at.active) {
      parseCounter.steps += 1;
      at.active = false;
      at = at.belowLink;
    }
  }

  private angle(): void {
    const { text } = this;
    URI_AUTOLINK.lastIndex = this.pos;
    let match = URI_AUTOLINK.exec(text);
    if (match) {
      this.append(
        {
          type: 'link',
          url: match[1]!,
          title: null,
          children: [{ type: 'text', value: match[1]! }],
        },
        true
      );
      this.deactivateLinks();
      this.pos += match[0].length;
      return;
    }
    EMAIL_AUTOLINK.lastIndex = this.pos;
    match = EMAIL_AUTOLINK.exec(text);
    if (match) {
      this.append(
        {
          type: 'link',
          url: `mailto:${match[1]!}`,
          title: null,
          children: [{ type: 'text', value: match[1]! }],
        },
        true
      );
      this.deactivateLinks();
      this.pos += match[0].length;
      return;
    }
    const html = this.rawHtml();
    if (html) {
      this.append({ type: 'html', value: html }, true);
      this.pos += html.length;
      return;
    }
    this.addText('<');
    this.pos += 1;
  }

  /**
   * The first `marker` at or after `from`, or -1. The answer is kept while
   * the scan hasn't passed it, so a run of openers with one closer far
   * ahead, or none, reads the text once rather than once per opener.
   */
  private nextIndexOf(marker: string, from: number): number {
    const kept = this.found.get(marker);
    if (kept && kept.from <= from && (kept.at < 0 || kept.at >= from)) {
      return kept.at;
    }
    const at = this.text.indexOf(marker, from);
    parseCounter.steps += (at < 0 ? this.text.length : at) - from;
    this.found.set(marker, { from, at });
    return at;
  }

  private rawHtml(): string | null {
    const { text, pos } = this;
    // A comment, an instruction, CDATA or a declaration runs to the first
    // closer after its opener.
    const upTo = (closer: string, from: number) => {
      const at = this.nextIndexOf(closer, from);
      return at < 0 ? null : text.slice(pos, at + closer.length);
    };
    const next = text[pos + 1];
    if (next === '?') return upTo('?>', pos + 2);
    if (next === '!') {
      if (text.startsWith('<!-->', pos)) return '<!-->';
      if (text.startsWith('<!--->', pos)) return '<!--->';
      if (text.startsWith('<!--', pos)) return upTo('-->', pos + 4);
      if (text.startsWith('<![CDATA[', pos)) return upTo(']]>', pos + 9);
      return /[A-Za-z]/.test(text[pos + 2] ?? '') ? upTo('>', pos + 2) : null;
    }
    if (this.nextIndexOf('>', pos + 1) < 0) return null;
    // A tag's attributes are read in a window, so a tag that never closes
    // costs a bounded scan.
    const pattern = next === '/' ? CLOSE_TAG : OPEN_TAG;
    pattern.lastIndex = 0;
    return pattern.exec(text.slice(pos, pos + LONGEST_TAG))?.[0] ?? null;
  }

  private entity(): void {
    const match = ENTITY.exec(this.text.slice(this.pos, this.pos + 40));
    const decoded = match ? decodeEntity(match) : null;
    if (match && decoded !== null) {
      this.addText(decoded);
      this.pos += match[0].length;
    } else {
      this.addText('&');
      this.pos += 1;
    }
  }

  // Emphasis --------------------------------------------------------------

  /**
   * Matches the delimiter runs above `bottom` into emphasis, strong emphasis
   * and strikethrough, then takes them off the stack. Searches for an opener
   * stop where an earlier search for the same kind of closer failed, which
   * keeps a long run of unmatched markers linear.
   */
  private processEmphasis(bottom: Delimiter | null): void {
    let first: Delimiter | null = null;
    for (let at = this.delimiters; at && at !== bottom; at = at.prev) {
      parseCounter.steps += 1;
      first = at;
    }
    const openersBottom = new Map<string, Delimiter | null>();
    let closer = first;
    while (closer) {
      parseCounter.steps += 1;
      if (!closer.canClose) {
        closer = closer.next;
        continue;
      }
      const key = `${closer.char}${closer.canOpen ? 1 : 0}${closer.length % 3}`;
      const limit = openersBottom.has(key) ? openersBottom.get(key)! : bottom;
      let opener = closer.prev;
      let found = false;
      while (opener && opener !== bottom && opener !== limit) {
        parseCounter.steps += 1;
        if (opener.char === closer.char && opener.canOpen) {
          if (closer.char === '~') {
            if (opener.count === closer.count) {
              found = true;
              break;
            }
          } else {
            const oddMatch =
              (opener.canClose || closer.canOpen) &&
              (opener.length + closer.length) % 3 === 0 &&
              !(opener.length % 3 === 0 && closer.length % 3 === 0);
            if (!oddMatch) {
              found = true;
              break;
            }
          }
        }
        opener = opener.prev;
      }
      if (!found || !opener) {
        openersBottom.set(key, closer.prev);
        const next = closer.next;
        if (!closer.canOpen) this.removeDelimiter(closer);
        closer = next;
        continue;
      }
      let use: number;
      let type: 'emphasis' | 'strong' | 'delete';
      if (closer.char === '~') {
        use = closer.count;
        type = 'delete';
      } else {
        use = closer.count >= 2 && opener.count >= 2 ? 2 : 1;
        type = use === 2 ? 'strong' : 'emphasis';
      }
      const children = this.between(opener.slot, closer.slot);
      this.insertAfter(opener.slot, { type, children });
      // The runs between the two are spent: they stay as text.
      opener.next = closer;
      closer.prev = opener;
      opener.count -= use;
      closer.count -= use;
      (opener.slot.node as { value: string }).value = opener.char.repeat(
        opener.count
      );
      (closer.slot.node as { value: string }).value = closer.char.repeat(
        closer.count
      );
      if (opener.count === 0) {
        this.unlink(opener.slot);
        this.removeDelimiter(opener);
      }
      if (closer.count === 0) {
        const next = closer.next;
        this.unlink(closer.slot);
        this.removeDelimiter(closer);
        closer = next;
      }
    }
    if (this.options.tail && bottom === null) {
      // Emphasis a stream has opened and not yet closed is drawn to the end,
      // innermost first, so an outer run takes the inner one in.
      for (let at = this.delimiters; at; at = at.prev) {
        parseCounter.steps += 1;
        if (!at.canOpen || at.count === 0 || at.slot.removed) continue;
        const children = this.between(at.slot, null);
        if (children.length === 0) continue;
        this.insertAfter(at.slot, wrap(at.char, at.count, children));
        this.unlink(at.slot);
      }
    }
    while (this.delimiters && this.delimiters !== bottom) {
      parseCounter.steps += 1;
      this.removeDelimiter(this.delimiters);
    }
  }
}

/** What an open run of `count` markers draws its content as. */
function wrap(char: string, count: number, children: MdInline[]): MdInline {
  if (char === '~') return { type: 'delete', children };
  if (count === 1) return { type: 'emphasis', children };
  if (count === 2) return { type: 'strong', children };
  return {
    type: 'emphasis',
    children: [{ type: 'strong', children }],
  };
}

/** A code span's content: line endings as spaces, and one space trimmed from each side when both have one. */
function codeValue(raw: string): string {
  const value = raw.replace(/\r\n?|\n/g, ' ');
  return value.length >= 2 &&
    value.startsWith(' ') &&
    value.endsWith(' ') &&
    /[^ ]/.test(value)
    ? value.slice(1, -1)
    : value;
}

/** Spaces, tabs and at most one line ending, as a link may have around its parts. */
function skipLinkSpace(text: string, index: number): number {
  const start = index;
  while (text[index] === ' ' || text[index] === '\t') index += 1;
  if (text[index] === '\n') {
    index += 1;
    while (text[index] === ' ' || text[index] === '\t') index += 1;
  }
  parseCounter.steps += index - start;
  return index;
}

/** Whether text between brackets can be a link label. */
function isLabel(label: string): boolean {
  if (label.length > 999 || label.trim() === '') return false;
  parseCounter.steps += label.length;
  for (let index = 0; index < label.length; index++) {
    const ch = label[index];
    if (ch === '\\') index += 1;
    else if (ch === '[' || ch === ']') return false;
  }
  return true;
}

/** The text of inline content, for an image's `alt`. It walks without recursing, however deep the content nests. */
export function plainText(nodes: MdInline[]): string {
  let out = '';
  const stack: MdInline[] = [...nodes].reverse();
  while (stack.length > 0) {
    parseCounter.steps += 1;
    const node = stack.pop()!;
    switch (node.type) {
      case 'text':
      case 'code':
      case 'html':
        out += node.value;
        break;
      case 'softbreak':
      case 'hardbreak':
        out += '\n';
        break;
      case 'image':
        out += node.alt;
        break;
      default:
        for (let index = node.children.length - 1; index >= 0; index--) {
          stack.push(node.children[index]!);
        }
    }
  }
  return out;
}

/**
 * How deep emphasis and links may nest. Content deeper than this is its
 * text, so a reply can't build a tree that renders past what a stack holds.
 */
export const MAX_INLINE_DEPTH = 32;

/**
 * Joins neighboring text, then finds GFM's bare-URL autolinks in it. Text
 * inside a link is left alone, and in a stream's tail an address that runs
 * to the very end isn't linked, since more of it may be on the way.
 */
function normalize(
  nodes: MdInline[],
  autolink: boolean,
  tail: boolean,
  depth = 0
): MdInline[] {
  if (depth > MAX_INLINE_DEPTH) {
    return [{ type: 'text', value: plainText(nodes) }];
  }
  const out: MdInline[] = [];
  for (const node of nodes) {
    parseCounter.steps += 1;
    const previous = out[out.length - 1];
    if (node.type === 'text') {
      if (node.value === '') continue;
      if (previous?.type === 'text') {
        out[out.length - 1] = {
          type: 'text',
          value: previous.value + node.value,
        };
        continue;
      }
      out.push({ ...node });
    } else if (
      node.type === 'emphasis' ||
      node.type === 'strong' ||
      node.type === 'delete'
    ) {
      const last = node === nodes[nodes.length - 1];
      out.push({
        ...node,
        children: normalize(node.children, autolink, tail && last, depth + 1),
      });
    } else if (node.type === 'link' || node.type === 'image') {
      out.push({
        ...node,
        children: normalize(node.children, false, false, depth + 1),
      });
    } else {
      out.push(node);
    }
  }
  if (!autolink) return out;
  const linked: MdInline[] = [];
  out.forEach((node, index) => {
    if (node.type === 'text') {
      // What the text follows decides whether an address can start it: the
      // start of the line or of emphasis, a closing `*`, `_` or `~`, or a
      // line break can, and code, a link or a tag can't.
      const previous = out[index - 1];
      const boundary = !previous || BOUNDARY_AFTER.has(previous.type);
      linked.push(
        ...autolinkText(node.value, tail && index === out.length - 1, boundary)
      );
    } else {
      linked.push(node);
    }
  });
  return linked;
}

const DOMAIN = /^[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)*/;
const EMAIL_LOCAL = /[A-Za-z0-9.+_-]/;
const EMAIL_DOMAIN = /^[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)+/;

/** Whether a domain has a period, and no underscore in its last two parts. */
function validDomain(domain: string): boolean {
  const parts = domain.split('.');
  if (parts.length < 2) return false;
  return !parts.slice(-2).some(part => part.includes('_'));
}

/** Drops what can't end an autolink: trailing punctuation, an unmatched `)`, a reference. */
function trimAutolink(link: string): string {
  // The parentheses are counted once, and the count kept as `)` comes off,
  // so a long run of them costs its length, not its length squared.
  let open = 0;
  let close = 0;
  for (const ch of link) {
    if (ch === '(') open += 1;
    else if (ch === ')') close += 1;
  }
  parseCounter.steps += link.length;
  let end = link.length;
  for (;;) {
    parseCounter.steps += 1;
    const last = link[end - 1];
    if (last !== undefined && '?!.,:*_~'.includes(last)) {
      end -= 1;
    } else if (last === ')' && close > open) {
      close -= 1;
      end -= 1;
    } else if (last === ';') {
      let at = end - 1;
      while (at > 0 && /[A-Za-z0-9]/.test(link[at - 1]!)) at -= 1;
      parseCounter.steps += end - 1 - at;
      if (at === end - 1 || link[at - 1] !== '&') break;
      end = at - 1;
    } else {
      break;
    }
  }
  return link.slice(0, end);
}

/** Splits bare URLs, `www.` addresses and email addresses out of text as links. */
/** The nodes a bare address may start right after. */
const BOUNDARY_AFTER = new Set<MdInline['type']>([
  'emphasis',
  'strong',
  'delete',
  'softbreak',
  'hardbreak',
]);

function autolinkText(
  text: string,
  atEnd: boolean,
  boundaryAtStart: boolean
): MdInline[] {
  if (!/www\.|https?:\/\/|@/i.test(text))
    return [{ type: 'text', value: text }];
  const out: MdInline[] = [];
  let plainStart = 0;
  let index = 0;
  const push = (start: number, end: number, url: string) => {
    if (start > plainStart) {
      out.push({ type: 'text', value: text.slice(plainStart, start) });
    }
    out.push({
      type: 'link',
      url,
      title: null,
      children: [{ type: 'text', value: text.slice(start, end) }],
    });
    plainStart = end;
    index = end;
  };
  // Where the run an address can hold, up to whitespace or `<`, ends. Kept
  // while it holds, since the points it's asked from only move forward, so
  // the text is read once however many addresses it has.
  let runFrom = 0;
  let runStop = -1;
  const runEnd = (from: number) => {
    if (from < runFrom || from > runStop) {
      runFrom = from;
      runStop = from;
      while (runStop < text.length && !/[\s<]/.test(text[runStop]!)) {
        runStop += 1;
        parseCounter.scanned += 1;
        parseCounter.steps += 1;
      }
    }
    return runStop;
  };
  while (index < text.length) {
    parseCounter.steps += 1;
    const boundary =
      index === 0 ? boundaryAtStart : /[\s*_~(]/.test(text[index - 1]!);
    const lower = text.slice(index, index + 8).toLowerCase();
    const scheme = lower.startsWith('https://')
      ? 8
      : lower.startsWith('http://')
        ? 7
        : lower.startsWith('www.')
          ? 0
          : -1;
    if (boundary && scheme >= 0) {
      const domain = DOMAIN.exec(text.slice(index + scheme));
      parseCounter.steps += domain?.[0].length ?? 0;
      if (domain && validDomain(domain[0])) {
        const raw = text.slice(index, runEnd(index));
        const link = trimAutolink(raw);
        const end = index + link.length;
        // In a stream's tail, an address that runs to the end may still be
        // growing, and so may every one after it, which runs there too.
        if (atEnd && index + raw.length === text.length) break;
        if (link.length > scheme) {
          push(index, end, scheme === 0 ? `http://${link}` : link);
          continue;
        }
      }
    }
    if (text[index] === '@') {
      // The local part, read backward from the `@`: it stops at the first
      // character it can't hold, so the reads together cover the text once.
      let start = index;
      while (start > plainStart && EMAIL_LOCAL.test(text[start - 1]!)) {
        start -= 1;
      }
      const domain =
        start < index ? EMAIL_DOMAIN.exec(text.slice(index + 1)) : null;
      parseCounter.steps += index - start + (domain?.[0].length ?? 0);
      if (domain && !/[-_]$/.test(domain[0])) {
        const end = index + 1 + domain[0].length;
        if (atEnd && runEnd(start) === text.length) break;
        push(start, end, `mailto:${text.slice(start, end)}`);
        continue;
      }
    }
    index += 1;
  }
  if (plainStart < text.length) {
    out.push({ type: 'text', value: text.slice(plainStart) });
  }
  return out;
}

/** Parses a leaf's text into inline nodes. */
export function parseInlines(text: string, options: InlineOptions): MdInline[] {
  const source = options.tail ? holdBack(text) : text;
  return new InlineParser(source, options).parse();
}
