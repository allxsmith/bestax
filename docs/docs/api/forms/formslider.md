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
<!-- /bestax:generated overview -->

It comes from `@allxsmith/bestax-forms`, and it's a [`Slider`](../form/slider.md) with the wiring
done. It takes every prop `Slider` takes except `value` and `defaultValue`, which the form holds
now, and `name` says which field of the form it is.

---

## Import

<!-- bestax:generated import -->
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
      <FormSlider name="brightness" label="Brightness" showOutput />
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
      .refine(([low, high]) => high - low >= 50, 'Leave at least $50 between'),
  });
  const form = useForm({ schema, defaultValues: { price: [120, 150] } });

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
slider shows its `min`, or `min` and `max` in a range. The submit then fails on a field that looks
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
<!-- /bestax:generated props -->
