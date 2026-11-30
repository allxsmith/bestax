/**
 * Structural-handler coverage beyond the fixture pairs: the branches a
 * fixture would have to contort itself to reach — dynamic prop values, the
 * fall-back paths, and the handlers whose whole job is to emit a TODO.
 */

import transform from '../transform.js';
import { CLASSNAME_SINCE } from '../../_shared/bestax-floor.js';
import { runSpecial } from '../specials.js';
import { ROOTS } from '../../bulma-classes/class-map.js';
import { runTransform } from '../../../runner.js';
import type { TodoEntry } from '../../../types.js';

function migrate(source: string) {
  const todos: TodoEntry[] = [];
  const { output } = runTransform(transform, 'case.tsx', source, {
    add: entry => todos.push(entry),
  });
  return { output: output ?? '', todos, rules: todos.map(t => t.rule) };
}

/** The output without its TODO comment lines, for assertions about the JSX. */
const jsx = (s: string): string =>
  s
    .split('\n')
    .filter(l => !l.trimStart().startsWith('//'))
    .join('\n');

const imp = (names: string) => `import { ${names} } from 'bloomer';\n`;
const dyn = (names: string, jsx: string) =>
  imp(names) + `export const A = (p: Record<string, any>) => (${jsx});\n`;

describe('bloomer Button', () => {
  it('flags a dynamic isLink', () => {
    const { output, rules } = migrate(
      dyn('Button', '<Button isLink={p.x}>x</Button>')
    );
    expect(rules).toEqual(['prop:isLink']);
    expect(jsx(output)).not.toContain('isLink');
  });

  it('drops a false isLink silently', () => {
    const { output, rules } = migrate(
      dyn('Button', '<Button isLink={false}>x</Button>')
    );
    expect(rules).toEqual([]);
    expect(output).toContain('<Button>x</Button>');
  });

  it('lets an href win an `as` the source element already carried', () => {
    // bloomer's Button took no `as`, so one in the source was an attribute
    // riding along on whatever element `props.href ? 'a' : tag` picked — and
    // with an href that had a value, that element was the <a>.
    const { output, rules } = migrate(
      dyn('Button', '<Button href="/x" as="span">x</Button>')
    );
    // Announced, not silent: bloomer had no `as`, so the source's rode onto
    // the element as a stray attribute — but in bestax it would pick the
    // element, so removing it is a decision about the author's code.
    expect(rules).toEqual(['prop:as']);
    expect(output).toContain('<Button href="/x" as="a">');
  });
});

describe('bloomer plain-element handlers', () => {
  it('honours a literal tag and flags a dynamic one', () => {
    const literal = migrate(dyn('Help', '<Help tag="div">x</Help>'));
    expect(literal.output).toContain('<div className="help">x</div>');
    const dynamic = migrate(dyn('Help', '<Help tag={p.t}>x</Help>'));
    expect(dynamic.output).toContain('<p className="help">x</p>');
    expect(dynamic.rules).toEqual(['prop:tag']);
  });

  it('flags a dynamic Help colour instead of guessing a class', () => {
    const { output, rules } = migrate(
      dyn('Help', '<Help isColor={p.c}>x</Help>')
    );
    expect(output).toContain('<p className="help">x</p>');
    expect(rules).toEqual(['prop:isColor']);
  });

  it('carries a spread through a plain-element rewrite and a fold', () => {
    const help = migrate(
      dyn('Help', '<Help isColor="danger" {...p.rest}>x</Help>')
    );
    // The spread goes first so the Bulma class the element exists for wins,
    // and the possible className inside the spread is named.
    expect(help.rules).toEqual(['plain-element']);
    expect(help.output).toContain(
      '<p {...p.rest} className="help is-danger">x</p>'
    );
    // …while every other attribute keeps its place, and so its precedence.
    const ordered = migrate(
      dyn('Help', '<Help id="first" {...p.rest} title="t">x</Help>')
    );
    expect(ordered.output).toContain(
      '<p id="first" {...p.rest} className="help" title="t">x</p>'
    );
    const page = migrate(
      "import { Page, PageLink } from 'bloomer';\nexport const A = (p: Record<string, any>) => <Page {...p.li}><PageLink>1</PageLink></Page>;\n"
    );
    expect(page.output).toContain(
      '<Pagination.Link {...p.li}>1</Pagination.Link>'
    );
    expect(page.rules).toEqual(['component:Page']);
  });

  it('keeps several wrapper spreads in source order when folding', () => {
    const page = migrate(
      "import { Page, PageLink } from 'bloomer';\nexport const A = (p: Record<string, any>) => <Page {...p.first} {...p.second}><PageLink>1</PageLink></Page>;\n"
    );
    expect(page.output).toContain(
      '<Pagination.Link {...p.first} {...p.second}>1</Pagination.Link>'
    );
    const menu = migrate(
      'import { MenuLink } from \'bloomer\';\nexport const A = (p: Record<string, any>) => <li {...p.first} {...p.second} id="x"><MenuLink href="/">h</MenuLink></li>;\n'
    );
    expect(menu.output).toContain(
      '<Menu.Item {...p.first} {...p.second} href="/" id="x">h</Menu.Item>'
    );
    // A spread may hold either kind of prop, so it is named.
    expect(menu.rules).toEqual(['component:MenuLink']);
  });

  it('names the Page attributes a fold moves onto the link', () => {
    const { output, rules } = migrate(
      dyn(
        'Page, PageLink',
        '<Page className="mine" id="p1" key="k"><PageLink>1</PageLink></Page>'
      )
    );
    expect(rules).toEqual(['component:Page']);
    expect(output).toContain(
      '<Pagination.Link className="mine" id="p1" key="k">1</Pagination.Link>'
    );
    const bare = migrate(
      dyn('Page, PageLink', '<Page key="k"><PageLink>1</PageLink></Page>')
    );
    expect(bare.rules).toEqual([]);
  });

  it('merges an existing className into the plain element', () => {
    const { output } = migrate(
      dyn('Label', '<Label isSize="small" className="mine">x</Label>')
    );
    expect(output).toContain(
      '<label className="label is-small mine">x</label>'
    );
  });

  it('gives render its own hint when the element becomes plain HTML', () => {
    const { output, rules } = migrate(
      dyn('Help', '<Help render={p.r}>x</Help>')
    );
    expect(rules).toEqual(['prop:render']);
    expect(output).not.toContain('render=');
  });

  it('drops helper props from a plain element with a TODO', () => {
    const { output, rules } = migrate(
      dyn(
        'PanelTab',
        '<PanelTab isActive={p.on} isHidden="mobile" isPulled="left">x</PanelTab>'
      )
    );
    expect(rules).toEqual(['prop:isActive', 'plain-element']);
    expect(output).toContain('<a>x</a>');
  });

  it('flags a dynamic BreadcrumbItem active state', () => {
    const { output, rules } = migrate(
      dyn(
        'BreadcrumbItem',
        '<BreadcrumbItem isActive={p.on}><a>x</a></BreadcrumbItem>'
      )
    );
    expect(rules).toEqual(['prop:isActive']);
    expect(output).toContain('<li><a>x</a></li>');
  });

  it('keeps a TabList the plain <ul> bloomer rendered, with no tab list role', () => {
    // bestax's Tabs.List renders role="tablist", and the Tabs.Items inside
    // aren't tabs (#1961).
    const { output, rules } = migrate(
      dyn(
        'Tabs, TabList, Tab',
        '<Tabs><TabList><Tab isActive><a href="#a">A</a></Tab></TabList></Tabs>'
      )
    );
    expect(rules).toEqual([]);
    expect(output).toContain(
      '<Tabs><ul><Tabs.Item active><a href="#a">A</a></Tabs.Item></ul></Tabs>'
    );
    expect(output).not.toContain('Tabs.List');
  });

  it('names a TabList alignment, which Bulma reads on the Tabs', () => {
    const { output, rules } = migrate(
      dyn('TabList', '<TabList isAlign="centered" className="x">y</TabList>')
    );
    expect(rules).toEqual(['prop:isAlign']);
    expect(jsx(output)).toContain('<ul className="x">y</ul>');
  });

  it('turns a literal TabList helper into its class, and drops a false one', () => {
    const { output, rules } = migrate(
      dyn(
        'TabList',
        '<TabList isPulled="right" isMarginless isClearfix={false} isDisplay={false} className="x">y</TabList>'
      )
    );
    expect(rules).toEqual([]);
    expect(output).toContain('<ul className="is-pulled-right m-0 x">y</ul>');
  });

  it('drops any other TabList helper with the plain-element TODO', () => {
    // A dynamic value, a responsive object, or a bare boolean on a helper
    // that takes a value has no one class to stand for.
    for (const helper of [
      'isPulled={p.s}',
      'isHidden={{ mobile: true }}',
      'isPulled',
    ]) {
      const { output, rules } = migrate(
        dyn('TabList', `<TabList ${helper}>y</TabList>`)
      );
      expect([helper, rules]).toEqual([helper, ['plain-element']]);
      expect(jsx(output)).toContain('<ul>y</ul>');
    }
  });

  it('keeps a dynamic TabList className where it was', () => {
    const alone = migrate(
      dyn('TabList', '<TabList {...p.a} className={p.cls} id="t">y</TabList>')
    );
    expect(alone.rules).toEqual([]);
    expect(alone.output).toContain(
      '<ul {...p.a} className={p.cls} id="t">y</ul>'
    );
    // Beside a helper's class, the two are merged by hand.
    const merged = migrate(
      dyn('TabList', '<TabList className={p.cls} isMarginless>y</TabList>')
    );
    expect(merged.rules).toEqual(['prop:className']);
    expect(jsx(merged.output)).toContain('<ul className={p.cls}>y</ul>');
  });

  it('renders HeroVideo without the transparent modifier', () => {
    const { output } = migrate(
      dyn('HeroVideo', '<HeroVideo><video /></HeroVideo>')
    );
    expect(output).toContain('<div className="hero-video"><video /></div>');
  });
});

describe('bloomer Icon', () => {
  it('flags a dynamic isAlign', () => {
    const { output, rules } = migrate(
      dyn('Icon', '<Icon className="fas fa-home" isAlign={p.a} />')
    );
    expect(rules).toEqual(['prop:isAlign']);
    expect(output).toContain(
      '<Icon name="home" library="fa" variant="solid" />'
    );
  });

  it('keeps children bloomer never rendered, and says so', () => {
    const { output, rules } = migrate(dyn('Icon', '<Icon><svg /></Icon>'));
    expect(rules).toEqual(['component:Icon']);
    expect(output).toContain('<Icon><svg /></Icon>');
  });

  it('reads PanelIcon classes from its own className, like Icon', () => {
    const fa6 = migrate(
      dyn('PanelIcon', '<PanelIcon className="fas fa-book" />')
    );
    expect(fa6.rules).toEqual([]);
    expect(fa6.output).toContain(
      '<Panel.Icon name="book" library="fa" variant="solid" />'
    );
    const fa4 = migrate(
      dyn('PanelIcon', '<PanelIcon className="fa fa-book" />')
    );
    expect(fa4.rules).toEqual(['component:PanelIcon']);
    expect(fa4.output).toContain(
      '<Panel.Icon><i className="fa fa-book" aria-hidden="true" /></Panel.Icon>'
    );
    const dynamic = migrate(dyn('PanelIcon', '<PanelIcon className={p.c} />'));
    expect(dynamic.rules).toEqual(['component:PanelIcon']);
    expect(dynamic.output).toContain(
      '<Panel.Icon><i className={p.c} aria-hidden="true" /></Panel.Icon>'
    );
  });

  it('gives an empty Icon an inert child so it still compiles', () => {
    const { output, rules } = migrate(dyn('PanelIcon', '<PanelIcon />'));
    expect(rules).toEqual(['component:PanelIcon']);
    expect(output).toContain(
      '<Panel.Icon><i aria-hidden="true" /></Panel.Icon>'
    );
  });

  it('does not crash on a valueless or boolean className', () => {
    const bare = migrate(dyn('Icon', '<Icon className />'));
    expect(bare.rules).toEqual(['prop:className']);
    expect(bare.output).toContain('<Icon><i aria-hidden="true" /></Icon>');
    const bool = migrate(
      dyn('Icon', '<Icon className={true} isSize="small" />')
    );
    expect(bool.rules).toEqual(['prop:className']);
    expect(jsx(bool.output)).not.toContain('className');
  });

  it('carries icon modifiers as features and keeps an app class on the glyph', () => {
    const one = migrate(
      dyn('Icon', '<Icon className="fas fa-spinner fa-spin" />')
    );
    expect(one.output).toContain(
      '<Icon name="spinner" library="fa" variant="solid" features="fa-spin" />'
    );
    const many = migrate(
      dyn('Icon', '<Icon className="fa-solid fa-lg fa-cog fa-fw" />')
    );
    expect(many.output).toContain('features={["fa-lg", "fa-fw"]}');
    const mdi = migrate(
      dyn('Icon', '<Icon className="mdi mdi-24px mdi-account" />')
    );
    expect(mdi.output).toContain(
      '<Icon name="account" library="mdi" features="mdi-24px" />'
    );
    const own = migrate(
      dyn('Icon', '<Icon className="fas fa-home brand-glyph" />')
    );
    expect(own.rules).toEqual(['component:Icon']);
    expect(own.output).toContain(
      '<i className="fas fa-home brand-glyph" aria-hidden="true" />'
    );
  });
});

describe('bloomer Control hasIcons', () => {
  it('drops a false value', () => {
    const { output, rules } = migrate(
      dyn('Control', '<Control hasIcons={false}>x</Control>')
    );
    expect(rules).toEqual([]);
    expect(output).toContain('<Control>x</Control>');
  });

  it('flags an unknown side, a dynamic entry and a dynamic value', () => {
    expect(
      migrate(dyn('Control', '<Control hasIcons="top">x</Control>')).rules
    ).toEqual(['prop:hasIcons']);
    expect(
      migrate(dyn('Control', '<Control hasIcons={["left", p.s]}>x</Control>'))
        .rules
    ).toEqual(['prop:hasIcons']);
    const dynamic = migrate(
      dyn('Control', '<Control hasIcons={p.s}>x</Control>')
    );
    expect(dynamic.rules).toEqual(['prop:hasIcons']);
    expect(dynamic.output).toContain('<Control>x</Control>');
  });
});

describe('bloomer Image', () => {
  it('flags an unknown or dynamic ratio', () => {
    expect(
      migrate(dyn('Image', '<Image isRatio="5:4" src="a" />')).rules
    ).toEqual(['prop:isRatio']);
    const dynamic = migrate(dyn('Image', '<Image isRatio={p.r} src="a" />'));
    expect(dynamic.rules).toEqual(['prop:isRatio']);
    expect(dynamic.output).toContain('<Image src="a" />');
  });
});

describe('bloomer navigation handlers', () => {
  it('flags a dynamic hasDropdown and a hoverable plain item', () => {
    const { output, rules } = migrate(
      dyn(
        'NavbarItem',
        '<NavbarItem hasDropdown={p.d} isHoverable>x</NavbarItem>'
      )
    );
    expect(rules).toEqual(['prop:hasDropdown', 'prop:isHoverable']);
    expect(output).toContain('<Navbar.Item as="div">x</Navbar.Item>');
  });

  it('drops the tag of a dropdown container', () => {
    const { output, rules } = migrate(
      dyn('NavbarItem', '<NavbarItem hasDropdown tag="span">x</NavbarItem>')
    );
    expect(rules).toEqual(['prop:tag']);
    expect(output).toContain('<Navbar.Dropdown>x</Navbar.Dropdown>');
  });

  it('keeps the element a MenuLink rendered, and drops the href it ignored', () => {
    const menu = migrate(
      dyn('MenuLink', '<MenuLink href="/x" tag="span">x</MenuLink>')
    );
    // bloomer's MenuLink rendered its tag whatever href said, so this really
    // was a <span href> — which navigates nowhere, and which bestax will not
    // type. The element stays; the attribute that did nothing goes.
    expect(menu.rules).toEqual(['prop:href']);
    expect(jsx(menu.output)).toContain('<Menu.Item as="span">x</Menu.Item>');
  });

  it('lets href win over tag where the target already renders an anchor', () => {
    const item = migrate(
      dyn('NavbarItem', '<NavbarItem href="/x" tag="div">x</NavbarItem>')
    );
    expect(item.output).toContain('<Navbar.Item href="/x">x</Navbar.Item>');
    const block = migrate(
      dyn('PanelBlock', '<PanelBlock href="/x" tag="div">x</PanelBlock>')
    );
    expect(block.output).toContain('<Panel.Block href="/x">x</Panel.Block>');
    const level = migrate(
      dyn('LevelItem', '<LevelItem href="/x" tag="p">x</LevelItem>')
    );
    expect(level.output).toContain(
      '<Level.Item href="/x" as="a">x</Level.Item>'
    );
  });

  it('treats an empty or false href the way bloomer did — no anchor', () => {
    const empty = migrate(dyn('Button', '<Button href="">x</Button>'));
    expect(empty.rules).toEqual([]);
    expect(empty.output).toContain('<Button>x</Button>');
    const off = migrate(
      dyn(
        'DropdownItem',
        '<DropdownItem href={false} tag="span">x</DropdownItem>'
      )
    );
    // The `tag` becomes `as`, and `Dropdown.Item` renders no <span>, so the
    // element it cannot be is named rather than written.
    expect(off.rules).toEqual(['prop:as']);
    expect(jsx(off.output)).toContain('<Dropdown.Item>x</Dropdown.Item>');
    const bare = migrate(
      dyn('NavbarItem', '<NavbarItem href={0}>x</NavbarItem>')
    );
    expect(jsx(bare.output)).toContain('<Navbar.Item as="div">x</Navbar.Item>');
  });

  it('merges helpers on a helperless target into className, dropping false ones', () => {
    const { output, rules } = migrate(
      dyn(
        'PageControl',
        '<PageControl href="#" isMarginless={false} isHidden={false} isPulled="right">p</PageControl>'
      )
    );
    expect(rules).toEqual([]);
    expect(output).toContain(
      '<Pagination.Previous href="#" className="is-pulled-right">p</Pagination.Previous>'
    );
  });

  it('resolves a dynamic href to the anchor, and names the other element', () => {
    // bloomer picked between <a> and the tag at runtime. bestax's `as` is one
    // element, and `href` only exists on the anchor — so keeping both would
    // emit a pair the library does not type. The anchor is the branch the
    // href is there for; the TODO names the <span> to restore.
    const { output, rules, todos } = migrate(
      dyn('Button', '<Button href={p.url} tag="span">x</Button>')
    );
    expect(rules).toEqual(['prop:href']);
    expect(jsx(output)).toContain('<Button href={p.url} as="a">x</Button>');
    expect(todos[0].message).toContain('<span>');
    const level = migrate(
      dyn('LevelItem', '<LevelItem href={p.url}>x</LevelItem>')
    );
    expect(level.rules).toEqual(['prop:href']);
    expect(level.output).toContain(
      '<Level.Item href={p.url} as="a">x</Level.Item>'
    );
  });

  it('moves an href off the Navbar.Dropdown container with a hint', () => {
    const { output, rules } = migrate(
      dyn('NavbarItem', '<NavbarItem hasDropdown href="/x">x</NavbarItem>')
    );
    expect(rules).toEqual(['prop:href']);
    expect(output).toContain('<Navbar.Dropdown>x</Navbar.Dropdown>');
  });

  it('keeps a PageControl tag as bloomer did, beside its href', () => {
    const { output } = migrate(
      dyn(
        'PageControl',
        '<PageControl isNext tag="span" href="/n">n</PageControl>'
      )
    );
    // bestax's Pagination.Next has no `as`, so the tag stays, flagged.
    expect(jsx(output)).toContain(
      '<Pagination.Next tag="span" href="/n">n</Pagination.Next>'
    );
  });

  it('names the MenuLink attributes that change element under Menu.Item', () => {
    const link = migrate(
      dyn(
        'MenuLink',
        '<MenuLink id="x" style={p.s} className="c" href="/">h</MenuLink>'
      )
    );
    expect(link.rules).toEqual(['component:MenuLink']);
    expect(link.output).toContain(
      '<Menu.Item id="x" style={p.s} className="c" href="/">h</Menu.Item>'
    );
    const li = migrate(
      dyn(
        'MenuLink',
        '<li className="mine" id="y"><MenuLink href="/">h</MenuLink></li>'
      )
    );
    // className and id stay on the <li> that Menu.Item renders: nothing moved.
    expect(li.rules).toEqual([]);
    expect(li.output).toContain(
      '<Menu.Item href="/" className="mine" id="y">h</Menu.Item>'
    );
  });

  it('folds the literal <li> bloomer wrote around a MenuLink', () => {
    const one = migrate(
      dyn(
        'MenuList, MenuLink',
        '<MenuList><li className="x"><MenuLink isActive href="/">Home</MenuLink></li></MenuList>'
      )
    );
    expect(one.rules).toEqual([]);
    expect(one.output).toContain(
      '<Menu.List><Menu.Item active href="/" className="x">Home</Menu.Item></Menu.List>'
    );
    const shared = migrate(
      dyn('MenuLink', '<li><MenuLink>Home</MenuLink><span>x</span></li>')
    );
    expect(shared.rules).toEqual(['component:MenuLink']);
    expect(shared.output).toContain(
      '<li><Menu.Item>Home</Menu.Item><span>x</span></li>'
    );
  });

  it('folds the literal <ul> bloomer wrote inside a Breadcrumb', () => {
    const plain = migrate(
      dyn(
        'Breadcrumb, BreadcrumbItem',
        '<Breadcrumb><ul><BreadcrumbItem isActive><a>Here</a></BreadcrumbItem></ul></Breadcrumb>'
      )
    );
    expect(plain.rules).toEqual([]);
    expect(plain.output).toContain(
      '<Breadcrumb><li className="is-active"><a>Here</a></li></Breadcrumb>'
    );
    const attrs = migrate(
      dyn(
        'Breadcrumb',
        '<Breadcrumb><ul id="crumbs"><li>x</li></ul></Breadcrumb>'
      )
    );
    expect(attrs.rules).toEqual(['component:Breadcrumb']);
    expect(attrs.output).toContain('<Breadcrumb><li>x</li></Breadcrumb>');
  });

  it('warns when a Page wraps a link it cannot fold', () => {
    const { output, rules } = migrate(
      dyn(
        'Page, PageLink',
        '<Page key="k">{p.on ? <PageLink isCurrent>1</PageLink> : <PageLink>1</PageLink>}</Page>'
      )
    );
    expect(rules).toEqual(['component:Page']);
    expect(output).toContain('<li key="k">');
    expect(output).toContain('<Pagination.Link active>1</Pagination.Link>');
  });

  it('honours a literal tag on Label', () => {
    const { output, rules } = migrate(
      dyn('Label', '<Label tag="span" isSize="small">x</Label>')
    );
    expect(rules).toEqual([]);
    expect(output).toContain('<span className="label is-small">x</span>');
  });

  it('keeps a name bloomer forwarded rather than writing a second one', () => {
    const { output, rules } = migrate(
      dyn('Icon', '<Icon className="fas fa-home" name="glyph" />')
    );
    expect(rules).toEqual(['prop:className']);
    expect(jsx(output)).toContain(
      '<Icon name="glyph" library="fa" variant="solid" />'
    );
  });

  it('names the children a className-driven Icon removes', () => {
    const { output, rules } = migrate(
      dyn('Icon', '<Icon className="fas fa-home"><span>fallback</span></Icon>')
    );
    expect(rules).toEqual(['component:Icon']);
    expect(output).toContain(
      '<Icon name="home" library="fa" variant="solid" />'
    );
  });

  it('refuses to write two size props onto a Hero', () => {
    const { output, rules } = migrate(
      dyn('Hero', '<Hero isFullHeight isSize="large">x</Hero>')
    );
    expect(rules).toEqual(['prop:isSize']);
    expect(jsx(output)).toContain(
      '<Hero isSize="large" size="fullheight">x</Hero>'
    );
  });

  it('turns helpers on HTML-attribute-only targets into classes, or a hint', () => {
    const { output, rules } = migrate(
      dyn(
        'PageControl',
        '<PageControl href="#" isPulled="right" isMarginless isHidden="mobile" className="x">p</PageControl>'
      )
    );
    expect(rules).toEqual([]);
    expect(output).toContain(
      '<Pagination.Previous href="#" className="x is-pulled-right m-0 is-hidden-mobile">p</Pagination.Previous>'
    );
    const dynamic = migrate(
      dyn(
        'PageControl',
        '<PageControl isHidden={p.h} isDisplay={["flex"]}>p</PageControl>'
      )
    );
    expect(dynamic.rules).toEqual(['prop:isHidden', 'prop:isDisplay']);
    expect(dynamic.output).toContain(
      '<Pagination.Previous>p</Pagination.Previous>'
    );
  });

  it('turns a modifier bestax has no prop for into its Bulma class', () => {
    const hero = migrate(
      dyn('Hero', '<Hero isBold isHalfHeight className="mine">x</Hero>')
    );
    expect(hero.rules).toEqual([]);
    expect(hero.output).toContain(
      '<Hero className="mine is-bold is-halfheight">x</Hero>'
    );
    const media = migrate(dyn('Media', '<Media isSize="large">x</Media>'));
    expect(media.output).toContain('<Media className="is-large">x</Media>');
    const off = migrate(dyn('Hero', '<Hero isBold={false}>x</Hero>'));
    expect(off.rules).toEqual([]);
    expect(off.output).toContain('<Hero>x</Hero>');
    const dyn1 = migrate(dyn('Hero', '<Hero isBold={p.b}>x</Hero>'));
    expect(dyn1.rules).toEqual(['prop:isBold']);
    const dynClass = migrate(
      dyn('Hero', '<Hero isBold className={p.c}>x</Hero>')
    );
    expect(dynClass.rules).toEqual(['prop:isBold']);
    expect(dynClass.output).toContain('<Hero className={p.c}>x</Hero>');
    const input = migrate(dyn('Input', '<Input isActive isSize="small" />'));
    expect(input.output).toContain(
      '<InputBase size="small" className="is-active" />'
    );
    const menu = migrate(
      dyn('NavbarDropdown', '<NavbarDropdown isBoxed>x</NavbarDropdown>')
    );
    expect(menu.rules).toEqual([]);
    expect(menu.output).toContain(
      '<Navbar.DropdownMenu className="is-boxed">x</Navbar.DropdownMenu>'
    );
  });

  it('keeps a bare NavbarItem and DropdownItem a <div>, as bloomer rendered them', () => {
    const item = migrate(dyn('NavbarItem', '<NavbarItem>x</NavbarItem>'));
    expect(item.output).toContain('<Navbar.Item as="div">x</Navbar.Item>');
    const tagged = migrate(
      dyn('NavbarItem', '<NavbarItem tag="span">x</NavbarItem>')
    );
    expect(tagged.output).toContain('<Navbar.Item as="span">x</Navbar.Item>');
    const drop = migrate(
      dyn('DropdownItem', '<DropdownItem isActive>x</DropdownItem>')
    );
    expect(drop.output).toContain(
      '<Dropdown.Item active as="div">x</Dropdown.Item>'
    );
    // The href picks the anchor over the `tag`, as bloomer did — and it now
    // stays: `Dropdown.Item` declares an anchor's props under its default
    // `as`, so the attribute survives instead of being TODO'd away (#663).
    const link = migrate(
      dyn('DropdownItem', '<DropdownItem href="/x" tag="span">x</DropdownItem>')
    );
    expect(link.rules).toEqual([]);
    expect(link.output).toContain('<Dropdown.Item href="/x">x</Dropdown.Item>');
  });

  it('does not send a reader to nest an <a> inside a <button>', () => {
    // `Dropdown.Item` is a link by default and a <button> on request, so the
    // remedy has to read the element the `as` chose. An <a> inside interactive
    // content is invalid, which is why the <button> form says onClick instead.
    const button = migrate(
      dyn(
        'DropdownItem',
        '<DropdownItem tag="button" target="_blank">x</DropdownItem>'
      )
    );
    expect(button.output).toContain(
      '<Dropdown.Item as="button">x</Dropdown.Item>'
    );
    expect(button.todos[0].message).toContain('navigate in `onClick`');
    expect(button.todos[0].message).not.toContain('put an <a> inside');

    const div = migrate(
      dyn(
        'DropdownItem',
        '<DropdownItem tag="div" target="_blank">x</DropdownItem>'
      )
    );
    // "put it ON": a `target` has to land on the anchor to do anything, so the
    // attribute path says where it goes, not just that an anchor is needed.
    expect(div.todos[0].message).toContain('put it on an <a> inside');
  });

  it('applies the same rule when the element becomes plain markup', () => {
    // The sibling path: `dropLinkAttrsForPlainTag` reaches the same question
    // from plain HTML, where bloomer's `tag` can be any literal the source
    // wrote. It advised nesting an <a> unconditionally, <button> included --
    // the drift bestax-migrate/CLAUDE.md says to fix in `_shared/` rather than
    // in one transform.
    const button = migrate(
      dyn(
        'PanelBlock',
        '<PanelBlock tag="button" target="_blank">x</PanelBlock>'
      )
    );
    expect(button.todos[0].message).toContain('navigate in `onClick`');
    expect(button.todos[0].message).not.toContain('<a> inside');

    const span = migrate(
      dyn('PanelBlock', '<PanelBlock tag="span" target="_blank">x</PanelBlock>')
    );
    expect(span.todos[0].message).toContain('put it on an <a> inside');

    // And for a bare href, where the anchor itself is the remedy.
    const href = migrate(dyn('Help', '<Help tag="button" href="/x">x</Help>'));
    expect(href.todos[0].message).toContain('navigate in `onClick`');
  });

  it('says wrap, not nest, for an element that holds no children', () => {
    // bloomer's `tag` is whatever literal the source wrote, so a void element
    // is one rewrite away — and "put an <a> inside" an <img> is markup nobody
    // can write. Wrapping is the form that works: <a><img></a>.
    const voidAttr = migrate(
      dyn('Help', '<Help tag="img" target="_blank">x</Help>')
    );
    expect(voidAttr.todos[0].message).toContain(
      'put it on an <a> wrapping this element'
    );
    expect(voidAttr.todos[0].message).not.toContain('inside');

    const voidHref = migrate(dyn('Help', '<Help tag="br" href="/x">x</Help>'));
    expect(voidHref.todos[0].message).toContain('wrap it in an <a>');
  });

  it('does not advise wrapping an interactive element in an <a> either', () => {
    // `<input>` is void AND interactive, and an `<a>` may contain no
    // interactive content — so `<a><input /></a>` is as invalid as nesting an
    // anchor inside a button. Void-ness alone is the wrong test.
    for (const tag of ['input', 'select', 'textarea', 'iframe', 'button']) {
      const out = migrate(dyn('Help', `<Help tag="${tag}" href="/x">x</Help>`));
      expect(out.todos[0].message).toContain('navigate in `onClick`');
      // Replacing the element with an anchor ("make it an <a>") is still fair
      // advice; nesting one inside it or wrapping one around it is not.
      expect(out.todos[0].message).not.toContain('<a> inside');
      expect(out.todos[0].message).not.toContain('wrapping this element');
      expect(out.todos[0].message).not.toContain('wrap it in an <a>');
    }
  });

  it('tells a context-bound element to stop being the link', () => {
    // `base`/`link`/`meta` belong to <head>, `col` to <colgroup>, `source` and
    // `track` to a media element, `param` to <object>, `area` to <map>. No <a>
    // can sit between any of them and the parent the spec requires, so neither
    // nesting nor wrapping is available — this branch is the only one that
    // offers neither, and nothing else covers it.
    // `area` is in that set for correctness and is unreachable here: it really
    // does take `href` and `target`, so the earlier element check keeps them
    // and the remedy never runs.
    for (const tag of ['meta', 'col', 'source', 'track']) {
      const attr = migrate(
        dyn('Help', `<Help tag="${tag}" target="_blank">x</Help>`)
      );
      expect(attr.todos[0].message).toContain(
        'move it to an element that can take it'
      );
      expect(attr.todos[0].message).not.toContain('<a>');

      const href = migrate(
        dyn('Help', `<Help tag="${tag}" href="/x">x</Help>`)
      );
      expect(href.todos[0].message).toContain(
        'use an element that can be a link'
      );
      expect(href.todos[0].message).not.toContain('<a> inside');
      expect(href.todos[0].message).not.toContain('wrap it in an <a>');
    }
  });

  it('still offers nesting where the element only refuses to be wrapped', () => {
    // "May an <a> contain it" and "may it contain an <a>" are different
    // questions, and one set cannot answer both. `<details>` and `<label>` are
    // interactive, so no <a> may wrap either — and both hold an <a> child
    // perfectly well (`label`'s content model excludes labelable controls and
    // nested labels, not anchors). Suppressing that advice was the cost of
    // conflating the two directions. `iframe` is the opposite case and sits in
    // the loop above: its content model is "nothing", so markup between its
    // tags is not a usable child at all.
    for (const tag of ['details', 'label']) {
      const out = migrate(
        dyn('Help', `<Help tag="${tag}" target="_blank">x</Help>`)
      );
      expect(out.todos[0].message).toContain('put it on an <a> inside');
    }
  });

  it('treats a falsy PanelBlock href as no anchor', () => {
    const { output, rules } = migrate(
      dyn('PanelBlock', '<PanelBlock href="" isActive>x</PanelBlock>')
    );
    expect(rules).toEqual([]);
    expect(output).toContain('<Panel.Block active as="div">x</Panel.Block>');
  });

  it('keeps a PanelBlock without href on the tag bloomer rendered', () => {
    // bestax's `Panel.Block` renders a <div> or a <label> through `as`.
    const div = migrate(
      dyn('PanelBlock', '<PanelBlock isActive isWrapped>x</PanelBlock>')
    );
    expect(div.rules).toEqual([]);
    expect(div.output).toContain(
      '<Panel.Block active as="div" className="is-wrapped">x</Panel.Block>'
    );
    const label = migrate(
      dyn(
        'PanelBlock',
        '<PanelBlock tag="label" isActive={p.on}>x</PanelBlock>'
      )
    );
    expect(label.rules).toEqual([]);
    expect(label.output).toContain(
      '<Panel.Block active={p.on} as="label">x</Panel.Block>'
    );
    // An <a> with no `href` is the component's own default.
    const bare = migrate(
      dyn('PanelBlock', '<PanelBlock tag="a">x</PanelBlock>')
    );
    expect(bare.rules).toEqual([]);
    expect(bare.output).toContain('<Panel.Block>x</Panel.Block>');
    // Any other tag, or one only known at runtime, stays the plain block.
    const span = migrate(
      dyn('PanelBlock', '<PanelBlock tag="span" isActive>x</PanelBlock>')
    );
    expect(span.rules).toEqual([]);
    expect(span.output).toContain(
      '<span className="panel-block is-active">x</span>'
    );
    const dynamic = migrate(
      dyn('PanelBlock', '<PanelBlock tag={p.tag}>x</PanelBlock>')
    );
    expect(dynamic.rules).toEqual(['prop:tag']);
    expect(dynamic.output).toContain('<div className="panel-block">x</div>');
    // bloomer took no `as`, so one here is a stray attribute, and the block
    // keeps it as the plain element did rather than gaining a second `as`.
    const stray = migrate(
      dyn('PanelBlock', '<PanelBlock as="p">x</PanelBlock>')
    );
    expect(stray.output).not.toContain('Panel.Block');
    const anchor = migrate(
      dyn('PanelBlock', '<PanelBlock href="/x" isWrapped>x</PanelBlock>')
    );
    expect(anchor.rules).toEqual([]);
    expect(anchor.output).toContain(
      '<Panel.Block href="/x" className="is-wrapped">x</Panel.Block>'
    );
  });

  it('leaves a class-hostile target alone when it carries a spread', () => {
    const { output, rules } = migrate(
      "import { PageEllipsis, DropdownDivider } from 'bloomer';\nexport const A = (p: Record<string, any>) => (<><PageEllipsis {...p.rest} /><DropdownDivider {...p.rest} /></>);\n"
    );
    expect(rules).toEqual([
      'component:PageEllipsis',
      'component:DropdownDivider',
    ]);
    expect(output).toContain('<PageEllipsis {...p.rest} />');
    expect(output).toContain("from 'bloomer'");
  });

  it("keeps a DropdownDivider's key, which belongs to the list around it", () => {
    const { output, todos } = migrate(
      dyn(
        'DropdownDivider',
        '<>{[1].map(i => <DropdownDivider key={i} id="d" xlink:href="#a" />)}</>'
      )
    );
    expect(todos.map(t => t.rule)).toEqual(['component:DropdownDivider']);
    expect(todos[0].message).toContain('`id`, `xlink:href` were removed');
    expect(output).toContain('<Dropdown.Divider key={i} />');
  });

  it('converts a NavbarDivider with helpers or a spread', () => {
    // bestax `Navbar.Divider` merges a `className` with its own class.
    const { output, rules } = migrate(
      dyn(
        'NavbarDivider',
        '<><NavbarDivider isHidden="mobile" /><NavbarDivider {...p.rest} /></>'
      )
    );
    expect(rules).toEqual([]);
    expect(output).toContain('<Navbar.Divider className="is-hidden-mobile" />');
    expect(output).toContain('<Navbar.Divider {...p.rest} />');
  });

  it('keeps a NavbarDropdown without isBoxed as the menu', () => {
    const { output, rules } = migrate(
      dyn('NavbarDropdown', '<NavbarDropdown>x</NavbarDropdown>')
    );
    expect(rules).toEqual([]);
    expect(output).toContain('<Navbar.DropdownMenu>x</Navbar.DropdownMenu>');
  });

  it('renames a non-left Pagination alignment and flags a dynamic one', () => {
    const right = migrate(
      dyn('Pagination', '<Pagination isAlign="right">x</Pagination>')
    );
    expect(right.output).toContain('<Pagination align="right">');
    const dynamic = migrate(
      dyn('Pagination', '<Pagination isAlign={p.a}>x</Pagination>')
    );
    expect(dynamic.rules).toEqual(['prop:isAlign']);
    expect(dynamic.output).toContain('<Pagination align={p.a}>');
  });

  it('flags a PageControl whose isPrevious conflicts with or qualifies isNext', () => {
    const both = migrate(
      dyn('PageControl', '<PageControl isNext isPrevious>x</PageControl>')
    );
    expect(both.rules).toEqual(['prop:isPrevious']);
    expect(both.output).toContain(
      '<Pagination.Previous>x</Pagination.Previous>'
    );
    const qualified = migrate(
      dyn('PageControl', '<PageControl isNext isPrevious={p.q}>x</PageControl>')
    );
    expect(qualified.rules).toEqual(['prop:isPrevious']);
    expect(qualified.output).toContain(
      '<Pagination.Previous>x</Pagination.Previous>'
    );
    const off = migrate(
      dyn(
        'PageControl',
        '<PageControl isNext isPrevious={false}>x</PageControl>'
      )
    );
    expect(off.rules).toEqual([]);
    expect(off.output).toContain('<Pagination.Next>x</Pagination.Next>');
  });

  it('flags a dynamic PageControl direction and drops isPrevious', () => {
    const { output, rules } = migrate(
      dyn('PageControl', '<PageControl isNext={p.n} isPrevious>x</PageControl>')
    );
    expect(rules).toEqual(['prop:isNext']);
    expect(output).toContain('<Pagination.Previous>x</Pagination.Previous>');
  });

  it('drops a Page tag the folded child cannot honour, flagging a non-li one', () => {
    const li = migrate(
      dyn('Page, PageLink', '<Page tag="li"><PageLink>1</PageLink></Page>')
    );
    expect(li.rules).toEqual([]);
    expect(li.output).toContain('<Pagination.Link>1</Pagination.Link>');
    const span = migrate(
      dyn('Page, PageLink', '<Page tag="span"><PageLink>1</PageLink></Page>')
    );
    expect(span.rules).toEqual(['prop:tag']);
    expect(span.output).toContain('<Pagination.Link>1</Pagination.Link>');
  });

  it('keeps Subtitle an <h2> unless told otherwise', () => {
    const bare = migrate(dyn('Subtitle', '<Subtitle isSize={4}>x</Subtitle>'));
    expect(bare.output).toContain(
      '<SubTitle textSize="4" as="h2">x</SubTitle>'
    );
    const tagged = migrate(dyn('Subtitle', '<Subtitle tag="p">x</Subtitle>'));
    expect(tagged.output).toContain('<SubTitle as="p">x</SubTitle>');
  });

  // bestax renders the heading `size` names, so a size the codemod cannot
  // read cannot be moved to `textSize` either.
  it('flags a dynamic Title size unless the element is a <p>', () => {
    const heading = migrate(dyn('Title', '<Title isSize={p.n}>x</Title>'));
    expect(heading.rules).toEqual(['prop:isSize']);
    expect(heading.todos[0].message).toContain('textSize');
    expect(jsx(heading.output)).toContain('<Title size={p.n}>x</Title>');
    const sub = migrate(dyn('Subtitle', '<Subtitle isSize={p.n}>x</Subtitle>'));
    expect(sub.rules).toEqual(['prop:isSize']);
    expect(jsx(sub.output)).toContain(
      '<SubTitle size={p.n} as="h2">x</SubTitle>'
    );
    const para = migrate(dyn('Title', '<Title isSize={p.n} tag="p">x</Title>'));
    expect(para.rules).toEqual([]);
    expect(para.output).toContain('<Title size={p.n} as="p">x</Title>');
  });

  it('moves the size to textSize when it cannot see the element', () => {
    const tag = migrate(dyn('Title', '<Title isSize={1} tag={p.t}>x</Title>'));
    expect(tag.rules).toEqual([]);
    expect(tag.output).toContain('<Title textSize="1" as={p.t}>x</Title>');
  });

  // A `tag` inside a spread never becomes bestax's `as`, so the element is
  // the one the written props decide, for the size and for `as` alike.
  it('reads the element past a spread, which cannot carry `as`', () => {
    const sized = migrate(
      dyn('Subtitle', '<Subtitle {...p} isSize={2}>x</Subtitle>')
    );
    expect(sized.output).toContain('<SubTitle {...p} size={2}>x</SubTitle>');
    const bare = migrate(dyn('Subtitle', '<Subtitle {...p}>x</Subtitle>'));
    expect(bare.output).toContain('<SubTitle {...p} as="h2">x</SubTitle>');
  });

  // bestax ignores a size outside 1 to 6, so the level is safe and the TODO
  // is about the class that goes, not about a heading.
  it('flags a literal size Bulma has no class for', () => {
    const { output, rules, todos } = migrate(
      dyn('Title', '<Title isSize={8}>x</Title>')
    );
    expect(rules).toEqual(['prop:isSize']);
    expect(todos[0].message).toContain('renders no size class');
    expect(todos[0].message).not.toContain('heading');
    expect(jsx(output)).toContain('<Title size={8}>x</Title>');
  });

  it('flags a bare isSize, which no size prop takes', () => {
    const heading = migrate(dyn('Title', '<Title isSize>x</Title>'));
    expect(heading.rules).toEqual(['prop:isSize']);
    expect(heading.todos[0].message).toContain('renders no size class');
    expect(jsx(heading.output)).toContain('<Title size>x</Title>');
    const para = migrate(dyn('Title', '<Title isSize tag="p">x</Title>'));
    expect(para.rules).toEqual(['prop:isSize']);
  });

  it('keeps a Page it cannot fold as a plain list item', () => {
    const { output, rules } = migrate(
      dyn('Page', '<Page tag="span"><b>1</b></Page>')
    );
    expect(rules).toEqual([]);
    expect(output).toContain('<span><b>1</b></span>');
  });

  it('keeps a Dropdown tag beside its href, as bloomer did', () => {
    const { output, rules } = migrate(
      dyn('Dropdown', '<Dropdown href="/x" tag="span">x</Dropdown>')
    );
    // bestax's Dropdown has no `as`, so the tag stays, flagged. The `href`
    // does not: `Dropdown` takes none at any `as`, and bloomer's own
    // `Dropdown` rendered its `tag` whatever `href` said, so the attribute
    // was doing nothing on the <span> it really was.
    expect(rules).toEqual(['component:Dropdown', 'prop:tag', 'prop:href']);
    expect(jsx(output)).toContain('<Dropdown tag="span">x</Dropdown>');
  });
});

describe('runSpecial', () => {
  it('refuses a handler name the mapping could only have misspelled', () => {
    expect(() =>
      runSpecial('no-such-handler', {} as never, {} as never, {})
    ).toThrow(/unknown special handler/);
  });
});

describe('bloomer PageEllipsis and the bestax-bulma release it needs (#2178)', () => {
  // A package the run writes, which declares no bestax-bulma, gets the range
  // the run adds; one declaring an older release doesn't.
  const added = {
    bestaxPackages: [{ dir: '/app', written: true }],
    deps: true,
  };
  const older = {
    bestaxPackages: [{ dir: '/app', floor: '5.70.0', written: true }],
  };
  function migrateIn(source: string, options: Record<string, unknown>) {
    const todos: TodoEntry[] = [];
    const { output } = runTransform(
      transform,
      '/app/src/case.tsx',
      source,
      { add: entry => todos.push(entry) },
      options
    );
    return { output: output ?? '', todos, rules: todos.map(t => t.rule) };
  }
  const ellipsis = dyn(
    'PageEllipsis',
    '<PageEllipsis isHidden="mobile" isActive isFocused={false} />'
  );

  it('writes its helpers and isActive as classes where the project gets 5.78.4', () => {
    const { output, rules } = migrateIn(ellipsis, added);
    expect(rules).toEqual([]);
    expect(output).toContain(
      '<Pagination.Ellipsis className="is-hidden-mobile is-active" />'
    );
  });

  it('names them in TODOs, with the release, where it may not', () => {
    for (const options of [older, {}, { ...added, deps: false }]) {
      const { output, todos } = migrateIn(ellipsis, options);
      expect(todos.map(t => t.rule)).toEqual([
        'prop:isHidden',
        'prop:isActive',
      ]);
      for (const todo of todos) expect(todo.message).toContain('5.78.4');
      // The target takes no `isActive`, so it goes, named in its TODO.
      expect(jsx(output)).toContain('<Pagination.Ellipsis />');
    }
  });

  it('converts one with a spread only where the project gets 5.78.4', () => {
    const spread = dyn('PageEllipsis', '<PageEllipsis {...p.rest} />');
    expect(migrateIn(spread, added).output).toContain(
      '<Pagination.Ellipsis {...p.rest} />'
    );
    const kept = migrateIn(spread, older);
    expect(kept.rules).toEqual(['component:PageEllipsis']);
    expect(kept.todos[0].message).toContain('5.78.4');
    expect(kept.output).toContain('<PageEllipsis {...p.rest} />');
  });

  it("keeps one with a className of its own bloomer's where it may not", () => {
    const classed = dyn(
      'PageEllipsis',
      '<PageEllipsis className="has-text-grey" />'
    );
    expect(migrateIn(classed, added).output).toContain(
      '<Pagination.Ellipsis className="has-text-grey" />'
    );
    const kept = migrateIn(classed, older);
    expect(kept.rules).toEqual(['component:PageEllipsis']);
    expect(kept.todos[0].message).toContain('5.78.4');
    expect(kept.output).toContain('<PageEllipsis className="has-text-grey" />');
  });

  it('holds the release to the one the bulma-classes class map names', () => {
    expect(CLASSNAME_SINCE['Pagination.Ellipsis']).toBe(
      ROOTS['pagination-ellipsis']?.status === 'mapped'
        ? ROOTS['pagination-ellipsis'].classNameSince
        : undefined
    );
  });
});

describe('bloomer PageEllipsis referenced as a value (#2351)', () => {
  const added = {
    bestaxPackages: [{ dir: '/app', written: true }],
    deps: true,
  };
  const older = {
    bestaxPackages: [{ dir: '/app', floor: '5.70.0', written: true }],
  };
  function migrateIn(source: string, options: Record<string, unknown>) {
    const todos: TodoEntry[] = [];
    const { output } = runTransform(
      transform,
      '/app/src/case.tsx',
      source,
      { add: entry => todos.push(entry) },
      options
    );
    return { output: output ?? '', todos };
  }
  const refs = [
    'export const Gap = PageEllipsis;',
    'export const parts = { PageEllipsis };',
    "export const made = createElement(PageEllipsis, { className: 'x' });",
  ];
  const source = [
    "import { createElement } from 'react';",
    "import { PageEllipsis } from 'bloomer';",
    ...refs,
  ].join('\n');
  const viaNamespace =
    "import * as B from 'bloomer';\nexport const Gap = B.PageEllipsis;\n";

  it('converts each where the project gets 5.78.4', () => {
    const { output, todos } = migrateIn(source, added);
    expect(todos).toEqual([]);
    expect(output).not.toContain("'bloomer'");
    expect(output).toContain('export const Gap = Pagination.Ellipsis;');
    expect(output).toContain('PageEllipsis: Pagination.Ellipsis');
    expect(output).toContain('createElement(Pagination.Ellipsis,');
    const namespaced = migrateIn(viaNamespace, added);
    expect(namespaced.todos).toEqual([]);
    expect(namespaced.output).toContain(
      'export const Gap = Pagination.Ellipsis;'
    );
  });

  it("keeps each bloomer's, naming the release, where the project may get an older one", () => {
    for (const options of [older, {}, { ...added, deps: false }]) {
      const { output, todos } = migrateIn(source, options);
      expect(todos.map(t => t.rule)).toEqual(refs.map(() => 'value-reference'));
      for (const todo of todos) {
        expect(todo.message).toContain('`^5.78.4` or later and re-run');
        expect(todo.message).toContain("stays bloomer's");
      }
      expect(output).toContain("import { PageEllipsis } from 'bloomer';");
      for (const ref of refs) expect(output).toContain(ref);
      const namespaced = migrateIn(viaNamespace, options);
      expect(namespaced.todos.map(t => t.rule)).toEqual(['value-reference']);
      expect(namespaced.output).toContain("import * as B from 'bloomer';");
      expect(namespaced.output).toContain('export const Gap = B.PageEllipsis;');
    }
  });

  it('converts one in a type, which renders nothing', () => {
    const { output, todos } = migrateIn(
      "import { PageEllipsis } from 'bloomer';\nexport type P = typeof PageEllipsis;\n",
      older
    );
    expect(todos).toEqual([]);
    expect(output).toContain('export type P = typeof Pagination.Ellipsis;');
    expect(output).not.toContain("'bloomer'");
  });
});
