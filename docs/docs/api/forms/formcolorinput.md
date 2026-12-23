---
title: FormColorInput
sidebar_label: FormColorInput
sidebar_position: 60
description: "The `FormColorInput` component is a `ColorInput` bound to a field of a form: the form holds the color as a string, typed or picked, and the field's error shows as its own `color` and `message`."
keywords:
  - color input
  - color field
  - validation
  - React Hook Form
---

# FormColorInput

## Overview

<!-- bestax:generated overview -->

The `FormColorInput` component is a `ColorInput` bound to a field of a form: the form holds the color as a string, typed or picked, and the field's error shows as its own `color` and `message`.

<!-- /bestax:generated overview -->

It comes from `@allxsmith/bestax-forms`, and it's a [`ColorInput`](../form/colorinput.md) with the wiring done.
It takes every prop `ColorInput` takes except `value` and `defaultValue`, which the form holds now, and `name` says which field of the form it is.

---

## Import

<!-- bestax:generated import -->

```tsx
import { FormColorInput } from '@allxsmith/bestax-forms';
```

<!-- /bestax:generated import -->

[`Form`](./form.md#import) has the install command.

---

## Usage

### Basic Usage

The form holds the color as a string, and an empty field is `""`. Submit this one empty, then type
a color or pick one.

```tsx live
import { z } from 'zod';

function ThemeForm() {
  const schema = z.object({
    accent: z.string().min(1, 'Pick an accent color'),
  });
  const form = useForm({ schema, defaultValues: { accent: '' } });
  const [saved, setSaved] = useState('');

  return (
    <Form
      form={form}
      aria-label="Theme"
      onSubmit={values => setSaved(values.accent)}
    >
      <FormColorInput name="accent" label="Accent color" />
      <FormSubmit>Save</FormSubmit>
      <Paragraph mt="3" role="status">
        {saved && `Saved ${saved}.`}
      </Paragraph>
    </Form>
  );
}
```

### The Format Goes With the Schema

The string in the form is written in the control's `format`, which is `hsl()` unless you pass
another. A schema that checks how the color is written has to ask for the same one: a hex check
goes with `format="hex"`. Write default values in that format too: the control shows a default of
`tomato` as hex, but the form holds, and checks, `tomato` until the user changes it.

```tsx live
import { z } from 'zod';

function BrandForm() {
  const schema = z.object({
    brand: z.string().regex(/^#[0-9a-f]{6}$/, 'Pick a brand color'),
  });
  const form = useForm({ schema, defaultValues: { brand: '#00d1b2' } });

  return (
    <Form form={form} aria-label="Brand" onSubmit={() => {}}>
      <FormColorInput
        name="brand"
        label="Brand color"
        format="hex"
        message="Type a name, such as tomato, and it's turned into hex"
      />
      <FormSubmit>Save</FormSubmit>
    </Form>
  );
}
```

Typed text reaches the form when it's committed, on Enter or on leaving the field, and only once
`ColorInput` can read it as a color. A form that validates on blur checks the color just typed.

### Typing the Name

With `control={form.control}`, `name` is held to the form's string fields, as
[`FormInput`](./forminput.md#typing-the-name)'s is.

---

## Accessibility

- **The error is the input's description.** `ColorInput` ties its `message` to its text input with
  `aria-describedby`, so a screen reader reads the error after the label when the input takes
  focus.
- **`aria-invalid` is set on that input while the field has an error.**
- **A failed submit moves focus to the input** when it's the first field with an error. With
  `openOnFocus` that opens the panel too.
- **A form that validates on blur checks once focus leaves the whole control,** not as it moves to the
  launcher or into the panel. This needs `@allxsmith/bestax-bulma` 5.93.1 or later.
- Everything on the [`ColorInput` page](../form/colorinput.md#accessibility) applies.

---

## Related Components

- [`ColorInput`](../form/colorinput.md): The control it binds, with every prop it takes.
- [`Form`](./form.md): The form a field binds to.
- [`useForm`](./useform.md): Holds the values and validates them.
- [`FormColorPicker`](./formcolorpicker.md): The picker laid out in the page.
- [`FormField`](./formfield.md): Binds a control that has no bound component.

---

## Additional Resources

- [Storybook: FormColorInput Stories](https://bestax.io/storybook/?path=/story/forms-formcolorinput--default)
- [React Hook Form: `useController`](https://react-hook-form.com/docs/usecontroller)

---

## Props

<!-- bestax:generated props -->

| Prop                 | Type                                                                             | Default          | Description                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| -------------------- | -------------------------------------------------------------------------------- | ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`               | `FieldPath<TFieldValues>`                                                        | —                | **Required.** The field's name in the form's values, dotted for a nested one (`address.city`). When `control` is passed, or the type arguments are, it's held to the fields whose value fits this control, so a typo or a field of another type fails the build. With neither, any string is taken.                                                                                                                                                      |
| `control`            | `Control<TFieldValues, any, TTransformedValues>`                                 | —                | The form's `control`, as `useForm` returns it. Inside a `Form` it's optional, and passing it is what types `name`. Outside a `Form` it's required.                                                                                                                                                                                                                                                                                                       |
| `rules`              | `UseFormFieldOptions<TFieldValues, TName, TTransformedValues>['rules']`          | —                | React Hook Form's validation rules for this field (`required`, `minLength`, `pattern`, `validate` and the rest), for a form with no `schema`. A form with a `schema` validates with that and skips those checks. It still reads `deps`, the names of the fields to check again when this one changes, for an error that depends on both, and still calls `onChange` and `onBlur`.                                                                        |
| `defaultValue`       | `FieldPathValue<TFieldValues, TName>`                                            | —                | The field's default value, when the form's `defaultValues` gives it none. It's React Hook Form's, not the control's uncontrolled `defaultValue`: the form holds the value either way. Prefer `defaultValues` on `useForm`, which `reset` goes back to.                                                                                                                                                                                                   |
| `shouldUnregister`   | `boolean`                                                                        | `false`          | Drops the field's value from the form when the control unmounts.                                                                                                                                                                                                                                                                                                                                                                                         |
| `disabled`           | `boolean`                                                                        | `false`          | Disables the control. As in React Hook Form, a disabled field is left out of the submitted values and its `rules` are skipped. A `schema` still checks the whole form, so it has to accept the value a disabled field holds. A disabled `Fieldset` around the control does the same, whatever this is: the browser disables the control either way.                                                                                                      |
| `label`              | `React.ReactNode`                                                                | —                | Field label (component auto-wraps in a `Field` if not already inside). Automatically associated with the text field via `htmlFor`, using your `id` when provided, otherwise a generated one. Dropped inside an outer `Field`, whose own label associates instead when that `Field` generates a target id (not `grouped`/`hasAddons`, no explicit `labelProps.htmlFor`) and you set no `id` here.                                                         |
| `labelSize`          | `'small'` \| `'normal'` \| `'medium'` \| `'large'`                               | —                | Size for the label.                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `labelProps`         | `React.LabelHTMLAttributes<HTMLLabelElement> & { [key: string]: unknown; }`      | —                | Props for the label element. An explicit `htmlFor` here overrides the automatic association (no id is generated then).                                                                                                                                                                                                                                                                                                                                   |
| `horizontal`         | `boolean`                                                                        | `false`          | Render the field with horizontal layout.                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `isLoading`          | `boolean`                                                                        | `false`          | Shows a loading spinner on the `Control` it renders, and hides the launcher (`triggerIcon`) while it does. Inside your own `Control` it renders none, so this draws nothing and warns in development; set `isLoading` on that `Control`.                                                                                                                                                                                                                 |
| `triggerIcon`        | `boolean`                                                                        | `true`           | Shows the launcher on the field's end that toggles the panel. Hidden by default while a spinner shows at the same edge: this component's `isLoading` when it renders its own `Control`, or the enclosing `Control`'s `isLoading` inside one.                                                                                                                                                                                                             |
| `isExpanded`         | `boolean`                                                                        | `false`          | Expand the control to fill its container.                                                                                                                                                                                                                                                                                                                                                                                                                |
| `controlSize`        | `'small'` \| `'medium'` \| `'large'`                                             | —                | Size of the wrapping Control.                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `message`            | `React.ReactNode`                                                                | —                | Help or validation text under the field. It describes the text input through `aria-describedby`, after any ids you pass there.                                                                                                                                                                                                                                                                                                                           |
| `messageColor`       | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'`  | —                | Color modifier for the help message.                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `fieldClassName`     | `string`                                                                         | —                | Additional CSS classes for the Field wrapper.                                                                                                                                                                                                                                                                                                                                                                                                            |
| `controlClassName`   | `string`                                                                         | —                | Additional CSS classes for the Control wrapper.                                                                                                                                                                                                                                                                                                                                                                                                          |
| `onChange`           | `(value: string) => void`                                                        | —                | Called with the color, in `format`, as it changes: on every step of a drag in the panel, on a key or a swatch, and when typed text is committed. Clearing the field calls it with `''`.                                                                                                                                                                                                                                                                  |
| `onChangeEnd`        | `(value: string) => void`                                                        | —                | Called with the color, in `format`, once a change is done: when a drag ends, and with `onChange` for everything else. The place to save it.                                                                                                                                                                                                                                                                                                              |
| `format`             | `'hsl'` \| `'hex'` \| `'rgb'`                                                    | `'hsl'`          | How the value is written: `'hsl'` (`hsl(171, 100%, 41%)`), `'hex'` or `'rgb'`, with alpha as `hsla()`, `#rrggbbaa` and `rgba()`. Typed text in any of them is written back in this one.                                                                                                                                                                                                                                                                  |
| `alpha`              | `boolean`                                                                        | `false`          | Adds an alpha slider to the panel and writes the alpha into the value.                                                                                                                                                                                                                                                                                                                                                                                   |
| `swatches`           | `ColorPickerSwatch[]` \| `'bulma'`                                               | —                | Preset colors in the panel: a list of CSS colors, each a string or `{ color, label }`, or `"bulma"` for the page's theme colors.                                                                                                                                                                                                                                                                                                                         |
| `eyeDropper`         | `boolean`                                                                        | `false`          | Adds a button to the panel that picks a color from anywhere on the screen, where the browser has the EyeDropper API.                                                                                                                                                                                                                                                                                                                                     |
| `onOpen`             | `() => void`                                                                     | —                | Fired when the panel opens.                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `onClose`            | `() => void`                                                                     | —                | Fired when the panel closes.                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `openOnFocus`        | `boolean`                                                                        | `false`          | Opens the panel when the field takes focus, and moves focus into it. Off by default, since typing a value is the quick way in and the launcher, a click on the swatch or Alt+ArrowDown open it.                                                                                                                                                                                                                                                          |
| `closeOnSwatchClick` | `boolean`                                                                        | `false`          | Closes the panel once a swatch is chosen.                                                                                                                                                                                                                                                                                                                                                                                                                |
| `position`           | `'bottom-left'` \| `'bottom-right'` \| `'top-left'` \| `'top-right'` \| `'auto'` | `'bottom-left'`  | Where the panel opens against the field. Left out, it opens below and lines up with the field's start edge, which is its right edge when the picker reads right to left. A corner you pass stays physical, so `bottom-left` lines up the left edges either way. A panel that would run past the viewport's left or right edge keeps its corner and moves sideways, just far enough to fit or, wider than the viewport, to the edge its text starts from. |
| `appendToBody`       | `boolean`                                                                        | `false`          | Renders the panel through a portal, into the `portalContainer` a `ConfigProvider` sets, else the overlay it's in that takes its popups, such as a `Modal`, else `document.body`.                                                                                                                                                                                                                                                                         |
| `color`              | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'`  | —                | Bulma color modifier for the field.                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `size`               | `'small'` \| `'medium'` \| `'large'`                                             | —                | The field's size.                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `isRounded`          | `boolean`                                                                        | `false`          | Renders the field with rounded ends.                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `readOnly`           | `boolean`                                                                        | `false`          | Makes the field read-only, with no panel.                                                                                                                                                                                                                                                                                                                                                                                                                |
| `placeholder`        | `string`                                                                         | —                | Text shown while the field is empty.                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `triggerIconName`    | `string`                                                                         | `'chevron-down'` | The launcher's glyph.                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `labels`             | `ColorPickerLabels`                                                              | —                | The strings it says, each with an English default.                                                                                                                                                                                                                                                                                                                                                                                                       |
| `className`          | `string`                                                                         | —                | Additional CSS classes.                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `required`           | `boolean`                                                                        | `false`          | Marks the field required, so an empty one fails the form's constraint validation.                                                                                                                                                                                                                                                                                                                                                                        |
| `ref`                | `React.Ref<HTMLInputElement>`                                                    | —                | Forwarded to the text `<input>`.                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `onFocus`            | `React.FocusEventHandler<HTMLInputElement>`                                      | —                | Called once, as focus comes into the control from outside it, and not as it moves between its parts: the field, the swatch and the popover.                                                                                                                                                                                                                                                                                                              |
| `onBlur`             | `React.FocusEventHandler<HTMLInputElement>`                                      | —                | Called once, as focus leaves the control as a whole, and not as it moves between its parts: the field, the swatch and the popover.                                                                                                                                                                                                                                                                                                                       |
| `...`                | All standard `<input>` attributes and Bulma helper props                         | —                | Helper props go on the `.colorinput` `<div>`, with `className`, except that the background helpers go on the text `<input>`, and the text helpers on both, since Bulma's `.input` sets its own background and font, and the popover inside the `<div>` takes the text ones. The other attributes go on the `<input>`. See [Helper Props](../helpers/usebulmaclasses.md)                                                                                  |

**Types:**

- `ColorPickerLabels`: The strings a color picker says, each with an English default. A key left out, or set to an empty string, keeps its default. Its fields:
  - `area`: `string` — Names the saturation and brightness square. Default `'Saturation and brightness'`.
  - `areaRoleDescription`: `string` — What a screen reader calls the square in place of "slider". Default `'2D slider'`.
  - `saturation`: `string` — The square's horizontal channel, in its value text. Default `'Saturation'`.
  - `brightness`: `string` — The square's vertical channel, in its value text. Default `'Brightness'`.
  - `hue`: `string` — Names the hue slider. Default `'Hue'`.
  - `alpha`: `string` — Names the alpha slider. Default `'Alpha'`.
  - `degrees`: `string` — The unit after the hue's number in its value text, "171 degrees". Inside a `LocaleProvider` with a `locale`, that locale writes the number and its unit, and this isn't used. Default `'degrees'`.
  - `value`: `string` — Names the field that shows the value as text. Default `'Color value'`.
  - `swatches`: `string` — Names the group of swatches. Default `'Swatches'`.
  - `eyeDropper`: `string` — Names the eye dropper button. Default `'Pick a color from the screen'`.
  - `chooseColor`: `string` — Names `ColorInput`'s launcher and the panel it opens. Default `'Choose color'`.
- `ColorPickerSwatch`: `string` | `{ color: string; label?: string }` — A preset color for a picker's swatches: a CSS color, or a CSS color with a name. The name labels the swatch for a screen reader and shows as its tooltip; without one, the color as written does.

<!-- /bestax:generated props -->
