---
name: bestax-form
description: Build forms with @allxsmith/bestax-bulma — Field/Control/Label/Help composition, inputs, selects, checkboxes, radios, switches, and advanced controls (Autocomplete, Combobox, TreeSelect, Cascader, Slider, Numberinput, PinInput, Rate, Taginput, File, date/time, Calendar). bestax-bulma itself ships no form or validation library; this skill shows the components, the validate-it-yourself error pattern, and where @allxsmith/bestax-forms, the React Hook Form binding, fits. Use when building a form, wiring inputs to state, or showing validation/error state.
license: MIT
---

# Building forms with bestax-bulma

This skill covers the form components in `@allxsmith/bestax-bulma` and how to compose them.

**Important:** bestax-bulma itself ships **no form/validation library**, and no `useForm`-style
hook: nothing in `@allxsmith/bestax-bulma` depends on formik, react-hook-form, yup or zod. The
binding is a package of its own, **`@allxsmith/bestax-forms`**, which connects React Hook Form to
these controls and validates with zod or any Standard Schema validator (see **With
bestax-forms** below). Use it when the project has it installed or the user asks for React Hook
Form, zod or schema validation; don't add it to a project unasked. Without it you own your form
state with plain React (`useState` / `useReducer` or any library you choose) and feed validation
results back via each input's own `color`, `message` and `messageColor` props on the convenience inputs
(`Input`, `Select`, `TextArea`, …), which mark the control `aria-invalid` for you (see below). Always put validation state on the **input**: `Field` has no
`message`/`messageColor`, and although `FieldProps` types a `color`, `Field` discards it — it
renders no class, so setting it looks right and does nothing. (`FieldLabel`/`FieldBody` do honor
`color`, as the `has-text-*` helper.) See **Validation without a library** below.

## Use when

- Building a form out of bestax inputs, selects, checkboxes, switches, or advanced controls.
- Deciding between the convenience components (`<Input label=… />`) and explicit
  `Field` + `Control` + `*Base` composition.
- Showing help text and error/success states on fields.

To build a brand-new input component (not just use the existing ones), use the
`bestax-custom-component` skill instead.

## Field / Control / Label / Help composition

Bulma forms are a three-tier structure. bestax models it directly:

```
Field            // container + layout (horizontal / grouped / hasAddons)
├── label        // rendered from Field's `label` prop, or a <label> you put in <Field.Label>
└── Control       // wraps ONE input; adds icons + loading
    ├── InputBase / SelectBase / TextAreaBase   // the raw styled element
    └── <p class="help">…</p>                    // help / validation message
```

You rarely write all of this by hand. The convenience components (`Input`, `Select`,
`TextArea`, …) auto-wrap themselves in `Field` + `Control` when they aren't already inside one,
using context (`useInsideField` / `useInsideControl`) to detect their surroundings.

```tsx
// Convenience: one line, auto-wrapped in Field + Control.
<Input label="Email" type="email" autoComplete="email" placeholder="you@example.com" />

// Explicit composition: full control over layout.
<Field label="Email">
  <Control iconLeftName="envelope" hasIconsLeft>
    <InputBase type="email" autoComplete="email" placeholder="you@example.com" />
  </Control>
</Field>
```

### Layout via Field

- `horizontal` — label and control side by side (wraps children in `Field.Body`; use
  `Field.Label` / `Field.Body` directly for multi-control rows).
- `grouped` — `true | 'centered' | 'right' | 'multiline'`, controls in a row.
- `hasAddons` — `true | 'centered' | 'right'`, attached controls (input + button).

```tsx
<Field label="Email" labelProps={{ htmlFor: 'notify-email' }}>
  <Field hasAddons>
    <Control isExpanded>
      <InputBase id="notify-email" type="email" autoComplete="email" />
    </Control>
    <Control>
      <Button color="primary">Notify me</Button>
    </Control>
  </Field>
</Field>
```

A `grouped` or `hasAddons` Field names none of its controls, so give each input in the row a
label on screen (a placeholder isn't one: it goes once the user types). An addon row takes it on
an outer `Field` with `labelProps={{ htmlFor }}` and a matching `id`, as above (in a component
that renders more than once, make the `id` with `useId`); a grouped row, a
`<label className="label" htmlFor>` inside each `Control`. An `aria-label` is enough for a
search box whose button says what it does, and for a second control in an addon row whose main
input the outer label names, such as a country-code `Select` (`references/patterns.md`,
"Grouped controls and addons").

### Sections via Fieldset

`Fieldset` groups several fields under one name: a native `<fieldset>` whose `legend` names the
group. `variant` is `default` (bordered), `filled` or `unstyled`. `disabled` disables every
control inside, the native ones and bestax's own widgets (`Rate`, the time wheels) alike, so it's
also how to switch a whole form off while it saves. `message` describes the group; each input
still carries its own error.

```tsx
<Fieldset legend="Shipping address" disabled={saving}>
  <Input label="Street" name="street" autoComplete="shipping address-line1" />
  <Input label="City" name="city" autoComplete="shipping address-level2" />
</Fieldset>
```

Prefer it to a hand-written `<fieldset disabled>`, which the browser applies to native controls
only: a `Rate` inside one keeps taking input while its value is dropped from the form. A control of
your own follows a disabled `Fieldset` through `useFieldsetDisabled(disabled)` (the
bestax-custom-component skill's API reference has it).

## Component inventory

All import from `@allxsmith/bestax-bulma`. Convenience components auto-wrap Field+Control;
`*Base` components are the raw styled elements for explicit composition.

| Component                                               | What it is                                                                 |
| ------------------------------------------------------- | -------------------------------------------------------------------------- |
| `Field`, `Field.Label`, `Field.Body`                    | Field container + horizontal label/body parts.                             |
| `Control`                                               | Wraps one input; left/right icons, `isLoading`, `isExpanded`, `size`.      |
| `Fieldset`                                              | A section named by its `legend`; `disabled` switches off all of it.        |
| `Input` / `InputBase`                                   | Text input (convenience / raw).                                            |
| `Select` / `SelectBase`                                 | Dropdown select.                                                           |
| `TextArea` / `TextAreaBase`                             | Multiline text; `hasAutoSize` grows it with its content.                   |
| `Checkbox` / `Checkboxes`                               | Single checkbox / managed group (array value).                             |
| `Radio` / `Radios`                                      | Single radio / managed single-select group.                                |
| `CheckboxCard` / `RadioCard`                            | A checkbox or radio as a card with a title and a description.              |
| `Switch`                                                | Toggle switch (`isRounded`, `isThin`, `isOutlined`, RTL).                  |
| `File`                                                  | File upload input with label/message.                                      |
| `Dropzone`                                              | Drop or pick files; checks `accept`/size/count, lists them, form-ready.    |
| `Autocomplete`                                          | Free text with suggestions it filters for you, + keyboard nav.             |
| `Combobox`                                              | A value from a list: `data` for a select, tags or groups, or parts.        |
| `TreeSelect`                                            | A value, or checked values, from a tree: a field opening a `TreeView`.     |
| `Cascader`                                              | A value at the end of a path, picked a column per level; shows the path.   |
| `Slider`                                                | Range slider; single/dual thumbs, steps, tooltips, vertical.               |
| `Numberinput`                                           | Numeric input with increment/decrement, min/max, step, stepper.            |
| `PasswordInput` (+ `PasswordInputBase`)                 | A password with a show button inside: an eye, or the words Show and Hide.  |
| `PinInput`                                              | A one-time code or PIN as a row of boxes, all in one real input.           |
| `Rate`                                                  | Star rating; `max`, `precision` (half/quarter), custom icons, `disabled`.  |
| `Taginput`                                              | Tag/chip input; suggestions, confirm keys, closable tags.                  |
| `ColorInput` (+ `ColorInputBase`) / `ColorPicker`       | A color as a CSS string, HSL by default: a field with a popover / a panel. |
| `DateInput` / `TimeInput` / `DateTimeInput` (+ `*Base`) | Date / time / datetime pickers; week to year via `granularity`.            |
| `DateRangeInput` (+ `*Base`)                            | Start and end `[Date \| null, Date \| null]`; months via `granularity`.    |
| `MultiDateInput` (+ `*Base`)                            | Several dates, `Date[]`, one calendar; caps with `maxSelected`.            |
| `TimeRangeInput` (+ `*Base`)                            | Start and end time: `[Date \| null, Date \| null]`, wheels for each end.   |
| `DateTimeRangeInput` (+ `*Base`)                        | Start and end date-time: one calendar, time wheels for each end.           |
| `Calendar`                                              | Months on the page: pick a day, several or a range; content in each day.   |
| `TimeGrid` (+ `getTimeSlots`)                           | A grid of time slots where one is picked, for a booking flow's free times. |

`DateInput`, `DateRangeInput`, `DateTimeInput`, `MultiDateInput` and `Calendar` take `presets`, a
`{ label, value }[]` of buttons beside the calendar ("Today", "Last 7 days"). `value` has the
picker's own value type. Pass a function for one that moves with the clock (`value: () => new Date()`), so it's right when it's clicked. It runs on each render
too, so keep it quick, with no side effects.

(`NumberInput` and `TagInput` also exist as deprecated aliases of `Numberinput`/`Taginput` —
same components; prefer the lowercase-second-word spellings.)

**Autocomplete or Combobox?** A field whose text is the value, with suggestions to help type it,
is `Autocomplete`, which filters its `data` itself. A value picked from a list is `Combobox`. Given
`data`, it filters by label, keeps the value (`value`/`onChange`) and shows the picks as tags with
`multiple`, so a searchable select, a multi-select or a grouped list is one element. Build it from
parts for a server search whose answer must show unfiltered, or a "Create" item: then it keeps no
value and never sets the field's text, so you filter the items, keep the value and set the text in
`onSelect`.

**A value that lives in a tree is `TreeSelect`**, not a `Combobox` with indented labels. Give it
the tree as `data` (nodes with `value`, `label` and `children`); it opens a panel holding a real
`TreeView`. `selectionMode` is `'single'` (one value or `null`), `'checkbox'` (a check reaches the
branch under it, and `checkedStrategy` reports the leaves, the topmost checked items or all of
them) or `'checkbox-independent'` (each box is its own item's). `searchable` adds a search box.
When the value is found by narrowing down, a city by its country, use `Cascader` on the same
`data`: it opens a column per level, its value is the picked node's `value` (`onChange(value)`),
the field shows the path, leaves only unless `parentsSelectable`, and `searchable` lists matching
paths.

**A verification code or a PIN is `PinInput`**, not a row of one-character `Input`s with focus
moved by hand. It holds the code in one real input under a row of boxes, so a screen reader hears
one field named by its `label`, and paste, autofill from a text message (`autoComplete` is
`"one-time-code"`) and password managers work as they do on any input. Give it `length` (6 by
default), `value`/`onChange` with the code as a string, and verify in `onComplete`, which fires
once each time a change fills the last box. It takes digits unless `type="alphanumeric"`, turns a
digit from any script (Arabic-Indic, Persian) into its ASCII digit, drops anything else typed or
pasted, and `isMasked` shows dots for a PIN. A paste replaces the whole code. Its default `pattern`
asks for the full length, so `required` rejects a partial code, not just an empty one. Say the
length in the `label` ("Enter the 6-digit code") or the `message`: the boxes are hidden from a
screen reader, and the `message` describes the input, so it's read on focus.

**A password field is `PasswordInput`**, not an `Input type="password"` with a button you wire
yourself. Its button sits inside the field at the right edge: an eye named "Show password" with
`aria-pressed`, or with `variant="text"` the words "Show" and "Hide" and a name that follows them.
It's in the tab order, a pointer press leaves focus in the field, and the password hides again
when the form submits or resets or the page is left. The field defaults to `autoComplete="current-password"`; pass
`"new-password"` on sign-up and change-password forms, and never `"off"`, which mostly withholds
the hint password managers use. `visible`/`onVisibleChange` hold the state, so one button can
show two fields. The right edge is the button's, so it takes no right icon. It doesn't score
passwords: say the strength your app or server works out in words in `message`, as the docs'
strength recipe does.

## Common props

Across the convenience inputs (`Input`, `Select`, `TextArea`, and similar):

| Prop                             | Type                                                                  | Purpose                                                                                                        |
| -------------------------------- | --------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `color`                          | `'primary' \| 'link' \| 'info' \| 'success' \| 'warning' \| 'danger'` | Visual state — use `'danger'` for errors, `'success'` for valid.                                               |
| `size`                           | `'small' \| 'medium' \| 'large'`                                      | Input size.                                                                                                    |
| `value` / `onChange`             | controlled value + handler                                            | Standard React controlled inputs.                                                                              |
| `defaultValue`                   | uncontrolled initial value                                            | A form reset goes back to it. A control that keeps its own value then calls `onChange` if it changed.          |
| `disabled`, `readOnly`           | `boolean`                                                             | Native states (`readOnly` on `*Base`).                                                                         |
| `label`                          | `ReactNode`                                                           | Field label (convenience components; auto-associated via `htmlFor`).                                           |
| `message`                        | `ReactNode`                                                           | Help / validation text rendered as `<p class="help">`, which describes the control through `aria-describedby`. |
| `messageColor`                   | a Bulma color                                                         | Colors the help text (`'danger'` for errors).                                                                  |
| `iconLeftName` / `iconRightName` | `string`                                                              | Icon shortcuts; pair with `hasIconsLeft/Right`.                                                                |
| `isLoading`                      | `boolean`                                                             | Loading spinner on the Control; `Select` draws it in place of the chevron.                                     |

Plus Bulma **helper props** (`m`, `p`, `display`, …) on most components via
`useBulmaClasses`. Check a component's props before passing one, on its API page or with the
MCP server's `get_props`.

Full-width is `isFullwidth` on every component that supports it (`Button`, `LinkButton`,
`Select`, `File`, `Table`, `Tabs`, `Sidebar`) — always write `isFullwidth`. The deprecated
spellings compile only where they historically existed: `isFullWidth` everywhere except
`Sidebar`, `fullwidth` on `Tabs` only, `fullWidth` on `Sidebar` only.

**Labels.** Default to the convenience `label` prop, with `horizontal` for a side-by-side row.
`Input`, `Select`, `TextArea`, `File`, `Numberinput`, `PinInput`, `Slider`, `DateInput`,
`TimeInput`, `DateTimeInput`, `Autocomplete` and `Taginput` then render the `Field` and the label
and wire `htmlFor`/`id`, to your `id` when you pass one
(`<Input label="Email" id="email" horizontal />`); an explicit `labelProps={{ htmlFor }}` wins. `Combobox` renders its `Field` and label too, and wires
them to its field. Given `data`, its `id`, `aria-label` and `aria-labelledby` go to the field;
built from parts, put them on `Combobox.Input`, since on the `Combobox` they land on its wrapper
`div`. `DateInput`, `MultiDateInput`, `TimeInput` and `DateTimeInput` (and each `*Base`) put `aria-label`,
`aria-labelledby` and `aria-describedby` on their wrapper `div`, not the field, except on the native
input `mobileNative` renders: name the field with `label` (or a labeled `Field` around a `*Base`, or
an `id` and your own `<label htmlFor>`) and describe it with the wrapper's `message`, since a
`*Base` on its own can't describe its field. The group inputs (`Checkboxes`,
`Radios`, `Rate`, `DateRangeInput`, `TimeRangeInput`, `DateTimeRangeInput`) name their
`role="group"`/`"radiogroup"` wrapper through `aria-labelledby` instead. `Checkboxes` and `Radios`
also take `as="fieldset"`, which renders their own `Field` as a native `<fieldset>` with the `label`
as its `<legend>` (the label column when `horizontal`), named by the legend with no ids. Inside a
`Field` a convenience input drops its `label`. An `inline` date/time picker has no input to wire,
so its `label` names its root, a `role="group"`, through `aria-labelledby`.

Composed, a labeled `Field` names the one control it holds: a composed `InputBase`/`SelectBase`/
`TextAreaBase`, a composed `DateInputBase`/`TimeInputBase`/`DateTimeInputBase` that is not
`inline`, or any input above takes its generated id, and a group (a composed `DateRangeInputBase`
too, `inline` or not, and an `inline` `DateInputBase`/`TimeInputBase`/`DateTimeInputBase`)
points `aria-labelledby` at the label's own id. **A control with an `id` of
its own never takes that id**, so `<Field label="Email"><Input id="email" /></Field>` renders a
label that names nothing: leave the `id` off, or pass the same value as
`labelProps={{ htmlFor: 'email' }}`. Wire it that way too where the association is skipped, in a
`grouped`/`hasAddons` row and in a horizontal `Field` whose body holds an inner `Field` (a nested
`Field` starts its own scope). For a group there, put `labelProps={{ id, htmlFor: undefined }}` on
the outer `Field` and a matching `aria-labelledby` on the group; the `htmlFor: undefined` keeps an
unmatched `for` out of server-rendered HTML. For a `Checkboxes` or `Radios` row on its own,
`<Checkboxes as="fieldset" horizontal label="…">` needs none of that.

A `range` `Slider` points the `for` at its low thumb and starts both thumbs' names with the label
("Price range Minimum value"); its `ariaLabel={[low, high]}` replaces those names outright, so
leave it off when a label already names the Slider. Those thumbs and an `Autocomplete`'s, a
`Combobox`'s or a `Taginput`'s list point `aria-labelledby` at the label's `id`, which a label
wired by hand has only when you pass one, `labelProps={{ htmlFor, id }}`; without it they keep their
fallback names ("Minimum value"/"Maximum value", "Suggestions", which an `Autocomplete`'s or a
`Taginput`'s `labels.suggestions` gives in your language). A `<label htmlFor>` you put in
`Field.Label` yourself (`references/patterns.md`) names its control through the `for` alone, so
label a row holding either with the `Field`'s `label` prop. An `aria-label` or `aria-labelledby`
you give a group wins over any label, and a `Checkbox`, `Radio` or `Switch` takes nothing from a
`Field` on its own: its children name it, and a `Field`'s label names one only when you wire it as
you would any control with an `id` of its own, `labelProps={{ htmlFor }}` plus that control's
`id`. A labeled `Field` whose `for` nothing takes (a group, a `Checkbox`, `Radio` or `Switch`, an
input with an `id` of its own, your own markup) drops it once mounted, though server-rendered HTML
keeps it. `labelProps={{ htmlFor: undefined }}` opts out of the association entirely.

## Convenience vs composed

- **Convenience** (`<Input label message … />`) — for typical, single-control fields. Fewer
  lines, auto-wrapping, built-in `message`/`messageColor`. Default to this.
- **Composed** (`Field` + `Control` + `InputBase`) — when you need grouped controls, addons,
  multiple controls per field, or custom layout. The convenience components detect they're
  already inside a `Field`/`Control` and won't double-wrap, so you can mix the two. Inside a
  `Control` they render no `Control` of their own, so set their Control-level props, such as
  the icon props, `isLoading` and `controlSize`, on that `Control`: given to the input there,
  they do nothing and warn in development. `Select` draws its own `isLoading`, so that one
  stays on the `Select`. Inside a `Control` they render no `Field` either, so a convenience
  input you place in a `Control` (for icons, say) takes its `label`, `horizontal` and class
  name from a `Field` wrapped around that `Control`. Given `label`, `message`, `horizontal` or `fieldClassName` in a
  `Control` with no `Field` around it, it renders its own `Field` inside the `.control`,
  which Bulma's styles don't expect, and warns in development. `Autocomplete` and
  `Numberinput` are the exception: in a bare `Control` they always render their own `Field`,
  so give that `Control` a `Field` around it.

## Validation without a library

There is no built-in validation. The pattern is: **own your state, compute errors yourself, and
reflect them with `color` + `message` + `messageColor`.**

```tsx
import { useState } from 'react';
import { Input, Button } from '@allxsmith/bestax-bulma';

function SignupForm() {
  const [email, setEmail] = useState('');
  const [touched, setTouched] = useState(false);

  const valid = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email);
  const error =
    touched && !valid ? 'Please enter a valid email address.' : undefined;

  return (
    <form
      onSubmit={e => {
        e.preventDefault();
        setTouched(true);
        if (valid) {
          // submit…
        }
      }}
    >
      <Input
        label="Email"
        type="email"
        autoComplete="email"
        value={email}
        onChange={e => setEmail(e.target.value)}
        onBlur={() => setTouched(true)}
        color={error ? 'danger' : undefined}
        message={error}
        messageColor={error ? 'danger' : undefined}
        iconLeftName="envelope"
      />
      <Button color="primary" type="submit" mt="3">
        Sign up
      </Button>
    </form>
  );
}
```

Rules of thumb:

- Set `color="danger"` on the input **and** `messageColor="danger"` on the help text so both the
  control and the message look like an error. With a `message`, that red also marks the control
  `aria-invalid`, so a screen reader hears it. Always give the error a `message`: the color alone
  marks nothing. A red field that isn't an error (a warning on a delete form) takes
  `aria-invalid={false}`, and an `aria-invalid` you pass always wins. The `message` describes the input through
  `aria-describedby`, so the error is read when the field takes focus. Use `'success'` to signal a
  valid field.
- `messageColor="danger"` marks it on its own where the control has no `color` set. A `color` that
  isn't danger wins over it. On `Rate`, `color` is the icons' look and marks nothing, so an error
  there needs `messageColor="danger"`. `Checkboxes`, `Fieldset`, a `ColorPicker` with no `ColorPicker.Input`
  and the `inline` date and time pickers mark nothing, since ARIA doesn't support `aria-invalid` on
  a group: say what's wrong in their `message`. The `*Base` controls have no `message`, so set
  `aria-invalid` on those yourself.
- An `aria-invalid` of your own reaches the input on `Input`, `TextArea`, `Select`, `PasswordInput`,
  `Numberinput`, `PinInput`, `File`, `ColorInput` and `Combobox.Input`. `DateInput`,
  `TimeInput`, `DateTimeInput`, `Autocomplete`, `Taginput`, `TreeSelect`, `Cascader` and a
  `Combobox` with `data` put their other attributes on a wrapper, and `aria-invalid` and
  `aria-errormessage` on the input, as `DateRangeInput` does on both its inputs and
  `ColorPicker.Input` on its field, which also takes the ones given to its `ColorPicker`. A
  `Slider` takes them on its input, and a range one on both thumbs.
- A field that asks for the user's own details takes its `autoComplete` token (`name`,
  `given-name`, `family-name`, `email`, `tel`, `address-line1`, `address-level2`, `postal-code`,
  `country`, `new-password`, …; the full list is HTML's autofill field names), so the browser can
  fill it and assistive tools can tell what it's for (WCAG 1.3.5). A one-line street field is
  `address-line1`, since `street-address` is for a whole address in a `TextArea`. On a sign-in
  form the identifier is `username`, even when it's an email, beside a `PasswordInput`, which
  sets `current-password` itself. A form with two addresses puts `shipping` or `billing` in front
  of each token, as the Fieldset above does. A date of birth in a `DateInput` takes `bday`, which
  goes on its field.
- A loading spinner (`isLoading`) is only drawn, so a screen reader hears nothing of it. While a
  field loads, say so in its `message` too (`message="Loading countries…"`), or, on a field with
  no `message` of its own, in text tied to it with `aria-describedby`: either is read when the
  field takes focus. A load that starts while the user is in the field, such as a search as they
  type, isn't reliably heard without a live region, such as a `role="status"` element.
- Want a form or validation library? `@allxsmith/bestax-forms` binds React Hook Form (next
  section). Any other one you wire up yourself: pass its `value`/`onChange`/error string into
  these props. bestax-bulma does not prescribe one.
- For grouped controls, render the `<p class="help">` via the `message` prop of the convenience
  component, or add it manually inside the `Field` when composing.

## With bestax-forms

`@allxsmith/bestax-forms` is a separate package: `npm install @allxsmith/bestax-forms
react-hook-form zod` (React Hook Form is a peer; zod can be any Standard Schema validator, such as
valibot). A new app gets these packages, and a working form to copy, from
`npm create bestax@latest my-app -- --forms`. The controls are the same ones. It holds the values, validates them, and each
control shows its error the way the `color`, `aria-invalid` and `message` props above do.

```tsx
import { Input, Numberinput } from '@allxsmith/bestax-bulma';
import { z } from 'zod';
import { Form, FormSubmit, useForm } from '@allxsmith/bestax-forms';

const schema = z.object({
  email: z.email('Enter an email address'),
  seats: z.number('Say how many seats').min(1, 'Book at least one seat'),
});

export function Booking() {
  const form = useForm({ schema, defaultValues: { email: '', seats: 1 } });

  return (
    <Form form={form} onSubmit={values => console.log(values)}>
      <Input
        bind={form.field('email')}
        label="Email"
        type="email"
        autoComplete="email"
      />
      <Numberinput bind={form.field('seats')} label="Seats" />
      <FormSubmit color="primary">Book</FormSubmit>
    </Form>
  );
}
```

- `useForm` is React Hook Form's `useForm` plus `schema` and `form.field`. The rest of what it
  returns is React Hook Form's own, so `setError`, `reset`, `watch`, `useWatch` and `useFieldArray` work as documented there.
- Every form control takes `bind={form.field('name')}`: one name for each field, checked against
  the form's values. The control holds the value and shows the field's error itself, so don't also
  pass it `name`, `value`, `defaultValue` or `checked`, or spread `form.register` on it. Its own
  `onChange` and `onBlur` still run. `Radio`, `RadioCard` and a `Checkbox` inside `Checkboxes` are
  options, not fields: bind the `Radios` or `Checkboxes` around them.
- A disabled field is `bind={form.field('name', { disabled: true })}`. In a component with no
  `form` in reach, import `bindField` and pass `bind={bindField('name')}`.
- A bound `Numberinput` the user clears holds `null`, so a number that may be left out is
  `z.number().nullable()`. `.optional()` alone turns the `null` down.
- A control with no `bind`, such as one of your own, goes in a `FormField`:
  `<FormField name="code" control={form.control} render={({ field }) => <MyInput {...field} />} />`.
  Spread `field` **last** on the control. It carries `name`, `value`, `onChange`, `onBlur`, `ref`
  and `disabled`, and, while the field has an error, `color="danger"`, `aria-invalid`, `message`
  and `messageColor="danger"`. A help `message` of your own shows until there's an error.
- `field.onChange` takes an event or a value. A control that holds a boolean takes it as `checked`:
  take `value` out of `field` and pass it as that.
- Pass `control={form.control}` to have TypeScript check `name`, and type `field.value`. Without
  it the field still finds the form from `Form`, but any string is accepted as a name.
- `FormSubmit` is a `Button` with `type="submit"` that shows as loading while the promise
  `onSubmit` returned is pending. Show a server's error with `form.setError('root.server', …)` and
  render it in a `role="alert"` element.
- A file that calls `useForm`, or passes `bind` or `render`, is a client component (`'use client'` in the
  Next.js App Router).
- The API pages have the rest: <https://bestax.io/docs/api/forms/form>.

See `references/api.md` for per-component props and `references/patterns.md` for a full
multi-field form plus the advanced inputs.

## Reuse the shipped components

bestax ships the whole form surface — Input, Select, TextArea, Checkbox(es), Radio(s), Switch, File,
Dropzone, Autocomplete, Combobox, TreeSelect, Cascader, Slider, Numberinput, PinInput, PasswordInput, Rate, Taginput, the date/time inputs, and
Fieldset to group them (see the inventory above). **Compose these; don't hand-roll raw `<input class="input">` markup or
reinvent a control.** If you think a control is missing, check `bulma-ui/src/index.ts` and
`docs/docs/api/form/` first — it's probably already there under a different name.

## What happens after submit

A form is not finished at the last field. The two components that carry the result are easy to
miss because Bulma has something that looks close:

- **Confirmation** — `Toast`, not `Notification`/`Message`. Mount
  `<ToastContainer position="top-right" />` once at the app root, then call
  `toast.success('Demo booked')` from the submit handler (`.danger` for a failed submit). It
  self-dismisses.
- **"Are you sure?"** — `Dialog`, not `Modal`. Mount `<DialogContainer />` at the root, then
  `if (await dialog.confirm({ title: 'Delete this key?', message: '…', type: 'danger' })) …`.
  It resolves to a boolean, so a destructive action stays one `if` rather than a state machine.
  `Modal` is an empty shell — with it you rebuild the title, message and button row by hand.

Both also work as plain controlled components (`<Toast message … onClose>`,
`<Dialog isOpen … onConfirm onCancel>`) when the state should live in your component.

## Visually inspect it in a browser

Forms have layout, spacing, and _stateful_ behavior that types and unit tests don't cover.
Before calling a form done, **render it and look at it**: run `pnpm storybook` (in `bulma-ui`)
or the docs dev server, open the form, and check field alignment/spacing, the help-text/error
states, and the validation flow (submit empty → fields turn `danger` with messages; fix → errors
clear). If claude-in-chrome or Playwright is available, drive the browser and screenshot the
valid and error states; otherwise eyeball it yourself. No browser at all (headless CI)? Fall
back to a production build plus a Node `renderToString` smoke render, grep the emitted HTML
for the expected classes/states, and say plainly that the visual pass is still owed.

## Checklist

- [ ] Built from the shipped form components (no hand-rolled inputs / reinvented controls).
- [ ] Every label is programmatically associated: the convenience `label` prop, the group
      inputs, and `Field` + single-control composition do it on their own. A composed labeled
      `Field` names a control with an `id` of its own, or one in an inner `Field`, only when its
      `labelProps={{ htmlFor }}` matches that `id`, and a multi-control `Field`'s controls are
      labeled individually: a label on screen (an outer `Field` for an addon row, a
      `<label htmlFor>` in each `Control` of a grouped row), with an `aria-label` only for a
      search box or a second control beside an addon row's labeled input.
- [ ] Controlled inputs have both `value` and `onChange` (or use `defaultValue` uncontrolled).
- [ ] Error state shows via `color="danger"` + `message` + `messageColor="danger"`, and
      every error has a `message`, which is what gets the control marked `aria-invalid`.
- [ ] Grouped/addon layouts use explicit `Field` + `Control` composition.
- [ ] No assumption that bestax-bulma has a built-in validation/form library: state is owned by
      the app, or by React Hook Form through `@allxsmith/bestax-forms` when the project uses it.
- [ ] Submit feedback is a `Toast` and any "are you sure?" is a `Dialog` — not a hand-placed
      `Notification` or a `Modal` you filled in yourself.
- [ ] **Rendered and visually inspected in a browser** — layout and the error/validation states
      look right, not just green tests. No browser available? The `renderToString` fallback above
      counts only if you grepped the emitted classes/states **and** said the visual pass is owed.
