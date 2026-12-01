/**
 * react-bulma-components wrote a spacing class only for a truthy value
 * (`[`m-${m}`]: m`), so `m={0}` set none. A falsy spacing value migrates to
 * nothing (#2433) on a part that takes helper props, a part that takes none,
 * and a component that becomes plain markup, and one the codemod can't read
 * stays as written with a TODO.
 */

import transform from '../transform.js';
import { runTransform } from '../../../runner.js';
import type { TodoEntry } from '../../../types.js';

function migrate(body: string) {
  const todos: TodoEntry[] = [];
  const { output } = runTransform(
    transform,
    'case.tsx',
    `import { Box, Form, Panel } from 'react-bulma-components';\nexport const A = (p: any) => (${body});\n`,
    { add: entry => todos.push(entry) }
  );
  return { output: output ?? '', todos, rules: todos.map(t => t.rule) };
}

describe('react-bulma-components falsy spacing (#2433)', () => {
  it('writes nothing for a falsy value on a part that takes helper props', () => {
    const { output, rules } = migrate(
      '<Box m={0} mb={false} p="" px={0} mt={2} pt="3">x</Box>'
    );
    expect(rules).toEqual([]);
    expect(output).toContain('<Box mt="2" pt="3">x</Box>');
  });

  it('lets marginless and paddingless write the zero beside one, in either order', () => {
    for (const attrs of [
      'marginless m={0} p={0} paddingless',
      'm={0} marginless paddingless p={0}',
    ]) {
      const { output, rules } = migrate(`<Box ${attrs}>x</Box>`);
      expect([attrs, rules]).toEqual([attrs, []]);
      expect(output).toContain('<Box m="0" p="0">x</Box>');
    }
  });

  it("keeps the override of a spread before it, which the spread's own value would take", () => {
    const after = migrate('<Box {...p} mb={0} mt={0}>x</Box>');
    expect(after.rules).toEqual([]);
    expect(after.output).toContain(
      '<Box {...p} mb={undefined} mt={undefined}>x</Box>'
    );
    // A spread after it wins either way.
    expect(migrate('<Box mb={0} {...p}>x</Box>').output).toContain(
      '<Box {...p}>x</Box>'
    );
    // Plain markup can't carry it, so it is named as before.
    expect(migrate('<Form.Help {...p} mb={0}>x</Form.Help>').rules).toEqual([
      'plain-element',
    ]);
  });

  it('writes nothing on a part that takes none, as before', () => {
    const { output, rules } = migrate(
      '<Panel><Panel.Header mb={0} mt={2}>x</Panel.Header></Panel>'
    );
    expect(rules).toEqual([]);
    expect(output).toContain(
      '<Panel.Heading className="mt-2">x</Panel.Heading>'
    );
  });

  it('drops it with no TODO on a component that becomes plain markup', () => {
    const { output, rules } = migrate('<Form.Help mb={0}>x</Form.Help>');
    expect(rules).toEqual([]);
    expect(output).toContain('<p className="help">x</p>');
    // A truthy one is still a helper the plain element can't carry.
    expect(migrate('<Form.Help mb={2}>x</Form.Help>').rules).toEqual([
      'plain-element',
    ]);
  });

  it('keeps a value it cannot read, with a TODO that says a falsy one set nothing', () => {
    const { output, todos } = migrate('<Box mb={p.gap}>x</Box>');
    expect(todos.map(t => t.rule)).toEqual(['prop:mb']);
    expect(todos[0].message).toContain(
      'leave the prop off where the value is falsy'
    );
    expect(output).toContain('<Box mb={p.gap}>x</Box>');
  });
});
