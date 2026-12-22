---
title: FormCheckboxCard
sidebar_label: FormCheckboxCard
sidebar_position: 22
description: "The `FormCheckboxCard` component is a `CheckboxCard` bound to a field of a form: the form holds `true` while the card is checked and `false` while it isn't, and the field's error shows under the card and is announced with it."
keywords:
  - checkbox card
  - selectable card
  - boolean
  - validation
  - React Hook Form
  - zod
---

# FormCheckboxCard

## Overview

<!-- bestax:generated overview -->
<!-- /bestax:generated overview -->

It comes from `@allxsmith/bestax-forms`, and it's a [`CheckboxCard`](../form/checkboxcard.md) with
the wiring done. It takes every prop `CheckboxCard` takes except `checked` and `defaultChecked`,
which the form holds now, plus a `message`, and `name` says which field of the form it is.

---

## Import

<!-- bestax:generated import -->
<!-- /bestax:generated import -->

[`Form`](./form.md#import) has the install command.

---

## Usage

### Basic Usage

The field holds `true` while the card is checked.

It has no `label` or `Field` of its own, as `CheckboxCard` doesn't, so put it in a `Field` for the
spacing a form's fields have.

```tsx live
import { z } from 'zod';

function Plan() {
  const schema = z.object({
    backups: z.boolean().refine(on => on, 'This plan needs backups'),
  });
  const form = useForm({ schema, defaultValues: { backups: false } });
  const [done, setDone] = useState(false);

  return (
    <Form form={form} aria-label="Plan" onSubmit={() => setDone(true)}>
      <Field>
        <FormCheckboxCard
          name="backups"
          title="Daily backups"
          description="Kept for 30 days."
        />
      </Field>
      <FormSubmit>Order</FormSubmit>
      <Paragraph mt="3" role="status">
        {done && 'Ordered.'}
      </Paragraph>
    </Form>
  );
}
```

### Several Cards

Cards that fill one array go in [`FormCheckboxes`](./formcheckboxes.md) as plain
[`CheckboxCard`](../form/checkboxcard.md)s: the group is what's bound.

### Typing the Name

With `control={form.control}`, `name` is held to the form's boolean fields, as
[`FormInput`](./forminput.md#typing-the-name)'s is. `value` is `CheckboxCard`'s own,
what a native post sends for a checked card, and the form never reads it.

---

## Accessibility

- **The error is read after the card's own description,** not in place of it. Both are tied to the
  `<input>` with `aria-describedby`. An `aria-describedby` of yours takes the description's place,
  as it does on `CheckboxCard`, and the error still comes after it.
- **`aria-invalid` is set on the `<input>` while the field has an error,** and the card turns red.
- **A failed submit moves focus to the card** when it's the first field with an error.
- Everything on the [`CheckboxCard` page](../form/checkboxcard.md#accessibility) applies.

---

## Related Components

- [`CheckboxCard`](../form/checkboxcard.md): The control it binds, with every prop it takes.
- [`FormCheckboxes`](./formcheckboxes.md): Several cards that fill one array.
- [`FormCheckbox`](./formcheckbox.md): The same field, drawn as a checkbox.
- [`Form`](./form.md): The form a field binds to.
- [`useForm`](./useform.md): Holds the values and validates them.
- [`FormField`](./formfield.md): Binds a control that has no bound component.

---

## Additional Resources

- [Storybook: FormCheckboxCard Stories](https://bestax.io/storybook/?path=/story/forms-formcheckboxcard--default)
- [React Hook Form: `useController`](https://react-hook-form.com/docs/usecontroller)

---

## Props

<!-- bestax:generated props -->
<!-- /bestax:generated props -->
