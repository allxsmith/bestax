---
title: FormSwitch
sidebar_label: FormSwitch
sidebar_position: 23
description: "The `FormSwitch` component is a `Switch` bound to a field of a form: the form holds `true` while it's on and `false` while it's off, and the field's error shows under the switch and is announced with it."
keywords:
  - switch
  - toggle
  - boolean
  - validation
  - React Hook Form
  - zod
---

# FormSwitch

## Overview

<!-- bestax:generated overview -->
<!-- /bestax:generated overview -->

It comes from `@allxsmith/bestax-forms`, and it's a [`Switch`](../form/switch.md) with the
wiring done. It takes every prop `Switch` takes except `checked` and `defaultChecked`, which the
form holds now, plus a `message`, and `name` says which field of the form it is.

---

## Import

<!-- bestax:generated import -->
<!-- /bestax:generated import -->

[`Form`](./form.md#import) has the install command.

---

## Usage

### Basic Usage

The field holds `true` while the switch is on and `false` while it's off.

It has no `label` or `Field` of its own, as `Switch` doesn't, so put it in a `Field` for the
spacing a form's fields have.

```tsx live
import { z } from 'zod';

function Alerts() {
  const schema = z.object({ signIns: z.boolean(), offers: z.boolean() });
  const form = useForm({
    schema,
    defaultValues: { signIns: true, offers: false },
  });
  const [saved, setSaved] = useState('');

  return (
    <Form
      form={form}
      aria-label="Alerts"
      onSubmit={values => setSaved(values.signIns ? 'on' : 'off')}
    >
      <Field>
        <FormSwitch name="signIns" message="From a device we don't know">
          Email me about sign-ins
        </FormSwitch>
      </Field>
      <Field>
        <FormSwitch name="offers">Email me offers</FormSwitch>
      </Field>
      <FormSubmit>Save</FormSubmit>
      <Paragraph mt="3" role="status">
        {saved && `Sign-in alerts are ${saved}.`}
      </Paragraph>
    </Form>
  );
}
```

### The Error

A rule that needs the switch on, or on only with something else, goes in the schema. The error shows
under the switch, in place of its `message`.

```tsx live
import { z } from 'zod';

function Backups() {
  const schema = z.object({
    backups: z.boolean().refine(on => on, 'This plan needs backups on'),
  });
  const form = useForm({ schema, defaultValues: { backups: false } });

  return (
    <Form form={form} aria-label="Backups" onSubmit={() => {}}>
      <Field>
        <FormSwitch name="backups" message="Kept for 30 days" isRounded>
          Daily backups
        </FormSwitch>
      </Field>
      <FormSubmit>Save</FormSubmit>
    </Form>
  );
}
```

### Typing the Name

With `control={form.control}`, `name` is held to the form's boolean fields, as
[`FormInput`](./forminput.md#typing-the-name)'s is. `value` is `Switch`'s own, what a
native post sends for a switch that's on, and the form never reads it.

---

## Accessibility

- **The error is the switch's description.** It's tied to the `<input>` with `aria-describedby`,
  after any ids of yours, so a screen reader reads it after the switch's name and state.
- **`aria-invalid` is set on the `<input>` while the field has an error,** and the switch turns red.
- **A failed submit moves focus to the switch** when it's the first field with an error.
- Everything on the [`Switch` page](../form/switch.md#accessibility) applies.

---

## Related Components

- [`Switch`](../form/switch.md): The control it binds, with every prop it takes.
- [`FormCheckbox`](./formcheckbox.md): The same field, drawn as a checkbox.
- [`Form`](./form.md): The form a field binds to.
- [`useForm`](./useform.md): Holds the values and validates them.
- [`FormField`](./formfield.md): Binds a control that has no bound component.

---

## Additional Resources

- [Storybook: FormSwitch Stories](https://bestax.io/storybook/?path=/story/forms-formswitch--default)
- [React Hook Form: `useController`](https://react-hook-form.com/docs/usecontroller)

---

## Props

<!-- bestax:generated props -->
<!-- /bestax:generated props -->
