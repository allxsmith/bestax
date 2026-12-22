---
title: FormSlider
sidebar_label: FormSlider
sidebar_position: 41
description: "The `FormSlider` component is a `Slider` bound to a field of a form: the form holds a number, or with `range` a `[low, high]` pair, and the field's error shows as its own `color` and `message`."
keywords:
  - slider
  - range slider
  - price range
  - validation
  - React Hook Form
---

# FormSlider

## Overview

<!-- bestax:generated overview -->

The `FormSlider` component is a `Slider` bound to a field of a form: the form holds a number, or with `range` a `[low, high]` pair, and the field's error shows as its own `color` and `message`.

<!-- /bestax:generated overview -->

It comes from `@allxsmith/bestax-forms`, and it's a [`Slider`](../form/slider.md) with the wiring
done. It takes every prop `Slider` takes except `value` and `defaultValue`, which the form holds
now, and `name` says which field of the form it is.

---

## Import

<!-- bestax:generated import -->

```tsx
import { FormSlider } from '@allxsmith/bestax-forms';
```

<!-- /bestax:generated import -->

[`Form`](./form.md#import) has the install command.

---

## Usage

### Basic Usage

The form holds a number. Submit this one as it is.

```tsx live
import { z } from 'zod';

function Display() {
  const schema = z.object({
    brightness: z.number().min(20, 'Too dark to read below 20'),
  });
  const form = useForm({ schema, defaultValues: { brightness: 10 } });
  const [saved, setSaved] = useState(0);

  return (
    <Form
      form={form}
      aria-label="Display"
      onSubmit={values => setSaved(values.brightness)}
    >
      <FormSlider name="brightness" label="Brightness" />
      <FormSubmit>Save</FormSubmit>
      <Paragraph mt="3" role="status">
        {saved > 0 && `Brightness is ${saved}.`}
      </Paragraph>
    </Form>
  );
}
```

### A Range

With `range` the form holds a pair, `[low, high]`, in one field. Check the pair as a whole with
`refine`, and the error shows on the slider.

```tsx live
import { z } from 'zod';

function Hotels() {
  const schema = z.object({
    price: z
      .tuple([z.number(), z.number()])
      .refine(
        ([low, high]) => high - low >= 100,
        'Leave at least $100 between'
      ),
  });
  const form = useForm({ schema, defaultValues: { price: [100, 180] } });

  return (
    <Form form={form} aria-label="Filter hotels" onSubmit={() => {}}>
      <FormSlider
        name="price"
        label="Price a night"
        range
        max={400}
        step={10}
        showOutput
        formatOutput={value => `$${value}`}
      />
      <FormSubmit>Filter</FormSubmit>
    </Form>
  );
}
```

### Give It a Default Value

A slider has no empty value: a thumb is always somewhere, and there's no way to take an answer
back. So a required slider needs a default value. Without one the form holds nothing, and the
slider shows its `min`, or `min` and `max` in a range, even a `max` that `step` doesn't land on, which the form then gets when the low thumb moves. The submit then fails on a field that looks
answered.

```tsx
// Shows 0, and fails with "expected number" until the thumb moves.
const form = useForm({ schema: z.object({ volume: z.number() }) });

// Shows 0, and submits 0.
const form = useForm({
  schema: z.object({ volume: z.number() }),
  defaultValues: { volume: 0 },
});
```

If "no answer" has to be possible, ask with another control, such as a
[`FormNumberinput`](./formnumberinput.md), which can start empty.

### Showing the Value

Every `Slider` prop passes through: `marks`, `ticks`, `tooltip`, `orientation` and the rest. To
show the value elsewhere in the page, watch the field.

```tsx live
function Tip() {
  const form = useForm({ defaultValues: { tip: 15 } });
  const tip = form.watch('tip');

  return (
    <Form form={form} aria-label="Tip" onSubmit={() => {}}>
      <FormSlider name="tip" label="Tip" max={30} step={5} ticks />
      <Paragraph>
        {tip}% of $80 is ${(80 * tip) / 100}
      </Paragraph>
    </Form>
  );
}
```

### Typing the Name

With `control={form.control}`, `name` is held to the form's number fields, and with `range` to the fields
that hold a `[number, number]` pair, as [`FormInput`](./forminput.md#typing-the-name)'s is to its
string fields.

---

## Accessibility

- **The error is the slider's description.** `Slider` ties its `message` to its `<input>` with
  `aria-describedby`, both thumbs' in a range, so a screen reader reads the error when a thumb
  takes focus.
- **`aria-invalid` is set on the input while the field has an error.** In a range it's on the low
  thumb only ([#2930](https://github.com/allxsmith/bestax/issues/2930)). The high one still reads
  the message.
- **A failed submit moves focus to the thumb,** the low one in a range, when it's the first field
  with an error.
- **In a range, leaving from the low thumb is what counts as a blur**
  ([#2918](https://github.com/allxsmith/bestax/issues/2918)). A form with `mode: 'onBlur'` checks
  the pair on the way from the low thumb to the high one, and not on the way out of the high one.
  `mode: 'onChange'`, or the default, which checks on submit, doesn't depend on it.
- Everything on the [`Slider` page](../form/slider.md#accessibility) applies.

---

## Related Components

- [`Slider`](../form/slider.md): The control it binds, with every prop it takes.
- [`Form`](./form.md): The form a field binds to.
- [`useForm`](./useform.md): Holds the values and validates them.
- [`FormNumberinput`](./formnumberinput.md): A number to type or step, which can start empty.
- [`FormRate`](./formrate.md): A number of stars.
- [`FormField`](./formfield.md): Binds a control that has no bound component.

---

## Additional Resources

- [Storybook: FormSlider Stories](https://bestax.io/storybook/?path=/story/forms-formslider--default)
- [React Hook Form: `useController`](https://react-hook-form.com/docs/usecontroller)

---

## Props

<!-- bestax:generated props -->

| Prop               | Type                                                                            | Default | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ------------------ | ------------------------------------------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`             | `FieldPath<TFieldValues>`                                                       | —       | **Required.** The field's name in the form's values, dotted for a nested one (`address.city`). When `control` is passed, or the type arguments are, it's held to the fields whose value fits this control, so a typo or a field of another type fails the build. With neither, any string is taken.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `control`          | `Control<TFieldValues, any, TTransformedValues>`                                | —       | The form's `control`, as `useForm` returns it. Inside a `Form` it's optional, and passing it is what types `name`. Outside a `Form` it's required.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `rules`            | `UseFormFieldOptions<TFieldValues, TName, TTransformedValues>['rules']`         | —       | React Hook Form's validation rules for this field (`required`, `minLength`, `pattern`, `validate` and the rest), for a form with no `schema`. A form with a `schema` validates with that and doesn't read them.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `defaultValue`     | `FieldPathValue<TFieldValues, TName>`                                           | —       | The field's default value, when the form's `defaultValues` gives it none. It's React Hook Form's, not the control's uncontrolled `defaultValue`: the form holds the value either way. Prefer `defaultValues` on `useForm`, which `reset` goes back to.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `shouldUnregister` | `boolean`                                                                       | `false` | Drops the field's value from the form when the control unmounts.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `disabled`         | `boolean`                                                                       | `false` | Disables the control. As in React Hook Form, a disabled field is left out of the submitted values and its `rules` are skipped. A `schema` still checks the whole form, so it has to accept the value a disabled field holds. A disabled `Fieldset` around the control does the same, unless this is `false`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `range`            | `boolean`                                                                       | `false` | Enables range mode with two thumbs.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `onChange`         | `(value: number) => void` \| `(value: [number, number]) => void`                | —       | Callback when value changes.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `ariaLabel`        | `string` \| `[string, string]`                                                  | —       | ARIA label(s) for the slider thumb(s), which win over a label, the Slider's own or a surrounding `Field`'s. In range mode each entry is that thumb's whole name, and a thumb without one is named "Minimum value" or "Maximum value", after whatever names the Slider: a label, or in its place an `aria-label` or `aria-labelledby` given to the Slider, as in "Budget Minimum value" and "Budget Maximum value". An `aria-labelledby` set to `undefined` keeps every label out of both names, and a development build then warns that a thumb has only its own name.                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `minDistance`      | `number`                                                                        | `0`     | Minimum distance between thumbs in range mode. A thumb moved toward the other stops on the nearest step at least this far from it, so when this isn't a whole number of steps, the thumbs end up a little further apart. Where there isn't that much room, a thumb stops at the slider's end.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `nameLow`          | `string`                                                                        | —       | Form field name for the low thumb. Use this in range mode so each thumb submits with its own name.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `nameHigh`         | `string`                                                                        | —       | Form field name for the high thumb.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `label`            | `React.ReactNode`                                                               | —       | Field label. Automatically associated with the slider input via `htmlFor` — uses your `id` when provided, otherwise a generated one. In range mode the `htmlFor` targets the low (minimum) thumb, and the label also starts each thumb's name through `aria-labelledby`, as in "Price Minimum value" and "Price Maximum value", unless an `aria-label` or `aria-labelledby` on the Slider takes its place there. Dropped inside an outer `Field`, whose own label associates instead when that `Field` generates a target id (not `grouped`/`hasAddons`, no explicit `labelProps.htmlFor`) and you set no `id` here, naming a range Slider's thumbs the same way. A `Field` label you wire by hand to the low thumb with `labelProps.htmlFor` names the thumbs too when you also give it an `id` there, since the `Field` generates none for it. A development build warns about a Slider nothing names, and about a range one that leaves a thumb named only "Minimum value" or "Maximum value". |
| `labelProps`       | `React.LabelHTMLAttributes<HTMLLabelElement> & { [key: string]: unknown; }`     | —       | Props for the label element. An explicit `htmlFor` here overrides the automatic association (no id is generated then). In range mode an `id` here is the one the thumbs' `aria-labelledby` points at, in place of a generated one.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `min`              | `number`                                                                        | `0`     | Minimum value.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `max`              | `number`                                                                        | `100`   | Maximum value.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `step`             | `number`                                                                        | —       | Step increment (default: 1). The thumb sits on the steps counted from `min`, so when `max` falls between two, the highest value the slider holds is the last step below it, and End takes the thumb there.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `size`             | `'small'` \| `'medium'` \| `'large'`                                            | —       | Size variant.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `color`            | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'` | —       | Color variant.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `isRounded`        | `boolean`                                                                       | `false` | Use rounded track ends.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `isCircle`         | `boolean`                                                                       | `false` | Use circular thumb.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `showOutput`       | `boolean`                                                                       | `false` | Show current value tooltip. The tooltip doesn't announce its changes: a thumb announces its value as it's moved.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `tooltip`          | `'auto'` \| `'always'` \| `'hidden'`                                            | —       | Controls tooltip visibility on the thumb. The tooltip doesn't announce its changes: a thumb announces its value as it's moved.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `ticks`            | `boolean`                                                                       | `false` | Shows tick marks along the track.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `marks`            | `{ value: number; label?: React.ReactNode }[]`                                  | —       | Custom labeled marks along the track. Each mark has `{ value: number; label?: ReactNode }`. A mark's label sits inside its tick, so outside forced colors `--bulma-slider-tick-opacity` dims the label along with the tick's line, whatever `--bulma-slider-tick-label-color` is. On a horizontal Slider the labels at `min` and `max` align inward from the track's ends, so they stay inside the Slider. On a vertical one the labels sit to the right of the track, and the Slider keeps margins for them: half a line above and below, and `--bulma-slider-vertical-label-room` (2rem) to the right, where they start. A longer label reaches past that room.                                                                                                                                                                                                                                                                                                                                 |
| `orientation`      | `'horizontal'` \| `'vertical'`                                                  | —       | Orientation of the slider.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `scale`            | `(value: number) => number`                                                     | —       | Function to scale the displayed value. With it, and no `getAriaValueText`, the output's text is also the thumb's `aria-valuetext`, whether or not the output shows.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `getAriaValueText` | `(value: number) => string`                                                     | —       | Function to generate the `aria-valuetext` attribute. It wins over the text `formatOutput` and `scale` give the thumb, and it gets the value before `scale`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `formatOutput`     | `(value: number) => string`                                                     | —       | Format function for output display. Without it, the output shows the value as it is, or inside a `LocaleProvider` with a `locale`, written the way that locale writes numbers, to at most three decimals. With it, and no `getAriaValueText`, its text is also the thumb's `aria-valuetext`, whether or not the output shows.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `labelSize`        | `'small'` \| `'normal'` \| `'medium'` \| `'large'`                              | —       | Size for the label (used in horizontal layouts).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `horizontal`       | `boolean`                                                                       | `false` | Horizontal field layout.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `message`          | `React.ReactNode`                                                               | —       | Help or validation text under the widget. It describes the control its label names through `aria-describedby`, so a screen reader reads it there.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `messageColor`     | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'` | —       | Bulma color for the message.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `fieldClassName`   | `string`                                                                        | —       | Additional CSS classes for the Field wrapper.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `className`        | `string`                                                                        | —       | Additional CSS classes.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `ref`              | `React.Ref<HTMLInputElement>`                                                   | —       | Ref forwarded to the `<input>`, the low thumb's in range mode.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `...`              | All standard `<input>` attributes and Bulma helper props                        | —       | Helper props go on the `.slider` wrapper `<div>`, with `className`. The other attributes go on the `<input>`, the low thumb's in range mode. See [Helper Props](../helpers/usebulmaclasses.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |

<!-- /bestax:generated props -->
