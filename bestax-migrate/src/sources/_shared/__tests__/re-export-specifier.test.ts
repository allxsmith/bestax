/**
 * A re-export the value-reference pass writes as bestax's flat name keeps
 * what the specifier said about the module's export (#2383): its public name,
 * which ES2022 lets be a string, and a `type` on the specifier. Rebuilt from
 * the public name's text alone, a string name came out empty
 * (`export { TextArea as  }`, which doesn't parse) and a type-only export
 * became a value export.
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

describe('a re-export written as a bestax name (#2383)', () => {
  it('keeps a string public name', () => {
    for (const [transform, library, from, to] of [
      [rbxTransform, 'rbx', 'Textarea', 'TextArea'],
      [rbcTransform, 'react-bulma-components', 'Columns', 'Columns'],
      [bloomerTransform, 'bloomer', 'Subtitle', 'SubTitle'],
    ] as const) {
      const { output, todos } = migrate(transform, [
        `import { ${from} } from '${library}';`,
        `export { ${from} as 'x-y' };`,
      ]);
      expect(output).toContain(`export { ${to} as 'x-y' };`);
      expect(output).not.toContain(`'${library}'`);
      expect(todos).toEqual([]);
    }
  });

  it('keeps a `type` on the specifier', () => {
    for (const [transform, library, from, to] of [
      [rbxTransform, 'rbx', 'Textarea', 'TextArea'],
      [rbcTransform, 'react-bulma-components', 'Columns', 'Columns'],
      [bloomerTransform, 'bloomer', 'Subtitle', 'SubTitle'],
    ] as const) {
      const { output } = migrate(transform, [
        `import { ${from} } from '${library}';`,
        `export { type ${from}, type ${from} as 'x-y', ${from} as Value };`,
      ]);
      // react-bulma-components' Columns keeps its name.
      const named = to === from ? to : `${to} as ${from}`;
      expect(output).toContain(
        `export { type ${named}, type ${to} as 'x-y', ${to} as Value };`
      );
    }
  });

  it('does the same for a re-exported destructured name', () => {
    // A name destructured from a component is re-exported the same way, its
    // declaration pruned.
    for (const [transform, library, root, name, to] of [
      [rbxTransform, 'rbx', 'Column', 'Group', 'Columns'],
      [rbcTransform, 'react-bulma-components', 'Icon', 'Text', 'IconText'],
    ] as const) {
      const { output, todos } = migrate(transform, [
        `import { ${root} } from '${library}';`,
        `const { ${name} } = ${root};`,
        `export { type ${name} };`,
        `export { ${name} as 'x-y' };`,
      ]);
      expect(output).toContain(`export { type ${to} as ${name} };`);
      expect(output).toContain(`export { ${to} as 'x-y' };`);
      expect(output).not.toContain(`= ${root}`);
      expect(output).not.toContain(`'${library}'`);
      expect(todos).toEqual([]);
    }
  });

  it('leaves a declaration-level `type` where it was', () => {
    const { output } = migrate(rbxTransform, [
      "import { Textarea } from 'rbx';",
      "export type { Textarea, Textarea as 'x-y' };",
    ]);
    expect(output).toContain(
      "export type { TextArea as Textarea, TextArea as 'x-y' };"
    );
  });
});
