---
title: FormCheckbox
sidebar_label: FormCheckbox
sidebar_position: 20
description: "The `FormCheckbox` component is a `Checkbox` bound to a field of a form: the form holds `true` or `false`, and the field's error shows under the box and is announced with it."
keywords:
  - checkbox
  - terms
  - boolean
  - validation
  - React Hook Form
  - zod
---

# FormCheckbox

## Overview

<!-- bestax:generated overview -->
<!-- /bestax:generated overview -->

It comes from `@allxsmith/bestax-forms`, and it's a [`Checkbox`](../form/checkbox.md) with the
wiring done. It takes every prop `Checkbox` takes except `checked` and `defaultChecked`, which the
form holds now, plus a `message`, and `name` says which field of the form it is.

---

## Import

<!-- bestax:generated import -->
<!-- /bestax:generated import -->

[`Form`](./form.md#import) has the install command.

---

## Usage

### Basic Usage

The field holds `true` or `false`. Say in the schema that a box has to be checked, and submit this
one without checking it.

It has no `label` or `Field` of its own, as `Checkbox` doesn't, so put it in a `Field` for the
spacing a form's fields have.

```tsx live
import { z } from 'zod';

function Join() {
  const schema = z.object({
    terms: z.boolean().refine(agreed => agreed, 'Accept the terms to go on'),
  });
  const form = useForm({ schema, defaultValues: { terms: false } });
  const [done, setDone] = useState(false);

  return (
    <Form form={form} aria-label="Join" onSubmit={() => setDone(true)}>
      <Field>
        <FormCheckbox name="terms">I accept the terms</FormCheckbox>
      </Field>
      <FormSubmit>Join</FormSubmit>
      <Paragraph mt="3" role="status">
        {done && 'Welcome.'}
      </Paragraph>
    </Form>
  );
}
```

### Help Text and the Error

`Checkbox` has no `message`, so `FormCheckbox` adds one. It shows under the box, and the field's
error takes its place while there is one.

```tsx live
import { z } from 'zod';

function Newsletter() {
  const schema = z.object({ weekly: z.boolean() });
  const form = useForm({ schema, defaultValues: { weekly: true } });

  return (
    <Form form={form} aria-label="Newsletter" onSubmit={() => {}}>
      <Field>
        <FormCheckbox name="weekly" message="One email, on Fridays">
          Send me the weekly digest
        </FormCheckbox>
      </Field>
      <FormSubmit>Save</FormSubmit>
    </Form>
  );
}
```

### Several Boxes

For a set of boxes that fill one array, use [`FormCheckboxes`](./formcheckboxes.md) with
[`Checkbox`](../form/checkbox.md)es in it.

### Typing the Name

With `control={form.control}`, `name` is held to the form's boolean fields, as
[`FormInput`](./forminput.md#typing-the-name)'s is. `value` is `Checkbox`'s own, what a
native post sends for a checked box, and the form never reads it.

---

## Accessibility

- **The error is the box's description.** It's tied to the `<input>` with `aria-describedby`, after
  any ids of yours, so a screen reader reads it after the box's name and state.
- **`aria-invalid` is set on the `<input>` while the field has an error,** and the box turns red.
- **A failed submit moves focus to the box** when it's the first field with an error.
- Everything on the [`Checkbox` page](../form/checkbox.md#accessibility) applies.

---

## Related Components

- [`Checkbox`](../form/checkbox.md): The control it binds, with every prop it takes.
- [`FormCheckboxes`](./formcheckboxes.md): Several boxes that fill one array.
- [`FormSwitch`](./formswitch.md): The same field, drawn as a switch.
- [`Form`](./form.md): The form a field binds to.
- [`useForm`](./useform.md): Holds the values and validates them.
- [`FormField`](./formfield.md): Binds a control that has no bound component.

---

## Additional Resources

- [Storybook: FormCheckbox Stories](https://bestax.io/storybook/?path=/story/forms-formcheckbox--default)
- [React Hook Form: `useController`](https://react-hook-form.com/docs/usecontroller)

---

## Props

<!-- bestax:generated props -->
<!-- /bestax:generated props -->
