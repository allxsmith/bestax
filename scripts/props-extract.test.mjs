/**
 * Guards on `extractComponent`'s two rendering modes.
 *
 * The extractor grew up serving one consumer — the markdown API pages — so it
 * bakes presentation into its output: backticked type members, page-relative
 * links for the shared value unions, and a `**Deprecated.**` prefix folded into
 * the description. `markdown: false` exists for the MCP index, which is JSON
 * and can carry those as fields instead.
 *
 * The failure mode worth guarding is silent: markdown mode drifting. Nothing in
 * a diff review distinguishes "the flag threaded correctly" from "the flag
 * changed the default path too" — `pnpm gen:api-docs:check` catches it in CI,
 * but only after a full 87-page regeneration. These assertions pin the contract
 * directly, both directions.
 */
import { test } from 'vitest';
import assert from 'node:assert/strict';
import {
  barrelExports,
  codeSpan,
  createProgram,
  exportOwners,
  exportedModules,
  extractComponent,
  extractHelperProps,
  helperPropNames,
  helperPropsNoteOf,
  locateExport,
  overrides,
  readsOwnChildren,
  renderTypeText,
  splitMembers,
  topLevelInitializers,
  transparentPropWrapper,
  typeNotes,
  unsupportedPropWrapper,
  unnameablePropsError,
  unwrapPropsTypeName,
} from './lib/props-extract.mjs';
import { API_PACKAGES, LIBRARY } from './lib/api-packages.mjs';

const CHARTS = API_PACKAGES.find(p => p.dir === 'bestax-charts');

// One Program construction dominates this file's runtime (~3 s), and
// extractComponent caches it — so extract each fixture once, up front.
const row = (component, name, opts) =>
  extractComponent(component, opts).tables[0].rows.find(r => r.name === name);

test('markdown mode is the default and still renders code spans', () => {
  const color = row('Button', 'color');
  assert.match(color.type, /^`'primary'`/);
  assert.ok(color.type.includes('` | `'), 'members joined by raw pipes');
  // Explicitly passing the default must be indistinguishable from omitting it.
  assert.equal(row('Button', 'color', { markdown: true }).type, color.type);
});

test('structured mode drops code spans from types', () => {
  const color = row('Button', 'color', { markdown: false });
  assert.ok(!color.type.includes('`'), `unescaped type, got ${color.type}`);
  assert.equal(color.type.split(' | ')[0], "'primary'");
});

test('a TYPE_DISPLAY union becomes a label plus a structured valuesRef', () => {
  // `(typeof validColors)[number]` is 19 members — unreadable inlined, so both
  // modes substitute. Markdown can link to the page; JSON cannot.
  const md = row('Columns', 'textColor');
  const structured = row('Columns', 'textColor', { markdown: false });

  assert.ok(md.type.includes('](../helpers/valid-values.md)'));
  assert.equal(md.valuesRef, undefined, 'markdown rows carry no extra fields');

  assert.ok(!structured.type.includes(']('), 'no markdown link survives');
  assert.ok(structured.type.startsWith('Bulma color'));
  assert.equal(structured.valuesRef, 'helpers/valid-values');
});

test('@deprecated moves from the description into its own fields', () => {
  const md = row('Tabs', 'color');
  const structured = row('Tabs', 'color', { markdown: false });

  assert.ok(md.description.startsWith('**Deprecated.** '));

  assert.equal(structured.deprecated, true);
  assert.ok(!structured.description.includes('**Deprecated.**'));
  assert.ok(structured.deprecationNote.length > 0);
  // The description keeps only what the prop actually does.
  assert.ok(md.description.endsWith(structured.description));
});

test('a prop with no @deprecated tag reports it as absent, not missing', () => {
  const isLight = row('Button', 'isLight', { markdown: false });
  assert.equal(isLight.deprecated, false);
  assert.equal(isLight.deprecationNote, null);
  assert.equal(isLight.valuesRef, null);
});

test('the catch-all row loses its code spans in structured mode', () => {
  const md = extractComponent('Button').tables[0].catchAll;
  const structured = extractComponent('Button', { markdown: false }).tables[0]
    .catchAll;

  assert.equal(
    md.text,
    'Remaining props of the element or component selected by `as` (default `<button>`) and Bulma helper props'
  );
  assert.equal(
    structured.text,
    'Remaining props of the element or component selected by as (default <button>) and Bulma helper props'
  );
  assert.equal(structured.helpers, md.helpers);
});

test('@helperProps says where the helper props go, from a base too (#1273)', () => {
  const note = (component, opts) =>
    extractComponent(component, opts).tables[0].catchAll.helperPropsNote;
  assert.match(note('Checkbox'), /^Helper props go on the outer `<label>`/);
  // Select's props type extends SelectBase's, which carries the tag.
  assert.match(note('Select'), /`\.select` wrapper `<div>`/);
  // The note keeps its code spans in both modes: it is prose, not a type.
  assert.equal(note('Checkbox', { markdown: false }), note('Checkbox'));
  // Where they land with the other attributes, there is nothing to say.
  assert.equal(note('Button'), undefined);
});

test('the most-derived @helperProps wins, and one on a type with no helper props stops the build', () => {
  const helpers = { helpers: true };
  assert.equal(
    helperPropsNoteOf('X', [null, 'Base.', 'Root.'], helpers),
    'Base.'
  );
  assert.equal(helperPropsNoteOf('X', [null, null], helpers), null);
  assert.equal(helperPropsNoteOf('X', [], null), null);
  for (const catchAll of [null, { helpers: false }]) {
    assert.throws(
      () => helperPropsNoteOf('Skeleton', ['On the <div>.'], catchAll),
      /Skeleton: @helperProps says where its helper props go, but its props type takes none/
    );
  }
});

test('the helper props are read with their TSDoc and values, less breakpoint variants (#1273)', () => {
  const rows = extractHelperProps({ markdown: false });
  const visibility = rows.find(r => r.name === 'visibility');
  assert.equal(visibility.type, "'hidden' | 'sr-only' | 'invisible'");
  assert.match(visibility.description, /screen readers/);
  assert.ok(rows.some(r => r.name === 'mt'));
  // `visibilityMobile` is `visibility` at one `viewport` value.
  assert.ok(!rows.some(r => r.name === 'visibilityMobile'));
  // A prop whose name extends another's without a viewport stays.
  assert.ok(rows.some(r => r.name === 'colorShade'));
  assert.ok(rows.every(r => !('node' in r)));
  const md = extractHelperProps().find(r => r.name === 'visibility');
  assert.equal(md.type, "`'hidden'` | `'sr-only'` | `'invisible'`");
  // In the tuple's own order, not the order the checker met the literals in.
  assert.equal(
    rows.find(r => r.name === 'textWeight').type,
    "'light' | 'normal' | 'medium' | 'semibold' | 'bold'"
  );
  assert.throws(
    () => extractHelperProps({ type: 'NoSuchProps' }),
    /exports no NoSuchProps interface/
  );
});

// --- the polymorphic `as` contract (#641) --------------------------------
//
// The eight polymorphic components are declared
// `const X = forwardRef(…) as PolymorphicComponent<…>`, and their props are a
// type ALIAS intersecting an `*OwnProps` interface with
// `ComponentPropsWithoutRef<T>` — an interface cannot extend a generic Omit.
// Every assertion below guards a way that shape degrades SILENTLY: the
// generator reads source syntax, so a case it does not recognise yields a
// thinner table rather than an error, and the `gen:*:check` gates would commit
// the thinner table as "regenerated".

const POLYMORPHIC = [
  ['Button', 'Button'],
  ['LinkButton', 'LinkButton'],
  ['Link', 'Link'],
  ['Avatar', 'Avatar'],
  ['Reveal', 'Reveal'],
  ['Navbar', 'Navbar.Item'],
  ['Navbar', 'Navbar.Link'],
  ['Menu', 'Menu.Item'],
];

const table = (component, path) =>
  extractComponent(component).tables.find(t => t.path === path);

test('a sub-component imported from a module named something else keeps its table', () => {
  // ContextMenu attaches Dropdown's own DropdownItem and DropdownDivider. Neither
  // has a module of its own or an initializer in ContextMenu.tsx, so both
  // dropped off the page and out of the MCP index.
  const item = table('ContextMenu', 'ContextMenu.Item');
  assert.ok(item, 'ContextMenu.Item has no table');
  assert.equal(item.component, 'DropdownItem');
  assert.deepEqual(
    item.rows.map(r => r.name),
    table('Dropdown', 'Dropdown.Item').rows.map(r => r.name)
  );
  const divider = table('ContextMenu', 'ContextMenu.Divider');
  assert.ok(divider?.listOnly, 'ContextMenu.Divider is not listed');
  assert.equal(divider.component, 'DropdownDivider');
});

test('props declared inline on the component are read as its props (#1174)', () => {
  // `ToastContainer: React.FC<{ position?: ToastPosition; … }>`: the
  // literal's text named no interface, so the table came back empty.
  const [toast] = extractComponent('ToastContainer', {
    markdown: false,
  }).tables;
  assert.equal(toast.listOnly, undefined);
  assert.equal(toast.interfaceName, null);
  assert.deepEqual(
    toast.rows.map(r => [r.name, r.default, r.inherited]),
    [
      ['position', "'top-right'", false],
      ['hotkey', "['F8']", false],
      ['ariaLabel', "'Notifications'", false],
    ]
  );
  assert.match(toast.rows[0].description, /shown without a `position`/);
  // It takes nothing else, not even its element's attributes.
  assert.equal(toast.catchAll, null);
});

test('the barrel exports read every value name, an `export *` one included', () => {
  const names = barrelExports();
  // Named outright, and re-exported from a module named after something else.
  for (const name of ['InputBase', 'Navbar', 'NavbarItem', 'TreeViewItem']) {
    assert.ok(names.has(name), `${name} is missing`);
  }
  // Types are not values.
  assert.equal(names.has('InputBaseProps'), false);
});

test('a sub that is a compound itself keeps the name of the constant composing it', () => {
  const { compoundNames, tables } = extractComponent('Tabs', {
    markdown: false,
  });
  assert.equal(compoundNames.get('Tabs.Content'), 'TabsContent');
  assert.equal(
    tables.find(t => t.path === 'Tabs.Content').impl,
    'TabsContentComponent'
  );
  // The root is no sub, and a plain sub has its implementation's name already.
  assert.equal(compoundNames.has('Tabs'), false);
  assert.equal(compoundNames.has('Tabs.Tab'), false);
});

test('a component that names no props type says it takes none', () => {
  // Apart from one whose props are an inline DOM type, which takes those.
  assert.equal(table('Dropdown', 'Dropdown.Divider').noProps, true);
  assert.equal(table('ContextMenu', 'ContextMenu.Divider').noProps, true);
  assert.equal(table('Navbar', 'Navbar.Divider').noProps, undefined);
  assert.equal(extractComponent('DialogContainer').tables[0].noProps, true);
});

test('a polymorphic component still resolves its props type', () => {
  // The cast defeats every existing path in `propsInterfaceName`. A miss is
  // near-silent: `gen-api-docs` skips a `listOnly` SUB outright, so Navbar.Item
  // would simply vanish from navbar.md, and the MCP index would commit an
  // empty `props` array.
  for (const [component, path] of POLYMORPHIC) {
    const t = table(component, path);
    assert.ok(t, `${path} has no table`);
    assert.ok(!t.listOnly, `${path} rendered as listOnly`);
    assert.ok(t.rows.length > 3, `${path} has only ${t.rows.length} rows`);
    assert.ok(t.catchAll, `${path} lost its catch-all row`);
  }
});

test('`as` renders its constraint, not the bare type parameter', () => {
  // `as?: T` prints as `T` from source text — an identifier the page never
  // defines, since a type PARAMETER is not an alias and so never reaches the
  // `**Types:**` footnote either.
  for (const [component, path] of POLYMORPHIC) {
    const as = table(component, path).rows.find(r => r.name === 'as');
    assert.equal(as.type, '`React.ElementType`', `${path} as`);
  }
  for (const [component] of POLYMORPHIC) {
    for (const t of extractComponent(component, { markdown: false }).tables) {
      // `extraProps` too, not just `rows`: every polymorphic `ref` is emitted
      // through an `@extraProp`, so scanning only `rows` let
      // `PolymorphicRef<T>` reach the page with `T` declared nowhere on it —
      // the exact bare-type-parameter problem this asserts against.
      for (const r of [...(t.rows ?? []), ...(t.extraProps ?? [])]) {
        assert.ok(
          !/^[A-Z]$/.test(r.type),
          `${t.path}.${r.name} rendered a bare type parameter: ${r.type}`
        );
        // Nor one nested inside a generic — `PolymorphicRef<T>` names `T`,
        // which no API page declares, so a reader meets an identifier with
        // nowhere to look it up.
        assert.ok(
          !/\b[A-Z]\b(?![\w<])/.test(r.type.replace(/[A-Z]\w+/g, '')),
          `${t.path}.${r.name} names an undeclared type parameter: ${r.type}`
        );
      }
    }
  }
});

test('destructuring defaults survive the polymorphic cast', () => {
  // `componentFunction` sees the `as` expression, not the forwardRef call, so
  // without unwrapping it every Default cell on all eight pages empties.
  assert.equal(
    table('Button', 'Button').rows.find(r => r.name === 'as').default,
    "'button'"
  );
  assert.equal(
    table('Reveal', 'Reveal').rows.find(r => r.name === 'animation').default,
    "'fade-up'"
  );
  assert.equal(
    table('Menu', 'Menu.Item').rows.find(r => r.name === 'as').default,
    "'a'"
  );
});

test('the catch-all names the polymorphic element and its default', () => {
  assert.equal(
    table('Menu', 'Menu.Item').catchAll.text,
    'Remaining props of the element or component selected by `as` (default `<a>`) and Bulma helper props'
  );
});

test('a constrained `as` drops "or component" from the catch-all', () => {
  // `Dropdown.Item` narrows `as` to three tags, so it takes no component at
  // all — `bulma-ui/src/__typetests__/polymorphic.tsx` asserts `as={RouterLink}`
  // is rejected. Saying "element or component" there promised a shape the
  // compiler refuses, on the API page and in the MCP index built from it
  // (#663). The open-`as` components above must keep the longer wording.
  assert.equal(
    table('Dropdown', 'Dropdown.Item').catchAll.text,
    'Remaining props of the element selected by `as` and Bulma helper props'
  );
});

test('a constrained `as` names no default element in the catch-all', () => {
  // And should not. The test below requires an OPEN polymorphic component to
  // default its type parameter to a tag, because defaulting to
  // `React.ElementType` spreads `ComponentPropsWithoutRef` over every element
  // and accepts anything — the false positive #641 removed.
  //
  // A CLOSED constraint inverts that. `DropdownItemProps` defaults to its
  // three-tag union deliberately, so the bare alias keeps accepting
  // `{ as: 'div' }` as it always has (#667 is what stops it also carrying
  // `href`), and `Omit` over three tags yields FEWER props rather than
  // anything. There is no single element to name, and the `as` row carries the
  // runtime default instead.
  assert.match(
    table('Dropdown', 'Dropdown.Item').catchAll.text,
    /selected by `as` and/,
    'a default element appeared — check whether the alias stopped defaulting to its union'
  );
});

test('every polymorphic component has a recognized `as` constraint', () => {
  // The catch-all wording is chosen from this. 'unknown' falls back to the open
  // phrasing, which on a CONSTRAINED component promises a shape the compiler
  // refuses — the defect the constraint reader was added to fix. A tag-union
  // alias it can't follow, one hop away in the same file or imported, would
  // silently regress the docs and the MCP index. This is what notices.
  const targets = [
    ...POLYMORPHIC,
    ['Dropdown', 'Dropdown.Item'],
    ...CONSTRAINED_LAYOUTS,
  ];
  for (const [component, path] of targets) {
    assert.deepEqual(
      table(component, path).catchAll.asKinds?.filter(k => k === 'unknown'),
      [],
      `${path} has an \`as\` constraint the reader could not classify`
    );
  }
  assert.deepEqual(table('Dropdown', 'Dropdown.Item').catchAll.asKinds, [
    'tags',
  ]);
  assert.deepEqual(table('Button', 'Button').catchAll.asKinds, ['open']);
});

// Stack, Group, Center and Flex constrain `as` to `LayoutElement`, which they
// IMPORT from helpers/stackLayout.tsx rather than declare beside themselves, so
// the reader has to follow the import to see it's a closed set of tags.
const CONSTRAINED_LAYOUTS = [
  ['Stack', 'Stack'],
  ['Group', 'Group'],
  ['Center', 'Center'],
  ['Flex', 'Flex'],
];

test('an imported tag union is a closed `as`, which takes no component', () => {
  for (const [component, path] of CONSTRAINED_LAYOUTS) {
    const t = table(component, path);
    assert.deepEqual(t.catchAll.asKinds, ['tags'], `${path} asKinds`);
    assert.match(
      t.catchAll.text,
      /^Remaining props of the element selected by `as` and/,
      `${path} promises a component`
    );
    assert.equal(
      t.rows.find(r => r.name === 'as').type,
      '`LayoutElement`',
      `${path} as`
    );
    assert.ok(
      t.extraProps.some(r => r.name === 'ref'),
      `${path} lost its ref row`
    );
  }
});

test('`@flexContainer` on a base marks the part a flex container, and only then', () => {
  // The ESLint plugin's metadata takes its flex containers from this, so a
  // tag that stopped reaching through the shared `LayoutOwnProps` would have
  // `no-inert-flex-props` report props that render.
  for (const [component, path] of CONSTRAINED_LAYOUTS) {
    assert.equal(table(component, path).flexContainer, true, path);
  }
  for (const [component, path] of [
    ['Box', 'Box'],
    ['Level', 'Level'],
    ['Buttons', 'Buttons'],
  ]) {
    assert.equal(table(component, path).flexContainer, undefined, path);
  }
});

test('each part says which helper props its type leaves out', () => {
  // The ESLint plugin judges a helper prop on a chart or an AI kit element
  // only where its type takes it, from this. A part read as leaving one out
  // that it takes would have the rules go silent there.
  const all = helperPropNames();
  assert.ok(all.includes('m') && all.includes('backgroundColor'));
  // The color helpers a component declares for itself count too.
  assert.ok(all.includes('bgColor') && all.includes('textColor'));
  assert.ok(!all.includes('className'), 'a DOM attribute is no helper prop');
  const leftOut = (component, path = component) =>
    table(component, path).helperPropsLeftOut;
  // An interface that extends the helper props, less what it omits, and
  // declares the color helpers.
  assert.deepEqual(leftOut('Box'), ['backgroundColor']);
  // A polymorphic component's type is generic, and read with the default
  // `as`. Read off the generic type, every helper prop came out as left out.
  assert.ok(!leftOut('Avatar').includes('m'));
  // A prop typed `never` is forbidden, not taken.
  assert.ok(leftOut('Button').includes('backgroundColor'));
  assert.ok(!leftOut('Button').includes('m'));
  // The other packages: a chart takes the inherited ones and declares no
  // color helper, and the AI kit omits two and declares both.
  assert.deepEqual(leftOut('BarChart'), ['bgColor', 'textColor']);
  assert.deepEqual(leftOut('Markdown'), ['backgroundColor', 'color']);
  // A part typed as its element's attributes takes none but the DOM's own
  // `color`, a sub with that type inline included, and a part that names no
  // props takes none.
  const allBut = name => all.filter(n => n !== name);
  assert.deepEqual(leftOut('Modal', 'Modal.Card.Head'), allBut('color'));
  assert.deepEqual(leftOut('Navbar', 'Navbar.Divider'), allBut('color'));
  assert.deepEqual(leftOut('Dropdown', 'Dropdown.Divider'), all);
});

test('a union element base names every element, not the first', () => {
  // `catchAllRow` read the base with `String.match` and no `/g`, so a component
  // whose props extend `HTMLAttributes<A | B | C>` was described by whichever
  // element came first. The regenerated pages are not the guard: a one-match
  // implementation regenerates them just as incomplete, and `gen:*:check` calls
  // that fresh.
  assert.match(
    table('Level', 'Level.Item').catchAll.text,
    /`<a>` \/ `<div>` \/ `<p>` attributes/
  );
  for (const [component, path] of [
    ['Title', 'Title'],
    ['SubTitle', 'SubTitle'],
  ]) {
    assert.match(
      table(component, path).catchAll.text,
      /`<p>`/,
      `${path} drops the <p> it also renders`
    );
  }
});

test('every polymorphic component names a concrete default element', () => {
  // A type parameter defaulting to the CONSTRAINT rather than to a tag —
  // `<T extends React.ElementType = React.ElementType>` — makes
  // `ComponentPropsWithoutRef<T>` spread across every element at once, which
  // accepts anything and reintroduces the false positive #641 removed. Avatar
  // is the one that tempts it, because its runtime default is conditional on
  // `href`. The catch-all sentence is the visible symptom: no element named.
  for (const [component, path] of POLYMORPHIC) {
    assert.match(
      table(component, path).catchAll.text,
      /\(default `<[a-z]+>`\)/,
      `${path} names no default element`
    );
  }
  assert.equal(
    table('Avatar', 'Avatar').catchAll.text,
    'Remaining props of the element or component selected by `as` (default `<figure>`) and Bulma helper props'
  );
});

test('every polymorphic component still documents className and ref', () => {
  // The synthesized className/children/ref rows are gated on `inheritsDom`,
  // which a polymorphic base does NOT satisfy — it is not a `dom` entry. These
  // pages keep those rows only because each `*OwnProps` declares `className`
  // itself and each props type carries an `@extraProp` for `ref`. Drop either
  // and the row disappears with no error, so assert the outcome rather than
  // the mechanism.
  for (const [component, path] of POLYMORPHIC) {
    const t = table(component, path);
    assert.ok(
      t.rows.some(r => r.name === 'className'),
      `${path} lost className`
    );
    if (path === 'Reveal') continue; // forwards no ref, by design
    assert.ok(
      t.extraProps.some(r => r.name === 'ref'),
      `${path} lost its ref row`
    );
  }
});

test('the OwnProps split does not reclassify own props as inherited', () => {
  // The members live on `*OwnProps`, so they arrive through the expand queue —
  // the same path inherited props take. Flagging them `inherited` would flip
  // every row of all eight components in the committed MCP index.
  assert.ok(
    table('Button', 'Button').rows.every(r => !r.inherited),
    "Button's own props reported as inherited"
  );
  assert.ok(
    table('LinkButton', 'LinkButton').rows.some(r => r.inherited),
    'LinkButton no longer reports the props it inherits from Button'
  );
});

test('a component declared as a function still resolves its props and summary', () => {
  // `export function Portal({ … }: PortalProps)`. Read as constants only, both
  // came back with no table and no summary, and nothing said so (#933).
  for (const [name, prop] of [
    ['Portal', 'container'],
    ['ClientOnly', 'fallback'],
  ]) {
    const info = extractComponent(name, { markdown: false });
    const rows = info.tables[0]?.rows ?? [];
    assert.ok(
      rows.some(r => r.name === prop),
      `${name} has no ${prop} row, got ${rows.map(r => r.name)}`
    );
    assert.match(info.tsdoc, /^Renders its children/, `${name} has no summary`);
  }
  assert.equal(row('Portal', 'disabled', { markdown: false }).default, 'false');
});

test('an overloaded component resolves to its implementation, not a signature', () => {
  // TypeScript gives each overload signature a declaration of its own, ahead of
  // the implementation. A signature cannot carry parameter initializers, so
  // reading one resolved the props type and lost every default without an error.
  const { ts } = createProgram();
  const sf = ts.createSourceFile(
    'widget.tsx',
    [
      'export function Widget(props: { a: string }): null;',
      'export function Widget(props: { a: number }): null;',
      "export function Widget({ size = 'normal' }: WidgetProps) { return null; }",
      'const Gadget = (props: GadgetProps) => null;',
      'function Gadget() { return null; }',
    ].join('\n'),
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX
  );
  const inits = topLevelInitializers(ts, sf);
  const widget = inits.get('Widget');
  assert.ok(widget.body, 'Widget resolved to an overload signature');
  assert.match(widget.parameters[0].getText(), /size = 'normal'/);
  // A constant of the same name still wins over a function.
  assert.ok(ts.isArrowFunction(inits.get('Gadget')));
});

test("only the props' own children earn the synthesized children row", () => {
  // A property access's name is an identifier too, so an element's `.children`
  // on a ref, or a data node's, counted as the component naming its children,
  // and a component that takes none got the row (#2125). The checker decides
  // which value a name is, so the fixture is a program of its own. Its props
  // inherit a DOM-style `children`, and so do its items, as React's do, so a
  // check by the property's declaration can't tell them apart.
  const { ts } = createProgram();
  const source = [
    'interface DOMAttributes { children?: unknown; title?: string }',
    'interface P extends DOMAttributes { items?: P[] }',
    'type Ref<T> = { current: T | null };',
    'declare function forwardRef<T, Q>(fn: (props: Q, ref: Ref<T>) => unknown): object;',
    'declare function memo<C>(c: C): C;',
    // Another value's children: none of these count.
    'const OnRef = forwardRef<HTMLDivElement, P>((props, ref) => ref.current?.children[0]);',
    'const OnItem = ({ items }: P) => items?.map(n => n.children);',
    'const ItemDestructured = ({ items }: P) => items?.map(({ children }) => children);',
    'const Shadowed = (props: P) => props.items?.map(props => props.children);',
    'const OnElement = (props: P, el: { props: P }) => [props.title, el.props.children];',
    'const ItemLiteral = (props: P) => ({ title: props.title, children: [] });',
    "const InText = (props: P) => { /* children */ return 'children'; };",
    'const NoProps = () => null;',
    'const WithParts = Object.assign(',
    '  forwardRef<HTMLUListElement, P>((props, ref) => props.title),',
    '  { Item: forwardRef<HTMLLIElement, P>(({ children }, ref) => children) }',
    ');',
    // The props' own: each of these counts.
    'const Destructured = ({ children, ...rest }: P) => [children, rest];',
    'const OnProps = forwardRef<HTMLDivElement, P>((props, ref) => props.children);',
    'const Named = forwardRef(function Named(props: P) { return props.children; });',
    'const InBody = (props: P) => { const { children: kids } = props; return kids; };',
    "const ByKey = (props: P) => props['children'];",
    "const KeyDestructured = ({ 'children': kids }: P) => kids;",
    'const OnRest = ({ items, ...rest }: P) => rest.children;',
    'const Cast = (props: unknown) => (props as P).children;',
    'const Asserted = (props?: P) => props!.children;',
    'const Aliased = (props: P) => { const p = props; return p.children; };',
    'const Memoized = memo(forwardRef<HTMLDivElement, P>((props, ref) => props.children));',
    'const WithThis = function (this: void, props: P) { return props.children; };',
    'function DeclaredImpl(props: P) { return props.children; }',
    'const Declared = DeclaredImpl as unknown as (props: P) => unknown;',
    'const BothWays = (props: P) => [props.items?.[0].children, props.children];',
  ].join('\n');
  const options = {
    lib: ['lib.es2020.d.ts', 'lib.dom.d.ts'],
    noEmit: true,
    strict: true,
    target: ts.ScriptTarget.ES2020,
  };
  const host = ts.createCompilerHost(options);
  const read = host.getSourceFile.bind(host);
  host.getSourceFile = (name, version, ...rest) =>
    name === 'fixture.ts'
      ? ts.createSourceFile(name, source, version, true)
      : read(name, version, ...rest);
  const program = ts.createProgram(['fixture.ts'], options, host);
  // A fixture that doesn't type-check resolves nothing, and every case would
  // read as another value's.
  assert.deepEqual(
    ts
      .getPreEmitDiagnostics(program)
      .map(d => ts.flattenDiagnosticMessageText(d.messageText, '\n')),
    []
  );
  const checker = program.getTypeChecker();
  const inits = topLevelInitializers(ts, program.getSourceFile('fixture.ts'));
  const names = name => readsOwnChildren(ts, checker, inits.get(name));

  for (const name of [
    'OnRef',
    'OnItem',
    'ItemDestructured',
    'Shadowed',
    'OnElement',
    'ItemLiteral',
    'InText',
    'NoProps',
    'WithParts',
  ]) {
    assert.equal(
      names(name),
      false,
      `${name} counted another value's children`
    );
  }
  for (const name of [
    'Destructured',
    'OnProps',
    'Named',
    'InBody',
    'ByKey',
    'KeyDestructured',
    'OnRest',
    'Cast',
    'Asserted',
    'Aliased',
    'Memoized',
    'WithThis',
    'Declared',
    'BothWays',
  ]) {
    assert.equal(names(name), true, `${name} lost its own children`);
  }
});

test('a component the barrel re-exports with `export *` from another module resolves', () => {
  // `export * from './helpers/Config'` keys the module, `Config`, and the
  // component is `ConfigProvider` (#933).
  const info = extractComponent('ConfigProvider', { markdown: false });
  assert.match(info.sourceFile, /\/helpers\/Config\.tsx$/);
  assert.deepEqual(
    info.tables[0].rows.map(r => r.name),
    [
      'children',
      'classPrefix',
      'iconLibrary',
      'portalContainer',
      'codeHighlighter',
    ]
  );
  assert.throws(
    () => extractComponent('NotAnExport'),
    /NotAnExport is not exported from bulma-ui\/src\/index\.ts or bestax-charts\/src\/index\.ts or bestax-ai\/src\/index\.ts/
  );
});

test('a component whose props type cannot be named fails loudly', () => {
  // The decision, not just its absence. `extractComponent` reads the real
  // `bulma-ui/src` tree, so the throwing branch cannot be reached from a
  // fixture — which is how this test previously asserted only that the guard
  // does NOT fire, under a name promising the opposite.
  const fn = { parameters: [{}] };
  const msg = unnameablePropsError('Widget', null, fn);
  assert.ok(msg, 'an unnameable first-parameter type must be rejected');
  assert.match(msg, /^Widget: cannot determine a props type\./);
  assert.match(
    msg,
    /Annotate the render function's first parameter/,
    'the message must say what to do about it'
  );

  // A transparent wrapper must not evade it. Each of these resolves to no
  // local declaration, so returning the wrapper's own name would read as
  // resolved, skip the guard, and render an empty table.
  for (const wrapper of ['Readonly', 'NonNullable']) {
    assert.equal(
      transparentPropWrapper(wrapper),
      true,
      `${wrapper} must be unwrapped, not returned as a props type name`
    );
  }
  // Nested wrappers peel all the way down. Stopping at one layer returns the
  // inner wrapper's name, which is truthy and evades the guard.
  const ref = (name, arg) => ({
    typeName: { getText: () => name },
    typeArguments: arg ? [arg] : undefined,
  });
  const fakeTs = { isTypeReferenceNode: n => Boolean(n && n.typeName) };
  assert.equal(
    unwrapPropsTypeName(
      fakeTs,
      ref('Readonly', ref('NonNullable', ref('XProps')))
    ),
    'XProps'
  );
  assert.equal(unwrapPropsTypeName(fakeTs, ref('XProps')), 'XProps');
  // A wrapper that changes the table is refused, not unwrapped: `Partial` and
  // `Required` invert optionality (so the inner interface's own `required`
  // flags would be wrong), and `PropsWithChildren` adds `children` that
  // unwrapping would drop. All resolve to nothing so the guard reports them.
  for (const modifier of ['Partial', 'Required', 'React.PropsWithChildren']) {
    assert.equal(unsupportedPropWrapper(modifier), true, modifier);
    assert.equal(transparentPropWrapper(modifier), false, modifier);
    assert.equal(
      unwrapPropsTypeName(fakeTs, ref(modifier, ref('XProps'))),
      null,
      `${modifier}<XProps> must not resolve to XProps`
    );
  }
  // Including nested under a genuinely transparent one.
  assert.equal(
    unwrapPropsTypeName(fakeTs, ref('Readonly', ref('Partial', ref('XProps')))),
    null
  );
  // No nameable inner type — the case the guard must reject.
  assert.equal(unwrapPropsTypeName(fakeTs, ref('Readonly', null)), null);
  assert.equal(
    unwrapPropsTypeName(fakeTs, ref('Readonly', { kind: 'inline' })),
    null
  );

  // A DOM attribute type is NOT one: `NavbarDivider`'s props are
  // `React.HTMLAttributes<HTMLHRElement>`, which legitimately has no local
  // declaration and takes the `listOnly` path rather than throwing.
  assert.equal(transparentPropWrapper('React.HTMLAttributes'), false);
  assert.equal(transparentPropWrapper('React.LiHTMLAttributes'), false);

  // And the shapes that must NOT trip it.
  assert.equal(
    unnameablePropsError('Widget', 'WidgetProps', fn),
    null,
    'a resolved name is not a failure'
  );
  assert.equal(
    unnameablePropsError('Widget', null, { parameters: [] }),
    null,
    'a component that takes no props is not a failure'
  );
  assert.equal(unnameablePropsError('Widget', null, null), null);

  // The two legitimate no-table cases still render as `listOnly` end to end:
  // a sub whose props are an inline DOM type resolves a NAME with no local
  // declaration, and `DropdownDivider` declares no parameters.
  assert.equal(table('Navbar', 'Navbar.Divider').listOnly, true);
  assert.equal(table('Dropdown', 'Dropdown.Divider').listOnly, true);
});

test('defaults, inheritance and compound sub-paths are mode-independent', () => {
  // The flag is presentation-only: it must not change which props are found,
  // which table they land in, or what their defaults resolve to.
  for (const name of ['Button', 'Navbar', 'Table']) {
    const md = extractComponent(name);
    const structured = extractComponent(name, { markdown: false });

    assert.deepEqual(
      structured.tables.map(t => t.path),
      md.tables.map(t => t.path),
      `${name} sub-paths differ`
    );
    for (const [i, table] of md.tables.entries()) {
      assert.deepEqual(
        structured.tables[i].rows.map(r => [r.name, r.default, r.inherited]),
        table.rows.map(r => [r.name, r.default, r.inherited]),
        `${name} ${table.path} rows differ`
      );
    }
    assert.equal(structured.rootClass, md.rootClass);
  }
});

test('a discriminant merged with a plain boolean reads as boolean', () => {
  // Combobox's `multiple` is `false` given `data` with one value, `true` with
  // several, and `boolean` built from parts. Slider's `range` is the two
  // literals alone. Both are a boolean to the reader, in either mode.
  for (const [component, prop] of [
    ['Combobox', 'multiple'],
    ['Slider', 'range'],
  ]) {
    assert.equal(row(component, prop).type, '`boolean`', component);
    assert.equal(
      row(component, prop, { markdown: false }).type,
      'boolean',
      component
    );
  }
});

test('a branch that forbids a prop adds nothing to its row (#1460)', () => {
  // A union branch says a prop is absent by typing it `undefined` or `never`.
  // Icon's children branch says `name?: undefined`, which is not a value to
  // pass, so the row lists the one type the name branch takes.
  assert.equal(row('Icon', 'name').type, '`string`');
  assert.equal(row('Icon', 'name', { markdown: false }).type, 'string');
  // Nor does a forbidding branch listed first describe the row. Command's
  // `actions` branch forbids `children` ahead of the branch built from parts,
  // which is the one that takes it.
  const children = row('Command', 'children', { markdown: false });
  assert.equal(children.type, 'React.ReactNode');
  assert.match(children.description, /^The parts, in order/);
  // The row sits where the branch that takes the prop declares it. Slider's
  // single value branch forbids `minDistance` ahead of `ariaLabel`, and the
  // range branch declares it after.
  const slider = extractComponent('Slider').tables[0].rows.map(r => r.name);
  assert.ok(
    slider.indexOf('minDistance') > slider.indexOf('ariaLabel'),
    slider.join(', ')
  );
});

test('a required prop is marked, in the table and as a field (#1754)', () => {
  // The table leads its description with the mark, the way it leads a
  // deprecated prop's.
  assert.match(row('Dropdown', 'label').description, /^\*\*Required\.\*\* /);
  assert.doesNotMatch(row('Dropdown', 'className').description, /Required/);
  // The structured row says it in a field and leaves the text alone.
  const label = row('Dropdown', 'label', { markdown: false });
  assert.equal(label.required, true);
  assert.doesNotMatch(label.description, /Required/);
  assert.equal(
    row('Dropdown', 'className', { markdown: false }).required,
    false
  );
  // Required means required in every branch of a union props type: Combobox
  // built from parts takes no `data`, and its data branches forbid `children`.
  assert.equal(row('Combobox', 'data', { markdown: false }).required, false);
  assert.equal(
    row('Combobox', 'children', { markdown: false }).required,
    false
  );
  assert.equal(row('TreeSelect', 'data', { markdown: false }).required, true);
  // A polymorphic component's own props, read through its generic alias.
  const item = extractComponent('Menu', { markdown: false }).tables.find(
    t => t.path === 'Menu.Item'
  );
  assert.equal(item.rows.find(r => r.name === 'children').required, true);
  assert.equal(item.rows.find(r => r.name === 'active').required, false);
});

test("an optional prop's `undefined` stays out of its row, and `null` stays in (#1707)", () => {
  // Props type themselves `T | undefined` so a caller with
  // `exactOptionalPropertyTypes` on can pass `undefined`, and the row reads `T`.
  assert.equal(row('Dropdown', 'className').type, '`string`');
  const burger = extractComponent('Navbar', { markdown: false }).tables.find(
    t => t.path === 'Navbar.Burger'
  );
  assert.equal(
    burger.rows.find(r => r.name === 'aria-expanded').type,
    'boolean | null'
  );
  assert.equal(
    burger.rows.find(r => r.name === 'onClick').type,
    'React.MouseEventHandler<HTMLButtonElement>'
  );
  // An optional `boolean | undefined` still documents its default as `false`,
  // and a lookup type (`AvatarProps['size']`) prints the looked-up member the
  // same way.
  assert.equal(
    row('Checkbox', 'disabled', { markdown: false }).default,
    'false'
  );
  assert.ok(
    !row('Avatars', 'size', { markdown: false }).type.includes('undefined'),
    row('Avatars', 'size', { markdown: false }).type
  );

  // The rule itself, on members no component declares.
  const { ts } = createProgram();
  const sf = ts.createSourceFile(
    'fixture.tsx',
    [
      'interface Fixture {',
      '  optional?: string | undefined;',
      '  nullable?: string | null | undefined;',
      '  required: string | undefined;',
      '  forbidden?: undefined;',
      '  handler?: (() => void) | undefined;',
      "  looked?: AvatarProps['size'];",
      "  lookedRequired: AvatarProps['size'];",
      '}',
    ].join('\n'),
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX
  );
  const members = Object.fromEntries(
    sf.statements[0].members.map(m => [m.name.getText(), m])
  );
  const render = name =>
    renderTypeText(ts, members[name], new Map(), '', null, {
      markdown: false,
    });
  assert.equal(render('optional'), 'string');
  assert.equal(render('nullable'), 'string | null');
  assert.equal(render('required'), 'string | undefined');
  assert.equal(render('forbidden'), 'undefined');
  assert.equal(render('handler'), '() => void');
  // A lookup type copies the looked-up member's union, `undefined` and all,
  // and the prop that holds it decides whether that shows.
  assert.equal(render('looked'), 'AvatarSize | number');
  assert.equal(render('lookedRequired'), 'AvatarSize | number | undefined');
});

test('structured mode leaks no markdown into any documented component', () => {
  // The whole point of the mode. A single escaped cell anywhere reaches an
  // agent as literal backticks in a type it is about to write into source.
  for (const name of ['Avatar', 'Slider', 'Columns', 'Grid', 'DateInput']) {
    for (const table of extractComponent(name, { markdown: false }).tables) {
      for (const r of [...table.rows, ...table.extraProps]) {
        assert.ok(
          !r.type.includes('`') && !r.type.includes(']('),
          `${name}.${r.name} type is escaped: ${r.type}`
        );
      }
    }
  }
});

test('a chart resolves from its own package, with its shared bases expanded', () => {
  const info = extractComponent('BarChart');
  assert.equal(info.package, '@allxsmith/bestax-charts');
  assert.match(info.sourceFile, /\/bestax-charts\/src\/charts\/BarChart\.tsx$/);
  assert.equal(extractComponent('Button').package, '@allxsmith/bestax-bulma');
  const [table] = info.tables;
  const rows = new Map(table.rows.map(r => [r.name, r]));
  // One prop from each interface in bestax-charts/src/types.ts that BarChart
  // reaches: CartesianChartProps, and the ChartBaseProps and
  // ChartLegendProps it extends.
  for (const name of ['data', 'label', 'hasLegend']) {
    assert.equal(rows.get(name)?.inherited, true, `${name} is not inherited`);
  }
  assert.equal(rows.get('type').inherited, false);
  assert.equal(rows.get('hasTooltip').default, 'true');
  // The DOM attributes and the library's helper props stay in the catch-all.
  assert.deepEqual(table.catchAll, {
    text: 'All standard HTML attributes and Bulma helper props',
    helpers: true,
  });
  assert.equal(table.helpersLink, '../helpers/usebulmaclasses.md');
  assert.deepEqual(
    table.extraProps.map(e => [e.name, e.type]),
    [['ref', '`React.Ref<HTMLElement>`']]
  );
});

test('a component on an <svg> names its attributes in the catch-all', () => {
  const [table] = extractComponent('QRCode').tables;
  assert.deepEqual(table.catchAll, {
    text: 'All standard `<svg>` attributes and Bulma helper props',
    helpers: true,
  });
});

test('a member an interface redeclares overrides the one its base declares', () => {
  // BarChartProps narrows the `series` of the CartesianChartProps it
  // extends. Merged like a union branch's, its cell read
  // `BarChartSeries[] | CartesianChartSeries[]`.
  const series = row('BarChart', 'series', { markdown: false });
  assert.equal(series.type, 'BarChartSeries[]');

  const [own, base, deeper, branch] = ['own', 'base', 'deeper', 'branch'];
  const reachedFrom = new Map([
    [base, own],
    [deeper, base],
    [branch, own],
  ]);
  assert.equal(overrides(own, base, reachedFrom), true);
  assert.equal(overrides(own, deeper, reachedFrom), true);
  assert.equal(overrides(base, deeper, reachedFrom), true);
  // The other way round, and between two branches, is no override.
  assert.equal(overrides(base, own, reachedFrom), false);
  assert.equal(overrides(base, branch, reachedFrom), false);
});

test("the library's readers still read the library alone by default", () => {
  assert.equal(exportedModules().has('BarChart'), false);
  assert.equal(barrelExports().has('BarChart'), false);
  assert.ok(exportedModules(CHARTS).has('BarChart'));
  assert.ok(barrelExports(CHARTS).has('BarChart'));
  // Types are not values, in the charts' barrel too.
  assert.equal(barrelExports(CHARTS).has('ChartBaseProps'), false);
  assert.deepEqual(locateExport('BarChart'), {
    pkg: CHARTS,
    cat: 'charts',
    mod: 'BarChart',
  });
  assert.equal(locateExport('Config').pkg, LIBRARY);
  assert.equal(locateExport('NotAnExport'), null);
});

test('a name two barrels export stops the build', () => {
  const owners = exportOwners();
  assert.equal(owners.get('BarChart'), CHARTS);
  assert.equal(owners.get('Button'), LIBRARY);
  assert.throws(
    () => exportOwners(pkg => ['Shared', pkg.dir]),
    /Shared is exported by both bulma-ui\/src\/index\.ts and bestax-charts\/src\/index\.ts/
  );
  // A package naming the same thing twice, as a module key and an export, is
  // one owner.
  assert.doesNotThrow(() => exportOwners(pkg => [pkg.dir, pkg.dir]));
});

test("the charts read the library's source, so no build is needed", () => {
  // CI checks the generated pages before it builds, so an import that
  // resolved to bulma-ui/dist would find nothing there.
  const { ts, program } = createProgram();
  const types = program
    .getSourceFiles()
    .find(f => f.fileName.endsWith('/bestax-charts/src/types.ts'));
  assert.ok(types, 'bestax-charts/src/types.ts is not in the program');
  const resolved = ts.resolveModuleName(
    '@allxsmith/bestax-bulma',
    types.fileName,
    program.getCompilerOptions(),
    ts.sys
  ).resolvedModule?.resolvedFileName;
  assert.match(resolved ?? '', /\/bulma-ui\/src\/index\.ts$/);
  assert.equal(
    program.getSourceFiles().some(f => f.fileName.includes('/bulma-ui/dist/')),
    false
  );
});

// --- type footnotes ----------------------------------------------------------

const notesOf = (name, path = name) =>
  new Map(
    extractComponent(name)
      .tables.find(t => t.path === path)
      .typeDefs.map(d => [d.name, d])
  );

test('a chart table footnotes each package type it names by name alone', () => {
  const notes = notesOf('BarChart');
  assert.deepEqual(
    [...notes.keys()],
    [
      'BarChartSeries',
      'ChartColor',
      'ChartReferenceLine',
      'ChartRow',
      'ChartSize',
      'ChartValueFormatter',
    ]
  );
  // An interface lists its fields, the ones its bases in the package give
  // included, each with whether a caller must pass it.
  const series = notes.get('BarChartSeries');
  assert.equal(series.kind, 'interface');
  assert.equal(series.summary, 'One series of bars.');
  const fields = new Map(series.fields.map(f => [f.name, f]));
  assert.deepEqual(
    [...fields.keys()],
    ['stackId', 'yAxisId', 'name', 'label', 'color']
  );
  assert.equal(fields.get('name').required, true);
  assert.equal(fields.get('label').required, false);
  assert.equal(fields.get('yAxisId').default, "'left'");
  assert.equal(fields.get('color').type, '`ChartColor`');
  // An alias that is no plain union gives its definition. A template literal
  // keeps its own backticks inside a longer fence.
  assert.equal(
    notes.get('ChartSize').definition,
    '`number` | `` `${number}%` ``'
  );
  assert.equal(
    notes.get('ChartValueFormatter').definition,
    '`(value: number) => string`'
  );
  assert.match(
    notes.get('ChartColor').definition,
    /^\[Bulma color\]\(\.\.\/helpers\/valid-values\.md\)/
  );
});

test('a type a cell spells out gets no footnote, though a name inside its shape does', () => {
  // Sankey's `data` inlines SankeyChartData as an object shape, which names
  // its node and link interfaces.
  const notes = notesOf('Sankey');
  assert.equal(notes.has('SankeyChartData'), false);
  assert.ok(notes.has('SankeyChartNode'));
  assert.ok(notes.has('SankeyChartLink'));
  // A long union the table's own `types` lists keeps its footnote there.
  const avatar = extractComponent('Avatar').tables[0];
  assert.ok(avatar.types.some(t => t.name === 'AvatarColor'));
  assert.ok(!avatar.typeDefs.some(t => t.name === 'AvatarColor'));
});

test('a scatter chart footnotes its series, and not the shapes its cells inline', () => {
  // ScatterChartDataKey and ScatterChartLabels are inlined as object shapes.
  const notes = notesOf('ScatterChart');
  assert.equal(notes.has('ScatterChartDataKey'), false);
  assert.equal(notes.has('ScatterChartLabels'), false);
  assert.ok(notes.has('ScatterChartSeries'));
});

test('a short alias inside a function reads by name, so it gets a footnote', () => {
  const notes = notesOf('DataTable');
  // Inside `(sort: DataTableSort[]) => void`, and inside the shape the state
  // footnote inlines for DataTableSort.
  assert.ok(notes.has('DataTableSort'));
  assert.equal(
    notes.get('DataTableSortDirection').definition,
    "`'ascending'` | `'descending'`"
  );
  // A generic interface keeps its footnote, written in its parameter.
  assert.ok(
    notes.get('DataTableColumn').fields.some(f => f.type.includes('TRow'))
  );
  // A base outside the packages is named, not left out of the list silently.
  assert.deepEqual(notes.get('DataTableResolvedLabels').extends, [
    "`Required<Omit<DataTableLabels, 'pagination'>>`",
  ]);
});

test("a component's props type and a generic alias get no footnote", () => {
  // Icon's own page documents IconProps, and Tr's DataTableRowProps.
  assert.equal(notesOf('IconText').has('IconProps'), false);
  assert.equal(notesOf('DataTable').has('DataTableRowProps'), false);
  // PolymorphicRef<T> is both: generic, and built on React's props. The
  // fixture below holds the generic rule on its own.
  assert.equal(notesOf('Button').has('PolymorphicRef'), false);
});

test('type footnotes read Pick, generic and outside bases as written', () => {
  const { ts } = createProgram();
  const files = {
    '/fixture/bulma-ui/src/fixture.ts': [
      '/** A base the series picks from. */',
      'export interface Base {',
      '  /** The id. */ id: string;',
      '  /** Its title. */ title?: string;',
      '  /** Left out by the pick. */ dropped?: boolean;',
      '}',
      '/** One series. */',
      "export interface Series extends Pick<Base, 'id' | 'title'> {",
      '  /** Its color. */ color?: Color;',
      '}',
      '/** A color. */',
      "export type Color = `#${string}` | 'red';",
      "export type Short = 'x' | 'y';",
      '/** A props type. */',
      'export interface WidgetProps extends FakeHTMLAttributes<HTMLElement> { size?: number }',
      '/** Picks from the attributes, which makes no props type. */',
      "export interface Narrow extends Pick<FakeHTMLAttributes<HTMLElement>, 'id'> {",
      '  /** Its own. */ own: string;',
      '}',
      '/** Built on a base outside the packages. */',
      'export interface Wrapped extends Required<Base> {',
      '  /** Its own. */ own: string;',
      '}',
      'export type Gen<T> = T[];',
      'export interface Holder {',
      '  series: Series[];',
      '  props: WidgetProps;',
      '  callback: (value: Short) => void;',
      '  short: Short;',
      '  gen: Gen<string>;',
      '  narrow: Narrow;',
      '  wrapped: Wrapped;',
      '}',
    ].join('\n'),
    '/fixture/lib/dom.d.ts':
      'interface FakeHTMLAttributes<T> { id?: string; title?: string; el?: T }',
  };
  const options = {
    lib: ['lib.es2020.d.ts', 'lib.dom.d.ts'],
    noEmit: true,
    strict: true,
    target: ts.ScriptTarget.ES2020,
  };
  const host = ts.createCompilerHost(options);
  const read = host.getSourceFile.bind(host);
  host.getSourceFile = (name, version, ...rest) =>
    files[name] !== undefined
      ? ts.createSourceFile(name, files[name], version, true)
      : read(name, version, ...rest);
  const program = ts.createProgram(Object.keys(files), options, host);
  assert.deepEqual(
    ts
      .getPreEmitDiagnostics(program)
      .map(d => ts.flattenDiagnosticMessageText(d.messageText, '\n')),
    []
  );
  const checker = program.getTypeChecker();
  const holder = program
    .getSourceFile('/fixture/bulma-ui/src/fixture.ts')
    .statements.find(st => st.name?.text === 'Holder');
  const type = name => holder.members.find(m => m.name.text === name).type;
  const opts = {
    aliases: new Map([['Short', "'x' | 'y'"]]),
    listed: new Set(),
    linkBase: '../',
    markdown: true,
  };
  const notes = new Map(
    typeNotes(
      ts,
      checker,
      holder.members.map(m => m.type),
      opts
    ).map(n => [n.name, n])
  );
  // Not WidgetProps, a props type, nor Gen, a generic alias. Base comes from
  // what Wrapped is built on.
  assert.deepEqual(
    [...notes.keys()],
    ['Base', 'Color', 'Narrow', 'Series', 'Short', 'Wrapped']
  );
  // A Pick gives only the keys it names.
  assert.deepEqual(
    notes.get('Series').fields.map(f => f.name),
    ['color', 'id', 'title']
  );
  // Picking from the attributes makes no props type and names no base.
  assert.deepEqual(
    notes.get('Narrow').fields.map(f => f.name),
    ['own']
  );
  assert.equal(notes.get('Narrow').extends, undefined);
  assert.deepEqual(notes.get('Wrapped').extends, ['`Required<Base>`']);
  assert.equal(notes.get('Color').definition, "`` `#${string}` `` | `'red'`");
  // Inside a function the short union reads by name; standing alone, a cell
  // spells it out, and nothing is footnoted.
  assert.equal(notes.get('Short').definition, "`'x'` | `'y'`");
  assert.deepEqual(typeNotes(ts, checker, [type('short')], opts), []);
});

test('a code span fences past the backticks it holds', () => {
  assert.equal(codeSpan('string'), '`string`');
  assert.equal(codeSpan('`${number}%`'), '`` `${number}%` ``');
  assert.equal(codeSpan('a `` b'), '```a `` b```');
});

test('an @extraProp of a base is left out when the type omits that prop', () => {
  const extras = name =>
    extractComponent(name).tables[0].extraProps.map(row => row.name);
  // `DateInputProps` documents `autoComplete` with an @extraProp, and
  // `MultiDateInputProps` extends it less that one, since the control renders
  // no field a browser could fill.
  assert.ok(extras('DateInput').includes('autoComplete'));
  assert.ok(!extras('MultiDateInput').includes('autoComplete'));
});

test('a control exported through bindable is read as the control it wraps', () => {
  // The props type and the defaults are on `InputControl`, the TSDoc on the
  // exported `Input`.
  const input = extractComponent('Input');
  assert.match(input.tsdoc, /^The `Input` component/);
  assert.ok(input.tables[0].rows.some(row => row.name === 'bind'));
  // A compound wraps the bound control in `withSubComponents`.
  const radios = extractComponent('Radios');
  assert.deepEqual(
    radios.tables.map(table => table.path),
    extractComponent('Checkboxes').tables.map(table =>
      table.path.replace('Checkboxes', 'Radios').replace('Checkbox', 'Radio')
    )
  );
  assert.ok(radios.tables[0].rows.some(row => row.name === 'bind'));
});

test('a union splits between its members, not inside one', () => {
  assert.deepEqual(splitMembers('string | number'), ['string', 'number']);
  assert.deepEqual(
    splitMembers('`Field<string | null>` | `Field<string[] | null>`'),
    ['`Field<string | null>`', '`Field<string[] | null>`']
  );
  assert.deepEqual(splitMembers('(value: string) => void | null'), [
    '(value: string) => void',
    'null',
  ]);
  // Select's two arms and TreeSelect's bind to a field of different kinds.
  const bind = extractComponent('TreeSelect').tables[0].rows.find(
    row => row.name === 'bind'
  );
  assert.match(bind.type, /FieldBinding<string \| null \| undefined>/);
  assert.match(bind.type, /FieldBinding<string\[\] \| null \| undefined>/);
});
