/**
 * Holds scripts/lib/api-catalog.mjs, the API page walk and completeness guard
 * that gen-component-catalog.mjs and gen-mcp-index.mjs share. The fixtures
 * build a small docs/docs/api tree, because the real one has no untitled page
 * and no unknown category, so the branches that matter would never run.
 */
import { test } from 'vitest';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { firstSentence } from './lib/api-page.mjs';
import {
  CATALOG_EXCLUDED_PAGES,
  CATEGORY_ORDER,
  MAX_PURPOSE,
  catalogCategories,
  categoryPackages,
  clipAtClause,
  clipAtWord,
  firstProseLine,
  mdFiles,
  missingApiPages,
  missingApiPagesMessage,
  missingPackagePages,
  orderCategories,
  parseExportedComponents,
  readApiPages,
} from './lib/api-catalog.mjs';
import { API_PACKAGES, LIBRARY } from './lib/api-packages.mjs';

const repo = rel => fileURLToPath(new URL(`../${rel}`, import.meta.url));

/** A docs/docs/api tree in a temp dir, from { 'cat/file.md': source }. */
function fixture(t, files) {
  const dir = mkdtempSync(join(tmpdir(), 'bestax-api-catalog-'));
  t.onTestFinished(() => rmSync(dir, { recursive: true, force: true }));
  for (const [rel, src] of Object.entries(files)) {
    mkdirSync(join(dir, rel, '..'), { recursive: true });
    writeFileSync(join(dir, rel), src);
  }
  return dir;
}

const page = title => `---\ntitle: ${title}\n---\n\n## Overview\n`;

test('an untitled page documents nothing, in the catalog or the guard', async t => {
  // The catalog generator used to count a page for the guard before checking
  // its title, so an untitled page passed the guard and was dropped from the
  // catalog. One list now feeds both.
  const dir = fixture(t, {
    'elements/button.md': page('Button'),
    'elements/box.md': '# Box, with no frontmatter\n',
    'helpers/config.md': page('ConfigProvider'),
  });
  const categories = await readApiPages(dir);
  const elements = categories.find(c => c.dir === 'elements');
  assert.deepEqual(
    elements.pages.map(p => p.relPath),
    ['elements/button.md']
  );
  const barrel = [
    "export * from './elements/Button';",
    "export * from './elements/Box';",
    // Keyed on the file name, so a page titled differently still counts.
    "export * from './helpers/Config';",
  ].join('\n');
  assert.deepEqual(missingApiPages(barrel, categories), ['elements/Box']);
});

test('the guard exempts hooks, Base variants and pages documented elsewhere', async t => {
  const dir = fixture(t, { 'form/input.md': page('Input') });
  const barrel = [
    "export * from './form/Input';",
    "export * from './form/InputBase';",
    "export { useThing } from './helpers/useThing';",
    "export { Thead, Tr } from './elements/Table';",
    "export type { InputProps } from './form/Input';",
    "export { Missing } from './layout/Missing';",
  ].join('\r\n');
  assert.deepEqual(missingApiPages(barrel, await readApiPages(dir)), [
    'layout/Missing',
  ]);
});

test('the barrel parser reads both export forms and takes the alias', () => {
  assert.deepEqual(
    parseExportedComponents(
      [
        "export * from './elements/Button';",
        "export { A, B as C } from './components/Mod';",
        "export * from './index';",
      ].join('\n')
    ),
    [
      { name: 'Button', cat: 'elements' },
      { name: 'A', cat: 'components' },
      { name: 'C', cat: 'components' },
    ]
  );
});

test('the guard message states the rule the guard applies', () => {
  const msg = missingApiPagesMessage(['form/Foo', 'layout/Bar'], 'the index');
  assert.match(msg, /2 exported component\(s\)/);
  assert.match(msg, /missing from the index:\n {2}form\/Foo\n {2}layout\/Bar/);
  // It matches on the file name, so the message must not say title.
  assert.match(msg, /file name is the export's name/);
  assert.match(msg, /frontmatter title:/);
  assert.match(msg, /UNDOCUMENTED_EXPORTS in scripts\/lib\/api-catalog\.mjs/);
});

test('known categories keep their order and an unknown one is appended', async t => {
  assert.deepEqual(orderCategories(['zeta', 'helpers', 'elements', 'beta']), [
    ['elements', 'Elements'],
    ['helpers', 'Helpers'],
    ['beta', 'Beta'],
    ['zeta', 'Zeta'],
  ]);
  const dir = fixture(t, {
    'zeta/z.md': page('Z'),
    'elements/nested/deep.md': page('Deep'),
    'elements/a.md': page('A'),
  });
  const categories = await readApiPages(dir);
  assert.deepEqual(
    categories.map(c => [c.dir, c.label]),
    [
      ['elements', 'Elements'],
      ['zeta', 'Zeta'],
    ]
  );
  assert.deepEqual(
    categories[0].pages.map(p => p.slug),
    ['elements/a', 'elements/nested/deep']
  );
});

test('mdFiles walks every depth, sorts by code point, and takes a pattern', async t => {
  const dir = fixture(t, {
    'b.md': '',
    'a/Z.md': '',
    'a/c.mdx': '',
    'a/notes.txt': '',
  });
  const rel = files => files.map(f => f.slice(dir.length + 1));
  assert.deepEqual(rel(await mdFiles(dir)), ['a/Z.md', 'b.md']);
  assert.deepEqual(rel(await mdFiles(dir, /\.mdx?$/)), [
    'a/Z.md',
    'a/c.mdx',
    'b.md',
  ]);
});

test('every exported component of every real package has a page', async () => {
  const categories = await readApiPages(repo('docs/docs/api'));
  assert.deepEqual(
    categories.slice(0, CATEGORY_ORDER.length).map(c => c.dir),
    CATEGORY_ORDER.map(([dir]) => dir)
  );
  assert.deepEqual(await missingPackagePages(categories), []);
  // Each package's barrel is read, the charts' included. A package with no
  // component yet, as the AI kit started, says so with a bare `export {}`.
  for (const { dir } of API_PACKAGES) {
    const barrel = await readFile(repo(`${dir}/src/index.ts`), 'utf8');
    const components = parseExportedComponents(barrel);
    if (/^export \{\};$/m.test(barrel)) assert.deepEqual(components, [], dir);
    else assert.ok(components.length, `${dir} exports nothing`);
  }
});

test('the guard reads every package barrel against the same pages', async t => {
  const dir = fixture(t, {
    'components/card.md': page('Card'),
    'charts/barchart.md': page('BarChart'),
    'ai/markdown.md': page('Markdown'),
    'ai/overview.md': page('AI kit'),
    'forms/form.md': page('Form'),
  });
  const barrels = {
    'bulma-ui': "export * from './components/Card';",
    'bestax-charts': [
      "export * from './charts/BarChart';",
      "export * from './charts/LineChart';",
    ].join('\n'),
    'bestax-ai': "export * from './ai/Markdown';",
    'bestax-forms': [
      "export * from './forms/Form';",
      "export * from './forms/FormField';",
    ].join('\n'),
  };
  const read = async pkg => barrels[pkg.dir];
  const categories = await readApiPages(dir);
  assert.deepEqual(await missingPackagePages(categories, read), [
    'charts/LineChart',
    'forms/FormField',
  ]);
  // The catalogs list the AI kit's pages too (#2605), its overview aside, so
  // its export has its page either way.
  assert.deepEqual(
    await missingPackagePages(catalogCategories(categories), read),
    ['charts/LineChart', 'forms/FormField']
  );
});

test("the catalogs list every category, less the AI kit's overview", async t => {
  assert.deepEqual([...CATALOG_EXCLUDED_PAGES], ['ai/overview.md']);
  const dir = fixture(t, {
    'components/card.md': page('Card'),
    'charts/barchart.md': page('BarChart'),
    'ai/overview.md': page('AI kit'),
    'ai/markdown.md': page('Markdown'),
    'ai/usechat.md': page('useChat'),
  });
  const categories = await readApiPages(dir);
  // The charts sit right after the components, and the AI kit after them, as
  // in the API sidebar.
  assert.deepEqual(
    categories.map(c => [c.dir, c.label]),
    [
      ['components', 'Components'],
      ['charts', 'Charts'],
      ['ai', 'AI kit'],
    ]
  );
  const listed = catalogCategories(categories);
  assert.deepEqual(
    listed.map(c => [c.dir, c.pages.map(p => p.relPath)]),
    [
      ['components', ['components/card.md']],
      ['charts', ['charts/barchart.md']],
      ['ai', ['ai/markdown.md', 'ai/usechat.md']],
    ]
  );
  // The walk itself keeps the overview, for the guard, and the catalogs'
  // copy leaves the walk's own lists as they were.
  assert.equal(categories.at(-1).pages.length, 3);
});

test('a category left with no page but its overview is not listed', async t => {
  const dir = fixture(t, {
    'components/card.md': page('Card'),
    'ai/overview.md': page('AI kit'),
  });
  const categories = await readApiPages(dir);
  assert.deepEqual(
    categories.map(c => c.dir),
    ['components', 'ai']
  );
  assert.deepEqual(
    catalogCategories(categories).map(c => c.dir),
    ['components']
  );
});

test("a category's package is the one whose barrel exports from it", async () => {
  const packages = await categoryPackages();
  const dirOf = cat => packages.get(cat)?.dir;
  assert.equal(dirOf('charts'), 'bestax-charts');
  assert.equal(dirOf('ai'), 'bestax-ai');
  // `forms`, the package's folder, beside `form`, the library's controls.
  assert.equal(dirOf('forms'), 'bestax-forms');
  for (const cat of ['elements', 'components', 'form', 'helpers']) {
    assert.equal(packages.get(cat), LIBRARY, cat);
  }
  // A category no barrel exports from has no entry; a caller takes it as the
  // library's.
  assert.equal(packages.has('nowhere'), false);
});

test('a category two barrels export from stops the build', async () => {
  const barrels = {
    'bulma-ui': [
      "export * from './components/Card';",
      "export * from './components/Box';",
    ].join('\n'),
    'bestax-charts': "export * from './components/BarChart';",
    'bestax-ai': 'export {};',
    'bestax-forms': 'export {};',
  };
  await assert.rejects(
    categoryPackages(async pkg => barrels[pkg.dir]),
    /bulma-ui\/src\/index\.ts and bestax-charts\/src\/index\.ts both export from \.\/components\//
  );
  // One barrel exporting twice from a category is no clash.
  barrels['bestax-charts'] = "export * from './charts/BarChart';";
  const packages = await categoryPackages(async pkg => barrels[pkg.dir]);
  assert.equal(packages.get('components'), LIBRARY);
});

test('the purpose line skips everything that is not a description', () => {
  const body = [
    '',
    ':::tip',
    '<Tabs>',
    "import X from './x';",
    '### Sub',
    '![shot](a.png)',
    '- item',
    '* item',
    '| a | b |',
    '> quote',
    '   The `Box` component wraps content.   ',
    'Second line.',
  ].join('\r\n');
  assert.equal(firstProseLine(body), 'The `Box` component wraps content.');
  assert.equal(firstProseLine(':::note\n- only a list\n'), '');
});

test('firstSentence keeps only a sentence long enough to stand alone', () => {
  const s = 'The `Box` wraps content in a padded panel with a border. More.';
  assert.equal(
    firstSentence(s),
    'The `Box` wraps content in a padded panel with a border.'
  );
  // A period too early to end a real sentence, an abbreviation included,
  // keeps the whole line.
  assert.equal(
    firstSentence('Use e.g. a card. Then more.'),
    'Use e.g. a card. Then more.'
  );
  // A line ending in its only period comes back whole either way.
  const one = 'A single sentence that runs past the forty character mark.';
  assert.equal(firstSentence(one), one);
});

test('the two catalog clips keep short text and cut long text their own way', () => {
  const short = 'A short purpose.';
  assert.equal(clipAtClause(short), short);
  assert.equal(clipAtWord(short), short);

  const words = 'word '.repeat(60).trim();
  for (const clip of [clipAtClause, clipAtWord]) {
    const out = clip(words);
    assert.ok(out.length <= MAX_PURPOSE + 1, out);
    assert.ok(out.endsWith('word…'), out);
  }

  // The skill catalog prefers the last clause boundary and drops the comma.
  const clauses = `${'a'.repeat(60)}, ${'b'.repeat(60)}, ${'c '.repeat(40)}`;
  assert.equal(clipAtClause(clauses), `${'a'.repeat(60)}, ${'b'.repeat(60)}…`);
  // The MCP catalog cuts at the last word inside the budget instead.
  assert.ok(clipAtWord(clauses).endsWith('c c…'));

  // A cut inside a code span drops the span rather than leave it open.
  const code = `${'x'.repeat(30)} uses ${'y '.repeat(55)}\`zz, zz zz zz zz\` end`;
  assert.equal(
    clipAtClause(code),
    `${'x'.repeat(30)} uses ${'y '.repeat(54)}y…`
  );

  // No boundary at all: a hard cut at the budget.
  const solid = 'z'.repeat(200);
  assert.equal(clipAtClause(solid), `${'z'.repeat(MAX_PURPOSE)}…`);
  assert.equal(clipAtWord(solid), `${'z'.repeat(MAX_PURPOSE - 40)}…`);
});
