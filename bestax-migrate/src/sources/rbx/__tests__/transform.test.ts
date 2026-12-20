/**
 * Fixture-pair tests: every __testfixtures__/<case>.input.tsx must transform
 * into the committed <case>.output.tsx byte-for-byte (modulo trailing
 * whitespace). Fixtures are read as text — rbx is never installed in this
 * repository.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import transform from '../transform.js';
import { runTransform } from '../../../runner.js';
import type { TodoEntry } from '../../../types.js';

const fixturesDir = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  '__testfixtures__'
);

const cases = fs
  .readdirSync(fixturesDir)
  .filter(file => file.endsWith('.input.tsx'))
  .map(file => file.replace(/\.input\.tsx$/, ''))
  .sort();

describe('rbx transform fixtures', () => {
  it('has at least one fixture pair', () => {
    expect(cases.length).toBeGreaterThan(0);
  });

  test.each(cases)('%s', name => {
    const input = fs.readFileSync(
      path.join(fixturesDir, `${name}.input.tsx`),
      'utf8'
    );
    const expected = fs.readFileSync(
      path.join(fixturesDir, `${name}.output.tsx`),
      'utf8'
    );
    const todos: TodoEntry[] = [];
    const { output } = runTransform(transform, `${name}.input.tsx`, input, {
      add: entry => todos.push(entry),
    });
    expect((output ?? input).trimEnd()).toBe(expected.trimEnd());
  });

  it('returns null for files without rbx imports', () => {
    const source =
      "import { Button } from 'other-library';\nexport const A = () => <Button />;\n";
    const { output } = runTransform(transform, 'untouched.tsx', source);
    expect(output).toBeNull();
  });
});

describe('rbx imports', () => {
  it('flags default imports from rbx', () => {
    const source = "import RBX from 'rbx';\nexport const A = 1;\n";
    const todos: TodoEntry[] = [];
    const { output } = runTransform(transform, 'default.tsx', source, {
      add: entry => todos.push(entry),
    });
    expect(output).toContain('TODO(bestax-migrate)');
    expect(todos[0].rule).toBe('imports');
  });

  it('points deep rbx imports at the bestax theming helpers', () => {
    const source = [
      "import { ThemeContext } from 'rbx/base/theme';",
      "import { Box } from 'rbx';",
      'export const A = () => <Box />;',
    ].join('\n');
    const todos: TodoEntry[] = [];
    runTransform(transform, 'deep.tsx', source, {
      add: entry => todos.push(entry),
    });
    expect(todos.some(t => t.message.includes('ConfigProvider'))).toBe(true);
  });

  it('resolves `const { Item } = Card` destructuring', () => {
    const source = [
      "import { Card } from 'rbx';",
      'const { Content } = Card;',
      'export const A = () => <Content>x</Content>;',
    ].join('\n');
    const { output } = runTransform(transform, 'destructure.tsx', source);
    expect(output).toContain('<Card.Content>x</Card.Content>');
    expect(output).not.toContain('= Card');
  });

  it('flags destructuring it cannot fully resolve', () => {
    const source = [
      "import { Card } from 'rbx';",
      'const { Content, ...rest } = Card;',
      'export const A = () => <Content>x</Content>;',
    ].join('\n');
    const todos: TodoEntry[] = [];
    runTransform(transform, 'rest.tsx', source, {
      add: entry => todos.push(entry),
    });
    expect(todos.some(t => t.rule === 'imports')).toBe(true);
  });

  it('keeps a destructuring by computed key, which names no member', () => {
    // `[Footer]` is whatever the local `Footer` holds, not `Card.Footer`.
    const { output } = runTransform(
      transform,
      'computed.tsx',
      [
        "import { Card } from 'rbx';",
        "const Footer = 'Header';",
        'const { [Footer]: H } = Card;',
        'export const keys = { [H]: 1 };',
        'export const B = () => <Card />;',
      ].join('\n')
    );
    expect(output).toContain('const { [Footer]: H } = Card;');
    expect(output).toContain("import { Card } from 'rbx';");
    expect(output).toContain('export const keys = { [H]: 1 };');
  });

  it('prunes only the rbx declarator from multi-declarator statements', () => {
    const source = [
      "import { Card } from 'rbx';",
      'const { Content } = Card,',
      '  other = 1;',
      'export const A = () => <Content>{other}</Content>;',
    ].join('\n');
    const { output } = runTransform(transform, 'multi.tsx', source);
    expect(output).toContain('other = 1');
    expect(output).not.toContain('= Card');
  });

  it('aliases imports that collide with local bindings', () => {
    const source = [
      "import { Box } from 'rbx';",
      'export const Box2 = 1;',
      'class Button {}',
      "import { Button as RbxButton } from 'rbx';",
      'export const A = () => <RbxButton>{String(Button)}</RbxButton>;',
    ].join('\n');
    const { output } = runTransform(transform, 'collision.tsx', source);
    expect(output).toContain('Button as BulmaButton');
    expect(output).toContain('<BulmaButton>');
  });

  it('merges needed names into an existing bestax-bulma import', () => {
    const source = [
      "import { Box } from '@allxsmith/bestax-bulma';",
      "import { Button } from 'rbx';",
      'export const A = () => (',
      '  <Box>',
      '    <Button color="primary">Go</Button>',
      '  </Box>',
      ');',
    ].join('\n');
    const { output } = runTransform(transform, 'merge.tsx', source);
    expect(output).toContain(
      "import { Box, Button } from '@allxsmith/bestax-bulma';"
    );
    expect(output).not.toContain("from 'rbx'");
  });

  it('handles namespace imports', () => {
    const source = [
      "import * as Rbx from 'rbx';",
      'export const A = () => <Rbx.Box>x</Rbx.Box>;',
    ].join('\n');
    const { output } = runTransform(transform, 'namespace.tsx', source);
    expect(output).toContain('<Box>x</Box>');
  });

  it('keeps tabs in tab-indented sources', () => {
    const source = [
      "import { Button } from 'rbx';",
      'export function App() {',
      '\treturn (',
      '\t\t<Button color="primary" outlined>',
      '\t\t\tGo',
      '\t\t</Button>',
      '\t);',
      '}',
      '',
    ].join('\n');
    const { output } = runTransform(transform, 'tabbed.tsx', source);
    expect(output).toContain('\t\t<Button color="primary" isOutlined>');
  });
});

describe('rbx value references', () => {
  it('rewrites flat-target member values (Tag.Group → Tags)', () => {
    const source = [
      "import { Tag } from 'rbx';",
      'const Group = Tag.Group;',
      'export const A = () => <Group>x</Group>;',
    ].join('\n');
    const { output } = runTransform(transform, 'member.tsx', source);
    expect(output).toContain('const Group = Tags;');
  });

  it('keeps same-compound member values on the bestax root', () => {
    const source = [
      "import { Card } from 'rbx';",
      'const Body = Card.Content;',
      'export const A = () => <Body>x</Body>;',
    ].join('\n');
    const { output } = runTransform(transform, 'compound.tsx', source);
    expect(output).toContain('const Body = Card.Content;');
  });

  it('flags member values whose target needs restructuring', () => {
    const source = [
      "import { Media } from 'rbx';",
      'const Item = Media.Item;',
      'export const A = () => <Item>x</Item>;',
    ].join('\n');
    const todos: TodoEntry[] = [];
    const { output } = runTransform(transform, 'special.tsx', source, {
      add: entry => todos.push(entry),
    });
    expect(todos.some(t => t.rule === 'value-reference')).toBe(true);
    expect(output).toContain("from 'rbx'");
  });

  it('flags a bare component used as a value when it has no flat target', () => {
    const source = [
      "import { Tile } from 'rbx';",
      'const X = Tile;',
      'export const A = () => String(X);',
    ].join('\n');
    const todos: TodoEntry[] = [];
    runTransform(transform, 'bare.tsx', source, {
      add: entry => todos.push(entry),
    });
    expect(todos.some(t => t.rule === 'value-reference')).toBe(true);
  });

  it('rewrites a bare component used as a value when it maps flatly', () => {
    const source = [
      "import { Box } from 'rbx';",
      'const X = Box;',
      'export const A = () => String(X);',
    ].join('\n');
    const { output } = runTransform(transform, 'bare-ok.tsx', source);
    expect(output).toContain('from "@allxsmith/bestax-bulma"');
  });
});

describe('rbx stylesheet imports', () => {
  const RBX_CSS = "import 'rbx/index.css';\n";
  const BULMA_CSS_IMPORT = "import 'bulma/css/bulma.min.css';\n";

  it('default (bestax): converges on the combined bestax.css bundle', () => {
    const { output } = runTransform(transform, 'styles.ts', RBX_CSS);
    expect(output).toContain('import "@allxsmith/bestax-bulma/bestax.css";');
    expect(output).not.toContain('TODO');
  });

  it('bestax: dedupes when both rbx and bulma css imports exist', () => {
    const { output } = runTransform(
      transform,
      'styles.ts',
      RBX_CSS + BULMA_CSS_IMPORT
    );
    const matches = (output ?? '').match(/bestax\.css/g) ?? [];
    expect(matches).toHaveLength(1);
  });

  it('bestax: collapses a separate extras import', () => {
    const source =
      BULMA_CSS_IMPORT + "import '@allxsmith/bestax-bulma/extras.css';\n";
    const { output } = runTransform(transform, 'styles.ts', source);
    expect(output).toContain('import "@allxsmith/bestax-bulma/bestax.css";');
    expect(output).not.toContain('extras.css');
  });

  it('keeps the Bulma extension stylesheets rbx pinned, with a TODO each', () => {
    // Kept, not dropped: the rbx JSX that needed them becomes bestax
    // components with their own styles, but markup outside rbx may use the
    // extension classes directly, and the manifest pass reports rather than
    // removes the same packages for that reason. Deleting the import here
    // contradicted that and was a silent best-guess.
    const source =
      "import 'bulma-tooltip/dist/css/bulma-tooltip.min.css';\n" +
      "import 'bulma-badge/dist/css/bulma-badge.min.css';\n";
    const todos: TodoEntry[] = [];
    const { output } = runTransform(transform, 'ext.ts', source, {
      add: entry => todos.push(entry),
    });
    const code = (output ?? '')
      .split('\n')
      .filter(l => !l.trim().startsWith('// TODO(bestax-migrate)'))
      .join('\n');
    expect(code).toContain("'bulma-tooltip/dist/css/bulma-tooltip.min.css'");
    expect(code).toContain("'bulma-badge/dist/css/bulma-badge.min.css'");
    expect(todos.filter(t => t.rule === 'css')).toHaveLength(2);
    expect(todos.every(t => t.rule !== 'css' || /^kept /.test(t.message))).toBe(
      true
    );
  });

  it('bulma mode: rewrites the rbx css and adds the extras import', () => {
    const { output } = runTransform(
      transform,
      'styles.ts',
      RBX_CSS,
      undefined,
      { cssMode: 'bulma' }
    );
    expect(output).toContain('import "bulma/css/bulma.min.css";');
    expect(output).toContain('import "@allxsmith/bestax-bulma/extras.css";');
  });

  it('bulma mode: keeps plain bulma css and adds the extras import', () => {
    const { output } = runTransform(
      transform,
      'styles.ts',
      BULMA_CSS_IMPORT,
      undefined,
      { cssMode: 'bulma' }
    );
    expect(output).toContain("import 'bulma/css/bulma.min.css';");
    expect(output).toContain('import "@allxsmith/bestax-bulma/extras.css";');
  });

  it('keep mode: only retargets the rbx css, with a TODO', () => {
    const todos: TodoEntry[] = [];
    const { output } = runTransform(
      transform,
      'styles.ts',
      RBX_CSS,
      { add: entry => todos.push(entry) },
      { cssMode: 'keep' }
    );
    expect(output).toContain('import "bulma/css/bulma.min.css";');
    expect(output).not.toContain('bestax.css');
    expect(todos.some(t => t.rule === 'css')).toBe(true);
  });
});

describe('rbx Pagination.Ellipsis and the bestax-bulma release it needs (#2302)', () => {
  // A package the run writes, which declares no bestax-bulma, gets the range
  // the run adds; one declaring an older release doesn't.
  const added = {
    bestaxPackages: [{ dir: '/app', written: true }],
    deps: true,
  };
  const older = {
    bestaxPackages: [{ dir: '/app', floor: '5.70.0', written: true }],
  };
  function migrateIn(source: string, options: Record<string, unknown>) {
    const todos: TodoEntry[] = [];
    const { output } = runTransform(
      transform,
      '/app/src/case.tsx',
      source,
      { add: entry => todos.push(entry) },
      options
    );
    return { output: output ?? '', todos, rules: todos.map(t => t.rule) };
  }
  const list = (ellipsis: string) =>
    "import { Pagination } from 'rbx';\n" +
    'export const A = (p: Record<string, any>) => (\n' +
    `  <Pagination><Pagination.List>${ellipsis}</Pagination.List></Pagination>\n` +
    ');\n';
  const cases = [
    [
      list('<Pagination.Ellipsis className="is-hidden-mobile" />'),
      '<Pagination.Ellipsis className="is-hidden-mobile" />',
    ],
    [
      list('<Pagination.Ellipsis {...p.rest} />'),
      '<Pagination.Ellipsis {...p.rest} />',
    ],
  ];

  it('carries a className or a spread over where the project gets 5.78.4', () => {
    for (const [source, element] of cases) {
      const { output, rules } = migrateIn(source, added);
      expect(rules).toEqual([]);
      expect(output).toContain(
        'import { Pagination } from "@allxsmith/bestax-bulma";'
      );
      expect(output).not.toContain("'rbx'");
      expect(output).toContain(`<Pagination.List>${element}`);
    }
  });

  it("keeps rbx's, naming the release, where the project may get an older one", () => {
    for (const options of [older, {}, { ...added, deps: false }]) {
      for (const [source, element] of cases) {
        const { output, todos } = migrateIn(source, options);
        expect(todos.map(t => t.rule)).toEqual([
          'component:Pagination.Ellipsis',
        ]);
        expect(todos[0].message).toContain('^5.78.4');
        // rbx's import stays for it, and bestax's Pagination takes another
        // name rather than the one the kept element resolves through.
        expect(output).toContain("import { Pagination } from 'rbx';");
        expect(output).toContain(
          'import { Pagination as BulmaPagination } from "@allxsmith/bestax-bulma";'
        );
        expect(output).toContain(`<BulmaPagination.List>${element}`);
      }
    }
  });

  it('converts one with neither, whatever the release', () => {
    const { output, rules } = migrateIn(list('<Pagination.Ellipsis />'), older);
    expect(rules).toEqual([]);
    expect(output).toContain('<Pagination.List><Pagination.Ellipsis />');
    expect(output).not.toContain("'rbx'");
  });

  describe('reached through an alias (#2399)', () => {
    const aliased = (ellipsis: string) =>
      "import { Pagination } from 'rbx';\n" +
      'const { Ellipsis, Link } = Pagination;\n' +
      'export const A = () => (\n' +
      `  <Pagination><Pagination.List><Link>1</Link>${ellipsis}</Pagination.List></Pagination>\n` +
      ');\n';

    it("keeps rbx's, and the declaration it reads, where the project may get an older release", () => {
      for (const options of [older, {}, { ...added, deps: false }]) {
        for (const [, direct] of cases) {
          const element = direct.replace('Pagination.', '');
          const { output, todos } = migrateIn(aliased(element), options);
          expect(todos.map(t => t.rule)).toEqual([
            'imports',
            'component:Pagination.Ellipsis',
          ]);
          for (const todo of todos) {
            expect(todo.message).toContain("stays rbx's");
            expect(todo.message).toContain('`^5.78.4` or later and re-run');
          }
          expect(todos[0].message).toContain('kept for `Ellipsis`');
          expect(output).toContain("import { Pagination } from 'rbx';");
          expect(output).toContain('const { Ellipsis, Link } = Pagination;');
          // The declaration's other names convert as they always do.
          expect(output).toContain(
            `<BulmaPagination.Link>1</BulmaPagination.Link>${element}`
          );
        }
      }
    });

    it('converts it, and drops the declaration, where the project gets 5.78.4', () => {
      const { output, rules } = migrateIn(
        aliased('<Ellipsis className="x" />'),
        added
      );
      expect(rules).toEqual([]);
      expect(output).not.toContain("'rbx'");
      expect(output).not.toContain('= Pagination;');
      expect(output).toContain(
        '<Pagination.Link>1</Pagination.Link><Pagination.Ellipsis className="x" />'
      );
    });

    it('converts one with neither, whatever the release', () => {
      const { output, rules } = migrateIn(aliased('<Ellipsis />'), older);
      expect(rules).toEqual([]);
      expect(output).not.toContain("'rbx'");
      expect(output).toContain(
        '<Pagination.Link>1</Pagination.Link><Pagination.Ellipsis />'
      );
    });

    it('keeps one under a name of its own, in a nested scope', () => {
      const { output, todos } = migrateIn(
        "import { Pagination } from 'rbx';\n" +
          'export function A() {\n' +
          '  const { Ellipsis: Gap } = Pagination;\n' +
          '  return <Pagination><Pagination.List><Gap className="x" /></Pagination.List></Pagination>;\n' +
          '}\n',
        older
      );
      expect(todos.map(t => t.rule)).toEqual([
        'imports',
        'component:Pagination.Ellipsis',
      ]);
      expect(todos[0].message).toContain('kept for `Gap`');
      expect(output).toContain('const { Ellipsis: Gap } = Pagination;');
      expect(output).toContain('<BulmaPagination.List><Gap className="x" />');
    });
  });

  it('keeps a namespace import for one', () => {
    const source =
      "import * as rbx from 'rbx';\n" +
      'export const A = () => (\n' +
      '  <rbx.Pagination><rbx.Pagination.List><rbx.Pagination.Ellipsis className="x" /></rbx.Pagination.List></rbx.Pagination>\n' +
      ');\n';
    const { output, rules } = migrateIn(source, older);
    expect(rules).toEqual(['component:Pagination.Ellipsis']);
    expect(output).toContain("import * as rbx from 'rbx';");
    expect(output).toContain(
      '<Pagination.List><rbx.Pagination.Ellipsis className="x" />'
    );
  });
});

describe('rbx value references to Pagination.Ellipsis and the release it needs (#2351)', () => {
  const added = {
    bestaxPackages: [{ dir: '/app', written: true }],
    deps: true,
  };
  const older = {
    bestaxPackages: [{ dir: '/app', floor: '5.70.0', written: true }],
  };
  function migrateIn(source: string, options: Record<string, unknown>) {
    const todos: TodoEntry[] = [];
    const { output } = runTransform(
      transform,
      '/app/src/case.tsx',
      source,
      { add: entry => todos.push(entry) },
      options
    );
    return { output: output ?? '', todos };
  }
  const refs = [
    'export const Gap = Pagination.Ellipsis;',
    'export const Styled = styled(Pagination.Ellipsis)``;',
    "export const made = createElement(Pagination.Ellipsis, { className: 'x' });",
  ];
  const source = [
    "import { createElement } from 'react';",
    "import styled from 'styled-components';",
    "import { Pagination } from 'rbx';",
    ...refs,
    'export const A = () => <Pagination><Pagination.List><Gap className="x" /></Pagination.List></Pagination>;',
  ].join('\n');

  it('converts each where the project gets 5.78.4', () => {
    const { output, todos } = migrateIn(source, added);
    expect(todos).toEqual([]);
    expect(output).toContain(
      'import { Pagination } from "@allxsmith/bestax-bulma";'
    );
    expect(output).not.toContain("'rbx'");
    for (const ref of refs) expect(output).toContain(ref);
  });

  it("keeps each rbx's, naming the release, where the project may get an older one", () => {
    for (const options of [older, {}, { ...added, deps: false }]) {
      const { output, todos } = migrateIn(source, options);
      expect(todos.map(t => t.rule)).toEqual(refs.map(() => 'value-reference'));
      for (const todo of todos) {
        expect(todo.message).toContain('`^5.78.4` or later and re-run');
        expect(todo.message).toContain("stays rbx's");
      }
      // rbx's import stays for them, and bestax's Pagination takes another
      // name rather than the one they resolve through.
      expect(output).toContain("import { Pagination } from 'rbx';");
      expect(output).toContain(
        'import { Pagination as BulmaPagination } from "@allxsmith/bestax-bulma";'
      );
      for (const ref of refs) expect(output).toContain(ref);
    }
  });

  describe('reached through an alias (#2399)', () => {
    const aliased = [
      "import { Pagination } from 'rbx';",
      'const { Ellipsis, Link } = Pagination;',
      'export const parts = { Ellipsis, Link };',
      'export const Gap = Ellipsis;',
      'export type Part = typeof Ellipsis;',
    ].join('\n');

    it("keeps each rbx's, and the declaration they read, where the project may get an older release", () => {
      for (const options of [older, {}, { ...added, deps: false }]) {
        const { output, todos } = migrateIn(aliased, options);
        expect(todos.map(t => t.rule)).toEqual([
          'imports',
          'value-reference',
          'value-reference',
        ]);
        for (const todo of todos) {
          expect(todo.message).toContain("stays rbx's");
          expect(todo.message).toContain('`^5.78.4` or later and re-run');
        }
        expect(output).toContain("import { Pagination } from 'rbx';");
        expect(output).toContain('const { Ellipsis, Link } = Pagination;');
        expect(output).toContain(
          'export const parts = { Ellipsis, Link: BulmaPagination.Link };'
        );
        expect(output).toContain('export const Gap = Ellipsis;');
        // A type of it stays too, describing the value it stays beside.
        expect(output).toContain('export type Part = typeof Ellipsis;');
      }
    });

    it('converts each, and drops the declaration, where the project gets 5.78.4', () => {
      const { output, todos } = migrateIn(aliased, added);
      expect(todos).toEqual([]);
      expect(output).not.toContain("'rbx'");
      expect(output).toContain('Ellipsis: Pagination.Ellipsis');
      expect(output).toContain('export const Gap = Pagination.Ellipsis;');
    });

    it('drops the declaration when only a type reads it', () => {
      const { output, todos } = migrateIn(
        [
          "import { Pagination } from 'rbx';",
          'const { Ellipsis } = Pagination;',
          'export type Part = typeof Ellipsis;',
        ].join('\n'),
        older
      );
      expect(todos).toEqual([]);
      expect(output).not.toContain("'rbx'");
      expect(output).toContain(
        'export type Part = typeof Pagination.Ellipsis;'
      );
    });

    it('keeps a named import a computed key reads, and says so', () => {
      // The key is the component as a string, which converting would change.
      const { output, todos } = migrateIn(
        [
          "import { Pagination } from 'rbx';",
          'export const m = { [Pagination]: 1 };',
          'export const A = () => <Pagination />;',
        ].join('\n'),
        added
      );
      expect(todos.map(t => t.message)).toEqual([
        '`Pagination` is read here as written; migrate this use by hand',
      ]);
      expect(output).toContain("import { Pagination } from 'rbx';");
      expect(output).toContain('export const m = { [Pagination]: 1 };');
      // The element beside it converts under a name of its own.
      expect(output).toContain('<BulmaPagination />');
    });

    it('drops the declaration when its name appears only where it reads nothing', () => {
      // A key, a method name, a signature and a property of another object
      // name a thing of their own.
      const { output, todos } = migrateIn(
        [
          "import { Pagination } from 'rbx';",
          'const { Ellipsis } = Pagination;',
          'interface Parts { Ellipsis: unknown }',
          'export const methods = { Ellipsis() { return 1; } };',
          'export class C { Ellipsis(a: string): void; Ellipsis(a: any) {} }',
          'export const read = (p: any) => [p.Ellipsis, p?.Ellipsis];',
          'export const A = () => <Pagination><Ellipsis /></Pagination>;',
        ].join('\n'),
        older
      );
      expect(todos).toEqual([]);
      expect(output).not.toContain("'rbx'");
      expect(output).toContain('[p.Ellipsis, p?.Ellipsis]');
      expect(output).toContain(
        '<Pagination><Pagination.Ellipsis /></Pagination>'
      );
    });

    it('keeps only the declaration its held reader reads, block by block', () => {
      // The block's declaration binds in the block (#2391): it stays for the
      // held reader there, and the function's goes, its reader converted.
      const { output, todos } = migrateIn(
        [
          "import { Pagination } from 'rbx';",
          'export function A(f: boolean) {',
          '  if (f) {',
          '    const { Ellipsis } = Pagination;',
          '    return <Ellipsis className="x" />;',
          '  }',
          '  const { Ellipsis } = Pagination;',
          '  return <Ellipsis />;',
          '}',
        ].join('\n'),
        older
      );
      expect(todos.map(t => t.rule)).toEqual([
        'imports',
        'component:Pagination.Ellipsis',
      ]);
      expect(output.match(/= Pagination;/g)).toHaveLength(1);
      expect(output).toContain('    const { Ellipsis } = Pagination;');
      expect(output).toContain('    return <Ellipsis className="x" />;');
      expect(output).toContain('  return <BulmaPagination.Ellipsis />;');
    });

    it("reads a block's reader through the block's own declaration", () => {
      // Read by function, the later `Link: Ellipsis` won, and the block's
      // reader converted as bestax's `Pagination.Link`.
      const { output, todos } = migrateIn(
        [
          "import { Pagination } from 'rbx';",
          'export function A(f: boolean) {',
          '  if (f) {',
          '    const { Ellipsis } = Pagination;',
          '    return <Ellipsis className="x" />;',
          '  }',
          '  const { Link: Ellipsis } = Pagination;',
          '  return <Ellipsis />;',
          '}',
        ].join('\n'),
        older
      );
      expect(output).toContain('    return <Ellipsis className="x" />;');
      expect(output).toContain('  return <BulmaPagination.Link />;');
      expect(todos.map(t => t.rule)).toEqual([
        'imports',
        'component:Pagination.Ellipsis',
      ]);
    });

    it('claims nothing stays for a name declared twice, which is no alias', () => {
      // `var` declares the name twice in one scope, each time with a value,
      // so it reads as no one library path (#2392): both declarations stay,
      // the reader stays as written, and no TODO says it stays rbx's.
      const { output, todos } = migrateIn(
        [
          "import { Pagination } from 'rbx';",
          'export function A() {',
          '  var { Ellipsis } = Pagination;',
          '  var { Link: Ellipsis } = Pagination;',
          '  return <Ellipsis className="x" />;',
          '}',
        ].join('\n'),
        older
      );
      expect(output).toContain('  var { Ellipsis } = Pagination;');
      expect(output).toContain('  var { Link: Ellipsis } = Pagination;');
      expect(output).toContain('  return <Ellipsis className="x" />;');
      expect(todos.filter(t => t.message.includes("stays rbx's"))).toEqual([]);
    });

    it('names the release beside any other reason the declaration stays', () => {
      const { todos } = migrateIn(
        [
          "import { Pagination } from 'rbx';",
          'const { Ellipsis, Link } = Pagination;',
          'export { Link };',
          'export const A = () => <Pagination><Ellipsis className="x" /></Pagination>;',
        ].join('\n'),
        older
      );
      const kept = todos.filter(t => t.rule === 'imports');
      expect(kept.map(t => t.message)).toEqual([
        'kept for the re-export of `Link`; migrate that first',
        expect.stringContaining(
          'kept for `Ellipsis`, read where bestax-bulma 5.78.4'
        ),
      ]);
    });
  });

  it('keeps a namespace import for one', () => {
    const { output, todos } = migrateIn(
      "import * as rbx from 'rbx';\nexport const Gap = rbx.Pagination.Ellipsis;\n",
      older
    );
    expect(todos.map(t => t.rule)).toEqual(['value-reference']);
    expect(output).toContain("import * as rbx from 'rbx';");
    expect(output).toContain('export const Gap = rbx.Pagination.Ellipsis;');
  });
});
