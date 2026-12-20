/**
 * Value-reference regressions found by review of the rbx source: three
 * defects the rbx transform had already been fixed for, which this source
 * still carried. Each produced a silent break — a chain bestax does not
 * expose, a stranded import, or a renamed object key — with no TODO to warn
 * the user, and none of the 17 fixture pairs reached the code path.
 */

import transform from '../transform.js';
import { makeApi, runTransform } from '../../../runner.js';
import type { TodoEntry } from '../../../types.js';

function migrate(source: string) {
  const todos: TodoEntry[] = [];
  const { output } = runTransform(transform, 'c.tsx', source, {
    add: entry => todos.push(entry),
  });
  return { output: output ?? source, todos };
}

describe('member-expression value references', () => {
  it('resolves the whole chain, not just its first valid prefix', () => {
    // `Card.Footer` resolves on its own, so stopping there left the tail
    // `.Item` pointing at a compound bestax has no such thing as.
    const { output } = migrate(
      `import { Card } from 'react-bulma-components';\nconst C = Card.Footer.Item;\n`
    );
    expect(output).toContain('const C = Card.FooterItem;');
    expect(output).not.toContain('Card.Footer.Item');
  });

  it('rewrites a flat target across the whole chain', () => {
    const { output } = migrate(
      `import { Icon } from 'react-bulma-components';\nconst C = Icon.Text;\n`
    );
    expect(output).toContain('const C = IconText;');
  });

  it('maps a namespace member instead of stranding the import', () => {
    // `const C = RBC.Box` used to be treated as an opaque namespace value:
    // the reference stayed, the import was retained, and dependency migration
    // then removed the package out from under it.
    const { output } = migrate(
      `import * as RBC from 'react-bulma-components';\nconst C = RBC.Box;\n`
    );
    expect(output).toContain('from "@allxsmith/bestax-bulma"');
    expect(output).toContain('const C = Box;');
    expect(output).not.toContain('RBC.Box');
    expect(output).not.toContain("'react-bulma-components'");
  });

  it('still pins the import for a bare namespace reference', () => {
    const { output } = migrate(
      `import * as RBC from 'react-bulma-components';\nconsole.log(RBC);\n`
    );
    expect(output).toContain("'react-bulma-components'");
  });

  it('leaves a name that reads no import: a `?.` property, a key named like the namespace', () => {
    const { output, todos } = migrate(
      "import { Icon } from 'react-bulma-components';\n" +
        "import * as RBC from 'react-bulma-components';\n" +
        'export const read = (p: any) => [p.Icon, p?.Icon];\n' +
        'export const keys = { RBC() { return 1; }, RBC: 2 };\n' +
        'export const C = Icon.Text;\nexport const B = RBC.Box;\n'
    );
    expect(todos).toEqual([]);
    expect(output).toContain('[p.Icon, p?.Icon]');
    expect(output).toContain('{ RBC() { return 1; }, RBC: 2 }');
  });

  it('keeps a namespace used as a computed key, and says so', () => {
    const { output, todos } = migrate(
      "import * as RBC from 'react-bulma-components';\nexport const o = { [RBC]: 1 };\n"
    );
    expect(todos.map(t => t.rule)).toEqual(['value-reference']);
    expect(output).toContain("import * as RBC from 'react-bulma-components';");
  });

  it('keeps a named import a computed key reads, and says so', () => {
    // The key is the component as a string, which converting would change.
    const { output, todos } = migrate(
      "import { Box } from 'react-bulma-components';\nexport const o = { [Box]: 1 };\nexport const A = () => <Box>x</Box>;\n"
    );
    expect(todos.map(t => t.message)).toEqual([
      '`Box` is read here as written; migrate this use by hand',
    ]);
    expect(output).toContain('{ [Box]: 1 }');
    expect(output).toContain("import { Box } from 'react-bulma-components';");
    // The element beside it converts under a name of its own.
    expect(output).toContain('<BulmaBox>x</BulmaBox>');
  });

  it('flags an unmappable namespace member rather than rewriting it', () => {
    const { todos } = migrate(
      `import * as RBC from 'react-bulma-components';\nconst C = RBC.NotAThing;\n`
    );
    expect(todos.some(t => t.rule === 'value-reference')).toBe(true);
  });
});

describe('object shorthand properties', () => {
  it('expands rather than renaming the object key', () => {
    // `{ Textarea }` became `{ TextArea }`, silently changing the object's
    // public shape: every `m.Textarea` caller started reading undefined.
    const { output } = migrate(
      `import { Form } from 'react-bulma-components';\nconst { Textarea } = Form;\nconst m = { Textarea };\n`
    );
    expect(output).toContain('{ Textarea: TextArea }');
  });

  it('expands a shorthand whose alias maps to a renamed component', () => {
    const { output } = migrate(
      `import { Button } from 'react-bulma-components';\nconst { Group } = Button;\nconst m = { Group };\n`
    );
    expect(output).toContain('{ Group: Buttons }');
  });

  it('resolves the shorthand through its alias path, not the root', () => {
    // Reading the root's mapping here emitted `{ Footer: Card }` — the wrong
    // component under the right key.
    const { output } = migrate(
      `import { Card } from 'react-bulma-components';\nconst { Footer } = Card;\nconst m = { Footer };\n`
    );
    expect(output).toContain('{ Footer: Card.Footer }');
  });

  it('leaves a shorthand alone when the name needs no rewrite', () => {
    const { output } = migrate(
      `import { Box } from 'react-bulma-components';\nconst m = { Box };\n`
    );
    expect(output).toContain('{ Box }');
  });

  it('emits exactly one TODO for an unmappable shorthand', () => {
    // The key and value are distinct nodes, so the walker reaches the
    // property twice; without the handled-set the second visit emitted a
    // spurious second TODO and retained a root that needed no retaining.
    const { todos } = migrate(
      `import { Tile } from 'react-bulma-components';\nconst m = { Tile };\n`
    );
    expect(todos.filter(t => t.rule === 'value-reference')).toHaveLength(1);
  });

  it('does not touch a non-shorthand key that merely shares the name', () => {
    const { output } = migrate(
      `import { Box } from 'react-bulma-components';\nconst m = { Box: 1 };\n`
    );
    expect(output).toContain('{ Box: 1 }');
  });
});

describe('binding resolution', () => {
  it('leaves a local that shadows the import alone', () => {
    // Resolving by identifier text rewrote a shadowing parameter as though it
    // were the library's component, repointing the code at a different
    // object -- and renamed the destructured parameter alongside it.
    const { output } = migrate(
      [
        `import { Card } from 'react-bulma-components';`,
        'function F({ Card }) { return <Card.Footer.Item/>; }',
        'export const G = () => <Card.Footer.Item/>;',
      ].join('\n')
    );
    expect(output).toContain(
      'function F({ Card }) { return <Card.Footer.Item/>; }'
    );
    // The module-level reference still migrates.
    expect(output).toMatch(/<Bulma?Card\.FooterItem\/>/);
  });

  it('leaves a shadowing local const alone', () => {
    const { output } = migrate(
      [
        `import { Box } from 'react-bulma-components';`,
        'function F() { const Box = 1; return Box; }',
        'export const G = () => <Box/>;',
      ].join('\n')
    );
    expect(output).toContain('const Box = 1;');
  });

  it('still migrates an alias destructured inside a function', () => {
    // The alias pass walks declarators at any depth, so the scope guard must
    // compare against the scope the alias was collected in, not the module.
    const { output } = migrate(
      [
        `import { Card } from 'react-bulma-components';`,
        'export function F(){ const { Header } = Card; return <Header.Title/>; }',
      ].join('\n')
    );
    expect(output).toContain('Card.Header.Title');
  });

  it('rebuilds the full chain through a destructured alias', () => {
    // The equal-target branch renamed `Header` to `Card`, so `Header.Title`
    // collapsed to `Card.Title` -- a segment silently dropped.
    const { output } = migrate(
      [
        `import { Card } from 'react-bulma-components';`,
        'const { Header } = Card;',
        'const T = Header.Title;',
      ].join('\n')
    );
    expect(output).toContain('const T = Card.Header.Title;');
  });
});

describe('bestax import assembly', () => {
  it('does not merge named specifiers into a namespace import', () => {
    // `import * as Bulma, { Box } from ...` is not valid JavaScript, so the
    // whole file stopped parsing after a migration that reported success.
    const { output } = migrate(
      [
        `import * as Bulma from '@allxsmith/bestax-bulma';`,
        `import * as RBC from 'react-bulma-components';`,
        'const C = RBC.Box;',
        'export const x = <Bulma.Button/>;',
      ].join('\n')
    );
    expect(output).not.toMatch(/import \* as \w+,/);
    expect(output).toContain('const C = Box;');
  });

  it('still merges into an existing all-named bestax import', () => {
    const { output } = migrate(
      [
        `import { Button } from '@allxsmith/bestax-bulma';`,
        `import { Box } from 'react-bulma-components';`,
        'export const x = <><Button/><Box/></>;',
      ].join('\n')
    );
    expect(output.match(/from ["']@allxsmith\/bestax-bulma["']/g)).toHaveLength(
      1
    );
  });
});

describe('a member chain rebuilt beside a name it ends in (#2370)', () => {
  it('writes each chain once', () => {
    // The old chain's last name then read as the alias by that name, and was
    // rewritten into the new chain: `Card.Dropdown.Item`.
    const { output, todos } = migrate(
      [
        "import { Card, Dropdown } from 'react-bulma-components';",
        'const { Item } = Dropdown;',
        'const { Footer } = Card;',
        'export const named = <Item />;',
        'export const chains = [Card.Footer.Item, Footer.Item];',
        "export const keyed = [Card.Footer.Item['displayName'], Footer.Item[0]];",
      ].join('\n')
    );
    expect(output).toContain(
      'export const chains = [Card.FooterItem, Card.FooterItem];\n' +
        "export const keyed = [Card.FooterItem['displayName'], Card.FooterItem[0]];"
    );
    expect(todos).toEqual([]);
  });

  it('writes a chain whose target spells it the same way once', () => {
    // A namespace chain and an alias chain whose bestax target is the same
    // path take their own branches, and their stale last name read as the
    // alias by that name: `Card.Card.Footer`, `Card.Header.Card.Header.Title`.
    const { output, todos } = migrate(
      [
        "import * as R from 'react-bulma-components';",
        "import { Card } from 'react-bulma-components';",
        'const { Footer, Header } = Card;',
        'const { Title } = Header;',
        'export const named = [<Footer />, <Title />];',
        'export const chains = [R.Card.Footer, Header.Title];',
      ].join('\n')
    );
    expect(output).toContain(
      'export const chains = [Card.Footer, Card.Header.Title];'
    );
    expect(todos).toEqual([]);
  });
});

describe('alias scoping and retained partial roots', () => {
  it('keeps two same-named aliases in separate scopes apart', () => {
    const { output } = migrate(
      [
        `import { Card, Panel } from 'react-bulma-components';`,
        'export function A(){ const { Header } = Card; return <Header.Title/>; }',
        'export function B(){ const { Header } = Panel; return <Header/>; }',
      ].join('\n')
    );
    expect(output).toContain('Card.Header.Title');
    expect(output).toContain('Panel.Heading');
  });

  it('aliases the bestax root when a partial root is retained', () => {
    const { output } = migrate(
      [
        `import { Icon } from 'react-bulma-components';`,
        'export const a = <Icon/>;',
        'export const b = <Icon.Unknown/>;',
      ].join('\n')
    );
    expect(output).toMatch(/Icon as Bulma\w+/);
    expect(output).toMatch(
      /import \{ Icon \} from ["']react-bulma-components["']/
    );
  });
});

describe('an alias shadowed by a nearer binding', () => {
  it('leaves a parameter that shadows a module-level alias alone', () => {
    const { output } = migrate(
      [
        `import { Card } from 'react-bulma-components';`,
        'const { Header } = Card;',
        'export const A = () => <Header.Title/>;',
        'export function F(Header) { return <Header.Title/>; }',
      ].join('\n')
    );
    expect(output).toContain('<Card.Header.Title/>');
    expect(output).toContain('function F(Header) { return <Header.Title/>; }');
  });
});

describe('a destructuring the pass keeps (#2350)', () => {
  /** The output, which must parse: a rewritten pattern did not. */
  function kept(lines: string[]) {
    const result = migrate(lines.join('\n'));
    expect(() => makeApi().j(result.output)).not.toThrow();
    return result;
  }

  it("leaves the pattern alone and keeps the library's root for it", () => {
    const { output, todos } = kept([
      "import { Card } from 'react-bulma-components';",
      'const { Header, Bogus } = Card;',
      'export const A = () => <Card><Header /><Bogus /></Card>;',
    ]);
    expect(output).toContain('const { Header, Bogus } = Card;');
    expect(output).toContain("import { Card } from 'react-bulma-components';");
    expect(output).toContain(
      'import { Card as BulmaCard } from "@allxsmith/bestax-bulma";'
    );
    expect(output).toContain(
      '<BulmaCard><BulmaCard.Header /><Bogus /></BulmaCard>'
    );
    expect(todos.map(t => t.rule)).toEqual(['imports', 'unknown-component']);
  });

  it('keeps a destructuring by computed key, which names no member', () => {
    // `[Footer]` is whatever the local `Footer` holds, not `Card.Footer`.
    const { output, todos } = kept([
      "import { Card } from 'react-bulma-components';",
      "const Footer = 'Header';",
      'const { [Footer]: H } = Card;',
      'export const keys = { [H]: 1 };',
      'export const B = () => <Card />;',
    ]);
    expect(output).toContain('const { [Footer]: H } = Card;');
    expect(output).toContain("import { Card } from 'react-bulma-components';");
    expect(output).toContain('export const keys = { [H]: 1 };');
    expect(todos.map(t => t.rule)).toEqual(['imports']);
  });

  it('keeps a rest element and a re-export as written', () => {
    for (const [declaration, use] of [
      ['const { Input, ...rest } = Form;', 'export const A = () => <Input />;'],
      ['const { Header } = Card;', 'export { Header };'],
    ]) {
      const root = declaration.split('= ')[1].replace(';', '');
      const { output } = kept([
        `import { ${root} } from 'react-bulma-components';`,
        declaration,
        use,
      ]);
      expect(output).toContain(declaration);
      expect(output).toContain(
        `import { ${root} } from 'react-bulma-components';`
      );
    }
  });

  it('keeps the declaration a kept one reads, wherever it reads it', () => {
    // Pruning `const { Footer } = Card` left the kept declarations reading a
    // name nothing declared.
    const { output, todos } = kept([
      "import { Card } from 'react-bulma-components';",
      'const { Footer } = Card;',
      'const { Item, Bogus } = Footer;',
      'export function F({ Card }: any) {',
      '  const { Item: I, Bogus: B } = Footer;',
      '  return <Bogus>{String(Card)}{String(I)}{String(B)}</Bogus>;',
      '}',
      'export const A = () => <Footer><Item>x</Item><Bogus /></Footer>;',
    ]);
    expect(output).toContain('const { Footer } = Card;');
    expect(output).toContain('const { Item, Bogus } = Footer;');
    expect(output).toContain('const { Item: I, Bogus: B } = Footer;');
    expect(output).toContain("import { Card } from 'react-bulma-components';");
    expect(todos.filter(t => t.rule === 'imports').map(t => t.message)).toEqual(
      [
        'could not resolve every name destructured from `Footer`; migrate the leftovers by hand',
        'could not resolve every name destructured from `Footer`; migrate the leftovers by hand',
        'kept for a destructuring of `Footer` that stays; migrate that one first',
      ]
    );
  });

  it('leaves alone a destructuring of a local named like the import (#2363)', () => {
    const { output, todos } = kept([
      "import { Card } from 'react-bulma-components';",
      'export function F({ Card }: any) {',
      '  const { Header } = Card;',
      '  return <Header />;',
      '}',
      'export const G = () => <Card />;',
    ]);
    expect(output).toContain(
      '  const { Header } = Card;\n  return <Header />;'
    );
    expect(output).toContain('<BulmaCard />');
    expect(output).not.toContain("'react-bulma-components'");
    expect(todos).toEqual([]);
  });

  it('keeps the declaration a kept one reads, not a block one of its name', () => {
    // The block's `Footer` binds in the block only (#2391), so the kept
    // declaration reads the function's, and the block's goes.
    const { output } = kept([
      "import { Card } from 'react-bulma-components';",
      'export function F(x: boolean) {',
      '  if (x) { const { Footer } = Card; return <Footer />; }',
      '  const { Footer } = Card;',
      '  const { Item, Bogus } = Footer;',
      '  return <Bogus><Item /></Bogus>;',
      '}',
    ]);
    expect(output).toContain('    return <BulmaCard.Footer />;');
    expect(output).toContain(
      'that stays; migrate that one first\n  const { Footer } = Card;'
    );
    expect(output.match(/const \{ Footer \} = Card;/g)).toHaveLength(1);
  });

  it('says a declaration kept only for a re-export is kept for it', () => {
    const { todos } = kept([
      "import { Card } from 'react-bulma-components';",
      'const { Header } = Card;',
      'export { Header };',
    ]);
    expect(todos.map(t => t.message)).toContain(
      'kept for the re-export of `Header`; migrate that first'
    );
  });

  it('drops one whose only re-export becomes a bestax name', () => {
    const { output, todos } = kept([
      "import { Icon } from 'react-bulma-components';",
      'const { Text } = Icon;',
      'export { Text };',
    ]);
    expect(output).toContain('export { IconText as Text };');
    expect(output).not.toContain('= Icon');
    expect(output).not.toContain("'react-bulma-components'");
    expect(todos).toEqual([]);
  });
});

describe('a destructuring with a use the later passes leave (#2366)', () => {
  /** The output, which must parse. */
  function migrated(lines: string[]) {
    const result = migrate(lines.join('\n'));
    expect(() => makeApi().j(result.output)).not.toThrow();
    return result;
  }
  const stays = (names: string) =>
    `kept for the uses of ${names} that stay as written; migrate them first`;

  it('keeps one an unknown member reads through', () => {
    // Pruning it left `<Footer.Bogus />` reading a name nothing declared. A
    // use the value-reference pass leaves without a word gets a TODO here.
    for (const [use, quietly] of [
      ['export const A = () => <Footer.Bogus />;', false],
      ['export const X = Footer.Bogus;', false],
      ['type P = Footer.Props;', true],
      ['export const K = { [Footer]: 1 };', true],
      ['export enum E { A = Footer }', true],
      ['const { [Footer]: { a } } = Card;', true],
    ] as const) {
      const { output, todos } = migrated([
        "import { Card } from 'react-bulma-components';",
        'const { Footer } = Card;',
        use,
        'export const B = () => <Card><Footer /></Card>;',
      ]);
      expect(output).toContain('const { Footer } = Card;');
      expect(output.replace(/\s+/g, ' ')).toContain(use);
      expect(output).toContain(
        "import { Card } from 'react-bulma-components';"
      );
      expect(output).toContain('<BulmaCard><BulmaCard.Footer /></BulmaCard>');
      expect(todos.map(t => t.message)).toContain(stays('`Footer`'));
      expect(
        todos.some(
          t =>
            t.message ===
            '`Footer` is read here as written; migrate this use by hand'
        )
      ).toBe(quietly);
    }
  });

  it('keeps one read as a value through a `special` mapping', () => {
    // `Columns.Column` converts as an element, through its handler, and not
    // as a value.
    const { output, todos } = migrated([
      "import { Columns } from 'react-bulma-components';",
      'const { Column } = Columns;',
      'register(Column);',
      'export const A = () => <Columns><Column /></Columns>;',
    ]);
    expect(output).toContain('const { Column } = Columns;');
    expect(output).toContain('register(Column);');
    expect(output).toContain('<BulmaColumn />');
    expect(todos.map(t => t.message)).toContain(stays('`Column`'));
  });

  it('keeps the declaration one kept that way reads', () => {
    const { output, todos } = migrated([
      "import { Card } from 'react-bulma-components';",
      'const { Footer } = Card;',
      'const { Item } = Footer;',
      'export const A = () => <Item.Bogus />;',
    ]);
    expect(output).toContain('const { Footer } = Card;\n');
    expect(output).toContain('const { Item } = Footer;\n');
    expect(todos.filter(t => t.rule === 'imports').map(t => t.message)).toEqual(
      [
        stays('`Item`'),
        'kept for a destructuring of `Footer` that stays; migrate that one first',
      ]
    );
  });

  it('reads a declaration in a catch body by the scope that binds it', () => {
    // The clause is a scope of its own, and the declaration binds in the
    // function around it, so its uses were checked against the wrong one.
    const { output, todos } = migrated([
      "import { Card } from 'react-bulma-components';",
      'export function f() {',
      '  try { return null; } catch (e) {',
      '    const { Footer } = Card;',
      '    return <Footer.Bogus><Footer.Item /></Footer.Bogus>;',
      '  }',
      '}',
    ]);
    expect(output).toContain('const { Footer } = Card;');
    expect(output).toContain(
      '<Footer.Bogus><BulmaCard.FooterItem /></Footer.Bogus>'
    );
    expect(todos.map(t => t.message)).toContain(stays('`Footer`'));
  });

  it('still prunes one whose every use converts', () => {
    const { output, todos } = migrated([
      "import { Card } from 'react-bulma-components';",
      'const { Footer } = Card;',
      'export const A = () => <Footer data-x={Footer}><Footer.Item /></Footer>;',
      'export const X = { Footer, Item: Footer.Item, o: { Footer: 1 } };',
      'export function F(Footer: unknown) { return Footer; }',
    ]);
    expect(output).not.toContain('= Card');
    expect(output).not.toContain("'react-bulma-components'");
    expect(output).toContain('return Footer;');
    expect(todos).toEqual([]);
  });

  it('tells a use left as written from one converted under the same name', () => {
    // `Form.Input` is bestax's `Input`, so a converted `<Input />` reads as
    // written. Kept, the declaration's `Input` moves bestax's aside.
    const stranded = migrated([
      "import { Form } from 'react-bulma-components';",
      'const { Input } = Form;',
      'export const A = () => <><Input /><Input.Bogus /></>;',
      'export const B = Input;',
    ]);
    expect(stranded.output).toContain('const { Input } = Form;');
    expect(stranded.output).toContain(
      '<><BulmaInput /><Input.Bogus /></>;\nexport const B = BulmaInput;'
    );
    expect(stranded.todos.map(t => t.message)).toContain(stays('`Input`'));
    // A name a pass writes reads like the alias too: `Form.Input` becomes
    // `Input`, and so does the re-export's local.
    const converted = migrated([
      "import { Form } from 'react-bulma-components';",
      'const { Input } = Form;',
      'export const A = () => <Input />;',
      'export const B = Input;',
      'export const C = { Input };',
      'export const D = Form.Input;',
      'export { Input };',
    ]);
    expect(converted.output).not.toContain('= Form');
    expect(converted.output).toContain(
      [
        'export const A = () => <Input />;',
        'export const B = Input;',
        'export const C = { Input };',
        'export const D = Input;',
        'export { Input };',
      ].join('\n')
    );
    expect(converted.todos).toEqual([]);
  });
});

describe('exports and the destructuring pass (#2365)', () => {
  it('keeps an exported destructuring, export and all', () => {
    // Pruning it took the module's export with it: `export {};`.
    for (const [root, name] of [
      ['Card', 'Header'],
      // A flat target too: no specifier is left for the value-reference
      // pass to write as `export { IconText as Text }`.
      ['Icon', 'Text'],
    ]) {
      const declaration = `export const { ${name} } = ${root};`;
      const { output, todos } = migrate(
        `import { ${root} } from 'react-bulma-components';\n${declaration}\n`
      );
      expect(output).toContain(declaration);
      expect(output).toContain(
        `import { ${root} } from 'react-bulma-components';`
      );
      expect(todos.map(t => t.message)).toEqual([
        `kept for the export of \`${name}\`; migrate the modules that import this one, then this declaration, by hand`,
      ]);
    }
  });

  it('leaves a specifier of `export … from` alone', () => {
    // `export { Text } from './other'` became
    // `export { IconText as Text } from './other'`, asking `./other` for an
    // export it doesn't have.
    const { output, todos } = migrate(
      [
        "import { Icon, Element } from 'react-bulma-components';",
        "import * as R from 'react-bulma-components';",
        'const { Text } = Icon;',
        "export { Text } from './other';",
        "export * as Element from './more';",
        "export { R } from './more';",
        'export const A = () => <Text><R.Box /></Text>;',
      ].join('\n')
    );
    expect(output).toContain("export { Text } from './other';");
    expect(output).toContain("export * as Element from './more';");
    expect(output).toContain("export { R } from './more';");
    expect(output).toContain('<IconText><Box /></IconText>');
    expect(output).not.toContain('= Icon');
    expect(output).not.toContain("'react-bulma-components'");
    expect(todos).toEqual([]);
  });

  it('reports a namespace re-exported here once', () => {
    // The public name in `export { R }` was read as a second use of `R`.
    const { todos } = migrate(
      "import * as R from 'react-bulma-components';\nexport { R };\nexport const A = () => <R.Box />;\n"
    );
    expect(todos.map(t => t.rule)).toEqual(['value-reference']);
  });
});
