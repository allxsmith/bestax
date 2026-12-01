---
title: Migrating from rbx
sidebar_label: From rbx
sidebar_position: 6
---

# Migrating from rbx

[`rbx`](https://github.com/dfee/rbx) was a well-built, fully typed React wrapper for Bulma — its
last commit was **June 2019**. `@allxsmith/bestax-bulma` is actively maintained, targets
**Bulma v1** (CSS variables, dark mode, Grid), and covers the same component surface.

rbx users are stuck in a way most legacy-library users are not, for two reasons:

- **rbx pins Bulma itself.** It ships `bulma@0.7.5` as a _direct_ dependency, plus
  `bulma-badge`, `bulma-divider`, `bulma-pageloader` and `bulma-tooltip`. Your app cannot pick
  its own Bulma version while rbx is installed, so there is no incremental path to Bulma v1.
- **React 19 removed `defaultProps` on function components**, which is what rbx's
  `forwardRefAs` base is built on.

Migrating clears both at once. The codemod removes **rbx** and moves you to Bulma v1 with
`@allxsmith/bestax-bulma`. It also **reports** the four Bulma extensions rbx pulled in —
`bulma-badge`, `bulma-divider`, `bulma-pageloader`, `bulma-tooltip` — which bestax replaces with
real components; those it flags rather than deletes, because a manifest entry is something you
declared and your own Sass may still import it.

:::tip See how they compare
For a capability-by-capability comparison of bestax against the other major React libraries, see
the latest edition of [**The State of React**](/blog/tags/state-of-react).
:::

## Run the codemod

```bash
# Preview the changes and the TODO report without writing anything
pnpm dlx bestax-migrate rbx src/ --dry

# Apply it
pnpm dlx bestax-migrate rbx src/
```

(`npx bestax-migrate …` works the same.) Useful flags: `--print` echoes transformed files to
stdout, and still writes them unless `--dry` is set; `--extensions` controls which files are considered (default
`js,jsx,ts,tsx,scss,sass`); `--css bestax|bulma|keep` picks the stylesheet target
(default `bestax`); `--no-deps` skips the package.json update.

The codemod uses [jscodeshift](https://github.com/facebook/jscodeshift) to rewrite your source
in place:

- **Imports** — `rbx` → `@allxsmith/bestax-bulma`, including namespace imports and
  `const { Item } = Card;` destructuring. Deep imports like `rbx/base/theme` are flagged with a
  pointer to bestax's `Theme` and `ConfigProvider`.
- **Components** — every rbx export and its dot-notation compounds are mapped, e.g.
  `Card.Footer.Item` → `Card.FooterItem`, `Tag.Group` → `Tags`, `Column.Group` → `Columns`,
  `Table.Cell` → `Table.Td`, `PageLoader` → `Loading` (with `isFullPage`), `Fieldset` → `Fieldset`
  (with `variant="unstyled"`, since rbx's drew no box; inside a `Field` or a `Control` in the same
  component it stays the plain `<fieldset>` rbx rendered, where bestax's would start a Field scope
  of its own, and an input placed straight in one it converts gets a TODO, since a `Field` in
  another component can't be seen),
  `Navbar.Dropdown` → `Navbar.DropdownMenu` (bestax's `Navbar.Dropdown` is the outer container,
  which `<Navbar.Item dropdown>` becomes), `Level.Item align="right"` →
  `Level.Right`, `Navbar.Segment align="end"` → `Navbar.End`, and `Title subtitle` → `SubTitle`.
  A `Title` `size` becomes `textSize` wherever bestax's `size`, which picks the heading level,
  would change the element rbx rendered.
- **Props** — bare boolean modifiers gain their bestax prefixes (`outlined` → `isOutlined`,
  `rounded` → `isRounded`), `state="loading"` → `isLoading`, and the Bulma v1 spacing helpers
  replace the removed `is-*less` classes (`marginless` → `m="0"`, `radiusless` →
  `radius="radiusless"`). Most of rbx's helper values need no remapping at all — its
  `textAlign`, `textWeight` and `display` unions are already bestax's. On the parts bestax gives no
  helper props (`Pagination.Ellipsis`, `Panel.Heading`, `Message.Body`, `Tabs.Item`, the `Modal`
  parts and the rest), a helper becomes the Bulma class it stood for in `className` instead
  (`pull="right"` → `className="is-pulled-right"`).
- **Breakpoint objects** — all three rbx shapes flatten:
  `responsive={{ tablet: { display: { value: 'flex' } } }}` → `displayTablet="flex"`,
  `<Column tablet={{ size: 6 }}>` → `sizeTablet={6}`, and
  `<Column.Group tablet={{ gapSize: 2 }}>` → `gapTablet={2}`.
- **`Loader`** — becomes a plain `<div className="loader">`, **not** bestax's `Loading`. They
  are different components: rbx's `Loader` is Bulma's inline spinner and always renders, while
  `Loading` is a dismissible overlay that renders nothing unless `active`. (`PageLoader` _is_
  `Loading`, with `isFullPage`.)
- **Structure** — rbx's badge and tooltip _helper props_ become real wrapping components
  (`<Button tooltip="Hi" />` → `<Tooltip label="Hi"><Button /></Tooltip>`), `Select.Container`
  and `Image.Container` fold onto the component they wrap, and `Help`/`Label` become the plain
  Bulma markup bestax expects. A component that becomes plain markup is the element rbx rendered,
  its default or the tag a literal `as` names. `Heading` becomes one with `className="heading"` and
  a TODO: Bulma v1 has no rule for `.heading`, so restyle the label with helper props
  (`<Paragraph textSize="7" textTransform="uppercase" textWeight="semibold" mb="1">`).
- **Stylesheets** — Bulma 0.9-era `@import` lines become `@use "bulma/sass" with (…)`. The
  `bulma-badge` / `bulma-divider` / `bulma-pageloader` / `bulma-tooltip` CSS imports are kept,
  each with a TODO: bestax ships `Badge`, `Divider`, `Loading` and `Tooltip` with their own
  styles, so the import is only still needed by markup outside rbx that uses the extension's
  classes directly. Drop it once nothing does.

## The TODO report

Anything the codemod cannot convert safely is left in place with a
`// TODO(bestax-migrate): …` comment on the enclosing statement, and summarised in a report at
the end of the run. Nothing is ever silently dropped or best-guessed.

The ones you are most likely to see, in the order they show up when the codemod is run over
rbx's own documentation examples:

| What                   | Why                                                                                                                          | What to do                                                                              |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `component:Icon`       | bestax's `Icon` takes a required `name`, which cannot be read out of an rbx `<FontAwesomeIcon icon={faHome} />` child        | `<Icon name="home" library="fa" variant="solid" />`                                     |
| `component:Tile`       | Bulma v1 removed Tiles                                                                                                       | Use [Grid and Cell](/docs/api/grid); see the [Bulma 0.9 → 1 guide](./bulma-0-9-to-1.md) |
| `component:File.*`     | bestax's `<File>` renders the whole file-input structure from its own props                                                  | Drop the parts; set `label`, `hasName`, `isBoxed` on `<File>`                           |
| `prop:as`              | rbx's `forwardRefAs` puts `as` on every component; bestax declares it on a smaller set, several narrowed to specific tags    | Restructure, or render the tag directly                                                 |
| `prop:href`            | bestax gives an element the attributes of the tag `as` names, so `href` lives on an `<a>` or a custom `as`, not another tag  | Set `as="a"` where the link was the point — an `href` on a `<span>` navigated nowhere   |
| `prop:textColor`       | `Tag`, `Tabs`, `Hero`, `Progress` and others take no `textColor` prop (on `Table`, `Menu` and `Dropdown` it becomes `color`) | Move the color to a `has-text-*` class in `className`                                   |
| `prop:backgroundColor` | `Notification`, `Table`, `Tabs`, `Checkbox` and others take no background color prop                                         | Move the color to a `has-background-*` class in `className`                             |

A converted `Modal` with no `aria-label` or `aria-labelledby`, and no spread that could hold one,
gets `name:Modal`: bestax's `Modal` is a dialog while it's open, so give it an `aria-label`, or
point `aria-labelledby` at its title.

`Generic`, `Tile`, `List`, `Numeric` and `Highlight` have no drop-in bestax counterpart, so
their imports are kept (trimmed and TODO-annotated) — your app still runs while you migrate
them by hand. `Highlight`'s TODO points at [`CodeBlock`](../../../api/components/codeblock.md),
which takes the code as `code` and colors it through a highlighter you pass it.

## Finish the migration

1. **Install** — the codemod already rewrote `package.json`; apply it with `npm install` (or
   pnpm/yarn). Expect a `peer-deps` report entry: rbx peer-depended on React `^16.8.6` and
   bestax-bulma needs **React 18 or 19**, so upgrade `react`/`react-dom` first. If you were on
   Font Awesome 5, bestax's optional peer wants **FA ≥ 6.7** — upgrade, or install with
   `npm install --legacy-peer-deps`. A `deps` entry names an `@allxsmith/bestax-bulma` the app already declares or loads
   that is older than the release the migrated code is written for.
2. **Styling follow-ups** — pick a different [CSS flavor](../installation.md) if you need
   prefixed/no-helpers/light-only builds, and read the
   [Bulma 0.9 → 1 guide](./bulma-0-9-to-1.md) for the styling changes that aren't code-level.
   Because rbx pinned Bulma **0.7.5**, you are crossing two Bulma majors — expect more visual
   drift than the guide's 0.9 → 1 baseline describes. One deliberate change:
   `bestax.css` ships `$primary` as bestax blue (`#1e6b99`) rather than Bulma's stock
   turquoise — keep the stock look with `--css bulma`, or set your own brand color via the
   `--bulma-primary-*` CSS variables.
3. **Theming** — rbx's `ThemeContext` (`rbx/base/theme`) has no direct equivalent. bestax
   splits that job between [`Theme`](/docs/api/helpers/theme) for CSS-variable overrides and
   `ConfigProvider` for the class prefix and icon library.
4. **Verify** — typecheck, build, and compare the rendered app against the pre-migration UI.

## Version support

The codemod maps the rbx **v2** API (v2.2.0 is the final release). The mapping table is checked
against rbx's own export surface in both directions, so a component it does not know about is
reported as `unknown-component` rather than being silently skipped.

## Coming from a different library?

Already supported: [**react-bulma-components**](./react-bulma-components.md)
(`bestax-migrate react-bulma-components src/`) and [**bloomer**](./bloomer.md)
(`bestax-migrate bloomer src/`).

Writing Bulma's classes on plain JSX, with no library? That's
[**bulma-classes**](./bulma-classes.md) (`bestax-migrate bulma-classes src/`), and it also
tidies up markup left over after a library migration.

If you're using a specific React Bulma package that isn't supported by the migration tool yet,
[open a feature request](https://github.com/allxsmith/bestax/issues/new?template=feature-request.md)
naming the package and the components you use — the codemod platform is built to grow new
source libraries.
