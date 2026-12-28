# bestax-forms: `@allxsmith/bestax-forms`

React Hook Form bound to bestax-bulma's form controls, validated with zod or any other Standard
Schema validator. #2911 holds the plan, the decisions and the order. Rollup builds ESM (one file
per module) + CJS + types into `dist/`, reusing bulma-ui's build helpers (see `rollup.config.js`).
The package ships no stylesheet: a field's error shows through the control's own `color` and
`message`.

## Layout

- `src/forms/`: one export per module, with its story (`<Name>.stories.tsx`) beside it and its
  tests in `__tests__/`. The API docs generator files a module's page under the folder it sits in,
  so what's here is documented in `docs/docs/api/forms/`.
- `src/forms/useForm.ts` and `src/forms/useFormField.ts`: the hooks. Their pages,
  `docs/docs/api/forms/useform.md` and `useformfield.md`, are written by hand, as the helper hooks'
  are, and listed in `GENERATED_EXEMPT` (`scripts/lib/api-sources.mjs`).
- `src/forms/__tests__/fixtures.tsx`: two bound controls the tests write with `useFormField`, one
  over a control whose `onChange` passes an event (`Input`) and one over a control that passes the
  value (`Numberinput`). `types.test.tsx` holds what TypeScript checks about a field's name with
  them, through `@ts-expect-error` lines that `typecheck:tests` reads.
- `src/index.ts`: the public API. Write each line as `export * from './forms/<Module>'` or a
  single-line `export { name } from './forms/<module>'`, since the API docs generator reads the
  barrel line by line.
- `src/__tests__/manifest.test.ts`: holds `package.json` to the dependency rules below.

A component is the same artifacts as a bulma-ui component: the component, its tests, its story, its
API page in `docs/docs/api/forms/`, its pill on the homepage's Forms card in
`docs/src/data/componentCategories.js` (`check:conformance` fails while its page has no pill), and
its export. Then `pnpm gen` writes the page's overview, import and props regions from the TSDoc,
and carries every page in `docs/docs/api/forms/` into bestax-mcp's index, the skill catalog and the
ESLint plugin's metadata, each under this package's name, so a change to a page or its TSDoc
commits what `pnpm gen` rewrites there too.

## Bound controls

A bound control is a bestax-bulma form control tied to a field: `FormInput` is `Input`.

- `src/internal/bound.ts` holds what they share: `FormBindingProps` (the props the form adds, with
  the TSDoc every props table shows), the `BoundControl` type a component is cast to so its `name`
  is checked against the form's values, and `useBoundControl`, which calls `useFormField` and
  shows a field held as `undefined` or `null` as the control's empty value. `useBoundControl` is
  internal. The two types are exported, since they're in the components' signatures.
- A bound control is a props interface that extends `FormBindingProps` and an `Omit` of the
  control's props, written with literal keys because the API docs generator reads the heritage
  clause, and a `forwardRef` that spreads `useBoundControl(props, ref, <empty value>)` onto the
  control. Copy `src/forms/FormInput.tsx`. `FormAutocomplete.tsx` is the shape for a control whose
  value arrives on another handler.
- A single checkbox-like control, whose `message` is newer than the peer range's floor, goes through
  `useBoundCheckbox` (`src/internal/boundCheckbox.tsx`). It passes `checked` and renders the
  message tied to the input. TreeSelect, Cascader and Dropzone go through
  `useBoundResettingControl` (`src/internal/boundResetting.ts`), which drops the empty value they
  report after a form reset. For a control with no `color`
  (`Checkboxes`, `Radios`, `Combobox`), take `color` off the bound props: it would read one as the
  text color helper.
- A control's ref can hold the element around what takes focus. `useFormField` focuses inside it
  for the form with bestax-bulma's `focusControl`, so a bound control does nothing for that.
- No cases by `type`, and no coercion. Turning a string into a number, trimming, or reading an
  empty string as no value is the schema's job, and the page says so.
- `src/forms/__tests__/boundControl.tsx` is the shared suite. A control's test file calls
  `describeBoundControl` with a case that says how to render it, change it and find its parts, then
  adds tests for what's its own. `boundTypes.test.tsx` holds the type checks.
- `scripts/bestax-forms-bound-controls.test.mjs` fails while a bestax-bulma form control has no
  bound component and isn't in its `NOT_BOUND_YET` or `NEVER_BOUND` list. Binding a control takes
  it out of `NOT_BOUND_YET`.
- Besides the artifacts below, a new bound control gets a line in `SCSS_SOURCES`
  (`scripts/lib/api-sources.mjs`), an entry in the `UNRENDERED` list of
  `scripts/helper-props-placement.test.mjs`, and a "With bestax-forms" section on its control's
  bestax-bulma API page.
- A live docs example that uses `z` starts with `import { z } from 'zod';`.
- A `schema` validates a disabled field with the value it holds, so a disabled story or example
  needs a default its schema accepts.

## Rules

- **React Hook Form is the form library, and it's a peer.** The package wraps it and hides none of
  it: `useForm` returns React Hook Form's own object, and its other hooks (`useWatch`,
  `useFieldArray`, `useFormContext`) work with a form as they do there. Don't re-export them. An
  app imports them from `react-hook-form`, so there's one copy and one set of docs.
- **No form library goes into bestax-bulma.** The binding lives here so a form held in `useState`,
  or bound with another library, works as it always has. No TanStack Form, as an adapter or as a
  docs recipe (#2911).
- **Validation goes through Standard Schema.** `schema` takes any Standard Schema v1 validator,
  through `@hookform/resolvers/standard-schema`. zod is what the examples, stories and tests use,
  and it's a devDependency only: an app brings its own validator.
- **`dependencies` holds two packages,** and the manifest test holds it to them:
  `@hookform/resolvers`, whose only required peer is React Hook Form, and `@standard-schema/spec`,
  which is types only. Adding a third is a decision for an issue.
- **The error reaches a control through props it already takes:** `color="danger"`,
  `aria-invalid`, `message` and `messageColor`. `useFormField` is the one place that maps a field's
  state to them, and every bound control is written with it, so a change to how an error shows is
  made there once.
- **A disabled field is React Hook Form's to handle.** `useFormField` tells the form when a
  disabled `Fieldset` disables the control, so the field's `rules` are skipped and its value is
  left out. The Fieldset wins over the field's own `disabled={false}`, as it does in the browser. A `schema` still checks the whole form with the value a disabled field holds. That's
  React Hook Form's behavior and it's kept: the TSDoc and the useForm page say to let the schema
  accept such a field.
- **`Form` owns the `<form>`'s reset event.** A reset button gets the browser's reset and then
  the form's, to its defaults. React Hook Form's `reset()` with no values resets the `<form>`
  partway through its own work, only when the form has a `form.register` input, and that event must not start a second form reset, which would
  drop the options the call was given. `Form.tsx` says how the two are told apart, and the reset
  tests in `Form.test.tsx` hold both. jsdom doesn't reset a form the way a browser does (the order of
  the default action and a microtask, and a `reset()` made during a reset), so a change to the
  handler is checked in a browser too, the reset button and the reset from code both.
- **A new component here touches lists outside the package:** `SCSS_SOURCES` in
  `scripts/lib/api-sources.mjs` (an empty row), the homepage's Forms card in
  `docs/src/data/componentCategories.js`, and `UNRENDERED` in
  `scripts/helper-props-placement.test.mjs` when it can't render without a form.
- **A name two packages export breaks the API docs generator,** which finds a page by its title
  alone. bestax-bulma exports `FormFieldProps` (its controls' label and message props), so
  FormField's props are `FormFieldComponentProps`. Check bulma-ui's barrel before naming an export.
- Every module carries `'use client'` in the ESM build, since each one calls a hook or takes a
  function prop. `scripts/bestax-forms-build.test.mjs` holds the build to that.
- It follows bulma-ui's conventions (`bulma-ui/CLAUDE.md`): helper props through
  `useBulmaClasses`, `textColor` and `bgColor` for the color helpers, `is*`/`has*` names, TSDoc on
  every props member as the docs source, and caveats in the TSDoc of the prop they belong to.

## Tests and stories

- Vitest + Testing Library on jsdom. Coverage threshold: 95% on every metric.
- The suites import the BUILT `@allxsmith/bestax-bulma`, so build it first
  (`pnpm --filter @allxsmith/bestax-bulma run build`); turbo orders that for `pnpm all`.
- Type-level behavior is tested too. `tsconfig.test.json` covers the tests and stories, and a
  `@ts-expect-error` there fails once it stops being needed.
- Stories live here and are built by bulma-ui's Storybook (`bulma-ui/.storybook/main.ts` globs
  this package and aliases `@allxsmith/bestax-bulma` to bulma-ui's source). The same story checks
  apply: `tags: ['autodocs']`, a `description` on every argType, no inline `style={{}}`, and every
  story passes axe.
- Give a story's `<Form>` an `aria-label` no field's label equals. A play test's
  `getByLabelText` matches the form too, and fails on "Found multiple elements".

## Releases

Independent semantic-release keyed off the `bestax-forms` commit scope (`release.config.js`, tag
`@allxsmith/bestax-forms@x.y.z`), published with `pnpm publish` like every package here. A release
doesn't patch bestax-mcp, so the package's records in its index ship with bestax-mcp's next release
(VERSIONING.md, "bestax-mcp releases with the packages it documents").

Its peer range on `@allxsmith/bestax-bulma` is written by hand rather than `workspace:`, so raise
its floor in the same change that starts using a newer bestax-bulma export. The React Hook Form
peer is one caret arm from 7.88.0, the release that stopped `handleSubmit` dropping an error a
resolver puts on `root`: before it, a form whose only schema issue had no path submitted, with
empty values. The manifest test holds that floor, and holds it at or above the one
`@hookform/resolvers` asks for. A new major of React Hook Form gets an arm of its own once the suite
passes on it, as bulma-ui's peer ranges do (`bulma-ui/CLAUDE.md`).
