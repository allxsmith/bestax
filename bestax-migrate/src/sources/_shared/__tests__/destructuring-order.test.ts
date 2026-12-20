/**
 * A destructuring of an alias resolves the same wherever the alias is
 * declared (#2405). The pass read declarations in source order, so one in a
 * function above `const { Footer } = Card` found no alias: it wasn't taken
 * for a destructuring of the library, and the value-reference pass rewrote
 * its initialiser as a plain reference, `const { Item } = Card.Footer`, a
 * chain bestax doesn't have.
 */

import rbcTransform from '../../react-bulma-components/transform.js';
import rbxTransform from '../../rbx/transform.js';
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

const SOURCES = [
  [rbxTransform, 'rbx', 'rbx v2'],
  [rbcTransform, 'react-bulma-components', 'react-bulma-components v4'],
] as const;

describe('a destructuring of an alias declared later in the file (#2405)', () => {
  it('resolves through the alias', () => {
    // The issue's input: `Item` is bestax's `Card.FooterItem`.
    for (const [transform, library] of SOURCES) {
      const { output, todos } = migrate(transform, [
        `import { Card } from '${library}';`,
        'export function F() {',
        '  const { Item } = Footer;',
        '  return <Item />;',
        '}',
        'const { Footer } = Card;',
      ]);
      expect(output).toContain('  return <Card.FooterItem />;');
      expect(output).not.toContain('= Footer');
      expect(output).not.toContain('= Card');
      expect(output).not.toContain(`'${library}'`);
      expect(todos).toEqual([]);
    }
  });

  it('keeps both declarations where a name in the later-read one is unknown', () => {
    for (const [transform, library, known] of SOURCES) {
      const { output, todos } = migrate(transform, [
        `import { Card } from '${library}';`,
        'export function F() {',
        '  const { Item, Bogus } = Footer;',
        '  return <Bogus><Item /></Bogus>;',
        '}',
        'const { Footer } = Card;',
      ]);
      expect(output).toContain('  const { Item, Bogus } = Footer;');
      expect(output).toContain('const { Footer } = Card;');
      expect(output).toContain(`import { Card } from '${library}';`);
      expect(output).toContain('<Bogus><BulmaCard.FooterItem /></Bogus>');
      expect(todos.map(t => t.message)).toEqual([
        'could not resolve every name destructured from `Footer`; migrate the leftovers by hand',
        'kept for a destructuring of `Footer` that stays; migrate that one first',
        `\`Card.Footer.Bogus\` is not a known ${known} export; migrate it by hand`,
      ]);
    }
  });

  it('follows a chain declared bottom up', () => {
    for (const [transform, library] of SOURCES) {
      const { output, todos } = migrate(transform, [
        `import { Card } from '${library}';`,
        'export const A = () => <Title />;',
        'const { Title } = Header;',
        'const { Header } = Card;',
      ]);
      expect(output).toContain('export const A = () => <Card.Header.Title />;');
      expect(output).not.toContain('= Header');
      expect(output).not.toContain('= Card');
      expect(todos).toEqual([]);
    }
  });

  it('reads the nearer alias, even when it is declared later', () => {
    // `Header` in `F` is `F`'s own, declared below the line that reads it,
    // not the module's.
    for (const [transform, library, known] of SOURCES) {
      const { output, todos } = migrate(transform, [
        `import { Card, Panel } from '${library}';`,
        'const { Header } = Card;',
        'export const A = () => <Header />;',
        'export function F() {',
        '  const { Title } = Header;',
        '  const { Heading: Header } = Panel;',
        '  return <Title />;',
        '}',
      ]);
      expect(output).toContain('  const { Title } = Header;');
      expect(output).toContain('  const { Heading: Header } = Panel;');
      expect(output).toContain('export const A = () => <Card.Header />;');
      expect(todos.map(t => t.message)).toContain(
        `\`Panel.Heading.Title\` is not a known ${known} export; migrate it by hand`
      );
    }
  });
});
