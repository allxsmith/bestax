---
title: FormColorPicker
sidebar_label: FormColorPicker
sidebar_position: 61
description: "The `FormColorPicker` component is a `ColorPicker` bound to a field of a form: the form holds the picked color as a string, and the field's error shows as its own `message`."
keywords:
  - color picker
  - swatches
  - validation
  - React Hook Form
---

# FormColorPicker

## Overview

<!-- bestax:generated overview -->

The `FormColorPicker` component is a `ColorPicker` bound to a field of a form: the form holds the picked color as a string, and the field's error shows as its own `message`.

<!-- /bestax:generated overview -->

It comes from `@allxsmith/bestax-forms`, and it's a [`ColorPicker`](../form/colorpicker.md) with the wiring done.
It takes every prop `ColorPicker` takes except `value` and `defaultValue`, which the form holds now, and `name` says which field of the form it is.

---

## Import

<!-- bestax:generated import -->

```tsx
import { FormColorPicker } from '@allxsmith/bestax-forms';
```

<!-- /bestax:generated import -->

[`Form`](./form.md#import) has the install command.

---

## Usage

### Basic Usage

The form holds the color as a string. A pick is written in the control's `format`, and a default
value stays as you wrote it, so write it in that format too. Submit this one as it is.

```tsx live
import { z } from 'zod';

function ThemeForm() {
  const schema = z.object({
    accent: z.string().refine(color => color !== '#ffffff', {
      error: 'White text needs a darker color than white',
    }),
  });
  const form = useForm({ schema, defaultValues: { accent: '#ffffff' } });
  const [saved, setSaved] = useState('');

  return (
    <Form
      form={form}
      aria-label="Theme"
      onSubmit={values => setSaved(values.accent)}
    >
      <FormColorPicker name="accent" label="Accent color" format="hex" />
      <FormSubmit>Save</FormSubmit>
      <Paragraph mt="3" role="status">
        {saved && `Saved ${saved}.`}
      </Paragraph>
    </Form>
  );
}
```

### Give It a Default Value

A picker always shows a color, so it has no empty value and there's no way to take a pick back. A
required color needs a default value. Without one, or with `""`, the form holds no color and the
picker shows black, so the submit fails on a field that looks answered.

```tsx
// Shows black, and fails until a color is picked.
const form = useForm({
  schema: z.object({ accent: z.string().min(1) }),
  defaultValues: { accent: '' },
});

// Shows black, and submits black.
const form = useForm({
  schema: z.object({ accent: z.string().min(1) }),
  defaultValues: { accent: '#000000' },
});
```

If "no color" has to be possible, bind a [`FormColorInput`](./formcolorinput.md), which can be
empty.

### Swatches

Every `ColorPicker` prop passes through: `swatches`, `alpha`, `eyeDropper`, `children` and the
rest.

```tsx live
function LabelForm() {
  const form = useForm({ defaultValues: { color: '#3273dc' } });

  return (
    <Form form={form} aria-label="Label" onSubmit={() => {}}>
      <FormColorPicker
        name="color"
        label="Label color"
        format="hex"
        swatches={['#3273dc', '#48c774', '#ffdd57', '#f14668']}
      />
      <FormSubmit>Save</FormSubmit>
    </Form>
  );
}
```

The form's value changes on every step of a drag. To save when a drag is done, use
`onChangeEnd`, which is still `ColorPicker`'s own.

### Typing the Name

With `control={form.control}`, `name` is held to the form's string fields, as
[`FormInput`](./forminput.md#typing-the-name)'s is.

---

## Accessibility

- **The error is the group's description.** `ColorPicker` ties its `message` to its `group` with
  `aria-describedby`, so a screen reader reads the error as focus enters the picker.
- **`aria-invalid` is set on the group and on its value field while the field has an error.**
  `ColorPicker` has no `color`, so the message is what turns red.
- **A failed submit moves focus to the picker's color area** when it's the first field with an
  error.
- **A form that validates on blur checks once focus leaves the picker,** not as it moves between the
  picker's own parts. This needs `@allxsmith/bestax-bulma` 5.93.1 or later.
- Everything on the [`ColorPicker` page](../form/colorpicker.md#accessibility) applies.

---

## Related Components

- [`ColorPicker`](../form/colorpicker.md): The control it binds, with every prop it takes.
- [`Form`](./form.md): The form a field binds to.
- [`useForm`](./useform.md): Holds the values and validates them.
- [`FormColorInput`](./formcolorinput.md): A text field with the picker in a panel, which can be
  empty.
- [`FormField`](./formfield.md): Binds a control that has no bound component.

---

## Additional Resources

- [Storybook: FormColorPicker Stories](https://bestax.io/storybook/?path=/story/forms-formcolorpicker--default)
- [React Hook Form: `useController`](https://react-hook-form.com/docs/usecontroller)

---

## Props

<!-- bestax:generated props -->

| Prop               | Type                                                                            | Default | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ------------------ | ------------------------------------------------------------------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`             | `FieldPath<TFieldValues>`                                                       | —       | **Required.** The field's name in the form's values, dotted for a nested one (`address.city`). When `control` is passed, or the type arguments are, it's held to the fields whose value fits this control, so a typo or a field of another type fails the build. With neither, any string is taken.                                                                                                                                                                                                                                                                                                                                                                              |
| `control`          | `Control<TFieldValues, any, TTransformedValues>`                                | —       | The form's `control`, as `useForm` returns it. Inside a `Form` it's optional, and passing it is what types `name`. Outside a `Form` it's required.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `rules`            | `UseFormFieldOptions<TFieldValues, TName, TTransformedValues>['rules']`         | —       | React Hook Form's validation rules for this field (`required`, `minLength`, `pattern`, `validate` and the rest), for a form with no `schema`. A form with a `schema` validates with that and skips those checks. It still reads `deps`, the names of the fields to check again when this one changes, for an error that depends on both, and still calls `onChange` and `onBlur`.                                                                                                                                                                                                                                                                                                |
| `defaultValue`     | `FieldPathValue<TFieldValues, TName>`                                           | —       | The field's default value, when the form's `defaultValues` gives it none. It's React Hook Form's, not the control's uncontrolled `defaultValue`: the form holds the value either way. Prefer `defaultValues` on `useForm`, which `reset` goes back to.                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `shouldUnregister` | `boolean`                                                                       | `false` | Drops the field's value from the form when the control unmounts.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `disabled`         | `boolean`                                                                       | `false` | Disables the control. As in React Hook Form, a disabled field is left out of the submitted values and its `rules` are skipped. A `schema` still checks the whole form, so it has to accept the value a disabled field holds. A disabled `Fieldset` around the control does the same, whatever this is: the browser disables the control either way.                                                                                                                                                                                                                                                                                                                              |
| `className`        | `string`                                                                        | —       | Additional CSS classes to apply.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `label`            | `React.ReactNode`                                                               | —       | Field label naming the picker's group, through `aria-labelledby`. Dropped inside an outer `Field`, whose own label names it instead. An `aria-label` or `aria-labelledby` you set wins over either.                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `labelProps`       | `React.LabelHTMLAttributes<HTMLLabelElement> & { [key: string]: unknown; }`     | —       | Props for the label element. An explicit `id` here is used as the `aria-labelledby` target instead of a generated one; any `htmlFor` is ignored (a group label names the group, never a single control).                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `onChange`         | `(value: string) => void`                                                       | —       | Called with the color, in `format`, as it changes: on every step of a drag, and on a key, a swatch, a typed value or the eye dropper.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `onChangeEnd`      | `(value: string) => void`                                                       | —       | Called with the color, in `format`, once a change is done: when a drag ends, and with `onChange` for a key, a swatch, a typed value or the eye dropper. The place to save it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `format`           | `'hsl'` \| `'hex'` \| `'rgb'`                                                   | `'hsl'` | How the value is written: `'hsl'` (`hsl(171, 100%, 41%)`), Bulma's own color space and what `Theme`'s `primaryH`, `primaryS` and `primaryL` take, `'hex'` (`#00d1b2`) or `'rgb'` (`rgb(0, 209, 178)`). With `alpha`, `hsla()`, `#rrggbbaa` and `rgba()`.                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `alpha`            | `boolean`                                                                       | `false` | Adds an alpha slider and writes the alpha into the value. Without it, the value is always solid.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `swatches`         | `ColorPickerSwatch[]` \| `'bulma'`                                              | —       | Preset colors shown as a radio group under the picker: a list of CSS colors, each a string or `{ color, label }`, or `"bulma"` for the page's primary, link, info, success, warning and danger, from Bulma's CSS variables, so a themed app shows its own. A color the picker can't read as written, such as a `var()`, is read off the page each time the picker renders, so after a theme change the swatches show the new colors at once and the chosen one is marked again on the picker's next render, which a `Theme` around it causes. The `"bulma"` names are English; for others, pass the list yourself, such as `{ color: 'var(--bulma-primary)', label: 'Primär' }`. |
| `eyeDropper`       | `boolean`                                                                       | `false` | Adds a button that picks a color from anywhere on the screen, where the browser has the EyeDropper API (desktop Chromium today). Elsewhere, and until the page hydrates, it isn't shown.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `form`             | `string`                                                                        | —       | The id of the form the hidden input belongs to.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `labels`           | `ColorPickerLabels`                                                             | —       | The strings it says, each with an English default.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `children`         | `React.ReactNode`                                                               | —       | Parts for a layout of your own: `ColorPicker.Area`, `ColorPicker.HueSlider`, `ColorPicker.AlphaSlider`, `ColorPicker.Swatches` and `ColorPicker.Input`, with anything else between them. Without children, the picker shows the square, the hue slider, the alpha slider with `alpha`, the value, and the swatches when there are some.                                                                                                                                                                                                                                                                                                                                          |
| `labelSize`        | `'small'` \| `'normal'` \| `'medium'` \| `'large'`                              | —       | Size for the label (used in horizontal layouts).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `horizontal`       | `boolean`                                                                       | `false` | Horizontal field layout.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `message`          | `React.ReactNode`                                                               | —       | Help or validation text under the widget. It describes the control its label names through `aria-describedby`, so a screen reader reads it there. With `color="danger"`, or `messageColor="danger"` on a control with no `color` set, it's an error, so the control is also marked `aria-invalid`, except where only a group could take it, such as `Checkboxes`. Pass `aria-invalid={false}` for a red field that isn't invalid. An `aria-invalid` you pass always wins.                                                                                                                                                                                                        |
| `messageColor`     | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'` | —       | Bulma color for the message.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `fieldClassName`   | `string`                                                                        | —       | Additional CSS classes for the Field wrapper.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `ref`              | `React.Ref<HTMLDivElement>`                                                     | —       | Ref forwarded to the picker's `<div>`. It doesn't take focus itself, so focus the control through it with `focusControl`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `aria-label`       | `string`                                                                        | —       | Names the picker's group when there's no `label`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `onFocus`          | `React.FocusEventHandler<HTMLDivElement>`                                       | —       | Called once, as focus comes into the control from outside it, and not as it moves between its parts: every part of the picker.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `onBlur`           | `React.FocusEventHandler<HTMLDivElement>`                                       | —       | Called once, as focus leaves the control as a whole, and not as it moves between its parts: every part of the picker.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `...`              | All standard `<div>` attributes and Bulma helper props                          | —       | See [Helper Props](../helpers/usebulmaclasses.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |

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
