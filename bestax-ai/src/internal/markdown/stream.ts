/**
 * Parses markdown as it streams in. A new line can only close open blocks or
 * add to the last one, so every top-level block before the last is final:
 * those are kept, and each update parses again only from where the last one
 * starts. A definition that arrives later re-reads only the kept blocks that
 * looked its label up, and within the last block, finished list items, quote
 * children and table rows keep the objects they had, so they keep their
 * rendered elements too.
 *
 * While a stream is arriving, the half-written end is read with care: a last
 * line that's only block markers (`#`, `-`, `1.`, `>`, a fence's opening, a
 * setext underline, a table's delimiter row or a partial row) is held back
 * until it says what it is, and the last leaf's text is read with the inline
 * parser's stream rules.
 */
import type { MdBlock, MdDefinition, MdListItem } from './ast';
import { BlockParser, type BlockNode, type LineEffect } from './blocks';
import { convertBlock, type ConvertContext } from './document';
import { parseCounter } from './counters';
import { isBlank } from './syntax';

interface Kept {
  node: BlockNode;
  block: MdBlock;
  /** The labels it looked up, found or not. */
  labels: Set<string>;
}

/** A definition, with where the paragraph it came from starts. */
interface Found {
  start: number;
  label: string;
  def: MdDefinition;
}

interface Run {
  doc: BlockNode;
  pending: Set<BlockNode>;
  tailLeaf: BlockNode | null;
  /** The definitions the text holds, in order. */
  defs: Found[];
}

const CONTAINERS = new Set(['blockquote', 'list', 'listItem']);
const PARTIAL_FENCE = /^[ \t]*(`+|~+)[ \t]*$/;

/**
 * Whether a stream's unfinished last line should wait: it starts a block it
 * may not end up starting, or holds only markers that don't say yet what
 * they make.
 */
function holdsBack(effect: LineEffect): boolean {
  if (effect.closedFence || effect.converted) return true;
  for (const node of effect.started) {
    if (node.type === 'code' && node.fence) return true;
    if (node.type === 'html' || node.type === 'thematicBreak') return true;
    if (node.type === 'heading' && node.text === '') return true;
  }
  const last = effect.started[effect.started.length - 1];
  if (last && CONTAINERS.has(last.type) && isBlank(effect.rest)) return true;
  const landed = effect.landed;
  if (!landed) return false;
  if (landed.type === 'table') return true;
  if (landed.type === 'code' && landed.fence) {
    const fence = PARTIAL_FENCE.exec(effect.rest);
    return !!fence && fence[1]![0] === landed.fence.char;
  }
  if (landed.type === 'paragraph') {
    const text = effect.rest.trim();
    return /^\d{1,9}$/.test(text) || text.includes('|');
  }
  return false;
}

export class MarkdownStream {
  private content = '';
  private streaming = false;
  private kept: Kept[] = [];
  private keptDefs = new Map<string, MdDefinition>();
  private tailStart = 0;
  private tail: MdBlock[] = [];
  /** The definitions the last update rendered with, or `null` before the first. */
  private defs: ReadonlyMap<string, MdDefinition> | null = null;
  private cache: ConvertContext['cache'] = new Map();
  private result: MdBlock[] = [];

  /** The blocks for `content`, reusing what an earlier call parsed when it still holds. */
  update(content: string, streaming: boolean): MdBlock[] {
    if (content === this.content && streaming === this.streaming) {
      return this.result;
    }
    if (!content.startsWith(this.content)) this.reset();
    this.content = content;
    this.streaming = streaming;

    const text = content.slice(this.tailStart);
    const incomplete = streaming && text !== '' && !/[\r\n]$/.test(text);
    let run = this.parse(text, true, streaming);
    if (incomplete && holdsBack(run.effect)) {
      run = this.parse(text, false, streaming);
    }

    const top = run.doc.children;
    const merged = new Map(this.keptDefs);
    for (const { label, def } of run.defs) {
      if (!merged.has(label)) merged.set(label, def);
    }
    const changed = changedLabels(this.defs, merged);
    if (this.defs === null || changed.size > 0) this.cache = new Map();
    const ctx = (pending: Set<BlockNode>, tailLeaf: BlockNode | null) =>
      ({
        source: content,
        defs: merged,
        labels: new Set<string>(),
        streaming,
        pending,
        tailLeaf,
        cache: this.cache,
      }) satisfies ConvertContext;

    // Every top-level block but the last is final, except the paragraph a
    // last table split off: read again from the table's own start, its
    // header line would be read on its own, as code if it's indented or as
    // a list if it starts `2)`, so the two stay together until the table
    // closes.
    let cut = top.length - 1;
    if (cut > 0 && top[cut]!.splitFrom >= 0) cut -= 1;
    // A block the last update rendered finished keeps its object as it's
    // kept, so its elements don't render again, unless a definition changed.
    const finished = new Map(
      changed.size > 0
        ? []
        : this.tail
            .filter(block => !block.pending)
            .map(block => [block.source, block])
    );
    const keptBefore = this.kept.length;
    for (let index = 0; index < cut; index++) {
      const node = top[index]!;
      const context = ctx(new Set(), null);
      const block = convertBlock(node, context);
      if (!block) continue;
      const same = finished.get(block.source);
      this.kept.push({
        node,
        block: same?.type === block.type ? same : block,
        labels: context.labels,
      });
    }
    if (cut > 0) {
      this.tailStart = top[cut]!.start;
      this.tail = [];
      // The definitions before the tail are final with the blocks.
      for (const { start, label, def } of run.defs) {
        if (start < this.tailStart && !this.keptDefs.has(label)) {
          this.keptDefs.set(label, def);
        }
      }
    }

    // A definition that has arrived or changed since re-reads the kept
    // blocks that looked its label up.
    if (changed.size > 0) {
      for (const entry of this.kept.slice(0, keptBefore)) {
        if (![...entry.labels].some(label => changed.has(label))) continue;
        const context = ctx(new Set(), null);
        // A kept block had something to show, and still does.
        entry.block = convertBlock(entry.node, context)!;
        entry.labels = context.labels;
      }
      this.tail = [];
    }
    this.defs = merged;

    const tailBlocks: MdBlock[] = [];
    for (const node of top.slice(Math.max(cut, 0))) {
      const block = convertBlock(node, ctx(run.pending, run.tailLeaf));
      if (block) tailBlocks.push(intern(this.tail[tailBlocks.length], block));
    }
    this.tail = tailBlocks;
    this.result = [...this.kept.map(entry => entry.block), ...tailBlocks];
    return this.result;
  }

  private reset(): void {
    this.content = '';
    this.kept = [];
    this.keptDefs = new Map();
    this.tailStart = 0;
    this.tail = [];
    this.defs = null;
    this.cache = new Map();
  }

  /**
   * Parses the text from where the last kept block ends, with or without its
   * unfinished last line.
   */
  private parse(
    text: string,
    withLastLine: boolean,
    streaming: boolean
  ): Run & { effect: LineEffect } {
    const found: Found[] = [];
    let finishing = false;
    const parser = new BlockParser(
      this.tailStart,
      (node, defs, endsWithDefinition) => {
        // While a stream arrives, a definition at the very end of the open
        // paragraph may still be getting its address or title: it waits.
        const usable =
          finishing && streaming && endsWithDefinition
            ? defs.slice(0, -1)
            : defs;
        for (const [label, def] of usable) {
          found.push({ start: node.start, label, def });
        }
      }
    );
    let index = 0;
    let lastEffect: LineEffect | null = null;
    while (index < text.length) {
      let end = index;
      while (end < text.length && text[end] !== '\n' && text[end] !== '\r') {
        end += 1;
      }
      const complete = end < text.length;
      if (!complete && !withLastLine) break;
      parseCounter.lines += 1;
      parser.addLine(
        text.slice(index, end),
        this.tailStart + index,
        this.tailStart + end
      );
      lastEffect = parser.effect;
      if (!complete) break;
      index = end + (text[end] === '\r' && text[end + 1] === '\n' ? 2 : 1);
    }

    const pending = new Set<BlockNode>();
    const tip = parser.openTip;
    for (
      let at: BlockNode | null = tip;
      at && at.type !== 'document';
      at = at.parent
    ) {
      pending.add(at);
    }
    let tailLeaf: BlockNode | null = tip.type === 'paragraph' ? tip : null;
    if (!tailLeaf && withLastLine && lastEffect) {
      const heading = lastEffect.started.find(node => node.type === 'heading');
      if (heading && text !== '' && !/[\r\n]$/.test(text)) {
        tailLeaf = heading;
        for (
          let at: BlockNode | null = heading;
          at && at.type !== 'document';
          at = at.parent
        ) {
          pending.add(at);
        }
      }
    }
    finishing = true;
    const doc = parser.finish();
    return {
      doc,
      pending,
      tailLeaf,
      defs: found,
      effect: lastEffect ?? {
        started: [],
        landed: null,
        rest: '',
        lazy: false,
        converted: false,
        closedFence: false,
      },
    };
  }
}

/** The labels whose definitions differ between two sets of them. */
function changedLabels(
  before: ReadonlyMap<string, MdDefinition> | null,
  after: ReadonlyMap<string, MdDefinition>
): Set<string> {
  const changed = new Set<string>();
  for (const [label, def] of after) {
    const old = before?.get(label);
    if (!old || old.url !== def.url || old.title !== def.title) {
      changed.add(label);
    }
  }
  for (const label of before?.keys() ?? []) {
    if (!after.has(label)) changed.add(label);
  }
  return changed;
}

/**
 * The block, reusing the parts of the one an earlier chunk made that are
 * finished and unchanged, so their elements stay as they were.
 */
function intern(previous: MdBlock | undefined, next: MdBlock): MdBlock {
  if (!previous || previous.type !== next.type) return next;
  if (!previous.pending && !next.pending && previous.source === next.source) {
    return previous;
  }
  switch (next.type) {
    case 'blockquote': {
      const before = (previous as typeof next).children;
      return {
        ...next,
        children: next.children.map((child, index) =>
          intern(before[index], child)
        ),
      };
    }
    case 'list': {
      const before = (previous as typeof next).children;
      return {
        ...next,
        children: next.children.map((item, index) =>
          internItem(before[index], item)
        ),
      };
    }
    case 'table': {
      const before = previous as typeof next;
      return {
        ...next,
        // The same array while the delimiter row is the same, so the rows,
        // which take it, keep their elements.
        align:
          before.align.join() === next.align.join() ? before.align : next.align,
        rows: next.rows.map((row, index) =>
          before.rows[index]?.source === row.source ? before.rows[index]! : row
        ),
      };
    }
    default:
      return next;
  }
}

function internItem(
  previous: MdListItem | undefined,
  next: MdListItem
): MdListItem {
  if (!previous) return next;
  if (!previous.pending && !next.pending && previous.source === next.source) {
    return previous;
  }
  return {
    ...next,
    children: next.children.map((child, index) =>
      intern(previous.children[index], child)
    ),
  };
}
