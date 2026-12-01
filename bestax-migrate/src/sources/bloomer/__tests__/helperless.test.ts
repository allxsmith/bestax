/**
 * bloomer's universal helpers on the bestax parts that take no helper props
 * (#2399): each becomes the Bulma class it stood for, through the loop rbx
 * and react-bulma-components share (`writeHelpersAsClasses`), or a TODO
 * naming that class where it can't be written. `Dropdown.Divider` takes no
 * props at all. `_shared/__tests__/helper-classes.test.ts` holds the three
 * sources to one rule for a literal; this file holds what only bloomer has.
 */

import transform from '../transform.js';
import {
  HELPER_CLASSES,
  RESPONSIVE_PROPS,
  UNIVERSAL_PROPS,
} from '../mapping.js';
import { runTransform } from '../../../runner.js';
import type { TodoEntry } from '../../../types.js';

function migrate(source: string) {
  const todos: TodoEntry[] = [];
  const { output } = runTransform(transform, 'case.tsx', source, {
    add: entry => todos.push(entry),
  });
  return { output: output ?? '', todos, rules: todos.map(t => t.rule) };
}

const heading = (attrs: string) =>
  `import { Panel, PanelHeading } from 'bloomer';\nexport const A = (p: any) => <Panel><PanelHeading ${attrs}>x</PanelHeading></Panel>;\n`;

describe('bloomer helpers on a part that takes no helper props (#2399)', () => {
  it('writes an isDisplay or isHidden that names one class as that class', () => {
    const { output, rules } = migrate(
      heading('isDisplay="flex" isHidden="mobile" isMarginless')
    );
    expect(rules).toEqual([]);
    expect(output).toContain(
      '<Panel.Heading className="is-flex is-hidden-mobile m-0">x</Panel.Heading>'
    );
    // A bare isHidden hid the element everywhere.
    const bare = migrate(heading('isHidden'));
    expect(bare.output).toContain(
      '<Panel.Heading className="is-hidden">x</Panel.Heading>'
    );
  });

  it('names the classes an array, object or dynamic value stood for', () => {
    for (const attr of [
      "isHidden={['mobile', 'tablet']}",
      "isDisplay={{ mobile: 'flex' }}",
      'isHidden={p.h}',
    ]) {
      const { output, todos } = migrate(heading(attr));
      expect([attr, todos.length]).toEqual([attr, 1]);
      expect(todos[0].message).toContain(
        `add the classes \`${attr}\` stood for`
      );
      expect(output).toContain('<Panel.Heading>x</Panel.Heading>');
    }
  });

  it('names every helper on Dropdown.Divider, which takes no props at all', () => {
    const { output, todos } = migrate(
      'import { DropdownDivider } from \'bloomer\';\nexport const A = (p: any) => <DropdownDivider isHidden="mobile" isPulled={p.side} id="d" />;\n'
    );
    expect(todos.map(t => t.rule)).toEqual([
      'prop:isHidden',
      'prop:isPulled',
      'component:DropdownDivider',
    ]);
    expect(todos[0].message).toContain(
      'so the `is-hidden-mobile` class this became cannot be set on it'
    );
    expect(todos[1].message).toContain('the `is-pulled-<side>` class');
    expect(todos[2].message).toContain('`id` was removed');
    expect(output).toContain('<Dropdown.Divider />');
  });

  it('knows a class for every universal helper but the ones other passes handle', () => {
    // `isFullWidth`, `tag` and `render` aren't helpers, and responsive.ts
    // reads `isDisplay` and `isHidden` everywhere else.
    const elsewhere = new Set(['isFullWidth', 'tag', 'render']);
    expect(Object.keys(HELPER_CLASSES).sort()).toEqual(
      [
        ...Object.keys(UNIVERSAL_PROPS).filter(name => !elsewhere.has(name)),
        ...Object.keys(RESPONSIVE_PROPS),
      ].sort()
    );
  });
});
