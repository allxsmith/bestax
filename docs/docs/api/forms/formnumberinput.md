---
title: FormNumberinput
sidebar_label: FormNumberinput
sidebar_position: 40
description: "The `FormNumberinput` component is a `Numberinput` bound to a field of a form: the form holds a number, whether typed or stepped to, and the field's error shows as its own `color` and `message`."
keywords:
  - number input
  - stepper
  - quantity
  - validation
  - React Hook Form
---

# FormNumberinput

## Overview

<!-- bestax:generated overview -->
<!-- /bestax:generated overview -->

It comes from `@allxsmith/bestax-forms`, and it's a [`Numberinput`](../form/numberinput.md) with
the wiring done. It takes every prop `Numberinput` takes except `value` and `defaultValue`, which
the form holds now, and `name` says which field of the form it is.

---

## Import

<!-- bestax:generated import -->
<!-- /bestax:generated import -->

[`Form`](./form.md#import) has the install command.

---

## Usage

### Basic Usage

The form holds a number, so the schema is `z.number()` and there's nothing to coerce. Submit this
one as it is.

```tsx live
import { z } from 'zod';

function Booking() {
  const schema = z.object({
    guests: z.number().min(2, 'Tables start at two'),
  });
  const form = useForm({ schema, defaultValues: { guests: 1 } });
  const [booked, setBooked] = useState(0);

  return (
    <Form
      form={form}
      aria-label="Book a table"
      onSubmit={values => setBooked(values.guests)}
    >
      <FormNumberinput
        name="guests"
        label="Guests"
        min={0}
        max={12}
        message="Up to twelve at one table"
      />
      <FormSubmit>Book</FormSubmit>
      <Paragraph mt="3" role="status">
        {booked > 0 && `Booked for ${booked}.`}
      </Paragraph>
    </Form>
  );
}
```

`min` and `max` are `Numberinput`'s own: a number typed outside them is pulled back in when the
input is left, so it never reaches the form. A limit you'd rather explain goes in the schema.

### Starting Empty

A field the form holds as `undefined` or `null` shows as an empty input. With no default value, a
required number fails until one is typed or stepped to, and the message for that is the schema's
own.

```tsx live
import { z } from 'zod';

function Print() {
  const schema = z.object({
    copies: z.number('Say how many copies'),
  });
  const form = useForm({ schema });

  return (
    <Form form={form} aria-label="Print" onSubmit={() => {}}>
      <FormNumberinput name="copies" label="Copies" min={1} />
      <FormSubmit>Print</FormSubmit>
    </Form>
  );
}
```

### An Optional Number

An optional number can start empty, but the user can't empty it again: a `Numberinput` that's
cleared and left shows its last number again, and the form keeps that number
([#2926](https://github.com/allxsmith/bestax/issues/2926)). Until that changes, give people another
way back, such as a button that sets the field to `null`.

```tsx live
import { z } from 'zod';

function Budget() {
  const schema = z.object({ budget: z.number().nullable() });
  const form = useForm({ schema, defaultValues: { budget: null } });

  return (
    <Form form={form} aria-label="Budget" onSubmit={() => {}}>
      <FormNumberinput
        name="budget"
        label="Budget"
        message="Leave it empty for no limit"
        min={0}
        step={50}
      />
      <Buttons>
        <FormSubmit>Save</FormSubmit>
        <Button onClick={() => form.setValue('budget', null)}>No limit</Button>
      </Buttons>
    </Form>
  );
}
```

Use `null` for that rather than `undefined`: React Hook Form shows a field set to `undefined` as
its default value.

### Stepper

Every `Numberinput` prop passes through: `variant`, `controlsPosition`, `step`, `size` and the
rest. While the field has an error its input turns red in either variant, in place of an
`inputColor` of yours.

```tsx live
import { z } from 'zod';

function Dose() {
  const schema = z.object({
    drops: z.number().max(10, 'No more than ten drops'),
  });
  const form = useForm({ schema, defaultValues: { drops: 12 } });

  return (
    <Form form={form} aria-label="Dose" onSubmit={() => {}}>
      <FormNumberinput name="drops" label="Drops" variant="stepper" />
      <FormSubmit>Save</FormSubmit>
    </Form>
  );
}
```

### Typing the Name

With `control={form.control}`, `name` is held to the form's number fields, an optional or nullable one
included, as [`FormInput`](./forminput.md#typing-the-name)'s is to its string fields.

---

## Accessibility

- **The error is the input's description.** `Numberinput` ties its `message` to its `<input>` with
  `aria-describedby`, so a screen reader reads the error after the label when the input takes
  focus.
- **`aria-invalid` is set on that input while the field has an error.**
- **A failed submit moves focus to the input** when it's the first field with an error.
- **Inside a `Field` of yours, plusminus controls show no message.** They join that `Field`'s row,
  as a `Numberinput` does there, so the error marks the input but its text shows nowhere. Give
  `FormNumberinput` its own `label` instead of wrapping it, or use `variant="stepper"`, which keeps
  its message.
- Everything on the [`Numberinput` page](../form/numberinput.md#accessibility) applies.

---

## Related Components

- [`Numberinput`](../form/numberinput.md): The control it binds, with every prop it takes.
- [`Form`](./form.md): The form a field binds to.
- [`useForm`](./useform.md): Holds the values and validates them.
- [`FormSlider`](./formslider.md): A number picked by eye, on a track.
- [`FormInput`](./forminput.md): A text input, whose `type="number"` holds a string.
- [`FormField`](./formfield.md): Binds a control that has no bound component.

---

## Additional Resources

- [Storybook: FormNumberinput Stories](https://bestax.io/storybook/?path=/story/forms-formnumberinput--default)
- [React Hook Form: `useController`](https://react-hook-form.com/docs/usecontroller)

---

## Props

<!-- bestax:generated props -->
<!-- /bestax:generated props -->
