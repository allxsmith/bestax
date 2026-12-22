---
title: FormTreeSelect
sidebar_label: FormTreeSelect
sidebar_position: 27
description: "The `FormTreeSelect` component is a `TreeSelect` bound to a field of a form: the form holds the picked item's value, or an array of the checked ones, and the field's error shows as its own `color` and `message`."
keywords:
  - tree select
  - hierarchy
  - nested options
  - validation
  - React Hook Form
  - zod
---

# FormTreeSelect

## Overview

<!-- bestax:generated overview -->
<!-- /bestax:generated overview -->

It comes from `@allxsmith/bestax-forms`, and it's a [`TreeSelect`](../form/treeselect.md) with
the wiring done. It takes every prop `TreeSelect` takes except `value` and `defaultValue`, which
the form holds now, and `name` says which field of the form it is.

---

## Import

<!-- bestax:generated import -->
<!-- /bestax:generated import -->

[`Form`](./form.md#import) has the install command.

---

## Usage

### Basic Usage

The field holds the picked item's `value`, or `null` with nothing picked. A user can only go back to
nothing with `clearable`.

```tsx live
import { z } from 'zod';

function Move() {
  const schema = z.object({
    folder: z
      .string()
      .nullable()
      .refine(folder => folder !== null, 'Pick a folder'),
  });
  const form = useForm({ schema, defaultValues: { folder: null } });
  const [moved, setMoved] = useState('');

  return (
    <Form
      form={form}
      aria-label="Move"
      onSubmit={values => setMoved(values.folder)}
    >
      <FormTreeSelect
        name="folder"
        label="Save to"
        placeholder="Pick a folder"
        clearable
        data={[
          {
            value: 'docs',
            label: 'Documents',
            children: [
              { value: 'invoices', label: 'Invoices' },
              { value: 'taxes', label: 'Taxes' },
            ],
          },
          { value: 'photos', label: 'Photos' },
        ]}
      />
      <FormSubmit>Move</FormSubmit>
      <Paragraph mt="3" role="status">
        {moved && `Moved to ${moved}.`}
      </Paragraph>
    </Form>
  );
}
```

### Checkboxes

In the checkbox modes the field holds an array, shaped by `checkedStrategy` as on
[`TreeSelect`](../form/treeselect.md). Write `selectionMode` as a literal, since TypeScript reads
the field's type from it.

```tsx live
import { z } from 'zod';

function Backup() {
  const schema = z.object({
    folders: z.array(z.string()).min(1, 'Pick at least one folder'),
  });
  const form = useForm({ schema, defaultValues: { folders: [] } });

  return (
    <Form form={form} aria-label="Backup" onSubmit={() => {}}>
      <FormTreeSelect
        name="folders"
        label="Back up"
        selectionMode="checkbox"
        checkedStrategy="parent"
        data={[
          {
            value: 'docs',
            label: 'Documents',
            children: [
              { value: 'invoices', label: 'Invoices' },
              { value: 'taxes', label: 'Taxes' },
            ],
          },
          { value: 'photos', label: 'Photos' },
        ]}
      />
      <FormSubmit>Save</FormSubmit>
    </Form>
  );
}
```

### Typing the Name

With `control={form.control}`, `name` is held to the form's string fields, nullable ones included, and in the
checkbox modes to its string array fields, as
[`FormInput`](./forminput.md#typing-the-name)'s is.

---

## Accessibility

- **The error is the field's description,** tied to it with `aria-describedby`, so a screen reader
  reads it after the label.
- **`aria-invalid` is set on the field while there is an error,** and its border turns red.
- **A failed submit moves focus to the field** when it's the first one with an error. The panel stays
  closed.
- Everything on the [`TreeSelect` page](../form/treeselect.md#accessibility) applies.

---

## Related Components

- [`TreeSelect`](../form/treeselect.md): The control it binds, with every prop it takes.
- [`FormCascader`](./formcascader.md): The same data, a column per level.
- [`FormCombobox`](./formcombobox.md): A flat list you can type in.
- [`Form`](./form.md): The form a field binds to.
- [`useForm`](./useform.md): Holds the values and validates them.
- [`FormField`](./formfield.md): Binds a control that has no bound component.

---

## Additional Resources

- [Storybook: FormTreeSelect Stories](https://bestax.io/storybook/?path=/story/forms-formtreeselect--default)
- [React Hook Form: `useController`](https://react-hook-form.com/docs/usecontroller)

---

## Props

<!-- bestax:generated props -->
<!-- /bestax:generated props -->
