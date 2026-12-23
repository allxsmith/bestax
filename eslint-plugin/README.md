# @allxsmith/eslint-plugin-bestax

[![npm version](https://img.shields.io/npm/v/@allxsmith/eslint-plugin-bestax.svg)](https://www.npmjs.com/package/@allxsmith/eslint-plugin-bestax)
[![npm downloads](https://img.shields.io/npm/dm/@allxsmith/eslint-plugin-bestax.svg)](https://www.npmjs.com/package/@allxsmith/eslint-plugin-bestax)
[![npm provenance](https://img.shields.io/badge/npm-provenance-3fb950.svg)](https://www.npmjs.com/package/@allxsmith/eslint-plugin-bestax#provenance)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Socket Badge](https://badge.socket.dev/npm/package/@allxsmith/eslint-plugin-bestax/latest)](https://socket.dev/npm/package/@allxsmith/eslint-plugin-bestax/overview)
[![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/allxsmith/bestax/badge)](https://scorecard.dev/viewer/?uri=github.com/allxsmith/bestax)
[![OpenSSF Best Practices](https://www.bestpractices.dev/projects/14361/badge)](https://www.bestpractices.dev/projects/14361)
[![Security policy](https://img.shields.io/badge/security-policy-blue.svg)](https://github.com/allxsmith/bestax/blob/main/SECURITY.md)

ESLint rules for [`@allxsmith/bestax-bulma`](https://www.npmjs.com/package/@allxsmith/bestax-bulma),
and for the packages built on it whose components take its helper props:
[`@allxsmith/bestax-charts`](https://www.npmjs.com/package/@allxsmith/bestax-charts),
[`@allxsmith/bestax-ai`](https://www.npmjs.com/package/@allxsmith/bestax-ai) and
[`@allxsmith/bestax-forms`](https://www.npmjs.com/package/@allxsmith/bestax-forms).

Every rule here reports code that does not do what it looks like it does. The
library's helper props validate by membership and emit nothing for a value they
do not recognise, with no throw and no warning, so `textColor="blue"` renders
nothing and says nothing.

**Scope, up front:** the helper props are typed as literal unions, so if you
write bestax in `.tsx` and run `tsc`, it already catches a wrong literal. This
plugin is for the places that check does not reach: JavaScript and JSX
projects, and lint stages that run before or instead of typechecking. The deprecation and flex rules are additive everywhere, since
no type error marks a deprecated prop or a flex prop that emits nothing.

## Requirements

ESLint 10, using [flat config](https://eslint.org/docs/latest/use/configure/configuration-files).
The plugin is ESM-only, which does not rule out a CommonJS config. An
`eslint.config.cjs` can `require()` it on a Node that supports `require(esm)`,
and `configs.recommended` reads straight off the result with no interop hop,
because `rules` and `configs` are named exports alongside the default. On a
Node without that support it throws `ERR_REQUIRE_ESM`, and an `import` from
`eslint.config.mjs` works either way.

## Setup

```bash
npm install --save-dev @allxsmith/eslint-plugin-bestax
```

### TypeScript

The preset sets no `parser`, so a TypeScript parser has to come from a config
object of your own. Put it first; the preset after:

```js
// eslint.config.js
import bestax from '@allxsmith/eslint-plugin-bestax';
import parser from '@typescript-eslint/parser';

export default [
  { files: ['**/*.{ts,tsx}'], languageOptions: { parser } },
  bestax.configs.recommended,
];
```

Any TypeScript setup that sets a parser works the same way, `typescript-eslint`
included, precisely because the preset does not set one of its own.

The parser is a requirement, not a nicety. The preset matches `.tsx` because
that is where a TypeScript project's JSX lives, and with no parser supplied it
hands that file to the default one, which stops at the first type annotation:
`Parsing error: The keyword 'interface' is reserved`.

### JavaScript and JSX

If the project contains no `.tsx` at all, the preset alone is enough:

```js
// eslint.config.js
import bestax from '@allxsmith/eslint-plugin-bestax';

export default [bestax.configs.recommended];
```

Add one `.tsx` file later and you need the parser block above. The failure is
loud rather than silent, which is the intended trade: leaving `.tsx` out of the
preset's own `files` would mean a TypeScript project got no rules on any `.tsx`
file and no indication why.

### Picking rules yourself

`files` is load-bearing: a flat config object without it inherits ESLint's
default `**/*.{js,mjs,cjs}` set, so leaving it out silently lints none of your
JSX.

```js
import bestax from '@allxsmith/eslint-plugin-bestax';

export default [
  {
    files: ['**/*.{jsx,tsx}'],
    plugins: { '@allxsmith/bestax': bestax },
    languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
    rules: {
      '@allxsmith/bestax/valid-helper-value': 'error',
      '@allxsmith/bestax/no-deprecated-props': 'warn',
    },
  },
];
```

## Rules

In `recommended` — each reports code that does not do what it says:

| Rule                  | Fixable | What it catches                                                                                                         |
| --------------------- | ------- | ----------------------------------------------------------------------------------------------------------------------- |
| `valid-helper-value`  | —       | Helper values the library silently drops: `textAlign="center"` (it is `centered`), `textSize="8"`, `mt="1rem"`          |
| `no-deprecated-props` | partly  | Props the library deprecated: `isFullWidth`, `gapSize*`, `icon`. Fixes only the renames that cannot change what renders |
| `no-inert-flex-props` | —       | `justifyContent` and friends without a flex `display`, which emit nothing                                               |

Opt-in — these report code that works, and buy explicitness instead:

| Rule                       | Fixable | What it asks for                                                                                                                                          |
| -------------------------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `no-color-as-surface`      | yes     | `textColor` instead of the `color` alias, where `color` cannot mean a surface                                                                             |
| `no-bulma-component-class` | —       | The bestax component instead of its Bulma class, on a plain element (`<button className="button">`) or on another component (`<Columns className="box">`) |

The rules that judge bestax elements resolve them through the import and
through scope, so neither your own `<Box>` nor a local shadowing the imported
one is linted against Bulma's rules, and each skips a value it cannot read as a
literal. On a chart or an AI kit component they judge only the props its type
takes: `Markdown` takes `bgColor` and leaves `backgroundColor` out, so a
`backgroundColor` on it is left alone. `no-bulma-component-class` reads plain
HTML elements as well, and leaves custom elements and anything inside `<svg>`
alone.

A spread is handled by what it can change: `no-color-as-surface` and
`no-inert-flex-props` go silent, since a spread may carry the prop that makes
the code correct; `no-deprecated-props` reports but offers no fix; and
`valid-helper-value` judges only the values that actually render, so a spread
BEFORE the attribute leaves it reporting and a spread after it does not: JSX is
last-wins throughout, spreads included. `no-bulma-component-class` reports
either way, since the class is written right there. No autofix changes what the
code renders.

### valid-helper-value

```jsx
<Box textAlign="center" />   // ✗ not a value textAlign accepts. Did you mean `centered`?
<Box textAlign="centered" /> // ✓
<BarChart data={data} m="7" /> // ✗ a chart's helper props are the library's
```

The valid values come from the library's own exported tuples at lint time, by
way of its `/constants` subpath, rather than from a list copied into this
package. The version those tuples come from is the copy of
`@allxsmith/bestax-bulma` this plugin resolves, which in an ordinary deduped
install is the same one your app uses; across a major bump it may not be, so
keep the two in step.

One family is outside its reach, knowingly: component-specific `color` props
have their own unions, so `<Button color="ghost">` is correct and reporting it
would be worse than reporting nothing.

`radius` and `columnGap` on `Theme` are the helpers, as everywhere else, but a
string outside their values still sets `--bulma-radius` or `--bulma-column-gap`
there through a deprecated route. The rule reports it with a message that says
so and points at `bulmaVars`, unless it is a near miss of one of the values,
which gets the usual suggestion:

```jsx
<Theme radius="6px" />                                  // ✗ deprecated → bulmaVars
<Theme radius="radiusles" />                            // ✗ Did you mean `radiusless`?
<Theme bulmaVars={{ '--bulma-radius': '6px' }} />       // ✓
<Theme columnGap="1rem" />                              // ✗ deprecated → bulmaVars
<Theme bulmaVars={{ '--bulma-column-gap': '1rem' }} />  // ✓
```

The gap props take their steps as numbers as well, so `<Box gap={2} />` is
accepted where `<Box m={2} />` is reported.

### no-deprecated-props

```jsx
<Button isFullWidth />  // ✗ deprecated → fixes to isFullwidth
<Tabs color="info" />   // ✗ no .tabs.is-<color> CSS exists; no fix offered
```

The table is generated from the library's own TSDoc, so a rename lands here
with the library rather than after someone notices.

### no-color-as-surface

Off by default. `color` on the content elements is a documented alias for
`textColor`, so this rule is about saying which you meant, not about broken
code.

```jsx
<Box color="primary" />    // ✗ ambiguous → fixes to textColor
<Box bgColor="primary" />  // ✓ a coloured surface
<Button color="primary" /> // ✓ Button really has an is-primary variant

// ✓ silent: the background is explicit, so `color` is plainly the text half
<Box bgColor="info" color="primary" />
```

### no-bulma-component-class

Off by default. It reports a plain element styled with a Bulma class that
bestax has a component for, and names the component. It also reports that
class in the `className` of a bestax component that renders another one, which
is where `bestax-migrate bulma-classes` leaves the second of two such classes
(`columns box`). Turn it on in an app that has moved onto bestax, with the
codemod or by hand, to keep raw Bulma markup from coming back.

```jsx
<button className="button is-primary" /> // ✗ bestax renders .button as Button
<div className="dropdown" />             // ✗ bestax has Dropdown, converted by hand
<Columns className="box" />              // ✗ bestax renders .box as Box
<div className="has-text-centered mt-4" /> // ✓ helper classes are left alone
<p className="help" />                   // ✓ bestax renders .help inside its form controls
<Columns className="columns is-mobile" /> // ✓ its own classes
```

It reads the classes a `className` spells out, including the strings in a
ternary, a template, or a call to `clsx`, `classnames` or `tailwind-merge`
(however the file imports or requires it), and reports one class per element:
the one the codemod would decide by, a family's first and then, on a plain
element, the one whose component fits its tag best, a tag it renders with no
`as` before one it reaches through `as`. That tag is the one the element's
classes give it, so an `.image` ratio, which puts `Image` on a `<figure>`, fits
a `<div>` only through `as`. On a component, whose tag can come from `as`, the
table's order decides. It reads `className` only on the components
the codemod writes, whose own classes it knows, so `<Input className="box">` is
left alone. A function your app defines, a `cn` in `lib/utils`
included, is one it cannot see into, so it reads nothing there. It only reports. Whether an element converts
depends on its tag, attributes and children, and `bestax-migrate bulma-classes`
is the one place that judges that.

### no-inert-flex-props

```jsx
<Box justifyContent="center" />                // ✗ emits nothing
<Box display="flex" justifyContent="center" /> // ✓
<Box flexGrow="1" />                           // ✓ child props always apply
<Stack alignItems="center" />                  // ✓ Stack, Group, Center and Flex are flex containers
<Stack display="block" alignItems="center" />  // ✗ unless display makes them something else
<Markdown content={reply} justifyContent="center" /> // ✗ the AI kit's Markdown too
```

## Links

- [Documentation](https://bestax.io/docs/guides/getting-started/eslint-plugin)
- [Component library](https://www.npmjs.com/package/@allxsmith/bestax-bulma)
- [Repository](https://github.com/allxsmith/bestax)

## License

MIT
