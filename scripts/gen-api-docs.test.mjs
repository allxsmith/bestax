/**
 * Holds the API docs generator's import line to the package each component
 * comes from. `check:conformance --only=docs-generated` holds every page's
 * regions to the source; this pins the one region that names a package,
 * since a page with the wrong one regenerates to itself just the same.
 */
import { test } from 'vitest';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { renderImport, renderPage } from './gen-api-docs.mjs';

const repo = rel => fileURLToPath(new URL(`../${rel}`, import.meta.url));

test('the import line names the package the component comes from', () => {
  assert.match(
    renderImport({ name: 'BarChart', package: '@allxsmith/bestax-charts' }),
    /^import \{ BarChart \} from '@allxsmith\/bestax-charts';$/m
  );
  // A page's companions come from its own package.
  assert.match(
    renderImport({ name: 'Avatars', package: '@allxsmith/bestax-bulma' }),
    /^import \{ Avatars, Avatar \} from '@allxsmith\/bestax-bulma';$/m
  );
});

test('a chart page imports from the charts package and lists no variables', async () => {
  const file = repo('docs/docs/api/charts/barchart.md');
  const src = await readFile(file, 'utf8');
  const { src: out, skipped } = await renderPage(file, src);
  assert.equal(skipped, undefined);
  assert.equal(out, src, 'the committed page is stale: run `pnpm gen`');
  assert.match(
    out,
    /^import \{ BarChart \} from '@allxsmith\/bestax-charts';$/m
  );
  assert.match(out, /^description: The `BarChart` component /m);
  // The charts ship no stylesheet, so the page gets no variables section.
  assert.ok(!out.includes('## CSS & Sass Variables'));
});

test('a library page still imports from the library', async () => {
  const file = repo('docs/docs/api/components/avatar.md');
  const { src: out } = await renderPage(file, await readFile(file, 'utf8'));
  assert.match(out, /^import \{ Avatar \} from '@allxsmith\/bestax-bulma';$/m);
});
