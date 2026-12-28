import type { Content } from '../data/sites.ts';

/** A color for each kind of content that stays its own on every chart. */
export const CONTENT_COLORS = {
  pages: 'link',
  assets: 'info',
  api: 'primary',
} as const satisfies Record<Content, string>;
