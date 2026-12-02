/**
 * The tree the parser builds and Markdown renders. Nothing in it is HTML: raw
 * HTML in a reply is an `html` node holding the text as written, and every
 * address is a string the renderer checks before it becomes an attribute.
 */

/** A column's alignment in a table. */
export type MdAlign = 'left' | 'center' | 'right' | null;

export type MdInline =
  | { type: 'text'; value: string }
  | { type: 'softbreak' }
  | { type: 'hardbreak' }
  | { type: 'code'; value: string }
  /** Raw HTML, kept as the text it was written as. */
  | { type: 'html'; value: string }
  | { type: 'emphasis' | 'strong' | 'delete'; children: MdInline[] }
  | {
      type: 'link';
      /** The address as written, escapes and references read, not yet checked. */
      url: string;
      title: string | null;
      children: MdInline[];
    }
  | {
      type: 'image';
      url: string;
      title: string | null;
      /** The description as plain text, for `alt`. */
      alt: string;
      children: MdInline[];
    };

interface MdBlockBase {
  /**
   * The source the block was parsed from, its lines' container markers
   * included. Two finished blocks at the same place with the same source and
   * the same definitions render the same, which is what lets a stream keep a
   * finished block's elements.
   */
  source: string;
  /** Whether the block is still open at the end of a stream. */
  pending: boolean;
}

export type MdBlock =
  | (MdBlockBase & { type: 'paragraph'; children: MdInline[] })
  | (MdBlockBase & { type: 'heading'; level: number; children: MdInline[] })
  | (MdBlockBase & { type: 'thematicBreak' })
  | (MdBlockBase & {
      type: 'code';
      /** The info string's first word, the fence's language. */
      language: string;
      /** The whole info string, escapes and references read. */
      info: string;
      /** The code, each line followed by its line break. */
      value: string;
      /** Whether it's a fence still waiting for its closing line. */
      open: boolean;
      fenced: boolean;
    })
  | (MdBlockBase & { type: 'html'; value: string })
  | (MdBlockBase & { type: 'blockquote'; children: MdBlock[] })
  | (MdBlockBase & {
      type: 'list';
      ordered: boolean;
      start: number;
      tight: boolean;
      children: MdListItem[];
    })
  | (MdBlockBase & {
      type: 'table';
      align: MdAlign[];
      head: MdInline[][];
      rows: MdTableRow[];
    });

export interface MdListItem extends MdBlockBase {
  type: 'listItem';
  /** A task item's state, or `null` for an item that isn't one. */
  checked: boolean | null;
  children: MdBlock[];
}

export interface MdTableRow {
  /** The row's line, which tells a finished row from the one before it. */
  source: string;
  cells: MdInline[][];
}

/** A link reference definition: the address and title a label stands for. */
export interface MdDefinition {
  url: string;
  title: string | null;
}
