/**
 * A type parameter, and an `infer` name, binds a type of its name inside its
 * declaration (#2446). ast-types scopes neither, so a type that read one was
 * read as the library import named like it and rewritten:
 * `type G<Tab> = Tab[]` became `type G<Tab> = Tabs.Item[]`. A type parameter
 * names only types, so a value of the same name inside the declaration still
 * reads the import, and converts.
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
 * Each source, with a component whose bestax local differs from its name:
 * react-bulma-components' keep their names, so a parameter of the same name
 * gives bestax's import another local there.
 */
const SOURCES = [
  [rbxTransform, 'rbx', 'Tab', 'Tabs.Item'],
  [rbcTransform, 'react-bulma-components', 'Box', 'BulmaBox'],
  [bloomerTransform, 'bloomer', 'MenuLabel', 'Menu.Label'],
] as const;

/** Declarations whose own type parameter, or `infer` name, is `name`. */
const generics = (name: string) => [
  `type G<${name}> = ${name}[];`,
  `type I<X> = X extends (infer ${name})[] ? ${name} : never;`,
  `export function f<${name}>(x: ${name}): ${name} { return x; }`,
  `export class K<${name}> implements Iterable<${name}> { v?: ${name}; [Symbol.iterator]: any; }`,
  `interface J<${name}> extends Array<${name}> { w: ${name} }`,
  `export const r = <${name},>(x: ${name}) => x;`,
  `type M<K extends string> = { [${name} in K]: ${name} };`,
  `type IC<X> = X extends (infer U extends { item: infer ${name} }) ? [U, ${name}] : never;`,
  `type IO<X> = X extends (infer ${name} extends { next?: ${name} }) ? ${name} : never;`,
];

describe('a type parameter named like an import (#2446)', () => {
  it('binds the types inside its declaration', () => {
    for (const [transform, library, name, local] of SOURCES) {
      const { output, todos } = migrate(transform, [
        `import { ${name} } from '${library}';`,
        `export const A = () => <${name} />;`,
        `function q(${name}: unknown) { return ${name}; }`,
        ...generics(name),
      ]);
      for (const line of generics(name)) expect(output).toContain(line);
      expect(output).toContain(`<${local} />`);
      expect(output).not.toContain(`'${library}'`);
      expect(todos).toEqual([]);
    }
  });

  it('leaves a value inside it, and a type outside it, reading the import', () => {
    // An `infer` binds in its own conditional's true branch only.
    for (const [transform, library, name, local] of SOURCES) {
      const { output } = migrate(transform, [
        `import { ${name} } from '${library}';`,
        `function q(${name}: unknown) { return ${name}; }`,
        `export function h<${name}>() { return <${name} />; }`,
        `export const v = <${name},>() => ${name};`,
        `type O<X> = X extends (infer ${name})[] ? X : ${name};`,
        `type N<X, Y> = X extends (Y extends infer ${name} ? ${name} : 0) ? ${name} : 0;`,
        // A mapped type's key binds outside its own constraint only.
        `type P = { [${name} in keyof ${name}]: 0 };`,
      ]);
      expect(output).toContain(`type P = { [${name} in keyof ${local}]: 0 };`);
      expect(output).toContain(
        `type N<X, Y> = X extends (Y extends infer ${name} ? ${name} : 0) ? ${local} : 0;`
      );
      expect(output).toContain(
        `export function h<${name}>() { return <${local} />; }`
      );
      expect(output).toContain(`export const v = <${name},>() => ${local};`);
      expect(output).toContain(
        `type O<X> = X extends (infer ${name})[] ? X : ${local};`
      );
    }
  });

  it('binds the types inside its declaration where it names an alias', () => {
    for (const [transform, library] of [
      [rbxTransform, 'rbx'],
      [rbcTransform, 'react-bulma-components'],
    ] as const) {
      const { output, todos } = migrate(transform, [
        `import { Card } from '${library}';`,
        'const { Footer } = Card;',
        'export const A = () => <Footer />;',
        'type F<Footer> = { a: Footer };',
        'type I<X> = X extends { a: infer Footer } ? Footer : never;',
      ]);
      expect(output).toContain('type F<Footer> = { a: Footer };');
      expect(output).toContain(
        'type I<X> = X extends { a: infer Footer } ? Footer : never;'
      );
      expect(output).toContain('<Card.Footer />');
      expect(output).not.toContain('= Card');
      expect(todos).toEqual([]);
    }
  });
});
