/**
 * A decorator's arguments and a call's type arguments are references like
 * any other (#2451). ast-types' definitions leave out the fields Babel puts
 * them in, so `find` never reached them: `@decorate(Tab) class D {}` and
 * `decorate<Tab>()` stayed as written while the import they read was pruned.
 * A decorator runs outside what it decorates, so a class's or method's own
 * names don't bind in it.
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

/**
 * Each source, with a component whose bestax name differs from its own, and
 * one with no bestax counterpart. react-bulma-components' keep their names,
 * so a parameter of the same name gives bestax's import another local there.
 */
const SOURCES = [
  [rbxTransform, 'rbx', 'Tab', 'Tabs.Item', 'Tile'],
  [rbcTransform, 'react-bulma-components', 'Box', 'BulmaBox', 'Tile'],
  [bloomerTransform, 'bloomer', 'MenuLabel', 'Menu.Label', 'Tile'],
] as const;

describe("a decorator's arguments and a call's type arguments (#2451)", () => {
  it('migrate like any other reference', () => {
    for (const [transform, library, name, local] of SOURCES) {
      const { output, todos } = migrate(transform, [
        `import { ${name} } from '${library}';`,
        'declare function dec(...a: any[]): any;',
        `function q(${name}: unknown) { return ${name}; }`,
        `@dec(${name}) export class D {}`,
        `export const E = @dec(${name}) class {};`,
        'class M {',
        `  @dec(${name}) p = 1;`,
        `  @dec(${name}) static s = 2;`,
        `  constructor(@dec(${name}) x: any) {}`,
        '}',
        `export const c = dec<${name}>();`,
        `export const n = new Map<${name}, 0>();`,
        `export const t = dec<${name}>\`x\`;`,
        `export const j = <M<${name}> />;`,
        `@dec(<${name} />) export class X {}`,
      ]);
      expect(output).toContain(`@dec(<${local} />) export class X {}`);
      expect(output).toContain(`@dec(${local}) export class D {}`);
      expect(output).toContain(`export const E = @dec(${local}) class {};`);
      expect(output).toContain(`  @dec(${local}) p = 1;`);
      expect(output).toContain(`  @dec(${local}) static s = 2;`);
      expect(output).toContain(`  constructor(@dec(${local}) x: any) {}`);
      expect(output).toContain(`export const c = dec<${local}>();`);
      expect(output).toContain(`export const n = new Map<${local}, 0>();`);
      expect(output).toContain(`export const t = dec<${local}>\`x\`;`);
      expect(output).toContain(`export const j = <M<${local}> />;`);
      expect(output).not.toContain(`'${library}'`);
      expect(todos).toEqual([]);
    }
  });

  it('keep the import, with a TODO, where they name what has no counterpart', () => {
    for (const [transform, library, , , none] of SOURCES) {
      const { output, todos } = migrate(transform, [
        `import { ${none} } from '${library}';`,
        'declare function dec(...a: any[]): any;',
        `@dec(${none}) export class D {}`,
        `export const c = dec<${none}>();`,
        `@dec(<${none} />) export class E {}`,
      ]);
      expect(output).toContain(`import { ${none} } from '${library}';`);
      expect(output).toContain(`@dec(${none})`);
      expect(output).toContain(`export const c = dec<${none}>();`);
      expect(output).toContain(`@dec(<${none} />)`);
      expect(todos.map(t => t.rule)).toEqual([
        `component:${none}`,
        'value-reference',
        'value-reference',
      ]);
    }
  });

  it("read outside what they decorate, where the class's or method's names don't bind", () => {
    const { output } = migrate(rbxTransform, [
      "import { Tab } from 'rbx';",
      'declare function dec(...a: any[]): any;',
      'export const E = @dec(Tab) class Tab {};',
      'class M {',
      '  @dec(Tab) m(Tab: any) { return Tab; }',
      '  @dec<Tab>() g<Tab>(x: Tab) { return x; }',
      '  constructor(@dec(Tab) Tab: any) {}',
      '}',
      '@dec<Tab>() class G<Tab> { v?: Tab; }',
    ]);
    expect(output).toContain('export const E = @dec(Tabs.Item) class Tab {};');
    expect(output).toContain('  @dec(Tabs.Item) m(Tab: any) { return Tab; }');
    expect(output).toContain(
      '  @dec<Tabs.Item>() g<Tab>(x: Tab) { return x; }'
    );
    expect(output).toContain('  constructor(@dec(Tabs.Item) Tab: any) {}');
    expect(output).toContain('@dec<Tabs.Item>() class G<Tab> { v?: Tab; }');
  });

  it("give bestax's import another name beside a local a decorator declares", () => {
    // Unseen, the decorator's `Tabs` took the import's name, and its `Tab`
    // became `Tabs.Item`, reading the local.
    const { output } = migrate(rbxTransform, [
      "import { Tab } from 'rbx';",
      'declare function dec(...a: any[]): any;',
      'export const a = <Tab />;',
      '@dec(() => { const Tabs = 0; return [Tabs, Tab]; }) export class F {}',
    ]);
    expect(output).toContain(
      'import { Tabs as BulmaTabs } from "@allxsmith/bestax-bulma";'
    );
    expect(output).toContain('return [Tabs, BulmaTabs.Item];');
    // A function or class expression's own name binds inside it the same way.
    for (const expression of [
      'function Tabs() { return Tab; }',
      'class Tabs { static of = Tab; }',
    ]) {
      const { output: named } = migrate(rbxTransform, [
        "import { Tab } from 'rbx';",
        'declare function dec(...a: any[]): any;',
        'export const a = <Tab />;',
        `@dec(${expression}) export class F {}`,
      ]);
      expect(named).toContain(
        'import { Tabs as BulmaTabs } from "@allxsmith/bestax-bulma";'
      );
      expect(named).toContain('BulmaTabs.Item');
    }
  });

  it("give bestax's import another name beside any parameter of its name", () => {
    // A method's, an object method's, a catch clause's and a parameter
    // property's parameter weren't reserved, so `Tab` inside one became
    // `Tabs.Item`, reading the parameter.
    for (const holder of [
      'export class K { m(Tabs: any) { return Tab; } }',
      'export const o = { m(Tabs: any) { return Tab; } };',
      'export function c() { try { return 0; } catch (Tabs) { return Tab; } }',
      'export class P { constructor(private Tabs: any) { void Tab; } }',
    ]) {
      const { output } = migrate(rbxTransform, [
        "import { Tab } from 'rbx';",
        'export const a = <Tab />;',
        holder,
      ]);
      expect(output).toContain(
        'import { Tabs as BulmaTabs } from "@allxsmith/bestax-bulma";'
      );
      expect(output).toContain('BulmaTabs.Item;');
    }
  });

  it('count as uses of a destructured alias, which converts there too', () => {
    // Pruning the declaration left `@dec(Footer)` reading nothing.
    for (const [transform, library] of [
      [rbxTransform, 'rbx'],
      [rbcTransform, 'react-bulma-components'],
    ] as const) {
      const { output, todos } = migrate(transform, [
        `import { Card } from '${library}';`,
        'const { Footer } = Card;',
        'declare function dec(...a: any[]): any;',
        'export const A = () => <Footer />;',
        '@dec(Footer) export class F {}',
        'export const c = dec<Footer>();',
      ]);
      expect(output).toContain('@dec(Card.Footer) export class F {}');
      expect(output).toContain('export const c = dec<Card.Footer>();');
      expect(output).not.toContain('= Card');
      expect(output).not.toContain(`'${library}'`);
      expect(todos).toEqual([]);
    }
  });
});
