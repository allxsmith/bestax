/**
 * react-bulma-components, rbx and bloomer each wrote a value helper's class
 * only for a truthy value, so a falsy one (`textSize={0}`, `textColor=""`)
 * set no class. It migrates to nothing (#2442), as RBC's falsy spacing does
 * (#2433), where it used to be written through as a value bestax's types
 * reject. `dropFalsy` on each source's table drives it.
 */

import bloomerTransform from '../../bloomer/transform.js';
import rbcTransform from '../../react-bulma-components/transform.js';
import rbxTransform from '../../rbx/transform.js';
import { runTransform } from '../../../runner.js';
import type { TodoEntry } from '../../../types.js';

type Transform = typeof rbcTransform;

function migrate(transform: Transform, imports: string, body: string) {
  const todos: TodoEntry[] = [];
  const { output } = runTransform(
    transform,
    'case.tsx',
    `${imports}\nexport const A = (p: any) => (${body});\n`,
    { add: entry => todos.push(entry) }
  );
  return { output: output ?? '', todos, rules: todos.map(t => t.rule) };
}

const rbc = (body: string) =>
  migrate(
    rbcTransform,
    "import { Box, Tag } from 'react-bulma-components';",
    body
  );
const rbx = (body: string) =>
  migrate(rbxTransform, "import { Box } from 'rbx';", body);
const bloomer = (body: string) =>
  migrate(bloomerTransform, "import { Box, Menu } from 'bloomer';", body);

describe('a falsy value helper writes nothing (#2442)', () => {
  it('react-bulma-components', () => {
    const { output, rules } = rbc(
      '<Box textSize={0} textColor="" display="" backgroundColor="" pull="" textAlign="" textWeight={false} textTransform="" textFamily="" colorVariant="" flexDirection="" alignItems="">x</Box>'
    );
    expect(rules).toEqual([]);
    expect(output).toContain('<Box>x</Box>');
  });

  it('react-bulma-components, in a breakpoint object', () => {
    const { output, rules } = rbc(
      "<Box mobile={{ textSize: 0, display: '', textAlign: '', invisible: false }} tablet={{ textSize: 0, display: 'flex' }}>x</Box>"
    );
    expect(rules).toEqual([]);
    expect(output).toContain('<Box displayTablet="flex">x</Box>');
  });

  it('react-bulma-components, on a part whose own prop takes the color', () => {
    // `Tag` takes no `textColor`, which would be a TODO, and keeps
    // `backgroundColor` as it is.
    const { output, rules } = rbc(
      '<Tag textColor="" backgroundColor="">x</Tag>'
    );
    expect(rules).toEqual([]);
    expect(output).toContain('<Tag>x</Tag>');
  });

  it('rbx, and in a breakpoint object', () => {
    const { output, rules } = rbx(
      '<Box textSize={0} textColor="" pull="" backgroundColor="" textAlign="" responsive={{ mobile: { textSize: { value: 0 }, display: { value: "" } } }}>x</Box>'
    );
    expect(rules).toEqual([]);
    expect(output).toContain('<Box>x</Box>');
  });

  it('bloomer, through a part map and through the universal one', () => {
    const { output, rules } = bloomer(
      '<><Box hasTextColor="" hasTextAlign="" isPulled="">x</Box><Menu hasTextColor="">y</Menu></>'
    );
    expect(rules).toEqual([]);
    expect(output).toContain('<Box>x</Box>');
    expect(output).toContain('<Menu>y</Menu>');
  });

  it('keeps a truthy value as it was', () => {
    expect(
      rbc('<Box textSize={4} textColor="primary">x</Box>').output
    ).toContain('<Box textSize="4" textColor="primary">x</Box>');
    expect(rbx('<Box textSize={4} pull="left">x</Box>').output).toContain(
      '<Box textSize="4" float="left">x</Box>'
    );
    expect(bloomer('<Box hasTextAlign="centered">x</Box>').output).toContain(
      '<Box textAlign="centered">x</Box>'
    );
  });

  it('keeps the override of a spread before it, where the prop keeps its name', () => {
    const { output, rules } = rbc(
      '<Box {...p} textSize={0} textColor="" pull="">x</Box>'
    );
    expect(rules).toEqual([]);
    // `pull` becomes `float`, a name the spread's `pull` doesn't share.
    expect(output).toContain(
      '<Box {...p} textSize={undefined} textColor={undefined}>x</Box>'
    );
    // `Tag` keeps `backgroundColor`, and takes no `textColor` to keep.
    const tag = rbc('<Tag {...p} backgroundColor="" textColor="">x</Tag>');
    expect(tag.rules).toEqual([]);
    expect(tag.output).toContain(
      '<Tag {...p} backgroundColor={undefined}>x</Tag>'
    );
  });

  it('keeps a dynamic value with the TODO that says a falsy one set nothing', () => {
    for (const run of [rbc, rbx]) {
      const { output, todos } = run('<Box textSize={p.s}>x</Box>');
      expect(todos.map(t => t.rule)).toEqual(['prop:textSize']);
      expect(todos[0].message).toContain(
        'leave the prop off where the value is falsy'
      );
      expect(output).toContain('<Box textSize={p.s}>x</Box>');
    }
    const align = rbc('<Box textAlign={p.a}>x</Box>');
    expect(align.todos.map(t => t.rule)).toEqual(['prop:textAlign']);
    expect(align.todos[0].message).toContain(
      "leave the prop off where the value is falsy (`''`)"
    );
  });
});
