/**
 * The block phase: reads the text a line at a time into a tree of blocks,
 * keeping the chain of blocks still open, as the CommonMark spec's parsing
 * strategy describes. Each line first continues as many open blocks as its
 * markers allow, then may start new ones, and what's left of it goes into
 * the deepest block that takes text. The inline phase runs later, on the
 * text each leaf holds.
 */
import type { MdAlign, MdDefinition } from './ast';
import { parseCounter } from './counters';
import {
  isBlank,
  isEscapable,
  isSpaceOrTab,
  normalizeLabel,
  readLabel,
  unescapeString,
} from './syntax';

export type BlockType =
  | 'document'
  | 'blockquote'
  | 'list'
  | 'listItem'
  | 'paragraph'
  | 'heading'
  | 'thematicBreak'
  | 'code'
  | 'html'
  | 'table'
  /** A paragraph that held only definitions: nothing to show, but a block for a list's looseness. */
  | 'definitions';

interface ListInfo {
  ordered: boolean;
  /** The bullet, or the delimiter after an ordered item's number. */
  marker: string;
  start: number;
}

/** A block while it's parsed: its place in the tree and what it holds so far. */
export interface BlockNode {
  type: BlockType;
  parent: BlockNode | null;
  children: BlockNode[];
  open: boolean;
  /** Offsets in the source of the start of its first line and the end of its last. */
  start: number;
  end: number;
  /** The numbers of its first and last lines, for telling a loose list from a tight one. */
  startLine: number;
  endLine: number;
  /** A leaf's lines, with its containers' markers taken off. */
  lines: string[];
  /** Where each of a paragraph's lines starts in the source, and its number. */
  lineStarts: number[];
  lineNumbers: number[];
  /** A paragraph's or heading's text once it's finished. */
  text: string;
  level: number;
  fence: { char: string; length: number; indent: number } | null;
  info: string;
  /** What ends an HTML block that a blank line doesn't. */
  htmlEnd: ((line: string) => boolean) | null;
  list: ListInfo | null;
  /** How far a list item's content is indented, in columns. */
  contentOffset: number;
  tight: boolean;
  align: MdAlign[];
  /** A table's header cells, then each row's line. */
  header: string[];
  /** The empty cells a table's short rows have been filled out with so far. */
  filled: number;
  /** The empty cells the line just checked would add to a table. */
  nextFill: number;
  /**
   * Where the paragraph a table's header was the last line of starts, or -1
   * for a table that didn't split one. Read again from its own start, the
   * header would be read on its own, which can make it something else.
   */
  splitFrom: number;
  rowStarts: number[];
}

function createNode(type: BlockType, start: number, line: number): BlockNode {
  return {
    type,
    parent: null,
    children: [],
    open: true,
    start,
    end: start,
    startLine: line,
    endLine: line,
    lines: [],
    lineStarts: [],
    lineNumbers: [],
    text: '',
    level: 0,
    fence: null,
    info: '',
    htmlEnd: null,
    list: null,
    contentOffset: 0,
    tight: true,
    align: [],
    header: [],
    filled: 0,
    nextFill: 0,
    splitFrom: -1,
    rowStarts: [],
  };
}

/**
 * Where a line is being read from. Columns count a tab to the next multiple
 * of four, and `partial` is what's left of a tab a marker used only part of,
 * which reads as that many spaces.
 */
interface Cursor {
  text: string;
  pos: number;
  col: number;
  partial: number;
}

/** The columns of whitespace ahead, and where the next other character is. */
function indentAhead(c: Cursor): { cols: number; pos: number } {
  let cols = 0;
  let pos = c.pos;
  let col = c.col;
  if (c.partial > 0) {
    cols += c.partial;
    col += c.partial;
    pos += 1;
  }
  while (pos < c.text.length) {
    parseCounter.steps += 1;
    const ch = c.text[pos];
    if (ch === ' ') {
      cols += 1;
      col += 1;
    } else if (ch === '\t') {
      const width = 4 - (col % 4);
      cols += width;
      col += width;
    } else {
      break;
    }
    pos += 1;
  }
  return { cols, pos };
}

/** Moves on by `n` columns, using only part of a tab when that's all it takes. */
function advance(c: Cursor, n: number): void {
  while (n > 0 && c.pos < c.text.length) {
    parseCounter.steps += 1;
    if (c.text[c.pos] === '\t') {
      const width = c.partial > 0 ? c.partial : 4 - (c.col % 4);
      if (width <= n) {
        n -= width;
        c.col += width;
        c.pos += 1;
        c.partial = 0;
      } else {
        c.partial = width - n;
        c.col += n;
        n = 0;
      }
    } else {
      c.pos += 1;
      c.col += 1;
      n -= 1;
    }
  }
}

/** What's left of the line, a part-used tab as the spaces it has left. */
const restOf = (c: Cursor): string =>
  c.partial > 0
    ? ' '.repeat(c.partial) + c.text.slice(c.pos + 1)
    : c.text.slice(c.pos);

const restIsBlank = (c: Cursor): boolean => isBlank(restOf(c));

const CLOSING_FENCE = /^(`{3,}|~{3,})[ \t]*$/;
const OPENING_FENCE = /^(`{3,}|~{3,})(.*)$/;
const ATX = /^(#{1,6})(?:[ \t]+|$)/;
const THEMATIC = /^(?:(?:\*[ \t]*){3,}|(?:-[ \t]*){3,}|(?:_[ \t]*){3,})$/;
const SETEXT = /^(?:=+|-+)[ \t]*$/;
const BULLET = /^[-+*](?=[ \t]|$)/;
const ORDERED = /^(\d{1,9})([.)])(?=[ \t]|$)/;
const DELIMITER_ROW =
  /^\|?[ \t]*:?-+:?[ \t]*(?:\|[ \t]*:?-+:?[ \t]*)*\|?[ \t]*$/;

const BLOCK_TAGS = new Set(
  (
    'address article aside base basefont blockquote body caption center col ' +
    'colgroup dd details dialog dir div dl dt fieldset figcaption figure ' +
    'footer form frame frameset h1 h2 h3 h4 h5 h6 head header hr html iframe ' +
    'legend li link main menu menuitem nav noframes ol optgroup option p ' +
    'param search section summary table tbody td tfoot th thead title tr ' +
    'track ul'
  ).split(' ')
);

export const ATTRIBUTE =
  '(?:[ \\t\\n]+[A-Za-z_:][A-Za-z0-9_.:-]*(?:[ \\t\\n]*=[ \\t\\n]*(?:[^"\'=<>`\\x00-\\x20]+|\'[^\']*\'|"[^"]*"))?)';
/** A whole open tag or closing tag on its own, which starts the seventh kind of HTML block. */
const LONE_TAG = new RegExp(
  `^(?:<[A-Za-z][A-Za-z0-9-]*${ATTRIBUTE}*[ \\t]*/?>|</[A-Za-z][A-Za-z0-9-]*[ \\t]*>)[ \\t]*$`
);

/** The tags whose HTML block runs to their end tag, blank lines and all. */
const RAW_TEXT_TAGS = ['script', 'pre', 'style', 'textarea'];

/**
 * Text with its ASCII capitals in lowercase and nothing else changed, as a
 * case-insensitive match of tag names compares them.
 */
const asciiLower = (text: string): string =>
  text.replace(/[A-Z]/g, ch => ch.toLowerCase());

const isAsciiLetter = (ch: string | undefined): boolean =>
  ch !== undefined && /^[A-Za-z]$/.test(ch);

/** What ends an HTML block, tested on each line it holds. */
type HtmlEnd = (line: string) => boolean;

/** A line holding `marker`, as written. */
const holding =
  (marker: string): HtmlEnd =>
  line =>
    line.includes(marker);

/** A line holding one of the raw-text tags' end tags, in any case. */
const RAW_TEXT_END: HtmlEnd = line => {
  const lower = asciiLower(line);
  return RAW_TEXT_TAGS.some(name => lower.includes(`</${name}>`));
};

/**
 * Which kind of HTML block a line starts, with what ends it: a test for the
 * line that ends it, or `null` when a blank line does. The checks are plain
 * text, as the spec states them: a comment ends at a line holding `-->`, so
 * `--!>` doesn't end one.
 */
function htmlStart(
  text: string,
  interrupting: boolean
): { end: HtmlEnd | null } | undefined {
  const head = asciiLower(text.slice(0, 10));
  const rawText = RAW_TEXT_TAGS.find(name => head.startsWith(`<${name}`));
  if (rawText !== undefined) {
    const next = text[rawText.length + 1];
    if (next === undefined || next === ' ' || next === '\t' || next === '>') {
      return { end: RAW_TEXT_END };
    }
  }
  if (text.startsWith('<!--')) return { end: holding('-->') };
  if (text.startsWith('<?')) return { end: holding('?>') };
  if (text.startsWith('<!') && isAsciiLetter(text[2])) {
    return { end: holding('>') };
  }
  if (text.startsWith('<![CDATA[')) return { end: holding(']]>') };
  const tag = /^<\/?([A-Za-z][A-Za-z0-9-]*)(?:[ \t>]|\/>|$)/.exec(text);
  if (tag && BLOCK_TAGS.has(tag[1]!.toLowerCase())) return { end: null };
  if (!interrupting && LONE_TAG.test(text)) {
    const name = /^<\/?([A-Za-z][A-Za-z0-9-]*)/.exec(text)![1]!.toLowerCase();
    if (!['script', 'style', 'pre', 'textarea'].includes(name)) {
      return { end: null };
    }
  }
  return undefined;
}

/** A table row's cells, split at its unescaped pipes, the outer pipes dropped. */
export function splitRow(line: string): string[] {
  let text = line.trim();
  if (text.startsWith('|')) text = text.slice(1);
  if (text.endsWith('|') && /(?:^|[^\\])(?:\\\\)*\|$/.test(text)) {
    text = text.slice(0, -1);
  }
  const cells: string[] = [];
  let cell = '';
  parseCounter.steps += text.length;
  for (let index = 0; index < text.length; index++) {
    const ch = text[index];
    if (ch === '\\' && text[index + 1] === '|') {
      // GFM reads `\|` as a pipe in the cell, inside a code span too.
      cell += '|';
      index += 1;
    } else if (ch === '\\' && index + 1 < text.length) {
      cell += ch + text[index + 1];
      index += 1;
    } else if (ch === '|') {
      cells.push(cell.trim());
      cell = '';
    } else {
      cell += ch;
    }
  }
  cells.push(cell.trim());
  return cells;
}

const alignOf = (cell: string): MdAlign => {
  const left = cell.startsWith(':');
  const right = cell.endsWith(':');
  return left && right ? 'center' : left ? 'left' : right ? 'right' : null;
};

/** Reads a link destination at `start`, or returns `null` when there's none. */
export function readDestination(
  text: string,
  start: number
): { url: string; end: number } | null {
  if (text[start] === '<') {
    let index = start + 1;
    while (index < text.length) {
      parseCounter.steps += 1;
      const ch = text[index];
      if (ch === '\\' && isEscapable(text[index + 1])) {
        index += 2;
      } else if (ch === '>') {
        return {
          url: unescapeString(text.slice(start + 1, index)),
          end: index + 1,
        };
      } else if (ch === '<' || ch === '\n' || ch === '\r') {
        return null;
      } else {
        index += 1;
      }
    }
    return null;
  }
  let depth = 0;
  let index = start;
  while (index < text.length) {
    parseCounter.steps += 1;
    const ch = text[index]!;
    if (ch === '\\' && isEscapable(text[index + 1])) {
      index += 2;
    } else if (ch === '(') {
      depth += 1;
      // Deeper nesting than this is no address anyone writes, and the cap
      // keeps a run of parentheses from costing more than its length.
      if (depth > 32) return null;
      index += 1;
    } else if (ch === ')') {
      if (depth === 0) break;
      depth -= 1;
      index += 1;
    } else if (ch.charCodeAt(0) <= 0x20 || ch === '\x7f') {
      break;
    } else {
      index += 1;
    }
  }
  if (index === start || depth !== 0) return null;
  return { url: unescapeString(text.slice(start, index)), end: index };
}

/** Reads a link title at `start`, quoted or in parentheses, or returns `null`. */
export function readTitle(
  text: string,
  start: number
): { title: string; end: number } | null {
  const open = text[start];
  const close = open === '(' ? ')' : open;
  if (open !== '"' && open !== "'" && open !== '(') return null;
  let index = start + 1;
  while (index < text.length) {
    parseCounter.steps += 1;
    const ch = text[index];
    if (ch === '\\' && isEscapable(text[index + 1])) {
      index += 2;
      continue;
    }
    if (ch === close) {
      return {
        title: unescapeString(text.slice(start + 1, index)),
        end: index + 1,
      };
    }
    // No blank line can be inside: the text is a paragraph's.
    if (open === '(' && ch === '(') return null;
    index += 1;
  }
  return null;
}

const skipSpaces = (text: string, index: number): number => {
  const start = index;
  while (isSpaceOrTab(text[index])) index += 1;
  parseCounter.steps += index - start;
  return index;
};

/** Where the line after `index` ends, past its newline, if only whitespace is left on it; else -1. */
const lineEndIfBlank = (text: string, index: number): number => {
  const at = skipSpaces(text, index);
  if (at === text.length) return at;
  return text[at] === '\n' ? at + 1 : -1;
};

/**
 * Reads one link reference definition at `start`. Returns its label, what it
 * stands for and the index after it, or `null` when the text there isn't one.
 */
function readDefinition(
  text: string,
  start: number
): { label: string; def: MdDefinition; end: number } | null {
  const label = readLabel(text, start);
  if (!label || label.end < 0 || text[label.end] !== ':') return null;
  let index = skipSpaces(text, label.end + 1);
  if (text[index] === '\n') index = skipSpaces(text, index + 1);
  const destination = readDestination(text, index);
  if (!destination) return null;
  const afterDestination = destination.end;
  const endWithoutTitle = lineEndIfBlank(text, afterDestination);
  let titleStart = skipSpaces(text, afterDestination);
  let spaced = titleStart > afterDestination;
  if (text[titleStart] === '\n') {
    titleStart = skipSpaces(text, titleStart + 1);
    spaced = true;
  }
  if (spaced) {
    const title = readTitle(text, titleStart);
    if (title) {
      const end = lineEndIfBlank(text, title.end);
      if (end >= 0) {
        return {
          label: label.label,
          def: { url: destination.url, title: title.title },
          end,
        };
      }
    }
  }
  if (endWithoutTitle < 0) return null;
  return {
    label: label.label,
    def: { url: destination.url, title: null },
    end: endWithoutTitle,
  };
}

/**
 * Takes the link reference definitions off the start of a paragraph's text.
 * Returns them with what's left, which is the paragraph's content.
 */
export function takeDefinitions(text: string): {
  defs: Array<[string, MdDefinition]>;
  rest: string;
  /** Whether the last definition ran to the end of the text. */
  endsWithDefinition: boolean;
} {
  const defs: Array<[string, MdDefinition]> = [];
  let index = 0;
  let endsWithDefinition = false;
  while (text[index] === '[') {
    parseCounter.steps += 1;
    const found = readDefinition(text, index);
    if (!found) break;
    defs.push([normalizeLabel(found.label), found.def]);
    index = found.end;
    endsWithDefinition = index >= text.length;
  }
  return { defs, rest: text.slice(index), endsWithDefinition };
}

/** What the last line given did, which a stream reads to decide what to hold back. */
export interface LineEffect {
  /** The blocks it started, outermost first. */
  started: BlockNode[];
  /** The block its text went into, if any. */
  landed: BlockNode | null;
  /** Its text after the markers, as it went into that block. */
  rest: string;
  /** It continued a paragraph whose containers it didn't continue. */
  lazy: boolean;
  /** It underlined a paragraph into a heading, or turned its last line into a table's header. */
  converted: boolean;
  /** It closed a code fence. */
  closedFence: boolean;
}

export class BlockParser {
  readonly doc: BlockNode;
  private tip: BlockNode;
  private lineNumber = 0;
  effect: LineEffect = {
    started: [],
    landed: null,
    rest: '',
    lazy: false,
    converted: false,
    closedFence: false,
  };
  /** The source offset of the line being read, and of its end. */
  private lineStart = 0;
  private lineEnd = 0;
  /**
   * @param start - Where the text starts in the source.
   * @param onDefinitions - Called with a paragraph's definitions as it
   *   closes, and whether the last of them runs to the end of its text.
   */
  constructor(
    start: number,
    private readonly onDefinitions: (
      node: BlockNode,
      defs: Array<[string, MdDefinition]>,
      endsWithDefinition: boolean
    ) => void
  ) {
    this.doc = createNode('document', start, 0);
    this.tip = this.doc;
  }

  /** The number of lines read so far. */
  get lines(): number {
    return this.lineNumber;
  }

  /**
   * Reads one line, given without its line ending, with where it starts and
   * ends in the source.
   */
  addLine(line: string, start: number, end: number): void {
    parseCounter.steps += 1 + line.length;
    this.lineNumber += 1;
    this.lineStart = start;
    this.lineEnd = end;
    const effect: LineEffect = {
      started: [],
      landed: null,
      rest: '',
      lazy: false,
      converted: false,
      closedFence: false,
    };
    this.effect = effect;
    const c: Cursor = {
      text: line.includes('\0') ? line.replace(/\0/g, '\ufffd') : line,
      pos: 0,
      col: 0,
      partial: 0,
    };

    // 1. Continue the open blocks the line's markers allow.
    let container = this.doc;
    let allMatched = true;
    let marked: BlockNode | null = null;
    for (;;) {
      const child = container.children[container.children.length - 1];
      if (!child || !child.open) break;
      const result = this.continues(child, c);
      if (result === 'consumed') {
        effect.closedFence = true;
        this.touch(child);
        this.close(child);
        return;
      }
      if (result === 'no') {
        allMatched = false;
        break;
      }
      if (child.type === 'blockquote') marked = child;
      container = child;
    }
    let lastMatched = container;

    // 2. Start new blocks, as many as the line's markers open.
    let closedUnmatched = false;
    const closeUnmatched = () => {
      if (closedUnmatched) return;
      closedUnmatched = true;
      while (this.tip !== lastMatched) {
        parseCounter.steps += 1;
        this.close(this.tip);
      }
    };
    const add = (node: BlockNode, parent: BlockNode) => {
      closeUnmatched();
      let target = parent;
      while (!accepts(target, node.type)) {
        parseCounter.steps += 1;
        this.close(target);
        target = target.parent!;
      }
      node.parent = target;
      target.children.push(node);
      this.tip = node;
      effect.started.push(node);
      return node;
    };
    let fenceOpened = false;
    if (container.type !== 'code' && container.type !== 'html') {
      for (;;) {
        parseCounter.steps += 1;
        // An indented line can't break into a paragraph, even one it only
        // continues lazily. A list item or a lone tag can't start one when
        // the line continues a paragraph outright.
        const tipIsText =
          effect.started.length === 0 && this.tip.type === 'paragraph';
        const interrupting =
          effect.started.length === 0 && container.type === 'paragraph';
        const indent = indentAhead(c);
        const text = c.text.slice(indent.pos);
        if (indent.cols >= 4) {
          if (tipIsText || restIsBlank(c)) break;
          advance(c, 4);
          container = add(
            createNode('code', start, this.lineNumber),
            container
          );
          break;
        }
        const nestable = depthOf(container) < MAX_DEPTH;
        if (text[0] === '>' && nestable) {
          advance(c, indent.cols + 1);
          if (isSpaceOrTab(c.partial > 0 ? ' ' : c.text[c.pos])) advance(c, 1);
          container = add(
            createNode('blockquote', start, this.lineNumber),
            container
          );
          marked = container;
          continue;
        }
        const atx = ATX.exec(text);
        if (atx) {
          const heading = add(
            createNode('heading', start, this.lineNumber),
            container
          );
          heading.level = atx[1]!.length;
          heading.text = headingText(text.slice(atx[0].length));
          c.pos = c.text.length;
          c.partial = 0;
          container = heading;
          this.touch(heading);
          this.close(heading);
          break;
        }
        const fence = OPENING_FENCE.exec(text);
        if (fence && !(fence[1]![0] === '`' && fence[2]!.includes('`'))) {
          const code = add(
            createNode('code', start, this.lineNumber),
            container
          );
          code.fence = {
            char: fence[1]![0]!,
            length: fence[1]!.length,
            indent: indent.cols,
          };
          code.info = unescapeString(fence[2]!.trim());
          c.pos = c.text.length;
          c.partial = 0;
          container = code;
          fenceOpened = true;
          break;
        }
        const html =
          text[0] === '<' ? htmlStart(text, interrupting) : undefined;
        if (html) {
          const block = add(
            createNode('html', start, this.lineNumber),
            container
          );
          block.htmlEnd = html.end;
          container = block;
          break;
        }
        if (
          container.type === 'paragraph' &&
          container === lastMatched &&
          effect.started.length === 0 &&
          SETEXT.test(text)
        ) {
          const paragraph = container;
          if (this.takeParagraphDefinitions(paragraph)) {
            paragraph.type = 'heading';
            paragraph.level = text[0] === '=' ? 1 : 2;
            paragraph.text = trimSpaces(paragraph.text);
            effect.converted = true;
            this.touch(paragraph);
            this.close(paragraph);
            c.pos = c.text.length;
            c.partial = 0;
            return;
          }
          // Nothing but definitions: no heading to underline.
          container = paragraph.parent!;
          lastMatched = container;
          this.removeEmpty(paragraph);
          if (text[0] === '=') break;
        }
        // A delimiter row under a paragraph's last line makes a table, before
        // a `- | -` row can read as a list item.
        if (
          container.type === 'paragraph' &&
          container === lastMatched &&
          effect.started.length === 0 &&
          this.tableFrom(container, text)
        ) {
          effect.converted = true;
          return;
        }
        if (THEMATIC.test(text)) {
          const rule = add(
            createNode('thematicBreak', start, this.lineNumber),
            container
          );
          this.touch(rule);
          this.close(rule);
          c.pos = c.text.length;
          c.partial = 0;
          container = rule;
          break;
        }
        const item = nestable
          ? this.listItemAt(c, indent, text, container, interrupting)
          : null;
        if (item) {
          if (!item.continuing) {
            const list = createNode('list', start, this.lineNumber);
            list.list = item.info;
            container = add(list, container);
          }
          const node = createNode('listItem', start, this.lineNumber);
          node.contentOffset = item.contentOffset;
          container = add(node, container);
          this.touch(node);
          marked = node;
          continue;
        }
        break;
      }
    }

    // 3. Put what's left of the line where it belongs.
    const rest = restOf(c);
    const blank = isBlank(rest);
    effect.rest = rest;
    if (
      effect.started.length === 0 &&
      !allMatched &&
      !blank &&
      this.tip.type === 'paragraph'
    ) {
      // A lazy continuation line: it goes on with the paragraph even though
      // it didn't continue the blocks around it.
      this.appendParagraphLine(this.tip, rest.replace(/^[ \t]+/, ''));
      effect.lazy = true;
      effect.landed = this.tip;
      return;
    }
    closeUnmatched();
    const target = container.open ? container : this.tip;
    switch (target.type) {
      case 'code':
        effect.landed = target;
        if (target.fence) {
          if (!fenceOpened) target.lines.push(rest);
          this.touch(target);
        } else {
          target.lines.push(rest);
          if (!blank) this.touch(target);
        }
        return;
      case 'html':
        effect.landed = target;
        target.lines.push(rest);
        this.touch(target);
        if (target.htmlEnd?.(rest)) this.close(target);
        return;
      case 'paragraph':
        effect.landed = target;
        this.appendParagraphLine(target, rest.replace(/^[ \t]+/, ''));
        return;
      case 'table':
        effect.landed = target;
        target.filled += target.nextFill;
        target.lines.push(rest);
        target.rowStarts.push(this.lineStart);
        this.touch(target);
        return;
      default:
        if (!blank) {
          const paragraph = add(
            createNode('paragraph', start, this.lineNumber),
            target
          );
          effect.started.pop();
          effect.landed = paragraph;
          this.appendParagraphLine(paragraph, rest.replace(/^[ \t]+/, ''));
        } else if (marked) {
          this.touch(marked);
        }
    }
  }

  /** Closes every block still open, and returns the document. */
  finish(): BlockNode {
    while (this.tip !== this.doc) {
      parseCounter.steps += 1;
      this.close(this.tip);
    }
    this.close(this.doc);
    return this.doc;
  }

  /** The deepest block still open. */
  get openTip(): BlockNode {
    return this.tip;
  }

  private appendParagraphLine(paragraph: BlockNode, text: string): void {
    paragraph.lines.push(text);
    paragraph.lineStarts.push(this.lineStart);
    paragraph.lineNumbers.push(this.lineNumber);
    this.touch(paragraph);
  }

  /** Marks the line as part of a block and every block around it. */
  private touch(node: BlockNode): void {
    for (let at: BlockNode | null = node; at; at = at.parent) {
      parseCounter.steps += 1;
      at.end = this.lineEnd;
      at.endLine = this.lineNumber;
    }
  }

  /**
   * Whether a line continues an open block: `'yes'` once the block's markers
   * are read, `'no'`, or `'consumed'` for a fence's closing line.
   */
  private continues(node: BlockNode, c: Cursor): 'yes' | 'no' | 'consumed' {
    parseCounter.steps += 1;
    const indent = indentAhead(c);
    switch (node.type) {
      case 'blockquote':
        if (indent.cols <= 3 && c.text[indent.pos] === '>') {
          advance(c, indent.cols + 1);
          if (isSpaceOrTab(c.partial > 0 ? ' ' : c.text[c.pos])) advance(c, 1);
          return 'yes';
        }
        return 'no';
      case 'listItem':
        if (restIsBlank(c)) {
          // An item can start with one blank line, not two.
          if (node.children.length === 0) return 'no';
          advance(c, Math.min(indent.cols, node.contentOffset));
          return 'yes';
        }
        if (indent.cols >= node.contentOffset) {
          advance(c, node.contentOffset);
          return 'yes';
        }
        return 'no';
      case 'code':
        if (node.fence) {
          if (indent.cols <= 3 && c.text[indent.pos] === node.fence.char) {
            const closing = CLOSING_FENCE.exec(c.text.slice(indent.pos));
            if (closing && closing[1]!.length >= node.fence.length) {
              return 'consumed';
            }
          }
          advance(c, Math.min(indent.cols, node.fence.indent));
          return 'yes';
        }
        if (restIsBlank(c)) {
          advance(c, Math.min(indent.cols, 4));
          return 'yes';
        }
        if (indent.cols >= 4) {
          advance(c, 4);
          return 'yes';
        }
        return 'no';
      case 'html':
        return node.htmlEnd === null && restIsBlank(c) ? 'no' : 'yes';
      case 'list':
        return 'yes';
      case 'table': {
        if (restIsBlank(c)) return 'no';
        // A short row is filled out with empty cells. Past a budget of them
        // the table ends, so a wide header over many short rows can't make
        // work out of proportion to the text.
        const cells = splitRow(restOf(c)).length;
        node.nextFill = Math.max(0, node.header.length - cells);
        return node.filled + node.nextFill > MAX_FILLED_CELLS ? 'no' : 'yes';
      }
      default:
        // A paragraph, the one other block still open that ends at a blank
        // line. Headings and rules close as they're read.
        return restIsBlank(c) ? 'no' : 'yes';
    }
  }

  /**
   * Reads a list item's marker at the cursor and moves past it. Returns the
   * list it belongs to, whether it goes on with the matched list, and how far
   * its content is indented; or `null` when there's no item here.
   */
  private listItemAt(
    c: Cursor,
    indent: { cols: number; pos: number },
    text: string,
    container: BlockNode,
    interrupting: boolean
  ): { info: ListInfo; continuing: boolean; contentOffset: number } | null {
    let info: ListInfo;
    let markerLength: number;
    const bullet = BULLET.exec(text);
    const ordered = bullet ? null : ORDERED.exec(text);
    if (bullet) {
      info = { ordered: false, marker: bullet[0], start: 1 };
      markerLength = 1;
    } else if (ordered) {
      info = {
        ordered: true,
        marker: ordered[2]!,
        start: parseInt(ordered[1]!, 10),
      };
      markerLength = ordered[0].length;
    } else {
      return null;
    }
    // Measure the whitespace after the marker without moving yet.
    const probe: Cursor = { ...c };
    advance(probe, indent.cols + markerLength);
    const after = indentAhead(probe);
    const emptyAfter = after.pos >= probe.text.length;
    const continuing =
      container.type === 'list' && sameList(container.list!, info);
    if (interrupting && !continuing) {
      // A list that breaks into a paragraph starts with text, and at 1.
      if (emptyAfter || (info.ordered && info.start !== 1)) return null;
    }
    const padding =
      emptyAfter || after.cols >= 5
        ? markerLength + 1
        : markerLength + after.cols;
    advance(c, indent.cols + markerLength);
    if (!emptyAfter) advance(c, padding - markerLength);
    return { info, continuing, contentOffset: indent.cols + padding };
  }

  /**
   * Turns a paragraph's last line into a table's header when `text` is a
   * delimiter row with as many cells. The lines before it stay a paragraph.
   */
  private tableFrom(paragraph: BlockNode, text: string): boolean {
    if (!DELIMITER_ROW.test(text)) return false;
    const headerLine = paragraph.lines[paragraph.lines.length - 1]!;
    if (!text.includes('|') && !headerLine.includes('|')) return false;
    const header = splitRow(headerLine);
    const delimiters = splitRow(text);
    if (header.length !== delimiters.length) return false;
    const headerStart = paragraph.lineStarts[paragraph.lineStarts.length - 1]!;
    const headerNumber =
      paragraph.lineNumbers[paragraph.lineNumbers.length - 1]!;
    const parent = paragraph.parent!;
    const table = createNode('table', headerStart, headerNumber);
    table.header = header;
    table.align = delimiters.map(alignOf);
    if (paragraph.lines.length > 1) {
      table.splitFrom = paragraph.start;
      paragraph.lines.pop();
      paragraph.lineStarts.pop();
      paragraph.lineNumbers.pop();
      paragraph.end = headerStart - 1;
      paragraph.endLine = headerNumber - 1;
      this.close(paragraph);
    } else {
      parent.children.pop();
      this.tip = parent;
    }
    table.parent = parent;
    parent.children.push(table);
    this.tip = table;
    this.effect.started.push(table);
    this.touch(table);
    return true;
  }

  /**
   * Reads the definitions off the start of a paragraph. Returns whether any
   * text is left for it to hold, which is then its text.
   */
  private takeParagraphDefinitions(paragraph: BlockNode): boolean {
    const whole = paragraph.lines.join('\n');
    const { defs, rest, endsWithDefinition } = takeDefinitions(whole);
    if (defs.length > 0)
      this.onDefinitions(paragraph, defs, endsWithDefinition);
    paragraph.text = rest;
    return !isBlank(rest.replace(/\n/g, ' '));
  }

  private removeEmpty(node: BlockNode): void {
    node.type = 'definitions';
    node.open = false;
    if (this.tip === node) this.tip = node.parent!;
  }

  private close(node: BlockNode): void {
    if (!node.open) return;
    node.open = false;
    if (this.tip === node) this.tip = node.parent ?? node;
    switch (node.type) {
      case 'paragraph':
        if (!this.takeParagraphDefinitions(node)) {
          node.type = 'definitions';
        } else {
          node.text = trimSpaces(node.text);
        }
        break;
      case 'code':
        if (!node.fence) {
          while (
            node.lines.length > 0 &&
            isBlank(node.lines[node.lines.length - 1]!)
          ) {
            parseCounter.steps += 1;
            node.lines.pop();
          }
        }
        break;
      case 'list':
        node.tight = isTight(node);
        break;
      default:
        break;
    }
  }
}

/**
 * How deep quotes and lists may nest. A line that would open one deeper is
 * text, so a run of `>` or of list markers can't nest the tree, and the
 * elements rendered from it, past what a stack can hold.
 */
export const MAX_DEPTH = 32;

/** How many quotes and list items a block sits in, itself included. */
function depthOf(node: BlockNode): number {
  let depth = 0;
  for (let at: BlockNode | null = node; at; at = at.parent) {
    parseCounter.steps += 1;
    if (at.type === 'blockquote' || at.type === 'listItem') depth += 1;
  }
  return depth;
}

/** Text without the spaces, tabs and line breaks at either end. */
function trimSpaces(text: string): string {
  let start = 0;
  let end = text.length;
  while (start < end && ' \t\n'.includes(text[start]!)) start += 1;
  while (end > start && ' \t\n'.includes(text[end - 1]!)) end -= 1;
  parseCounter.steps += start + (text.length - end);
  return text.slice(start, end);
}

/**
 * An ATX heading's text: what follows its opening hashes, without a closing
 * run of hashes that a space or tab sets off, or that is all there is. Read
 * backward from the end, so a line of many `#` costs its length once.
 */
function headingText(raw: string): string {
  let end = raw.length;
  while (end > 0 && isSpaceOrTab(raw[end - 1])) end -= 1;
  let hashes = end;
  while (hashes > 0 && raw[hashes - 1] === '#') hashes -= 1;
  parseCounter.steps += raw.length - hashes;
  if (hashes < end && (hashes === 0 || isSpaceOrTab(raw[hashes - 1]))) {
    end = hashes;
  }
  return trimSpaces(raw.slice(0, end));
}

/**
 * How many empty cells a table's short rows are filled out with before the
 * table ends: past it, the rest reads as text. It's far more than a table a
 * reply writes needs, and it bounds the cells a wide header over many short
 * rows would otherwise make, the product of the two.
 */
export const MAX_FILLED_CELLS = 10000;

const sameList = (a: ListInfo, b: ListInfo): boolean =>
  a.ordered === b.ordered && a.marker === b.marker;

const CONTAINERS: ReadonlySet<BlockType> = new Set([
  'document',
  'blockquote',
  'listItem',
]);

function accepts(parent: BlockNode, type: BlockType): boolean {
  if (parent.type === 'list') return type === 'listItem';
  return CONTAINERS.has(parent.type) && type !== 'listItem';
}

/**
 * A list is tight unless a blank line separates two of its items, or two of
 * the blocks directly inside one of them.
 */
function isTight(list: BlockNode): boolean {
  const items = list.children;
  for (let index = 0; index < items.length; index++) {
    parseCounter.steps += 1 + items[index]!.children.length;
    const item = items[index]!;
    const next = items[index + 1];
    if (next && next.startLine > item.endLine + 1) return false;
    const kids = item.children;
    for (let at = 0; at + 1 < kids.length; at++) {
      if (kids[at + 1]!.startLine > kids[at]!.endLine + 1) return false;
    }
  }
  return true;
}
