---
title: FormSelect
sidebar_label: FormSelect
sidebar_position: 25
description: "The `FormSelect` component is a `Select` bound to a field of a form: the form holds the picked option's value, or an array of them with `multiple`, and the field's error shows as the select's own `color` and `message`."
keywords:
  - select
  - dropdown
  - multiple select
  - validation
  - React Hook Form
  - zod
---

# FormSelect

## Overview

<!-- bestax:generated overview -->
<!-- /bestax:generated overview -->

It comes from `@allxsmith/bestax-forms`, and it's a [`Select`](../form/select.md) with the
wiring done. It takes every prop `Select` takes except `value` and `defaultValue`, which the form
holds now, and `name` says which field of the form it is.

---

## Import

<!-- bestax:generated import -->
<!-- /bestax:generated import -->

[`Form`](./form.md#import) has the install command.

---

## Usage

### Basic Usage

The field holds the picked option's value. Start it from `''` and give the select an empty option:
without one, a browser shows the first option while the form still holds nothing.

```tsx live
import { z } from 'zod';

function Plan() {
  const schema = z.object({
    plan: z.enum(['free', 'team', 'studio'], 'Pick a plan'),
  });
  const form = useForm({ schema, defaultValues: { plan: '' } });
  const [picked, setPicked] = useState('');

  return (
    <Form
      form={form}
      aria-label="Plan"
      onSubmit={values => setPicked(values.plan)}
    >
      <FormSelect name="plan" label="Plan" message="You can change it later">
        <option value="">Pick a plan</option>
        <option value="free">Free</option>
        <option value="team">Team</option>
        <option value="studio">Studio</option>
      </FormSelect>
      <FormSubmit>Continue</FormSubmit>
      <Paragraph mt="3" role="status">
        {picked && `You picked ${picked}.`}
      </Paragraph>
    </Form>
  );
}
```

### Several Values

With `multiple`, the field holds an array of every selected option's value, and it's empty with
nothing selected. Write `multiple` as a literal, since TypeScript reads the field's type from it.

```tsx live
import { z } from 'zod';

function Days() {
  const schema = z.object({
    days: z.array(z.string()).min(1, 'Pick a day'),
  });
  const form = useForm({ schema, defaultValues: { days: [] } });

  return (
    <Form form={form} aria-label="Days" onSubmit={() => {}}>
      <FormSelect name="days" label="Open on" multiple multipleSize={3}>
        <option value="fri">Friday</option>
        <option value="sat">Saturday</option>
        <option value="sun">Sunday</option>
      </FormSelect>
      <FormSubmit>Save</FormSubmit>
    </Form>
  );
}
```

### Numbers

An option's value is a string, so the field is one too. `z.coerce.number()` in the schema hands
`onSubmit` a number.

```tsx live
import { z } from 'zod';

function Seats() {
  const schema = z.object({ seats: z.coerce.number() });
  const form = useForm({ schema, defaultValues: { seats: '2' } });
  const [cost, setCost] = useState(0);

  return (
    <Form
      form={form}
      aria-label="Seats"
      onSubmit={values => setCost(values.seats * 15)}
    >
      <FormSelect name="seats" label="Seats">
        <option value="1">1</option>
        <option value="2">2</option>
        <option value="5">5</option>
      </FormSelect>
      <FormSubmit>Price it</FormSubmit>
      <Paragraph mt="3" role="status">
        {cost > 0 && `That's $${cost} a month.`}
      </Paragraph>
    </Form>
  );
}
```

### Typing the Name

With `control={form.control}`, `name` is held to the form's string fields, and with `multiple` to its
string array fields, as
[`FormInput`](./forminput.md#typing-the-name)'s is.

---

## Accessibility

- **The error is the select's description.** `Select` ties its `message` to the `<select>` with
  `aria-describedby`, so a screen reader reads the error after the label.
- **`aria-invalid` is set on the `<select>` while the field has an error,** and its border turns red.
- **A failed submit moves focus to the select** when it's the first field with an error.
- Everything on the [`Select` page](../form/select.md#accessibility) applies.

---

## Related Components

- [`Select`](../form/select.md): The control it binds, with every prop it takes.
- [`FormCombobox`](./formcombobox.md): A list you can type in to narrow.
- [`FormRadios`](./formradios.md): One value from a few, all on screen.
- [`Form`](./form.md): The form a field binds to.
- [`useForm`](./useform.md): Holds the values and validates them.
- [`FormField`](./formfield.md): Binds a control that has no bound component.

---

## Additional Resources

- [Storybook: FormSelect Stories](https://bestax.io/storybook/?path=/story/forms-formselect--default)
- [React Hook Form: `useController`](https://react-hook-form.com/docs/usecontroller)

---

## Props

<!-- bestax:generated props -->
<!-- /bestax:generated props -->
