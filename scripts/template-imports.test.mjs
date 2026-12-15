/**
 * What a template uses, read from its imports (#2706): the parser's reading
 * of each import form, the walk of a project, the rule that takes a name to
 * the API page that documents it, and the Uses facet's rules. Most tests
 * drive the functions with a small index of their own; the last ones hold
 * the rule to the real MCP index, so a change there that would move a part
 * off its component shows up here.
 */
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, describe, it } from 'vitest';
import {
  USES,
  componentIndex,
  fileImports,
  projectSources,
  readComponentIndex,
  scanSources,
  templateUsage,
  usesRuleProblems,
} from './lib/template-imports.mjs';

const LIB = '@allxsmith/bestax-bulma';
const CHARTS = '@allxsmith/bestax-charts';

/** An index shaped like the MCP index's catalog.json, cut down. */
const CATALOG = {
  components: [
    { name: 'Card', kind: 'component', package: LIB, category: 'components' },
    { name: 'Input', kind: 'component', package: LIB, category: 'form' },
    { name: 'Modal', kind: 'component', package: LIB, category: 'components' },
    {
      name: 'Numberinput',
      kind: 'component',
      package: LIB,
      category: 'form',
    },
    { name: 'Toast', kind: 'component', package: LIB, category: 'components' },
    {
      name: 'useClipboard',
      kind: 'helper',
      package: LIB,
      category: 'helpers',
    },
    {
      name: 'BarChart',
      kind: 'component',
      package: CHARTS,
      category: 'charts',
    },
  ],
  documentedWith: {
    CardHeader: { component: 'Card', path: 'Card.Header' },
    InputBase: { component: 'Input', path: 'InputBase' },
    toast: { component: 'Toast' },
    Gone: { component: 'NoSuchPage' },
  },
};

const index = componentIndex(CATALOG);

const roots = [];
afterEach(() => {
  for (const root of roots.splice(0)) {
    rmSync(root, { recursive: true, force: true });
  }
});

function write(root, path, content) {
  const file = join(root, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, content);
}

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
        'let url = MAP;',
        "let LET = 'https://maps.example/let';",
        'export const A = () => (',
        '  <>',
        '    <iframe title="a" src="https://www.google.com/maps/embed?a" />',
        '    <iframe title="b" src={\'https://maps.example/b\'}></iframe>',
        '    <iframe title="c" src={`https://maps.example/c`} />',
        '    <iframe title="d" src={url} />',
        '    <iframe title="f" src={MAP} />',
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

describe('projectSources', () => {
  it('reads the source files of a project, not its install, build or dot entries', () => {
    const root = mkdtempSync(join(tmpdir(), 'template-imports-'));
    roots.push(root);
    write(root, 'src/App.tsx', 'app');
    write(root, 'src/sections/Hero.tsx', 'hero');
    write(root, 'src/index.css', 'css');
    write(root, 'vite.config.ts', 'config');
    write(root, 'README.md', 'readme');
    write(root, 'node_modules/pkg/index.js', 'installed');
    write(root, 'src/node_modules/pkg/index.js', 'installed');
    write(root, 'dist/assets/index.js', 'built');
    write(root, '.cache/a.ts', 'hidden');
    write(root, 'src/.draft.tsx', 'hidden');
    assert.deepEqual(projectSources(root), [
      ['src/App.tsx', 'app'],
      ['src/sections/Hero.tsx', 'hero'],
      ['vite.config.ts', 'config'],
    ]);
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

describe('templateUsage', () => {
  const usage = (files, rules) =>
    templateUsage(scanSources(files), index, rules);

  it('splits what a template takes into components and helpers', () => {
    const result = usage([
      [
        'src/App.tsx',
        [
          `import { Card, CardHeader, toast, useClipboard } from '${LIB}';`,
          `import { NumberInput, useInsideField } from '${LIB}';`,
          `import { BarChart } from '${CHARTS}';`,
          "import { useState } from 'react';",
        ].join('\n'),
      ],
    ]);
    assert.deepEqual(result, {
      packages: [LIB, CHARTS, 'react'],
      components: ['BarChart', 'Card', 'Numberinput', 'Toast'],
      helpers: ['useClipboard', 'useInsideField'],
      uses: ['charts', 'forms'],
    });
  });

  it('gives each Uses value its template by package, component, category or embed', () => {
    const rules = {
      byPackage: { from: { packages: ['leaflet'] } },
      byComponent: { from: { components: ['Modal'] } },
      byCategory: { from: { categories: ['form'] } },
      byEmbed: { from: { embeds: ['google.com/maps'] } },
      never: { from: {} },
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

  it('looks names up only in the packages the index documents', () => {
    assert.deepEqual(
      usage([['src/App.tsx', "import { Card } from 'other-ui';"]]),
      { packages: ['other-ui'], components: [], helpers: [], uses: [] }
    );
  });
});

describe('usesRuleProblems', () => {
  it('names a component or a category no API page has', () => {
    assert.deepEqual(
      usesRuleProblems(
        {
          ok: { from: { components: ['Card'], categories: ['form'] } },
          helper: { from: { components: ['useClipboard'] } },
          typo: { from: { components: ['Crad'], categories: ['forms'] } },
        },
        index
      ),
      [
        'the Uses value "helper" names the component useClipboard, which no ' +
          'API page documents; name the component as its page is titled',
        'the Uses value "typo" names the component Crad, which no API page ' +
          'documents; name the component as its page is titled',
        'the Uses value "typo" names the category forms, which holds no ' +
          'component; name a folder under docs/docs/api/',
      ]
    );
  });
});

describe('the MCP index', () => {
  const real = readComponentIndex();

  it('holds every Uses rule to a real component or category', () => {
    assert.deepEqual(usesRuleProblems(USES, real), []);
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
    for (const [name, page] of Object.entries(cases)) {
      const found = real.lookup(LIB, name);
      assert.equal(found?.name, page, name);
      assert.equal(found.kind, 'component', name);
    }
  });

  it('records hooks and helpers as helpers', () => {
    for (const name of ['useClipboard', 'classNames', 'validColors']) {
      assert.equal(real.lookup(LIB, name)?.kind, 'helper', name);
    }
  });
});
