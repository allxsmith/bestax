---
title: FormRate
sidebar_label: FormRate
sidebar_position: 42
description: "The `FormRate` component is a `Rate` bound to a field of a form: the form holds the rating as a number, and the field's error shows as its own `color` and `message`."
keywords:
  - rating
  - stars
  - review
  - validation
  - React Hook Form
---

# FormRate

## Overview

<!-- bestax:generated overview -->
<!-- /bestax:generated overview -->

It comes from `@allxsmith/bestax-forms`, and it's a [`Rate`](../form/rate.md) with the wiring
done. It takes every prop `Rate` takes except `value` and `defaultValue`, which the form holds now,
and `name` says which field of the form it is.

---

## Import

<!-- bestax:generated import -->
<!-- /bestax:generated import -->

[`Form`](./form.md#import) has the install command.

---

## Usage

### Basic Usage

The form holds the rating as a number, and no stars is `0`. Submit this one without picking a star.

```tsx live
import { z } from 'zod';

function Review() {
  const schema = z.object({
    stars: z.number().min(1, 'Pick a rating'),
  });
  const form = useForm({ schema, defaultValues: { stars: 0 } });
  const [sent, setSent] = useState(0);

  return (
    <Form
      form={form}
      aria-label="Review"
      onSubmit={values => setSent(values.stars)}
    >
      <FormRate name="stars" label="Rating" />
      <FormSubmit>Send</FormSubmit>
      <Paragraph mt="3" role="status">
        {sent > 0 && `Rated ${sent} out of 5.`}
      </Paragraph>
    </Form>
  );
}
```

### A Rating That Has to Be Given

`0` is a number like any other to a validator, so "required" is a minimum of 1, as above. In a form
with no schema that's `rules={{ min: 1 }}`. `required` alone lets `0` through.

```tsx live
function Quick() {
  const form = useForm({ defaultValues: { stars: 0 } });

  return (
    <Form form={form} aria-label="Quick review" onSubmit={() => {}}>
      <FormRate
        name="stars"
        label="Rating"
        rules={{ min: { value: 1, message: 'Pick a rating' } }}
      />
      <FormSubmit>Send</FormSubmit>
    </Form>
  );
}
```

### An Optional Rating

Picking the current star again takes the rating back to `0`, and a field with no value shows no
stars too. If `0` isn't something your server should see, turn it into "no rating" in the schema.

```tsx live
import { z } from 'zod';

function Feedback() {
  const schema = z.object({
    stars: z.number().transform(stars => stars || null),
  });
  const form = useForm({ schema, defaultValues: { stars: 3 } });
  const [sent, setSent] = useState('');

  return (
    <Form
      form={form}
      aria-label="Feedback"
      onSubmit={values => setSent(JSON.stringify(values))}
    >
      <FormRate
        name="stars"
        label="Rating"
        message="Pick the same star again to take it back"
      />
      <FormSubmit>Send</FormSubmit>
      <Paragraph mt="3" role="status">
        {sent && `Sent ${sent}`}
      </Paragraph>
    </Form>
  );
}
```

### Half Stars

Every `Rate` prop passes through: `precision`, `max`, `iconName`, `texts` and the rest.

```tsx live
function Service() {
  const form = useForm({ defaultValues: { service: 3.5 } });

  return (
    <Form form={form} aria-label="Service" onSubmit={() => {}}>
      <FormRate name="service" label="Service" precision={0.5} showScore />
      <FormSubmit>Send</FormSubmit>
    </Form>
  );
}
```

### Typing the Name

With `control={form.control}`, `name` is held to the form's number fields, an optional or nullable one
included, as [`FormInput`](./forminput.md#typing-the-name)'s is to its string fields.

---

## Accessibility

- **The error is the group's description.** `Rate` ties its `message` to its `radiogroup` with
  `aria-describedby`, so a screen reader reads the error after the label when the stars take
  focus.
- **`aria-invalid` is set on that group while the field has an error,** and the stars turn red.
- **A failed submit moves focus to the group** when it's the first field with an error, and the
  arrow keys set the rating from there.
- Everything on the [`Rate` page](../form/rate.md#accessibility) applies.

---

## Related Components

- [`Rate`](../form/rate.md): The control it binds, with every prop it takes.
- [`Form`](./form.md): The form a field binds to.
- [`useForm`](./useform.md): Holds the values and validates them.
- [`FormSlider`](./formslider.md): A number on a track.
- [`FormNumberinput`](./formnumberinput.md): A number to type or step.
- [`FormField`](./formfield.md): Binds a control that has no bound component.

---

## Additional Resources

- [Storybook: FormRate Stories](https://bestax.io/storybook/?path=/story/forms-formrate--default)
- [React Hook Form: `useController`](https://react-hook-form.com/docs/usecontroller)

---

## Props

<!-- bestax:generated props -->
<!-- /bestax:generated props -->
