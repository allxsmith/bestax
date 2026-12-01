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

import { renderImport, renderPage, typeDef } from './gen-api-docs.mjs';
import { escapeProse } from './lib/api-page.mjs';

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

test('a type footnote gives an alias its definition and an interface its fields', () => {
  assert.equal(
    typeDef({
      name: 'ChartSize',
      kind: 'alias',
      definition: '`number` | `` `${number}%` ``',
      summary: 'A width or a height.',
    }),
    '- `ChartSize`: `number` | `` `${number}%` `` — A width or a height.'
  );
  assert.equal(
    typeDef({
      name: 'Series',
      kind: 'interface',
      summary: 'One series.',
      fields: [
        {
          name: 'name',
          type: '`string`',
          required: true,
          default: null,
          description: 'Its key.',
        },
        {
          name: 'axis',
          type: "`'left'` | `'right'`",
          required: false,
          default: "'left'",
          description: 'Which axis.',
        },
        // TSDoc that says it itself is not told twice.
        {
          name: 'id',
          type: '`string`',
          required: true,
          default: null,
          description: '**Required.** Unique.',
        },
        {
          name: 'format',
          type: '`string`',
          required: false,
          default: 'v => `${v}`',
          description: '',
        },
      ],
    }),
    [
      '- `Series`: One series. Its fields:',
      '  - `name`: `string` — **Required.** Its key.',
      "  - `axis`: `'left'` | `'right'` — Which axis. Default `'left'`.",
      '  - `id`: `string` — **Required.** Unique.',
      '  - `format`: `string` — Default `` v => `${v}` ``.',
    ].join('\n')
  );
  // A base outside the packages is named, and an interface with no summary
  // still says what it is.
  assert.equal(
    typeDef({
      name: 'Labels',
      kind: 'interface',
      summary: '',
      extends: ['`Required<Base>`'],
      fields: [
        {
          name: 'own',
          type: '`string`',
          required: false,
          default: null,
          description: '',
        },
      ],
    }),
    '- `Labels`: An object with these fields, beside those of `Required<Base>`:\n  - `own`: `string`'
  );
});

test('footnote prose is safe in MDX', () => {
  // MDX reads a brace as an expression and a bare tag as JSX.
  assert.equal(
    escapeProse('"{the name} pages", or `{ a }` in <Icon> and `<Tag>`'),
    '"\\{the name\\} pages", or `{ a }` in `<Icon>` and `<Tag>`'
  );
});

test("a chart page's footnotes name what its series take", async () => {
  const src = await readFile(repo('docs/docs/api/charts/barchart.md'), 'utf8');
  const types = src.split('**Types:**')[1] ?? '';
  assert.match(
    types,
    /^- `BarChartSeries`: One series of bars\. Its fields:$/m
  );
  assert.match(types, /^ {2}- `name`: `string` — \*\*Required\.\*\* /m);
  assert.match(types, /^- `ChartSize`: `number` \| `` `\$\{number\}%` `` — /m);
});
