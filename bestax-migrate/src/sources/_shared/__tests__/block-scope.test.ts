/**
 * A name a block declares binds in that block (#2391). ast-types' scope
 * table has no block scopes and binds it across the whole function, so a
 * block's `const Footer` hid a module-level `const { Footer } = Card` from
 * every use in the function: they were left as written, the declaration
 * they read was pruned, and nothing said so. A block's `const` named like a
 * library import hid the import the same way.
 */

import rbcTransform from '../../react-bulma-components/transform.js';
import rbxTransform from '../../rbx/transform.js';
import bloomerTransform from '../../bloomer/transform.js';
import bulmaClassesTransform from '../../bulma-classes/transform.js';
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

/** The sources with a destructuring pass. */
const DESTRUCTURING = [
  [rbxTransform, 'rbx'],
  [rbcTransform, 'react-bulma-components'],
] as const;

describe('a block-scoped binding named like a destructured alias (#2391)', () => {
  it('hides the alias in its block only', () => {
    // The issue's input: the use outside the block reads the alias, and
    // stays as written, so the declaration stays for it.
    for (const [transform, library] of DESTRUCTURING) {
      const { output, todos } = migrate(transform, [
        `import { Card } from '${library}';`,
        'const { Footer } = Card;',
        'export function f(x: boolean) {',
        '  if (x) {',
        '    const Footer = 1;',
        '    console.log(Footer);',
        '  }',
        '  return <Footer.Bogus />;',
        '}',
      ]);
      expect(output).toContain(`import { Card } from '${library}';`);
      expect(output).toContain('const { Footer } = Card;');
      expect(output).toContain(
        '    const Footer = 1;\n    console.log(Footer);'
      );
      expect(output).toContain('  return <Footer.Bogus />;');
      expect(todos.map(t => t.message)).toEqual([
        'kept for the uses of `Footer` that stay as written; migrate them first',
        `\`Card.Footer.Bogus\` is not a known ${library === 'rbx' ? 'rbx v2' : 'react-bulma-components v4'} export; migrate it by hand`,
      ]);
    }
  });

  it('converts a use outside the block, leaving the ones inside', () => {
    for (const [transform, library] of DESTRUCTURING) {
      const { output, todos } = migrate(transform, [
        `import { Card } from '${library}';`,
        'const { Footer } = Card;',
        'export function f(x: boolean) {',
        '  if (x) { const Footer = () => null; return <Footer />; }',
        '  switch (x) { case true: let Footer = 2; return Footer; }',
        '  { class Footer {} void Footer; }',
        '  return <Footer.Item />;',
        '}',
      ]);
      expect(output).toContain(
        'if (x) { const Footer = () => null; return <Footer />; }'
      );
      expect(output).toContain('case true: let Footer = 2; return Footer;');
      expect(output).toContain('{ class Footer {} void Footer; }');
      expect(output).toContain('return <Card.FooterItem />;');
      expect(output).not.toContain('= Card');
      expect(output).not.toContain(`'${library}'`);
      expect(todos).toEqual([]);
    }
  });
});

describe("a block-scoped binding named like a library's import (#2391)", () => {
  it('hides the import in its block only', () => {
    // Pruning the import left the use outside the block reading a name
    // nothing declared.
    for (const [transform, library, name, local] of [
      [rbxTransform, 'rbx', 'Textarea', 'TextArea'],
      [rbcTransform, 'react-bulma-components', 'Box', 'BulmaBox'],
      [bloomerTransform, 'bloomer', 'Subtitle', 'SubTitle'],
    ] as const) {
      const { output, todos } = migrate(transform, [
        `import { ${name} } from '${library}';`,
        'export function g(x: boolean) {',
        `  if (x) { const ${name} = 1; console.log(${name}); }`,
        `  for (const ${name} of [1]) console.log(${name});`,
        `  try { g(x); } catch (e) { function ${name}() {} ${name}(); }`,
        `  return <${name}>{String(${name})}</${name}>;`,
        '}',
      ]);
      expect(output).toContain(
        `if (x) { const ${name} = 1; console.log(${name}); }`
      );
      expect(output).toContain(
        `for (const ${name} of [1]) console.log(${name});`
      );
      expect(output).toContain(
        `catch (e) { function ${name}() {} ${name}(); }`
      );
      // bloomer's Subtitle becomes `<SubTitle as="h2">`.
      expect(output).toMatch(
        new RegExp(`return <${local}( as="h2")?>\\{String\\(${local}\\)\\}</`)
      );
      expect(output).not.toContain(`'${library}'`);
      expect(todos).toEqual([]);
    }
  });

  it("reads a class expression's own name as the class, inside it", () => {
    for (const [transform, library] of [
      ...DESTRUCTURING,
      [bloomerTransform, 'bloomer'],
    ] as const) {
      // The parameter gives bestax's import another local, so a use
      // converted by mistake shows.
      const { output } = migrate(transform, [
        `import { Box } from '${library}';`,
        'export const C = class Box { static of = Box; render() { return <Box />; } };',
        'export const A = () => <Box />;',
        'export function q(Box: unknown) { return Box; }',
      ]);
      expect(output).toContain(
        'class Box { static of = Box; render() { return <Box />; } };'
      );
      expect(output).toContain('export const A = () => <BulmaBox />;');
      expect(output).toContain(
        'import { Box as BulmaBox } from "@allxsmith/bestax-bulma";'
      );
      expect(output).not.toContain(`'${library}'`);
    }
  });

  it('reads a declaration the scope table never holds', () => {
    // ast-types scans neither a `catch` body without a parameter nor a
    // static block, so these read as the import and were renamed with it.
    for (const [transform, library, name, local] of [
      [rbxTransform, 'rbx', 'Textarea', 'TextArea'],
      [rbcTransform, 'react-bulma-components', 'Box', 'BulmaBox'],
      [bloomerTransform, 'bloomer', 'Subtitle', 'SubTitle'],
    ] as const) {
      const { output } = migrate(transform, [
        `import { ${name} } from '${library}';`,
        'export function g() {',
        `  try { g(); } catch { const ${name} = 1; console.log(${name}); }`,
        `  return String(${name});`,
        '}',
        `export class K { static { let ${name} = 2; console.log(${name}); } }`,
      ]);
      expect(output).toContain(
        `catch { const ${name} = 1; console.log(${name}); }`
      );
      expect(output).toContain(
        `static { let ${name} = 2; console.log(${name}); }`
      );
      expect(output).toContain(`return String(${local});`);
    }
  });
});

describe('a `catch` with no parameter', () => {
  it("doesn't stop the file's migration", () => {
    // Reading its scope threw, for any name used in its body.
    for (const [transform, library] of [
      ...DESTRUCTURING,
      [bloomerTransform, 'bloomer'],
    ] as const) {
      const { output, todos } = migrate(transform, [
        `import { Notification } from '${library}';`,
        'export function Load() {',
        '  try { return null; } catch { return <Notification>Failed</Notification>; }',
        '}',
      ]);
      expect(output).toContain(
        'catch { return <Notification>Failed</Notification>; }'
      );
      expect(output).toContain(
        'import { Notification } from "@allxsmith/bestax-bulma";'
      );
      expect(todos).toEqual([]);
    }
    // bloomer reads whether `undefined` is shadowed for a falsy `href`.
    const { output } = migrate(bloomerTransform, [
      "import { LevelItem } from 'bloomer';",
      'export function Load() {',
      '  try { return null; } catch { return <LevelItem href={undefined}>x</LevelItem>; }',
      '}',
    ]);
    expect(output).toContain('catch { return <Level.Item>x</Level.Item>; }');
  });
});

describe('bulma-classes, which reads the bestax import and a joiner by binding', () => {
  it("reads a bestax part past a block's local of its name", () => {
    // Read through the block's `Card`, `Card.Content` was no part, and the
    // card stayed markup.
    const { output, todos } = migrate(bulmaClassesTransform, [
      'import { Card } from "@allxsmith/bestax-bulma";',
      'export const A = ({ x }: { x: boolean }) => {',
      '  if (x) { const Card = 1; void Card; }',
      '  return <div className="card"><Card.Content>x</Card.Content></div>;',
      '};',
    ]);
    expect(output).toContain(
      '  return <Card><Card.Content>x</Card.Content></Card>;'
    );
    expect(todos).toEqual([]);
  });

  it("reads a joiner past a block's local of its name", () => {
    const { output, todos } = migrate(bulmaClassesTransform, [
      "import clsx from 'clsx';",
      'export const A = ({ x }: { x: boolean }) => {',
      "  if (x) { const clsx = () => ''; void clsx; }",
      "  return <button className={clsx('button', x && 'is-primary')}>y</button>;",
      '};',
    ]);
    expect(output).toContain(
      "  return <Button className={clsx(x && 'is-primary')}>y</Button>;"
    );
    expect(todos).toEqual([]);
  });

  it('reads one in a `catch` with no parameter', () => {
    const { output } = migrate(bulmaClassesTransform, [
      "import clsx from 'clsx';",
      'export function L({ x }: { x: boolean }) {',
      '  try { return null; } catch {',
      "    return <button className={clsx('button', x && 'is-primary')}>y</button>;",
      '  }',
      '}',
    ]);
    expect(output).toContain(
      "    return <Button className={clsx(x && 'is-primary')}>y</Button>;"
    );
  });
});
