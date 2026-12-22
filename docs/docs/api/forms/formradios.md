---
title: FormRadios
sidebar_label: FormRadios
sidebar_position: 24
description: "The `FormRadios` component is a `Radios` group bound to a field of a form: the form holds the picked radio's value, and the field's error shows as the group's `message`."
keywords:
  - radio group
  - radio card
  - single choice
  - validation
  - React Hook Form
  - zod
---

# FormRadios

## Overview

<!-- bestax:generated overview -->
<!-- /bestax:generated overview -->

It comes from `@allxsmith/bestax-forms`, and it's a [`Radios`](../form/radios.md) group with the
wiring done. It takes every prop `Radios` takes except `value` and `defaultValue`, which the form
holds now, and `name` says which field of the form it is.

---

## Import

<!-- bestax:generated import -->
<!-- /bestax:generated import -->

[`Form`](./form.md#import) has the install command.

---

## Usage

### Basic Usage

The field holds the picked radio's value. Give each radio a `value`, and no `name`. Start it from
`''` for a group with nothing picked.

```tsx live
import { z } from 'zod';

function Shipping() {
  const schema = z.object({
    speed: z.enum(['standard', 'express'], 'Pick a shipping speed'),
  });
  const form = useForm({ schema, defaultValues: { speed: '' } });
  const [picked, setPicked] = useState('');

  return (
    <Form
      form={form}
      aria-label="Shipping"
      onSubmit={values => setPicked(values.speed)}
    >
      <FormRadios name="speed" label="Shipping">
        <Radio value="standard">Standard</Radio>
        <Radio value="express">Express</Radio>
      </FormRadios>
      <FormSubmit>Continue</FormSubmit>
      <Paragraph mt="3" role="status">
        {picked && `Shipping it ${picked}.`}
      </Paragraph>
    </Form>
  );
}
```

### Cards

There's no bound `RadioCard`, since one card is one option of a field and not a field. Put
[`RadioCard`](../form/radiocard.md)s in the group.

```tsx live
import { z } from 'zod';

function Plans() {
  const schema = z.object({
    plan: z.enum(['free', 'team'], 'Pick a plan'),
  });
  const form = useForm({ schema, defaultValues: { plan: 'free' } });

  return (
    <Form form={form} aria-label="Plans" onSubmit={() => {}}>
      <FormRadios name="plan" label="Plan">
        <RadioCard value="free" title="Free" description="One project." />
        <RadioCard value="team" title="Team" description="Shared projects." />
      </FormRadios>
      <FormSubmit>Continue</FormSubmit>
    </Form>
  );
}
```

### Typing the Name

With `control={form.control}`, `name` is held to the form's string fields, as
[`FormInput`](./forminput.md#typing-the-name)'s is.

---

## Accessibility

- **The error is the group's description,** tied to it with `aria-describedby`, and the group has
  `aria-invalid` while there is one. A screen reader reads both as focus comes into the group.
- **A failed submit moves focus into the group** when it's the first field with an error: to the
  picked radio, or to the first one when none is picked.
- **An error shows in the message, not on the radios:** `Radios` has no `color`.
- **The field counts as touched once focus leaves the whole group,** not as the arrow keys move
  through it.
- Everything on the [`Radios` page](../form/radios.md#accessibility) applies.

---

## Related Components

- [`Radios`](../form/radios.md): The control it binds, with every prop it takes.
- [`RadioCard`](../form/radiocard.md): A radio drawn as a card, for the group.
- [`FormSelect`](./formselect.md): One value from a longer list.
- [`Form`](./form.md): The form a field binds to.
- [`useForm`](./useform.md): Holds the values and validates them.
- [`FormField`](./formfield.md): Binds a control that has no bound component.

---

## Additional Resources

- [Storybook: FormRadios Stories](https://bestax.io/storybook/?path=/story/forms-formradios--default)
- [React Hook Form: `useController`](https://react-hook-form.com/docs/usecontroller)

---

## Props

<!-- bestax:generated props -->
<!-- /bestax:generated props -->
