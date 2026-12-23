/**
 * Guards on the skill component catalog generator.
 *
 * The catalog is what an agent scans before writing markup, so its failures
 * are quiet: a dropped component gets reinvented by hand, and output that is
 * not a prettier fixpoint turns the staleness gate into noise the first time
 * someone formats the repo. The completeness guard and the page walk are
 * tested with fixtures in api-catalog.test.mjs. This file holds the
 * rendering and the real output.
 */
import { test } from 'vitest';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

import {
  build,
  overviewSentence,
  packageLine,
  renderCatalog,
} from './gen-component-catalog.mjs';

const require = createRequire(import.meta.url);
const OUT = fileURLToPath(
  new URL(
    '../skills/bestax-custom-component/references/component-catalog.md',
    import.meta.url
  )
);

const page = (relPath, title, overview) => ({
  relPath,
  slug: relPath.replace(/\.md$/, ''),
  fm: { title },
  src: `---\ntitle: ${title}\n---\n\n## Overview\n\n${overview}\n`,
});

test('the one-liner is the first prose sentence under Overview', () => {
  const src = [
    '---',
    'title: Box',
    '---',
    '',
    '### Overview',
    '',
    "import Box from './box';",
    '<Badge />',
    '![Box](box.png)',
    '',
    'The `Box` component wraps content in a padded, bordered white panel. It is simple.',
  ].join('\r\n');
  assert.equal(
    overviewSentence(src),
    'The `Box` component wraps content in a padded, bordered white panel.'
  );
  assert.equal(overviewSentence('---\ntitle: X\n---\n\n## Usage\n'), '');
  assert.equal(overviewSentence('## Overview\n\n- only a list\n'), '');
});

test('the catalog lists titled pages by title, linking the served route', () => {
  const { markdown, total } = renderCatalog([
    {
      dir: 'grid',
      label: 'Grid',
      pages: [
        page(
          'grid/grid.md',
          'Grid',
          'The `Grid` lays out cells in a CSS grid.'
        ),
        page('grid/cell.md', 'Cell', ''),
      ],
    },
    { dir: 'empty', label: 'Empty', pages: [] },
  ]);
  assert.equal(total, 2);
  assert.match(
    markdown,
    /## Grid\n\n- \[Cell\]\(https:\/\/bestax\.io\/docs\/api\/grid\/cell\)\n- \[Grid\]\(https:\/\/bestax\.io\/docs\/api\/grid\) — The `Grid`/
  );
  assert.ok(!markdown.includes('## Empty'), 'an empty category is skipped');
  assert.match(markdown, /^2 documented components\./m);
  assert.match(markdown, /Regenerate with `pnpm gen:catalog`/);
  // A catalog of the library alone imports everything from it.
  assert.match(
    markdown,
    /Import everything from the package root\n\(`@allxsmith\/bestax-bulma`\)\./
  );
});

// A chart imports from `@allxsmith/bestax-charts`, and draws only with its
// peers installed, so its section says both (#2454).
const charts = {
  name: '@allxsmith/bestax-charts',
  install: [
    { name: '@allxsmith/bestax-charts' },
    { name: 'recharts', range: '^3.0.0' },
    {
      name: 'react-is',
      peerOf: 'recharts',
      follows: 'react',
      majors: [18, 19],
    },
  ],
  needs: [
    { name: '@allxsmith/bestax-bulma', range: '^5.83.0' },
    { name: 'react', range: '^18.0.0 || ^19.0.0' },
  ],
};

test('a package beside the library heads its section with its import and install', () => {
  const { markdown } = renderCatalog(
    [
      {
        dir: 'components',
        label: 'Components',
        pages: [page('components/card.md', 'Card', 'A card.')],
      },
      {
        dir: 'charts',
        label: 'Charts',
        pages: [page('charts/barchart.md', 'BarChart', 'Bars.')],
      },
    ],
    new Map([['charts', charts]])
  );
  assert.ok(
    markdown.includes(
      '## Charts\n\nFrom `@allxsmith/bestax-charts`, a package of its own: ' +
        'install it with `npm install @allxsmith/bestax-charts recharts react-is@19` ' +
        "(`react-is` at your `react`'s major, `react-is@18` with `react` 18), beside " +
        '`@allxsmith/bestax-bulma` ^5.83.0, and import from ' +
        '`@allxsmith/bestax-charts`.\n\n- [BarChart]'
    ),
    markdown
  );
  assert.match(markdown, /## Components\n\n- \[Card\]/);
  assert.match(
    markdown,
    /`@allxsmith\/bestax-bulma` and `@allxsmith\/bestax-charts`, so you/
  );
  assert.match(markdown, /unless its section names another package\./);
});

// The AI kit's peers are all ones an app using the library has, so its line
// names the package alone, and its section lists hooks beside Markdown (#2605).
const ai = {
  name: '@allxsmith/bestax-ai',
  install: [{ name: '@allxsmith/bestax-ai' }],
  needs: [
    { name: '@allxsmith/bestax-bulma', range: '^5.85.0' },
    { name: 'react', range: '^18.0.0 || ^19.0.0' },
  ],
};

test('a third package joins the intro in words, and heads its own section', () => {
  const { markdown, total } = renderCatalog(
    [
      {
        dir: 'components',
        label: 'Components',
        pages: [page('components/card.md', 'Card', 'A card.')],
      },
      {
        dir: 'charts',
        label: 'Charts',
        pages: [page('charts/barchart.md', 'BarChart', 'Bars.')],
      },
      {
        dir: 'ai',
        label: 'AI kit',
        pages: [
          page('ai/markdown.md', 'Markdown', 'Renders markdown.'),
          page('ai/usechat.md', 'useChat', 'Holds a chat.'),
        ],
      },
    ],
    new Map([
      ['charts', charts],
      ['ai', ai],
    ])
  );
  assert.equal(total, 4);
  assert.match(
    markdown,
    /`@allxsmith\/bestax-bulma`, `@allxsmith\/bestax-charts` and `@allxsmith\/bestax-ai`, so you/
  );
  assert.ok(
    markdown.includes(
      '## AI kit\n\nFrom `@allxsmith/bestax-ai`, a package of its own: ' +
        'install it with `npm install @allxsmith/bestax-ai`, beside ' +
        '`@allxsmith/bestax-bulma` ^5.85.0, and import from ' +
        '`@allxsmith/bestax-ai`.\n\n- [Markdown]'
    ),
    markdown
  );
  assert.match(
    markdown,
    /- \[useChat\]\(https:\/\/bestax\.io\/docs\/api\/ai\/usechat\) — Holds a chat\./
  );
});

test('the package line says only what the package has', () => {
  assert.equal(
    packageLine({ name: 'x', install: [{ name: 'x' }], needs: [] }),
    'From `x`, a package of its own: install it with `npm install x`, and ' +
      'import from `x`.'
  );
});

test('the real catalog covers every export and is a prettier fixpoint', async () => {
  const { text, total, missing } = await build();
  assert.deepEqual(missing, []);
  assert.ok(total >= 80, `only ${total} components`);
  // The charts and the AI kit are each listed under their own package
  // (#2454, #2605), the AI kit's overview aside (CATALOG_EXCLUDED_PAGES).
  assert.match(
    text,
    /^## Charts\n\nFrom `@allxsmith\/bestax-charts`, a package of its own: install it with `npm install @allxsmith\/bestax-charts recharts react-is@\d+`/m
  );
  assert.ok(text.includes('- [BarChart]'), 'the catalog lists no BarChart');
  assert.match(
    text,
    /^## AI kit\n\nFrom `@allxsmith\/bestax-ai`, a package of its own: install it with `npm install @allxsmith\/bestax-ai`, beside `@allxsmith\/bestax-bulma` \^\d+\.\d+\.\d+, and import from `@allxsmith\/bestax-ai`\.$/m
  );
  for (const name of ['Markdown', 'useChat', 'useConvos']) {
    assert.ok(text.includes(`- [${name}](`), `the catalog lists no ${name}`);
  }
  assert.ok(!text.includes('- [AI kit]'), 'the catalog lists the overview');
  // The forms package adds React Hook Form, its one peer an app using the
  // library doesn't have.
  assert.match(
    text,
    /^## Forms\n\nFrom `@allxsmith\/bestax-forms`, a package of its own: install it with `npm install @allxsmith\/bestax-forms react-hook-form`, beside `@allxsmith\/bestax-bulma` \^\d+\.\d+\.\d+, and import from `@allxsmith\/bestax-forms`\.$/m
  );
  for (const name of ['Form', 'FormField', 'FormSubmit', 'useForm']) {
    assert.ok(text.includes(`- [${name}](`), `the catalog lists no ${name}`);
  }
  assert.equal(
    (text.match(/^From `/gm) || []).length,
    3,
    'three package lines'
  );
  assert.equal(
    (text.match(/^- \[/gm) || []).length,
    total,
    'one row per component'
  );
  const prettier = require('prettier');
  const formatted = await prettier.format(text, {
    ...(await prettier.resolveConfig(OUT)),
    filepath: OUT,
  });
  assert.equal(formatted, text, 'formatting the catalog must not change it');
});
