/**
 * The value-reference passes leave a name that reads no binding as written,
 * a member name and an object key always, and now every other such name
 * (#2392): a label, a private name, the name a TypeScript declaration or a
 * class expression gives, a parameter of a type's signature, and a property
 * name in a destructuring pattern. Each was rewritten as a reference to the
 * import or alias named like it (`Tab: for (;;)` became `Tabs.Item: for
 * (;;)`, which doesn't parse). A name an assignment writes stays as written
 * too: `let { Footer } = Card; Footer = x` became `Card.Footer = x`, writing
 * over bestax's own component.
 */

import rbcTransform from '../../react-bulma-components/transform.js';
import rbxTransform from '../../rbx/transform.js';
import bloomerTransform from '../../bloomer/transform.js';
import { makeApi, runTransform } from '../../../runner.js';
import type { TodoEntry, Transform } from '../../../types.js';

/** The output, which must parse, and the TODOs. */
function migrate(transform: Transform, lines: string[]) {
  const todos: TodoEntry[] = [];
  const source = lines.join('\n');
  const output =
    runTransform(transform, 'case.tsx', source, { add: e => todos.push(e) })
      .output ?? source;
  expect(() => makeApi().j(output)).not.toThrow();
  return { output, todos };
}

/** Each source, with a component whose bestax name differs from its own. */
const SOURCES = [
  [rbxTransform, 'rbx', 'Tab', 'Tabs.Item'],
  [rbcTransform, 'react-bulma-components', 'Box', 'BulmaBox'],
  [bloomerTransform, 'bloomer', 'PageEllipsis', 'Pagination.Ellipsis'],
] as const;

/** Lines that name `name` where nothing reads it. */
const positions = (name: string) => [
  `export function f() { ${name}: for (;;) { if (f) break ${name}; continue ${name}; } }`,
  `export class K { #${name} = 1; m() { return this.#${name}; } }`,
  `export const C = class ${name} {};`,
  `interface ${name} { a: 1 }`,
  `type ${name}Fn = (${name}: string, { ${name} }: { ${name}: 1 }) => void;`,
  `export type T = { m(${name}: string): void; new (${name}: string): T };`,
  `export const g = (o: any) => o?.${name};`,
  // A parameter property binds the name in its constructor, reads included.
  `export class P { constructor(private ${name}: string, public x = 1) { void ${name}; } }`,
  `export class Q { constructor(readonly ${name} = 1) { void ${name}; } }`,
];

describe('a name that reads no binding (#2392)', () => {
  it('stays as written', () => {
    for (const [transform, library, name, local] of SOURCES) {
      // The library's import stays in use, so the file converts.
      const { output, todos } = migrate(transform, [
        `import { ${name} } from '${library}';`,
        `export const A = () => <${name} />;`,
        `function q(${name}: unknown) { return ${name}; }`,
        ...positions(name),
      ]);
      for (const line of positions(name)) expect(output).toContain(line);
      expect(output).toContain(`<${local} />`);
      expect(output).not.toContain(`'${library}'`);
      expect(todos).toEqual([]);
    }
  });

  it('stays as written where it names a destructured alias', () => {
    for (const [transform, library] of [
      [rbxTransform, 'rbx'],
      [rbcTransform, 'react-bulma-components'],
    ] as const) {
      const { output, todos } = migrate(transform, [
        `import { Card } from '${library}';`,
        'const { Footer } = Card;',
        'export const A = () => <Footer />;',
        ...positions('Footer'),
      ]);
      for (const line of positions('Footer')) expect(output).toContain(line);
      expect(output).toContain('<Card.Footer />');
      expect(output).not.toContain('= Card');
      expect(output).not.toContain(`'${library}'`);
      expect(todos).toEqual([]);
    }
  });
});

describe('a name an assignment writes (#2392)', () => {
  it("keeps a destructured alias the file assigns, and doesn't read it as the library's", () => {
    for (const [transform, library] of [
      [rbxTransform, 'rbx'],
      [rbcTransform, 'react-bulma-components'],
    ] as const) {
      const { output, todos } = migrate(transform, [
        `import { Card } from '${library}';`,
        'let { Footer, Header } = Card;',
        'export function reset(x: any) { Footer = x; }',
        'export const A = () => <Footer><Header /></Footer>;',
      ]);
      expect(output).toContain('let { Footer, Header } = Card;');
      expect(output).toContain('{ Footer = x; }');
      expect(output).toContain('<Footer><BulmaCard.Header /></Footer>');
      expect(output).toContain(`import { Card } from '${library}';`);
      expect(todos.map(t => t.message)).toEqual([
        'could not resolve every name destructured from `Card`; migrate the leftovers by hand',
      ]);
    }
  });

  it('reads every shape of assignment as one', () => {
    for (const [transform, library] of [
      [rbxTransform, 'rbx'],
      [rbcTransform, 'react-bulma-components'],
    ] as const) {
      for (const write of [
        'Footer += x;',
        'Footer++;',
        '[Footer] = [x];',
        '({ a: [Footer = x] } = { a: [] });',
        '({ Footer } = { Footer: x });',
        'for (Footer of [x]);',
        '(Footer as any) = x;',
      ]) {
        const { output } = migrate(transform, [
          `import { Card } from '${library}';`,
          'let { Footer } = Card;',
          `export function reset(x: any) { ${write} }`,
          'export const A = () => <Footer />;',
        ]);
        expect(output).toContain('let { Footer } = Card;');
        expect(output).toContain(write);
        expect(output).toContain('<Footer />');
      }
    }
  });

  it('leaves an assignment to an import as written, keeping the import, with a TODO', () => {
    // `||=` reads the import first and, finding it, writes nothing, so the
    // import has to stay for it, and bestax's takes another name.
    for (const [transform, library, name, local] of SOURCES) {
      const { output, todos } = migrate(transform, [
        `import { ${name} } from '${library}';`,
        `export const A = () => <${name} />;`,
        `function q(${name}: unknown) { return ${name}; }`,
        'export function reset(x: any, o: any) {',
        `  ${name} = x;`,
        `  ({ ${name} } = o);`,
        `  ${name} ||= x;`,
        '}',
      ]);
      expect(output).toContain(`\n  ${name} = x;\n`);
      expect(output).toContain(`\n  ({ ${name} } = o);\n`);
      expect(output).toContain(`\n  ${name} ||= x;\n`);
      expect(output).toContain(`<${local} />`);
      expect(output).toContain(`import { ${name} } from '${library}';`);
      expect(todos.map(t => t.message)).toEqual(
        Array(3).fill(`\`${name}\` is assigned here; migrate this use by hand`)
      );
    }
    // A namespace import stays for an assignment to it the same way, once
    // its other uses convert.
    for (const [transform, library, name] of SOURCES) {
      const { output, todos } = migrate(transform, [
        `import * as ns from '${library}';`,
        `export const A = () => <ns.${name} />;`,
        'export function reset(x: any) {',
        '  ns ||= x;',
        '}',
      ]);
      expect(output).toContain(`import * as ns from '${library}';`);
      expect(output).toContain('\n  ns ||= x;\n');
      expect(output).not.toContain(`<ns.${name} />`);
      expect(todos.map(t => t.message)).toEqual([
        '`ns` is assigned here; migrate this use by hand',
      ]);
    }
    // A flat target of the same name gets another local beside the import.
    const { output } = migrate(rbxTransform, [
      "import { Button } from 'rbx';",
      'export const A = () => <Button />;',
      'export function reset(x: any) { Button ||= x; }',
    ]);
    expect(output).toContain(
      'import { Button as BulmaButton } from "@allxsmith/bestax-bulma";'
    );
    expect(output).toContain('<BulmaButton />');
  });

  it('keeps a destructured alias the file declares again with a value', () => {
    for (const [transform, library] of [
      [rbxTransform, 'rbx'],
      [rbcTransform, 'react-bulma-components'],
    ] as const) {
      for (const again of [
        'var Footer = x;',
        'for (var Footer of [x]);',
        'function Footer() { return null; }',
      ]) {
        const { output, todos } = migrate(transform, [
          `import { Card } from '${library}';`,
          'export function F(x: any) {',
          '  var { Footer } = Card;',
          `  ${again}`,
          '  return <Footer />;',
          '}',
        ]);
        expect(output).toContain('var { Footer } = Card;');
        expect(output).toContain(`\n  ${again}\n`);
        expect(output).toContain('return <Footer />;');
        expect(todos.map(t => t.message)).toEqual([
          'could not resolve every name destructured from `Card`; migrate the leftovers by hand',
        ]);
      }
      // Declared again with no value, it stays an alias, and the second
      // declaration's name is left as written.
      const { output } = migrate(transform, [
        `import { Card } from '${library}';`,
        'var { Footer } = Card;',
        'var Footer;',
        'export const A = () => <Footer />;',
      ]);
      expect(output).toContain('var Footer;');
      expect(output).toContain('<Card.Footer />');
      expect(output).not.toContain('= Card');
    }
  });
});
