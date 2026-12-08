/**
 * The folders whose Sass partials style a component, and the partials in
 * them: bestax-bulma's extras, one folder per kind, and the AI kit's, which
 * ships a stylesheet of its own built from `bestax-ai/src/scss`.
 *
 * Every tool that reads a component's partial walks this list: the API pages'
 * CSS & Sass Variables, through `gen-api-sources.mjs`, whose map the MCP index
 * reads too, and `check:conformance`'s Sass rules and its theming skill
 * inventory. A folder listed here reaches all of them, so a package's
 * partials can't be held to one tool and missed by another (#2614).
 *
 * Each folder's `_index.scss` registers its partials and isn't one.
 * bestax-bulma's `helpers/` holds utility classes rather than a component's
 * styles, and `versions/` the build entry points, so neither is listed.
 */
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { byCodePoint } from './skills.mjs';

const REPO = join(import.meta.dirname, '..', '..');

/** The folders, from the repo's root, with `/` between their parts. */
export const PARTIAL_FOLDERS = [
  'bulma-ui/src/scss/components',
  'bulma-ui/src/scss/elements',
  'bulma-ui/src/scss/form',
  'bulma-ui/src/scss/layout',
  'bestax-ai/src/scss/ai',
];

/**
 * Every partial in `folders`, sorted by path, each as its folder, its file
 * name, its path from the repo's root with `/` between the parts (`rel`, as
 * `bestax-ai/src/scss/ai/_chatmessage.scss`), and its absolute path (`full`).
 * A folder that isn't there throws, since a reader that finds no partials
 * passes.
 *
 * @param {{ root?: string, folders?: string[] }} [options] `root` is the
 *   repo's, unless a test reads a fixture tree.
 * @returns {{ folder: string, file: string, rel: string, full: string }[]}
 */
export function componentPartials({
  root = REPO,
  folders = PARTIAL_FOLDERS,
} = {}) {
  const out = [];
  for (const folder of folders) {
    const dir = join(root, ...folder.split('/'));
    if (!existsSync(dir)) {
      throw new Error(
        `${folder} is not there, so no partial in it is read. Restore the ` +
          'folder, or update PARTIAL_FOLDERS in scripts/lib/scss-partials.mjs ' +
          'to where its partials went.'
      );
    }
    for (const file of readdirSync(dir)) {
      if (file.endsWith('.scss') && file !== '_index.scss') {
        out.push({
          folder,
          file,
          rel: `${folder}/${file}`,
          full: join(dir, file),
        });
      }
    }
  }
  return out.sort((a, b) => byCodePoint(a.rel, b.rel));
}
