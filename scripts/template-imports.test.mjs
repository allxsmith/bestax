/**
 * What a template uses, read from its imports (#2706): the parser's reading
 * of each import form, the rule that takes a name to the API page that
 * documents it, the Uses facet's rules, and templateUsage over a fixture
 * repository read through the reader. Most tests drive the functions with a
 * small index of their own; the last ones hold the rules to the real MCP
 * index and taxonomy, so a change in either that would move a part off its
 * component, or leave a Uses value matching nothing, shows up here.
 */
import assert from 'node:assert/strict';
import { readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, it } from 'vitest';
import {
  CUSTOM_CATEGORIES,
  RULE_KEYS,
  componentIndex,
  controlLabel,
  customOf,
  fileImports,
  readComponentIndex,
  ruleCount,
  scanSources,
  sourcesOf,
  withoutParts,
  templateUsage,
  usageOf,
  usesRuleProblems,
  usesRules,
} from './lib/template-imports.mjs';
import {
  PORT_MANIFEST,
  fixtureRepo,
  stage,
  writeFile,
  writeManifest,
  writePart,
} from './lib/template-fixture.mjs';
import { TAXONOMY } from './lib/templates.mjs';

const REPO = join(import.meta.dirname, '..');
const LIB = '@allxsmith/bestax-bulma';
const CHARTS = '@allxsmith/bestax-charts';

/** A page of the cut-down index below. */
const page = (name, category, kind = 'component', pkg = LIB) => ({
  name,
  kind,
  package: pkg,
  category,
  slug: `${category}/${name.toLowerCase()}`,
});

/** An index shaped like the MCP index's catalog.json, cut down. */
const CATALOG = {
  components: [
    page('Card', 'components'),
    page('Input', 'form'),
    page('Modal', 'components'),
    page('Numberinput', 'form'),
    page('Toast', 'components'),
    page('useClipboard', 'helpers', 'helper'),
    page('BarChart', 'charts', 'component', CHARTS),
  ],
  documentedWith: {
    CardHeader: { component: 'Card', path: 'Card.Header' },
    InputBase: { component: 'Input', path: 'InputBase' },
    toast: { component: 'Toast' },
    Gone: { component: 'NoSuchPage' },
  },
};

const index = componentIndex(CATALOG);

/** A usage entry for `name`, as usageOf lists one from the index above. */
const entry = (name, category, pkg = LIB) => ({
  name,
  package: pkg,
  slug: `${category}/${name.toLowerCase()}`,
});

const roots = [];
afterEach(() => {
  for (const root of roots.splice(0)) {
    rmSync(root, { recursive: true, force: true });
  }
});

/** The names fileImports reads from `source`, by specifier, as arrays. */
function namesIn(source, path = 'src/App.tsx') {
  const { imports } = fileImports(path, source);
  return Object.fromEntries(
    [...imports].map(([specifier, names]) => [specifier, [...names].sort()])
  );
}

describe('fileImports', () => {
  it('reads named imports by their exported name, not the local alias', () => {
    assert.deepEqual(namesIn(`import { Card as C, Input } from '${LIB}';`), {
      [LIB]: ['Card', 'Input'],
    });
  });

  it('leaves out type-only imports, whole or by name', () => {
    assert.deepEqual(
      namesIn(
        [
          `import type { CardProps } from '${LIB}';`,
          `import { type InputProps, Modal } from '${LIB}';`,
        ].join('\n')
      ),
      { [LIB]: ['Modal'] }
    );
  });

  it('counts a side-effect or default import as the package with no names', () => {
    assert.deepEqual(
      namesIn(
        [`import '${LIB}/bestax.css';`, "import React from 'react';"].join('\n')
      ),
      { [`${LIB}/bestax.css`]: [], react: [] }
    );
  });

  it('reads the names taken off a namespace import, in code and in JSX', () => {
    assert.deepEqual(
      namesIn(
        [
          `import * as B from '${LIB}';`,
          'const open = B.toast;',
          'export const A = () => <B.Card><B.Card.Header /></B.Card>;',
          'const other = { B: 1 }.B;',
        ].join('\n')
      ),
      { [LIB]: ['Card', 'toast'] }
    );
  });

  it('reads each other way of taking a name off a namespace', () => {
    assert.deepEqual(
      namesIn(
        [
          `import * as B from '${LIB}';`,
          "const card = B['Card'];",
          'const { Hero, Modal: M, ...rest } = B;',
          "const { Title } = { Title: 'not the namespace' };",
          'const loose = B[key];',
        ].join('\n')
      ),
      { [LIB]: ['Card', 'Hero', 'Modal'] }
    );
  });

  it('names no default, imported or re-exported', () => {
    assert.deepEqual(
      namesIn(
        [
          `import { default as B, Card } from '${LIB}';`,
          `export { default } from '${CHARTS}';`,
        ].join('\n')
      ),
      { [LIB]: ['Card'], [CHARTS]: [] }
    );
  });

  it('reads named re-exports and leaves out type-only ones', () => {
    assert.deepEqual(
      namesIn(
        [
          `export { Card, type CardProps } from '${LIB}';`,
          `export type { InputProps } from '${LIB}/types';`,
          `export * from '${CHARTS}';`,
        ].join('\n')
      ),
      { [LIB]: ['Card'], [CHARTS]: [] }
    );
  });

  it('counts a dynamic import as its package, and leaves a computed one out', () => {
    assert.deepEqual(
      namesIn(
        [
          `const lazy = () => import('${CHARTS}');`,
          'const other = name => import(name);',
        ].join('\n')
      ),
      { [CHARTS]: [] }
    );
  });

  it('lists the literal src of each iframe, however it is written', () => {
    const { embeds } = fileImports(
      'src/Map.tsx',
      [
        "const MAP = 'https://maps.example/const';",
        "const TWICE = 'https://maps.example/one';",
        "function other() { const TWICE = 'https://maps.example/two'; }",
        'let url = MAP;',
        "let LET = 'https://maps.example/let';",
        'export const A = () => (',
        '  <>',
        '    <iframe title="a" src="https://www.google.com/maps/embed?a" />',
        '    <iframe title="b" src={\'https://maps.example/b\'}></iframe>',
        '    <iframe title="c" src={`https://maps.example/c`} />',
        '    <iframe title="d" src={url} />',
        '    <iframe title="f" src={MAP} />',
        '    <iframe title="h" src={TWICE} />',
        '    <iframe title="g" src={LET} />',
        '    <iframe title="e" />',
        '    <img src="https://maps.example/not-a-frame" alt="" />',
        '  </>',
        ');',
      ].join('\n')
    );
    assert.deepEqual(embeds, [
      'https://www.google.com/maps/embed?a',
      'https://maps.example/b',
      'https://maps.example/c',
      'https://maps.example/const',
    ]);
  });

  it('parses plain JavaScript, ESM and TypeScript files', () => {
    for (const path of ['a.js', 'a.mjs', 'a.cjs', 'a.ts', 'a.mts', 'a.jsx']) {
      assert.deepEqual(
        namesIn(`import { Card } from '${LIB}';`, path),
        { [LIB]: ['Card'] },
        path
      );
    }
  });
});

describe('scanSources', () => {
  it('groups names by package, subpaths with their package', () => {
    const scan = scanSources([
      ['src/App.tsx', `import { Card } from '${LIB}';`],
      ['src/main.tsx', `import '${LIB}/bestax.css';\nimport './index.css';`],
      ['src/util.ts', `import { validColors } from '${LIB}/constants';`],
      ['src/node.ts', "import { join } from 'node:path';\nimport 'fs';"],
      ['vite.config.ts', "import { defineConfig } from 'vite';"],
      ['README.md', `import { Modal } from '${LIB}';`],
      ['src/types.d.ts', `import { Toast } from '${LIB}';`],
      ['src/env.d.mts', `import { Toast } from '${LIB}';`],
    ]);
    assert.deepEqual(
      Object.fromEntries(
        [...scan.imports].map(([pkg, names]) => [pkg, [...names].sort()])
      ),
      { [LIB]: ['Card', 'validColors'], vite: ['defineConfig'] }
    );
  });

  it('lists each embed once, sorted', () => {
    const frame = src => `export const A = () => <iframe src="${src}" />;`;
    const scan = scanSources([
      ['src/b.tsx', frame('https://b.example/')],
      ['src/a.tsx', frame('https://b.example/')],
      ['src/c.tsx', frame('https://a.example/')],
    ]);
    assert.deepEqual(scan.embeds, ['https://a.example/', 'https://b.example/']);
  });
});

describe('componentIndex', () => {
  it('takes a name to its own page or the one that documents it', () => {
    assert.equal(index.lookup(LIB, 'Card').name, 'Card');
    assert.equal(index.lookup(LIB, 'CardHeader').name, 'Card');
    assert.equal(index.lookup(LIB, 'InputBase').name, 'Input');
    assert.equal(index.lookup(LIB, 'toast').name, 'Toast');
    assert.equal(index.lookup(LIB, 'useClipboard').kind, 'helper');
  });

  it('matches a component in any letter case, and nothing else', () => {
    assert.equal(index.lookup(LIB, 'NumberInput').name, 'Numberinput');
    assert.equal(index.lookup(LIB, 'Useclipboard'), null);
    assert.equal(index.lookup(LIB, 'Nothing'), null);
  });

  it('finds a page only in the package that documents it', () => {
    assert.equal(index.lookup(CHARTS, 'Card'), null);
    assert.equal(index.lookup(CHARTS, 'barchart').name, 'BarChart');
    assert.equal(index.lookup(LIB, 'BarChart'), null);
  });

  it('leaves out a documentedWith entry whose page is not in the index', () => {
    assert.equal(index.lookup(LIB, 'Gone'), null);
  });
});

describe('usesRules', () => {
  it("reads each Uses value's rule, in the taxonomy's order", () => {
    const taxonomy = {
      facets: [
        { id: 'style', values: [{ id: 'bold', from: { packages: ['x'] } }] },
        {
          id: 'uses',
          values: [{ id: 'b', from: { packages: ['b'] } }, { id: 'a' }],
        },
      ],
    };
    assert.deepEqual(Object.entries(usesRules(taxonomy)), [
      ['b', { packages: ['b'] }],
      ['a', undefined],
    ]);
  });

  it('gives no rules for a taxonomy with no Uses facet, or none at all', () => {
    assert.deepEqual(usesRules({ facets: [] }), {});
    assert.deepEqual(usesRules(null), {});
  });
});

describe('usageOf', () => {
  const usage = (files, rules = {}) =>
    usageOf(scanSources(files), index, rules);

  it('splits what a template takes into components and helpers', () => {
    const result = usage(
      [
        [
          'src/App.tsx',
          [
            `import { Card, CardHeader, toast, useClipboard } from '${LIB}';`,
            `import { NumberInput, useInsideField } from '${LIB}';`,
            `import { BarChart } from '${CHARTS}';`,
            "import { useState } from 'react';",
          ].join('\n'),
        ],
      ],
      {
        forms: { categories: ['form'] },
        charts: { packages: [CHARTS] },
      }
    );
    assert.deepEqual(result, {
      packages: [LIB, CHARTS, 'react'],
      components: [
        entry('BarChart', 'charts', CHARTS),
        entry('Card', 'components'),
        entry('Numberinput', 'form'),
        entry('Toast', 'components'),
      ],
      helpers: [
        entry('useClipboard', 'helpers'),
        { name: 'useInsideField', package: LIB, slug: null },
      ],
      uses: ['forms', 'charts'],
    });
  });

  it('gives each Uses value its template by package, component, category or embed', () => {
    const rules = {
      byPackage: { packages: ['leaflet'] },
      byComponent: { components: ['Modal'] },
      byCategory: { categories: ['form'] },
      byEmbed: { embeds: ['google.com/maps'] },
      empty: {},
      none: undefined,
    };
    const frame = src => `export const A = () => <iframe src="${src}" />;`;
    const cases = [
      ["import 'leaflet';", ['byPackage']],
      [`import { Modal } from '${LIB}';`, ['byComponent']],
      [`import { InputBase } from '${LIB}';`, ['byCategory']],
      [frame('https://www.google.com/maps/embed?pb=1'), ['byEmbed']],
      [frame('https://google.com.example/maps'), []],
      [`import { useClipboard } from '${LIB}';`, []],
    ];
    for (const [source, uses] of cases) {
      assert.deepEqual(usage([['src/App.tsx', source]], rules).uses, uses);
    }
  });

  it('reads a rule written in the wrong shape as naming nothing', () => {
    const source = [
      `import { Card } from '${LIB}';`,
      'export const A = () => <iframe src="https://www.google.com/maps/x" />;',
    ].join('\n');
    assert.deepEqual(
      usage([['src/App.tsx', source]], {
        components: { components: 'Card' },
        categories: { categories: 'xcomponentsx' },
        embeds: { embeds: 'google.com/maps' },
        packages: { packages: LIB },
      }).uses,
      []
    );
  });

  it('matches a category by any page in it, a hook included', () => {
    assert.deepEqual(
      usage([['src/App.tsx', `import { useClipboard } from '${LIB}';`]], {
        helpers: { categories: ['helpers'] },
      }).uses,
      ['helpers']
    );
  });

  it('looks names up only in the packages the index documents', () => {
    assert.deepEqual(
      usage([['src/App.tsx', "import { Card } from 'other-ui';"]]),
      { packages: ['other-ui'], components: [], helpers: [], uses: [] }
    );
  });
});

describe('usesRuleProblems', () => {
  const at = id => `the Uses value "${id}" in ${TAXONOMY}`;

  it('passes rules that can match', () => {
    assert.deepEqual(
      usesRuleProblems(
        {
          ok: { components: ['Card'], categories: ['form'] },
          pkg: { packages: [CHARTS], embeds: ['google.com/maps'] },
        },
        index
      ),
      []
    );
  });

  it('names a value with no rule, or one that names nothing', () => {
    assert.deepEqual(
      usesRuleProblems({ none: undefined, empty: { packages: [] } }, index),
      [
        `${at('none')} has no \`from\`, so no template ever gets it; give ` +
          `it the rule its value comes from (${RULE_KEYS.join(', ')})`,
        `${at('empty')} has a \`from\` that names nothing, so no template ` +
          `ever gets it; name what gives it (${RULE_KEYS.join(', ')})`,
      ]
    );
  });

  it('names a key no rule reads, and one that is not a list of names', () => {
    assert.deepEqual(
      usesRuleProblems(
        {
          odd: { packages: [CHARTS], imports: ['x'], embeds: 'google.com' },
          blank: { packages: [''] },
        },
        index
      ),
      [
        `${at('odd')} has \`from.imports\`, which no rule reads; use ` +
          RULE_KEYS.join(', '),
        `${at('odd')}: \`from.embeds\` must be a list of names`,
        `${at('blank')} has a \`from\` that names nothing, so no template ` +
          `ever gets it; name what gives it (${RULE_KEYS.join(', ')})`,
        `${at('blank')}: \`from.packages\` must be a list of names`,
      ]
    );
  });

  it('names a package no import names, or a bestax package the index lacks', () => {
    assert.deepEqual(
      usesRuleProblems(
        {
          sub: { packages: [`${LIB}/constants`, 'leaflet'] },
          typo: { packages: ['@allxsmith/bestax-chart'] },
        },
        index
      ),
      [
        `${at('sub')} names the package ${LIB}/constants, which no import ` +
          'names that way; give the name npm installs it under',
        `${at('typo')} names the package @allxsmith/bestax-chart, which is ` +
          `no bestax package the MCP index documents (${LIB}, ${CHARTS})`,
      ]
    );
  });

  it('names an embed that is no host', () => {
    const fix =
      'which is no host; write a host and an optional path, as ' +
      'ALLOWED_HOSTS in scripts/lib/template-images.mjs does ' +
      '(`google.com/maps`)';
    assert.deepEqual(
      usesRuleProblems(
        {
          map: {
            embeds: [
              'google.com/maps',
              'maps.example',
              'https://google.com/maps',
              'localhost',
              'google.com/maps?embed',
            ],
          },
        },
        index
      ),
      [
        `${at('map')} has the embed https://google.com/maps, ${fix}`,
        `${at('map')} has the embed localhost, ${fix}`,
        `${at('map')} has the embed google.com/maps?embed, ${fix}`,
      ]
    );
  });

  it('names a component or a category no API page has', () => {
    assert.deepEqual(
      usesRuleProblems(
        {
          helper: { components: ['useClipboard'] },
          typo: { components: ['Crad'], categories: ['forms'] },
        },
        index
      ),
      [
        `${at('helper')} names the component useClipboard, which no API ` +
          'page documents; name the component as its page is titled',
        `${at('typo')} names the component Crad, which no API page ` +
          'documents; name the component as its page is titled',
        `${at('typo')} names the category forms, which holds no API ` +
          'page; name a folder under docs/docs/api/',
      ]
    );
  });
});

describe('controls', () => {
  const controls = source => fileImports('src/App.tsx', source).controls;

  it('finds each form control written as HTML, once each time', () => {
    assert.deepEqual(
      controls(
        [
          'export const A = () => (',
          '  <form>',
          '    <input name="q" />',
          '    <input type="hidden" name="token" />',
          '    <input type={kind} />',
          '    <select><option>a</option></select>',
          '    <textarea />',
          '    <button type="submit">Go</button>',
          '    <button>Again</button>',
          '  </form>',
          ');',
        ].join('\n')
      ),
      ['input', 'input', 'select', 'textarea', 'button', 'button']
    );
  });

  it('counts an <a> only when it is made a button', () => {
    assert.deepEqual(
      controls(
        [
          "import { Button } from '@allxsmith/bestax-bulma';",
          'export const A = () => (',
          '  <>',
          '    <a href="/">Home</a>',
          '    <a className="button is-primary">One</a>',
          '    <a className={`button ${size}`}>Two</a>',
          "    <a className={classNames('button', size)}>Three</a>",
          '    <a role="button" tabIndex={0}>Four</a>',
          '    <a className="buttons">Not one</a>',
          '    <Button>A component</Button>',
          '    <B.button>Not HTML</B.button>',
          '  </>',
          ');',
        ].join('\n')
      ),
      ['a', 'a', 'a', 'a']
    );
  });

  it('names each control for a reader', () => {
    assert.equal(controlLabel('button'), '<button>');
    assert.equal(controlLabel('a'), '<a> as a button');
  });
});

describe('ruleCount', () => {
  it('counts the rules with a selector, nested or inside an at-rule', () => {
    const css = [
      '/* .not { a: rule } */',
      ':root { --bulma-radius: 4px; }',
      '.a, .b { color: var(--bulma-text); }',
      '.c { content: "{ not one }"; & .d { color: red; } }',
      '@media (min-width: 40em) { .e { margin: 0; } .f { padding: 0; } }',
      '@supports (display: grid) { @media print { .g { display: grid; } } }',
      '@font-face { font-family: x; src: url("x.woff2"); }',
      '@keyframes spin { from { rotate: 0; } to { rotate: 1turn; } }',
      '@-webkit-keyframes spin { 50% { opacity: 0; } }',
      "@import 'other.css';",
      ".h { background: url('a{b}.png'); }",
      '',
    ].join('\n');
    assert.equal(ruleCount(css), 8);
    assert.equal(ruleCount(''), 0);
  });

  it('reads Sass and Less: line comments and interpolations are no rules', () => {
    const scss = [
      '// see { braces } here',
      '.#{iv.$class-prefix}hero { color: #{cv.getVar("text")}; }',
      '.a { background: url(//cdn.example/a.png); // a note { }',
      '  .b { margin: 0; } }',
      '.c { content: "// not a comment {"; }',
      '',
    ].join('\n');
    assert.equal(ruleCount(scss, 'src/hero.scss'), 4);
    assert.equal(ruleCount('.@{name}-x { color: red; }', 'src/a.less'), 1);
    // In CSS, `#{` is no interpolation and `//` no comment.
    assert.equal(ruleCount('.a { b: c; }', 'src/a.css'), 1);
  });
});

describe('customOf', () => {
  const file = (path, text = '') => ({ path, content: Buffer.from(text) });

  it("lists the parts, and the template's own composites, styles and controls", () => {
    const files = [
      file('index.html'),
      file('src/App.tsx'),
      file('src/blocks/hero/index.tsx'),
      file('src/blocks/hero/hero.css', '.hero-x { margin: 0; }'),
      file('src/blocks/pricing/index.tsx'),
      file('src/scenes/scene-kit/index.ts'),
      file('src/scenes/key-shield/index.tsx'),
      file('src/composites/PriceTable.tsx'),
      file('src/composites/Stars.tsx'),
      file('src/index.css', '.a { color: red; } .b { color: blue; }'),
      file('src/print.css', '.c { display: none; }'),
    ];
    const own = new Set([
      'index.html',
      'src/App.tsx',
      'src/composites/PriceTable.tsx',
      'src/composites/Stars.tsx',
      'src/index.css',
      'src/print.css',
    ]);
    const controls = new Map([
      ['src/App.tsx', ['button', 'input', 'button']],
      ['src/composites/Stars.tsx', ['button', 'a']],
      ['src/blocks/hero/Hero.tsx', ['textarea']],
    ]);
    assert.deepEqual(customOf(files, own, controls), {
      blocks: ['hero', 'pricing'],
      scenes: ['key-shield', 'scene-kit'],
      composites: ['src/composites/PriceTable.tsx', 'src/composites/Stars.tsx'],
      styles: [
        { path: 'src/index.css', rules: 2 },
        { path: 'src/print.css', rules: 1 },
      ],
      controls: [
        {
          element: 'button',
          count: 3,
          files: ['src/App.tsx', 'src/composites/Stars.tsx'],
        },
        { element: 'input', count: 1, files: ['src/App.tsx'] },
        { element: 'a', count: 1, files: ['src/composites/Stars.tsx'] },
      ],
    });
  });

  it('leaves out the parts marked internal, and keeps the rest', () => {
    const files = [
      file('src/scenes/scene-kit/index.ts'),
      file('src/scenes/key-shield/index.tsx'),
      file('src/blocks/scene-kit/index.tsx'),
    ];
    const custom = customOf(
      files,
      new Set(),
      new Map(),
      new Set(['scene:scene-kit'])
    );
    assert.deepEqual(custom.scenes, ['key-shield']);
    // An id names its kind, so a block of the same name is no scene.
    assert.deepEqual(custom.blocks, ['scene-kit']);
  });

  it('lists its categories in one order, each a key customOf gives', () => {
    const custom = customOf([], new Set(), new Map());
    assert.deepEqual(
      CUSTOM_CATEGORIES.map(({ key }) => key),
      Object.keys(custom)
    );
  });
});

describe('templateUsage', () => {
  it('reads the standalone project, as the reader gives it', async () => {
    const root = fixtureRepo();
    roots.push(root);
    writeManifest(root, 'login', PORT_MANIFEST);
    writeFile(
      root,
      'templates/login/src/App.tsx',
      `import { Card, Input } from '${LIB}';`
    );
    writeFile(
      root,
      'templates/login/src/Map.tsx',
      'export const M = () => <iframe src="https://www.google.com/maps/x" />;'
    );
    writeFile(
      root,
      'templates/login/README.md',
      `import { Modal } from '${LIB}';`
    );
    writeFile(
      root,
      'templates/login/src/composites/Search.tsx',
      'export const S = () => <input name="q" />;'
    );
    writeFile(root, 'templates/login/src/index.css', '.a { margin: 0; }');
    stage(root);
    writeFile(
      root,
      'templates/login/src/Draft.tsx',
      `import { Toast } from '${LIB}';`
    );
    assert.deepEqual(await templateUsage(root, 'login', { index }), {
      packages: [LIB],
      components: [entry('Card', 'components'), entry('Input', 'form')],
      helpers: [],
      uses: ['forms', 'map'],
      custom: {
        blocks: [],
        scenes: [],
        composites: ['src/composites/Search.tsx'],
        styles: [{ path: 'src/index.css', rules: 1 }],
        controls: [
          { element: 'input', count: 1, files: ['src/composites/Search.tsx'] },
        ],
      },
    });
  });

  it('lists the parts a template holds, but those marked internal', async () => {
    const root = fixtureRepo();
    roots.push(root);
    writePart(root, 'scene:kit', { fields: { internal: true } });
    writePart(root, 'scene:sky', { fields: { scenes: ['kit'] } });
    writeManifest(root, 'login', { ...PORT_MANIFEST, scenes: ['sky'] });
    writeFile(
      root,
      'templates/login/src/App.tsx',
      `import { Card } from '${LIB}';`
    );
    stage(root);
    const { custom } = await templateUsage(root, 'login', { index });
    assert.deepEqual(custom.scenes, ['sky']);
    assert.deepEqual(custom.blocks, []);
  });

  it("counts nothing from an internal part's code", async () => {
    const root = fixtureRepo();
    roots.push(root);
    // The page viewer every template holds is demo chrome, and so is the
    // switch it brings; a hero is design.
    writePart(root, 'block:viewer', {
      fields: { internal: true, blocks: ['switch'] },
      files: {
        'src/index.tsx': `import { Modal, toast } from '${LIB}';`,
        'src/Map.tsx':
          'export const M = () => <iframe src="https://www.google.com/maps/x" />;',
      },
    });
    writePart(root, 'block:switch', {
      files: { 'src/index.tsx': `import { Numberinput } from '${LIB}';` },
    });
    writePart(root, 'block:hero', {
      files: { 'src/index.tsx': `import { Input } from '${LIB}';` },
    });
    writeManifest(root, 'login', {
      ...PORT_MANIFEST,
      blocks: ['viewer', 'hero'],
    });
    writeFile(
      root,
      'templates/login/src/App.tsx',
      `import { Card } from '${LIB}';`
    );
    stage(root);
    // A template that names the switch itself has it as its own.
    writeManifest(root, 'cv', {
      ...PORT_MANIFEST,
      blocks: ['viewer', 'switch'],
    });
    writeFile(
      root,
      'templates/cv/src/App.tsx',
      `import { Card } from '${LIB}';`
    );
    stage(root);
    const usage = await templateUsage(root, 'login', { index });
    assert.deepEqual(usage.components, [
      entry('Card', 'components'),
      entry('Input', 'form'),
    ]);
    assert.deepEqual(usage.helpers, []);
    assert.deepEqual(usage.uses, ['forms']);
    assert.deepEqual(usage.custom.blocks, ['hero']);
    const cv = await templateUsage(root, 'cv', { index });
    assert.deepEqual(cv.components, [
      entry('Card', 'components'),
      entry('Numberinput', 'form'),
    ]);
    assert.deepEqual(cv.custom.blocks, ['switch']);
  });

  it('gives no Uses values when the taxonomy cannot be read', async () => {
    const root = fixtureRepo({ taxonomy: { not: 'a taxonomy' } });
    roots.push(root);
    writeFile(
      root,
      'templates/a/src/App.tsx',
      `import { Card } from '${LIB}';`
    );
    stage(root);
    const usage = await templateUsage(root, 'a', { index });
    assert.deepEqual(usage.uses, []);
    assert.deepEqual(usage.components, [entry('Card', 'components')]);
  });
});

describe('sourcesOf', () => {
  it("decodes a project's source files and leaves the rest out", () => {
    assert.deepEqual(
      sourcesOf([
        { path: 'src/App.tsx', content: Buffer.from('app'), mode: 0o644 },
        { path: 'public/a.svg', content: Buffer.from('<svg/>'), mode: 0o644 },
        { path: 'src/types.d.ts', content: Buffer.from('d'), mode: 0o644 },
      ]),
      [['src/App.tsx', 'app']]
    );
  });
});

describe('withoutParts', () => {
  it("leaves out each named part's folder, and nothing beside it", () => {
    const file = path => ({ path, content: Buffer.from(''), mode: 0o644 });
    const files = [
      file('src/App.tsx'),
      file('src/blocks/page-viewer/index.ts'),
      file('src/blocks/page-viewer-extra/index.ts'),
      file('src/scenes/kit/index.tsx'),
      file('src/scenes/sky/index.tsx'),
    ];
    assert.deepEqual(
      withoutParts(files, new Set(['block:page-viewer', 'scene:kit'])).map(
        f => f.path
      ),
      [
        'src/App.tsx',
        'src/blocks/page-viewer-extra/index.ts',
        'src/scenes/sky/index.tsx',
      ]
    );
    assert.deepEqual(withoutParts(files, new Set()), files);
  });
});

describe('the MCP index and the taxonomy', () => {
  const real = readComponentIndex();
  const taxonomy = JSON.parse(readFileSync(join(REPO, TAXONOMY), 'utf8'));

  it('holds every Uses value to a rule that can match', () => {
    assert.deepEqual(usesRuleProblems(usesRules(taxonomy), real), []);
  });

  it('takes parts, escape hatches, aliases and companions to their component', () => {
    const cases = {
      Card: 'Card',
      CardHeader: 'Card',
      Tr: 'Table',
      InputBase: 'Input',
      NumberInput: 'Numberinput',
      TagInput: 'Taginput',
      toast: 'Toast',
      useDataTable: 'DataTable',
    };
    for (const [name, found] of Object.entries(cases)) {
      const hit = real.lookup(LIB, name);
      assert.equal(hit?.name, found, name);
      assert.equal(hit.kind, 'component', name);
      assert.match(hit.slug, /^[a-z]+\/[a-z-]+$/, name);
    }
  });

  it('records hooks and helpers as helpers', () => {
    for (const name of ['useClipboard', 'classNames', 'validColors']) {
      assert.equal(real.lookup(LIB, name)?.kind, 'helper', name);
    }
  });
});
