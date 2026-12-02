/**
 * Turns the block phase's nodes into the tree Markdown renders, running the
 * inline phase on each leaf's text.
 */
import type {
  MdBlock,
  MdDefinition,
  MdInline,
  MdListItem,
  MdTableRow,
} from './ast';
import { splitRow, type BlockNode } from './blocks';
import { parseCounter } from './counters';
import { parseInlines } from './inlines';

interface CachedInlines {
  nodes: MdInline[];
  labels: string[];
}

export interface ConvertContext {
  /** The whole source, which a block's offsets point into. */
  source: string;
  defs: ReadonlyMap<string, MdDefinition>;
  /** Collects every label the blocks looked up, found or not. */
  labels: Set<string>;
  /** Whether the text is a stream still arriving. */
  streaming: boolean;
  /** The blocks open at a stream's end. */
  pending: ReadonlySet<BlockNode>;
  /** The leaf whose text is a stream's last, read with the stream's rules. */
  tailLeaf: BlockNode | null;
  /**
   * Inline results by text, kept from one chunk to the next while the
   * definitions stay the same, so a finished paragraph inside the block
   * still arriving isn't parsed again.
   */
  cache: Map<string, CachedInlines>;
}

function inlines(text: string, tail: boolean, ctx: ConvertContext): MdInline[] {
  // A stream's last text is different on each chunk and never read again,
  // so caching it would only keep one entry per chunk alive.
  if (tail) {
    return parseInlines(text, { defs: ctx.defs, tail, labels: ctx.labels });
  }
  const cached = ctx.cache.get(text);
  if (cached) {
    for (const label of cached.labels) ctx.labels.add(label);
    return cached.nodes;
  }
  const labels = new Set<string>();
  const nodes = parseInlines(text, { defs: ctx.defs, labels });
  for (const label of labels) ctx.labels.add(label);
  ctx.cache.set(text, { nodes, labels: [...labels] });
  return nodes;
}

const TASK = /^\[([ xX])\](?=[ \t\n])/;

/** A block of the tree, or `null` for one that has nothing to show yet. */
export function convertBlock(
  node: BlockNode,
  ctx: ConvertContext
): MdBlock | null {
  const base = {
    source: ctx.source.slice(node.start, node.end),
    pending: ctx.streaming && ctx.pending.has(node),
  };
  const tail = ctx.streaming && node === ctx.tailLeaf;
  switch (node.type) {
    case 'paragraph':
      return paragraph(node, node.text, ctx);
    case 'heading':
      return {
        ...base,
        type: 'heading',
        level: node.level,
        children: inlines(node.text, tail, ctx),
      };
    case 'thematicBreak':
      return { ...base, type: 'thematicBreak' };
    case 'code':
      return {
        ...base,
        type: 'code',
        info: node.info,
        language: node.info.split(/[ \t]/)[0]!,
        value: node.lines.map(line => `${line}\n`).join(''),
        open: base.pending && node.fence !== null,
        fenced: node.fence !== null,
      };
    case 'html':
      return { ...base, type: 'html', value: node.lines.join('\n') };
    case 'blockquote':
      return {
        ...base,
        type: 'blockquote',
        children: convertChildren(node, ctx),
      };
    case 'list':
      return {
        ...base,
        type: 'list',
        ordered: node.list!.ordered,
        start: node.list!.start,
        tight: node.tight,
        children: node.children.map(item => convertItem(item, ctx)),
      };
    case 'table': {
      const width = node.header.length;
      const cells = (row: string[]) => {
        const out: MdInline[][] = [];
        parseCounter.cells += width;
        for (let index = 0; index < width; index++) {
          out.push(inlines(row[index] ?? '', false, ctx));
        }
        return out;
      };
      const rows: MdTableRow[] = node.lines.map(line => ({
        source: line,
        cells: cells(splitRow(line)),
      }));
      return {
        ...base,
        type: 'table',
        align: node.align,
        head: cells(node.header),
        rows,
      };
    }
    default:
      return null;
  }
}

/** A paragraph of `text`, which a task item gives without its checkbox. */
function paragraph(
  node: BlockNode,
  text: string,
  ctx: ConvertContext
): MdBlock | null {
  const pending = ctx.streaming && ctx.pending.has(node);
  if (pending && text.slice(text.lastIndexOf('\n') + 1).includes('|')) {
    // A line with a pipe may be a table's header, until the next line says
    // whether it is.
    const cut = text.lastIndexOf('\n');
    text = cut < 0 ? '' : text.slice(0, cut);
  }
  if (text.trim() === '') return null;
  const children = inlines(text, ctx.streaming && node === ctx.tailLeaf, ctx);
  // A new paragraph holding only markers a stream holds back, such as `[`
  // or a backtick, shows nothing yet, not an empty paragraph's margin.
  if (children.length === 0) return null;
  return {
    type: 'paragraph',
    source: ctx.source.slice(node.start, node.end),
    pending,
    children,
  };
}

function convertChildren(
  node: BlockNode,
  ctx: ConvertContext,
  firstText?: string
): MdBlock[] {
  const out: MdBlock[] = [];
  node.children.forEach((child, index) => {
    const block =
      index === 0 && firstText !== undefined
        ? paragraph(child, firstText, ctx)
        : convertBlock(child, ctx);
    if (block) out.push(block);
  });
  return out;
}

function convertItem(node: BlockNode, ctx: ConvertContext): MdListItem {
  let checked: boolean | null = null;
  let firstText: string | undefined;
  const first = node.children[0];
  if (first?.type === 'paragraph') {
    const task = TASK.exec(first.text);
    const rest = task ? first.text.slice(task[0].length) : '';
    if (task && rest.trim() !== '') {
      checked = task[1] !== ' ';
      firstText = rest.replace(/^[ \t\n]+/, '');
    }
  }
  return {
    type: 'listItem',
    source: ctx.source.slice(node.start, node.end),
    pending: ctx.streaming && ctx.pending.has(node),
    checked,
    children: convertChildren(node, ctx, firstText),
  };
}
