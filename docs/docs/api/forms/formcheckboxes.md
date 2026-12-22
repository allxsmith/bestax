---
title: FormCheckboxes
sidebar_label: FormCheckboxes
sidebar_position: 21
description: "The `FormCheckboxes` component is a `Checkboxes` group bound to a field of a form: the form holds an array of the checked boxes' values, and the field's error shows as the group's `message`."
keywords:
  - checkbox group
  - multiple choice
  - array
  - validation
  - React Hook Form
  - zod
---

# FormCheckboxes

## Overview

<!-- bestax:generated overview -->
<!-- /bestax:generated overview -->

It comes from `@allxsmith/bestax-forms`, and it's a [`Checkboxes`](../form/checkboxes.md) group
with the wiring done. It takes every prop `Checkboxes` takes except `value` and `defaultValue`,
which the form holds now, and `name` says which field of the form it is.

---

## Import

<!-- bestax:generated import -->
<!-- /bestax:generated import -->

[`Form`](./form.md#import) has the install command.

---

## Usage

### Basic Usage

The field holds an array of the checked boxes' values, in the order they were checked. Give each
box a `value`, and no `name`. Submit this one with nothing checked.

```tsx live
import { z } from 'zod';

function Topics() {
  const schema = z.object({
    topics: z.array(z.string()).min(1, 'Pick at least one topic'),
  });
  const form = useForm({ schema, defaultValues: { topics: [] } });
  const [saved, setSaved] = useState('');

  return (
    <Form
      form={form}
      aria-label="Topics"
      onSubmit={values => setSaved(values.topics.join(', '))}
    >
      <FormCheckboxes
        name="topics"
        label="Topics"
        message="You can change these"
      >
        <Checkbox value="releases">Releases</Checkbox>
        <Checkbox value="guides">Guides</Checkbox>
        <Checkbox value="events">Events</Checkbox>
      </FormCheckboxes>
      <FormSubmit>Save</FormSubmit>
      <Paragraph mt="3" role="status">
        {saved && `Following ${saved}.`}
      </Paragraph>
    </Form>
  );
}
```

### Cards

[`CheckboxCard`](../form/checkboxcard.md)s go in it the same way.

```tsx live
import { z } from 'zod';

function Extras() {
  const schema = z.object({
    extras: z.array(z.string()).max(1, 'This plan includes one add-on'),
  });
  const form = useForm({ schema, defaultValues: { extras: ['backups'] } });

  return (
    <Form form={form} aria-label="Extras" onSubmit={() => {}}>
      <FormCheckboxes name="extras" label="Add-ons">
        <CheckboxCard
          value="backups"
          title="Daily backups"
          description="Kept for 30 days."
        />
        <CheckboxCard
          value="domain"
          title="Custom domain"
          description="Bring your own."
        />
      </FormCheckboxes>
      <FormSubmit>Order</FormSubmit>
    </Form>
  );
}
```

### Typing the Name

With `control={form.control}`, `name` is held to the form's string array fields, as
[`FormInput`](./forminput.md#typing-the-name)'s is.

---

## Accessibility

- **The error is the group's description,** tied to it with `aria-describedby`, and the group has
  `aria-invalid` while there is one. A screen reader reads both as focus comes into the group.
- **A failed submit moves focus to the first box that can take it** when the group is the first
  field with an error.
- **An error shows in the message, not on the boxes:** `Checkboxes` has no `color`.
- **The field counts as touched once focus leaves the whole group,** not as it moves between boxes.
- Everything on the [`Checkboxes` page](../form/checkboxes.md#accessibility) applies.

---

## Related Components

- [`Checkboxes`](../form/checkboxes.md): The control it binds, with every prop it takes.
- [`FormCheckbox`](./formcheckbox.md): One box that holds a boolean.
- [`FormRadios`](./formradios.md): A group that holds one value.
- [`Form`](./form.md): The form a field binds to.
- [`useForm`](./useform.md): Holds the values and validates them.
- [`FormField`](./formfield.md): Binds a control that has no bound component.

---

## Additional Resources

- [Storybook: FormCheckboxes Stories](https://bestax.io/storybook/?path=/story/forms-formcheckboxes--default)
- [React Hook Form: `useController`](https://react-hook-form.com/docs/usecontroller)

---

## Props

<!-- bestax:generated props -->
<!-- /bestax:generated props -->
