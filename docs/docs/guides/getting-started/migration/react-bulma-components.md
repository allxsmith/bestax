---
title: Migrating from react-bulma-components
sidebar_label: From react-bulma-components
sidebar_position: 5
---

# Migrating from react-bulma-components

[`react-bulma-components`](https://github.com/couds/react-bulma-components) was for years the most
popular React wrapper for Bulma, but it has been unmaintained since early 2022 and targets
Bulma 0.9.x. `@allxsmith/bestax-bulma` is actively maintained, targets **Bulma v1** (CSS
variables, dark mode, Grid), and covers the same component surface — so most apps can migrate
mechanically.

:::tip See how they compare
For a capability-by-capability comparison of bestax against react-bulma-components and the other
major React libraries (Ant Design, Mantine, MUI, Chakra, shadcn/ui, React-Bootstrap), see the latest edition of
[**The State of React**](/blog/tags/state-of-react).
:::

The **`bestax-migrate`** codemod automates that mechanical part. It supports
react-bulma-components **v4** (the TypeScript rewrite most surviving apps use).

## Run the codemod

```bash
# Preview the changes and the TODO report without writing anything
pnpm dlx bestax-migrate react-bulma-components src/ --dry

# Apply it
pnpm dlx bestax-migrate react-bulma-components src/
```

(`npx bestax-migrate …` works the same.) Useful flags: `--print` echoes transformed files to
stdout, and still writes them unless `--dry` is set; `--extensions` controls which files are considered (default
`js,jsx,ts,tsx,scss,sass`); `--css bestax|bulma|keep` picks the stylesheet target
(default `bestax`); `--no-deps` skips the package.json update.

The codemod uses [jscodeshift](https://github.com/facebook/jscodeshift) to rewrite your source
in place:

- **Imports** — `react-bulma-components` → `@allxsmith/bestax-bulma`, including namespace imports
  and the `const { Input, Field } = Form;` destructuring pattern.
- **Components** — all 32 components and their compound sub-components are mapped, e.g.
  `Form.Textarea` → `TextArea`, `Card.Footer.Item` → `Card.FooterItem`, `Hero.Footer` →
  `Hero.Foot`, `Panel.Header` → `Panel.Heading`, `Heading` → `Title`/`SubTitle` by prop value
  (`subtitle={true}` → `SubTitle`, `subtitle={false}`/absent → `Title`, and a truthy `heading` →
  the plain element RBC rendered, an `<h1>` or a literal `renderAs`, with `className="heading"`
  and its `size` and `weight` classes, plus a TODO, since Bulma v1 has no rule for `heading`; a
  dynamic `subtitle`/`heading` value is left in place with a `TODO(bestax-migrate)`, and its
  `size` becomes `textSize` wherever bestax's `size`, which picks the heading level, would change
  the element RBC rendered),
  `Level.Side align="right"` → `Level.Right`, `Loader` → a plain `<div className="loader">`.
- **Props** — `renderAs` → `as` (where supported, and the element itself where a component becomes
  plain markup), boolean modifiers gain their bestax prefixes
  (`loading` → `isLoading`, `fullwidth` → `isFullwidth`), numeric spacing and text sizes become
  string unions (`textSize={4}` → `textSize="4"`), and values are remapped
  (`textAlign="center"` → `"centered"`, `state="hover"` → `isHovered`). On the parts bestax gives
  no helper props (`Panel.Heading`, `Message.Body`, `Tabs.Item`, the `Modal` parts and the rest),
  a helper becomes the Bulma class it stood for in `className` instead (`pull="right"` →
  `className="is-pulled-right"`), and a breakpoint object there is flagged.
- **Responsive objects** — `mobile={{ size: 4 }}` flattens to `sizeMobile={4}`,
  `tablet={{ display: 'flex' }}` to `displayTablet="flex"`, and so on. A plain `display` beside
  one stays its class (`display="flex" mobile={{ display: 'block' }}` → `className="is-flex"
displayMobile="block"`), since bestax leaves `display` out beside a per-viewport display prop.
- **Structure** — `Table.Container` folds into `isResponsive` on the `Table`, which takes the container's `aria-label` or `aria-labelledby` unless it has its own (a `Table` with neither gets a TODO asking for one), Navbar dropdown
  markup is restructured to bestax's `Navbar.Dropdown`/`Navbar.DropdownMenu` split, icon-font
  children become `<Icon name="…" library="…">` props, and `Menu.List title` becomes a
  `Menu.Label` sibling.
- **Stylesheets** — CSS imports converge on the recommended
  `@allxsmith/bestax-bulma/bestax.css` bundle (Bulma v1 + the bestax extras); SCSS files move
  from Bulma 0.9's `@import 'bulma/bulma'` + `$var !default` overrides to
  `@use 'bulma/sass' with ($var: …)` plus `@use '@allxsmith/bestax-bulma/scss/extras'`, and
  the dead `_all` partial paths map onto the v1 module tree. react-bulma-components' own
  stylesheet (any `react-bulma-components/…` specifier — the v3 entry points bare, `~`- or
  relative-`node_modules`-prefixed, plus deep partials) gets the same treatment — it's the
  library being removed, not a third-party extension, so it is rewritten into that identical
  `@use 'bulma/sass'` (+ extras) root, folding any leading `$var` overrides, rather than the
  hard-configured `scss/bestax` bundle that couldn't take them. If the file already has its
  own Bulma root the redundant root/index line is dropped (the extras still added once); a
  dropped RBC **deep partial** is flagged with a TODO instead, since `bulma/sass` may not
  carry its styles. Computed variables and indented-syntax `.sass` files are flagged instead
  of guessed at.
- **Dependencies** — the nearest `package.json` drops `react-bulma-components`, gains
  `@allxsmith/bestax-bulma`, moves `bulma` to `^1.0.4`, and swaps the dead `node-sass` for
  dart `sass`. The codemod never runs an install — do that yourself afterwards.

Files in formats the codemod can't parse (`.astro`, `.vue`, `.svelte`, `.mdx`) that import
react-bulma-components are reported as `unsupported-file` — migrate those by hand with the
same component/prop mapping.

## The TODO report

Anything without a safe automatic conversion is left in place with an inline comment:

```tsx
// TODO(bestax-migrate): `Tile` — Bulma v1 replaced tiles with the Grid/Cell components — …
```

and the run ends with a summary of every TODO by file and line. TODOs are expected output, not
errors. The recurring cases:

| Flagged                                                                     | What to do                                                                                                                                   |
| --------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `Element`, `Tile`                                                           | No bestax equivalent — use a semantic component; `Tile` → the [Grid](../../../api/grid/grid.md) components                                   |
| `Dropdown value/onChange`, `Dropdown.Item value`                            | bestax Dropdown is compositional — own the selection state, `onClick` per item                                                               |
| `Dropdown color`                                                            | it colored the trigger button, and bestax's Dropdown has no prop for that (its own `color` is the text color helper), so remove it           |
| `touch` / `untilWidescreen` / `{ only: true }`                              | No bestax helper variants — use Bulma classes via `className`                                                                                |
| Dynamic prop values (`state={x}`, `textSize={n}`)                           | Convert at the source of the expression                                                                                                      |
| `Pagination` extras (`showFirstLast`, `autoHide`)                           | bestax Pagination always shows the first and last pages; render conditionally instead of `autoHide`                                          |
| `Modal closeOnBlur/showClose`                                               | the compound form renders only your children — add `Modal.Background`/`Modal.Close` yourself                                                 |
| A `Modal` with no name (`name:Modal`)                                       | bestax's `Modal` is a dialog while it's open: give it an `aria-label`, or point `aria-labelledby` at its title                               |
| `renderAs` outside a narrowed `as`                                          | several bestax components render only certain tags — wrap the component in the element you wanted                                            |
| `href` beside a non-anchor `renderAs`                                       | bestax types `href` onto an `<a>` or a custom `as`, not another tag — drop the `renderAs` where the link was the point                       |
| `textColor` on `Tag`, `Tabs`, `Hero`, `Progress` and others                 | these take no `textColor` prop: move the color to a `has-text-*` class in `className` (on `Table`, `Menu` and `Dropdown` it becomes `color`) |
| `backgroundColor` on `Notification`, `Table`, `Tabs`, `Checkbox` and others | these take no background color prop — move the color to a `has-background-*` class in `className`                                            |

:::tip Let an agent do the follow-up
The [`bestax-migrate` skill](/docs/skills/migrate) packages this whole workflow — codemod run,
TODO resolution recipes, and the CSS step — for Claude Code and other skills.sh-compatible
agents:

```bash
npx skills add https://github.com/allxsmith/bestax --skill bestax-migrate
```

:::

## Finish the migration

1. **Install** — the codemod already rewrote `package.json`; apply it with
   `npm install` (or pnpm/yarn). The report's `peer-deps` entries predict the two common
   install blockers: bestax-bulma needs **React 18 or 19** (react-bulma-components also ran
   on 17 — upgrade `react`/`react-dom` first), and its optional Font Awesome peer wants
   **FA ≥ 6.7** — an app pinned to FA 5 either upgrades or installs with
   `npm install --legacy-peer-deps`. A `deps` entry names an `@allxsmith/bestax-bulma` the app already declares or loads
   that is older than the release the migrated code is written for.
2. **Styling follow-ups** — pick a different [CSS flavor](../installation.md) if you need
   prefixed/no-helpers/light-only builds, and read the
   [Bulma 0.9 → 1 guide](./bulma-0-9-to-1.md) for the styling changes that aren't
   code-level (Tiles → Grid, `is-bold` gradients removed, automatic dark mode).
   One deliberate visual change: `bestax.css` ships `$primary` as bestax blue
   (`#1e6b99`) rather than Bulma's stock turquoise — keep the stock look with
   `--css bulma`, or set your own brand color via the `--bulma-primary-*` CSS variables.
3. **Verify** — typecheck, build, and compare the rendered app against the pre-migration UI.

## Version support

The codemod maps the react-bulma-components **v4** API. v3-era patterns are detected and
flagged rather than converted: bundled-CSS imports
(`react-bulma-components/dist/react-bulma-components.min.css`) are rewritten to the Bulma v1
stylesheet, its Sass equivalent (`react-bulma-components/src/index.sass`, bare or
`~`-prefixed) is rewritten the same way in SCSS files, and deep
`react-bulma-components/lib/components/*` imports get a TODO pointing you at the v4
named-import style first.

## Coming from a different library?

Already supported: [**rbx**](./rbx.md) (`bestax-migrate rbx src/`) and
[**bloomer**](./bloomer.md) (`bestax-migrate bloomer src/`).

Writing Bulma's classes on plain JSX, with no library? That's
[**bulma-classes**](./bulma-classes.md) (`bestax-migrate bulma-classes src/`), and it also
tidies up markup left over after a library migration.

If you're using a specific React Bulma package that isn't supported by the migration tool yet,
[open a feature request](https://github.com/allxsmith/bestax/issues/new?template=feature-request.md)
naming the package and the components you use — the codemod platform is built to grow new
source libraries.
