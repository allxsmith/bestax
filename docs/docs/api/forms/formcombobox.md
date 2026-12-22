---
title: FormCombobox
sidebar_label: FormCombobox
sidebar_position: 26
description: "The `FormCombobox` component is a `Combobox` given `data` and bound to a field of a form: the form holds the picked item's value, or an array of them with `multiple`, and the field's error shows as its `message`."
keywords:
  - combobox
  - searchable select
  - multi-select
  - tags
  - validation
  - React Hook Form
  - zod
---

# FormCombobox

## Overview

<!-- bestax:generated overview -->
<!-- /bestax:generated overview -->

It comes from `@allxsmith/bestax-forms`, and it's a [`Combobox`](../form/combobox.md) given
`data`, with the wiring done. It takes every prop `Combobox` takes with `data` except `value` and
`defaultValue`, which the form holds now, and `name` says which field of the form it is.

---

## Import

<!-- bestax:generated import -->
<!-- /bestax:generated import -->

[`Form`](./form.md#import) has the install command.

---

## Usage

### Basic Usage

The field holds the picked item's `value`, or `null` with nothing picked. Emptying the text and
leaving the field clears it. Text that was typed and not picked never reaches the form.

```tsx live
import { z } from 'zod';

function Address() {
  const schema = z.object({
    country: z
      .string()
      .nullable()
      .refine(country => country !== null, 'Pick a country'),
  });
  const form = useForm({ schema, defaultValues: { country: null } });
  const [saved, setSaved] = useState('');

  return (
    <Form
      form={form}
      aria-label="Address"
      onSubmit={values => setSaved(values.country)}
    >
      <FormCombobox
        name="country"
        label="Country"
        data={[
          { value: 'ca', label: 'Canada' },
          { value: 'fr', label: 'France' },
          { value: 'jp', label: 'Japan' },
        ]}
        placeholder="Type to search"
        empty="No countries match"
      />
      <FormSubmit>Save</FormSubmit>
      <Paragraph mt="3" role="status">
        {saved && `Saved ${saved}.`}
      </Paragraph>
    </Form>
  );
}
```

### Several Values

With `multiple`, the field holds an array, and the picks show as tags. Write `multiple` as a
literal, since TypeScript reads the field's type from it.

```tsx live
import { z } from 'zod';

function Reviewers() {
  const schema = z.object({
    reviewers: z.array(z.string()).min(2, 'Pick two reviewers'),
  });
  const form = useForm({ schema, defaultValues: { reviewers: ['Ada'] } });

  return (
    <Form form={form} aria-label="Reviewers" onSubmit={() => {}}>
      <FormCombobox
        name="reviewers"
        label="Reviewers"
        data={['Ada', 'Grace', 'Linus', 'Margaret']}
        multiple
      />
      <FormSubmit>Request review</FormSubmit>
    </Form>
  );
}
```

### A Combobox From Parts

A `Combobox` built from `Combobox.Input` and `Combobox.Menu` keeps no value of its own, so there's
nothing here to bind. Hold the text in your own state, set the field from `onSelect`, and bind it
with [`FormField`](./formfield.md).

### Typing the Name

With `control={form.control}`, `name` is held to the form's string fields, nullable ones included, and with
`multiple` to its string array fields, as
[`FormInput`](./forminput.md#typing-the-name)'s is.

---

## Accessibility

- **The error is the text field's description,** tied to it with `aria-describedby`, and the text
  field has `aria-invalid` while there is one. With `multiple`, the picked tags are in the
  description too.
- **A failed submit moves focus to the text field** when it's the first field with an error.
- **An error shows in the message, not on the text field:** `Combobox` has no `color`.
- Everything on the [`Combobox` page](../form/combobox.md#accessibility) applies.

---

## Related Components

- [`Combobox`](../form/combobox.md): The control it binds, with every prop it takes.
- [`FormAutocomplete`](./formautocomplete.md): Free text with suggestions.
- [`FormSelect`](./formselect.md): A native select.
- [`Form`](./form.md): The form a field binds to.
- [`useForm`](./useform.md): Holds the values and validates them.
- [`FormField`](./formfield.md): Binds a control that has no bound component.

---

## Additional Resources

- [Storybook: FormCombobox Stories](https://bestax.io/storybook/?path=/story/forms-formcombobox--default)
- [React Hook Form: `useController`](https://react-hook-form.com/docs/usecontroller)

---

## Props

<!-- bestax:generated props -->
<!-- /bestax:generated props -->
