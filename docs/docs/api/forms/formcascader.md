---
title: FormCascader
sidebar_label: FormCascader
sidebar_position: 28
description: "The `FormCascader` component is a `Cascader` bound to a field of a form: the form holds the picked item's value, and the field's error shows as its own `color` and `message`."
keywords:
  - cascader
  - nested options
  - location picker
  - validation
  - React Hook Form
  - zod
---

# FormCascader

## Overview

<!-- bestax:generated overview -->
<!-- /bestax:generated overview -->

It comes from `@allxsmith/bestax-forms`, and it's a [`Cascader`](../form/cascader.md) with the
wiring done. It takes every prop `Cascader` takes except `value` and `defaultValue`, which the form
holds now, and `name` says which field of the form it is.

---

## Import

<!-- bestax:generated import -->
<!-- /bestax:generated import -->

[`Form`](./form.md#import) has the install command.

---

## Usage

### Basic Usage

The field holds the picked item's own `value`, not the path to it, or `null` with nothing picked. A
user can only go back to nothing with `clearable`.

```tsx live
import { z } from 'zod';

function Office() {
  const schema = z.object({
    city: z
      .string()
      .nullable()
      .refine(city => city !== null, 'Pick a city'),
  });
  const form = useForm({ schema, defaultValues: { city: null } });
  const [saved, setSaved] = useState('');

  return (
    <Form
      form={form}
      aria-label="Office"
      onSubmit={values => setSaved(values.city)}
    >
      <FormCascader
        name="city"
        label="City"
        placeholder="Pick a city"
        clearable
        data={[
          {
            value: 'germany',
            label: 'Germany',
            children: [
              { value: 'berlin', label: 'Berlin' },
              { value: 'hamburg', label: 'Hamburg' },
            ],
          },
          {
            value: 'japan',
            label: 'Japan',
            children: [{ value: 'kyoto', label: 'Kyoto' }],
          },
        ]}
      />
      <FormSubmit>Save</FormSubmit>
      <Paragraph mt="3" role="status">
        {saved && `Saved ${saved}.`}
      </Paragraph>
    </Form>
  );
}
```

### An Optional Field

Leave the `refine` out and the field can be submitted empty, as `null`.

```tsx live
import { z } from 'zod';

function Trip() {
  const schema = z.object({ stop: z.string().nullable() });
  const form = useForm({ schema, defaultValues: { stop: 'kyoto' } });

  return (
    <Form form={form} aria-label="Trip" onSubmit={() => {}}>
      <FormCascader
        name="stop"
        label="Stop on the way"
        message="Clear it to fly direct"
        clearable
        data={[
          {
            value: 'germany',
            label: 'Germany',
            children: [
              { value: 'berlin', label: 'Berlin' },
              { value: 'hamburg', label: 'Hamburg' },
            ],
          },
          {
            value: 'japan',
            label: 'Japan',
            children: [{ value: 'kyoto', label: 'Kyoto' }],
          },
        ]}
      />
      <FormSubmit>Save</FormSubmit>
    </Form>
  );
}
```

### Typing the Name

With `control={form.control}`, `name` is held to the form's string fields, nullable ones included, as
[`FormInput`](./forminput.md#typing-the-name)'s is.

---

## Accessibility

- **The error is the field's description,** tied to it with `aria-describedby`, so a screen reader
  reads it after the label.
- **`aria-invalid` is set on the field while there is an error,** and its border turns red.
- **A failed submit moves focus to the field** when it's the first one with an error. The panel stays
  closed.
- Everything on the [`Cascader` page](../form/cascader.md#accessibility) applies.

---

## Related Components

- [`Cascader`](../form/cascader.md): The control it binds, with every prop it takes.
- [`FormTreeSelect`](./formtreeselect.md): The same data, as a tree, with several picks.
- [`FormSelect`](./formselect.md): A native select.
- [`Form`](./form.md): The form a field binds to.
- [`useForm`](./useform.md): Holds the values and validates them.
- [`FormField`](./formfield.md): Binds a control that has no bound component.

---

## Additional Resources

- [Storybook: FormCascader Stories](https://bestax.io/storybook/?path=/story/forms-formcascader--default)
- [React Hook Form: `useController`](https://react-hook-form.com/docs/usecontroller)

---

## Props

<!-- bestax:generated props -->
<!-- /bestax:generated props -->
