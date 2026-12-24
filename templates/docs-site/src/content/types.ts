/**
 * The shape of a page of the docs. A page is data, so the search reads the
 * same words the reader does, and a site can load its pages from files or a
 * CMS instead. In any `text`, `code` between backticks is set as code, and
 * [words](/guides/jobs) link to a page.
 */
import type { CalloutKind, CodeSample } from '../blocks/doc-parts';

export type Piece =
  | { kind: 'text'; text: string }
  | { kind: 'list'; ordered?: boolean; items: string[] }
  | { kind: 'code'; title?: string; language: string; code: string }
  | { kind: 'tabs'; samples: CodeSample[]; numbers?: boolean }
  | { kind: 'callout'; tone: CalloutKind; text: string }
  | { kind: 'table'; label: string; columns: string[]; rows: string[][] }
  | {
      kind: 'fields';
      fields: {
        name: string;
        type: string;
        required?: boolean;
        text: string;
      }[];
    }
  | { kind: 'chart' };

export interface DocPart {
  id: string;
  title: string;
  /** 3 for a part of the one before it. */
  level?: 3;
  pieces: Piece[];
}

export interface Doc {
  /** Its address, `/guides/retries`. */
  to: string;
  /** Its name in the sidebar, where that's shorter than the title. */
  label?: string;
  title: string;
  /** Sets the title as code, for a function's page. */
  code?: boolean;
  summary: string;
  /** Tags beside the title, such as the version it came in. */
  tags?: string[];
  minutes?: number;
  updated?: string;
  /** Words the search finds it by that it doesn't say. */
  keywords?: string[];
  parts: DocPart[];
}
