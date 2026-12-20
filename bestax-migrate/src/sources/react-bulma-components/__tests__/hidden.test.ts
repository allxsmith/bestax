/**
 * react-bulma-components' `Element` reads no `hidden` prop, so `hidden`
 * reached the DOM as HTML's own attribute. It stays that attribute (#2434) on
 * a part that takes helper props, a part that takes none, and a component
 * that becomes plain markup. `Dropdown.Divider`, which takes no props at all,
 * drops it with the rest (`helperless.test.ts`).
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
  return { output: output ?? '', rules: todos.map(t => t.rule) };
}

describe('react-bulma-components hidden (#2434)', () => {
  it('stays the HTML attribute on a part that takes helper props', () => {
    for (const hidden of ['hidden', 'hidden={p.h}', 'hidden={false}']) {
      const { output, rules } = migrate(`<Box ${hidden}>x</Box>`);
      expect([hidden, rules]).toEqual([hidden, []]);
      expect(output).toContain(`<Box ${hidden}>x</Box>`);
      expect(output).not.toContain('visibility');
    }
  });

  it('stays the HTML attribute on a part that takes none', () => {
    const { output, rules } = migrate(
      '<Panel><Panel.Header hidden>x</Panel.Header></Panel>'
    );
    expect(rules).toEqual([]);
    expect(output).toContain('<Panel.Heading hidden>x</Panel.Heading>');
  });

  it('stays the HTML attribute on a component that becomes plain markup', () => {
    const { output, rules } = migrate('<Form.Help hidden>x</Form.Help>');
    expect(rules).toEqual([]);
    expect(output).toContain('<p className="help" hidden>x</p>');
  });
});
