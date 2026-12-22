---
title: FormPinInput
sidebar_label: FormPinInput
sidebar_position: 13
description: "The `FormPinInput` component is a `PinInput` bound to a field of a form: it shows the field's code, reports each change and blur to the form, and shows the field's error as its own `color` and `message`."
keywords:
  - pin input
  - one-time code
  - OTP
  - validation
  - React Hook Form
---

# FormPinInput

## Overview

<!-- bestax:generated overview -->
<!-- /bestax:generated overview -->

It comes from `@allxsmith/bestax-forms`, and it's a [`PinInput`](../form/pininput.md) with the
wiring done. It takes every prop `PinInput` takes except `value` and `defaultValue`, which the
form holds now, and `name` says which field of the form it is.

---

## Import

<!-- bestax:generated import -->
<!-- /bestax:generated import -->

[`Form`](./form.md#import) has the install command.

---

## Usage

### Basic Usage

The form holds the code as a string, so it keeps its leading zeros. Submit this one with a few
digits missing.

```tsx live
function Verify() {
  const schema = z.object({
    code: z.string().length(6, 'Enter all six digits'),
  });
  const form = useForm({ schema, defaultValues: { code: '' } });
  const [sent, setSent] = useState('');

  return (
    <Form
      form={form}
      aria-label="Verify"
      onSubmit={values => setSent(values.code)}
    >
      <FormPinInput
        name="code"
        label="Verification code"
        message="We sent it to your phone"
      />
      <FormSubmit>Verify</FormSubmit>
      <Paragraph mt="3" role="status">
        {sent && `Checking ${sent}.`}
      </Paragraph>
    </Form>
  );
}
```

A partial code is in the form as it's typed, so the schema is where its length is checked.
`PinInput`'s own `pattern` does that for a native form, and a `Form` turns native validation off.

### Submitting When the Code Is Complete

`onComplete` is `PinInput`'s own, and still fires when the last box fills. Hand it the form's
submit to send the code without a button press.

```tsx live
function AutoSubmit() {
  const schema = z.object({ code: z.string().length(4) });
  const form = useForm({ schema, defaultValues: { code: '' } });
  const [sent, setSent] = useState('');
  const send = form.handleSubmit(values => setSent(values.code));

  return (
    <Form form={form} aria-label="Unlock" onSubmit={() => {}}>
      <FormPinInput
        name="code"
        label="PIN"
        length={4}
        isMasked
        onComplete={() => send()}
      />
      <Paragraph mt="3" role="status">
        {sent && 'Unlocked.'}
      </Paragraph>
    </Form>
  );
}
```

### Letters and Digits

Every `PinInput` prop passes through: `length`, `type`, `isMasked`, `size`, `isRounded` and the
rest.

```tsx live
function Invite() {
  const schema = z.object({
    invite: z.string().length(5, 'An invite code has five characters'),
  });
  const form = useForm({ schema, defaultValues: { invite: '' } });

  return (
    <Form form={form} aria-label="Invite" onSubmit={() => {}}>
      <FormPinInput
        name="invite"
        label="Invite code"
        length={5}
        type="alphanumeric"
        isRounded
      />
      <FormSubmit>Join</FormSubmit>
    </Form>
  );
}
```

### Typing the Name

With `control={form.control}`, `name` is held to the form's string fields, as
[`FormInput`](./forminput.md#typing-the-name)'s is.

---

## Accessibility

- **The error is the input's description.** `PinInput` is one `<input>` drawn as boxes, and its
  `message` is tied to that input with `aria-describedby`, so a screen reader reads the error
  after the label when the input takes focus.
- **`aria-invalid` is set on that input while the field has an error,** and the boxes turn red.
- **A failed submit moves focus to the code** when it's the first field with an error.
- **Submitting on `onComplete` takes the user by surprise if they mistyped.** Keep a way to
  correct the code afterwards, and say what happened in a status region.
- Everything on the [`PinInput` page](../form/pininput.md#accessibility) applies.

---

## Related Components

- [`PinInput`](../form/pininput.md): The control it binds, with every prop it takes.
- [`Form`](./form.md): The form a field binds to.
- [`useForm`](./useform.md): Holds the values and validates them.
- [`FormInput`](./forminput.md): A bound text input.
- [`FormField`](./formfield.md): Binds a control that has no bound component.

---

## Additional Resources

- [Storybook: FormPinInput Stories](https://bestax.io/storybook/?path=/story/forms-formpininput--default)
- [React Hook Form: `useController`](https://react-hook-form.com/docs/usecontroller)

---

## Props

<!-- bestax:generated props -->
<!-- /bestax:generated props -->
