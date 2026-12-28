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

The `FormPinInput` component is a `PinInput` bound to a field of a form: it shows the field's code, reports each change and blur to the form, and shows the field's error as its own `color` and `message`.

<!-- /bestax:generated overview -->

It comes from `@allxsmith/bestax-forms`, and it's a [`PinInput`](../form/pininput.md) with the
wiring done. It takes every prop `PinInput` takes except `value` and `defaultValue`, which the
form holds now, and `name` says which field of the form it is.

---

## Import

<!-- bestax:generated import -->

```tsx
import { FormPinInput } from '@allxsmith/bestax-forms';
```

<!-- /bestax:generated import -->

[`Form`](./form.md#import) has the install command.

---

## Usage

### Basic Usage

The form holds the code as a string, so it keeps its leading zeros. Submit this one with a few
digits missing.

```tsx live
import { z } from 'zod';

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
import { z } from 'zod';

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
import { z } from 'zod';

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

| Prop               | Type                                                                                                                               | Default           | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------- | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`             | `FieldPath<TFieldValues>`                                                                                                          | —                 | **Required.** The field's name in the form's values, dotted for a nested one (`address.city`). When `control` is passed, or the type arguments are, it's held to the fields whose value fits this control, so a typo or a field of another type fails the build. With neither, any string is taken.                                                                                                                                                                       |
| `control`          | `Control<TFieldValues, any, TTransformedValues>`                                                                                   | —                 | The form's `control`, as `useForm` returns it. Inside a `Form` it's optional, and passing it is what types `name`. Outside a `Form` it's required.                                                                                                                                                                                                                                                                                                                        |
| `rules`            | `UseFormFieldOptions<TFieldValues, TName, TTransformedValues>['rules']`                                                            | —                 | React Hook Form's validation rules for this field (`required`, `minLength`, `pattern`, `validate` and the rest), for a form with no `schema`. A form with a `schema` validates with that and skips those checks. It still reads `deps`, the names of the fields to check again when this one changes, for an error that depends on both, and still calls `onChange` and `onBlur`.                                                                                         |
| `defaultValue`     | `FieldPathValue<TFieldValues, TName>`                                                                                              | —                 | The field's default value, when the form's `defaultValues` gives it none. It's React Hook Form's, not the control's uncontrolled `defaultValue`: the form holds the value either way. Prefer `defaultValues` on `useForm`, which `reset` goes back to.                                                                                                                                                                                                                    |
| `shouldUnregister` | `boolean`                                                                                                                          | `false`           | Drops the field's value from the form when the control unmounts.                                                                                                                                                                                                                                                                                                                                                                                                          |
| `disabled`         | `boolean`                                                                                                                          | `false`           | Disables the control. As in React Hook Form, a disabled field is left out of the submitted values and its `rules` are skipped. A `schema` still checks the whole form, so it has to accept the value a disabled field holds. A disabled `Fieldset` around the control does the same, whatever this is: the browser disables the control either way.                                                                                                                       |
| `label`            | `React.ReactNode`                                                                                                                  | —                 | Field label. Automatically associated with the input that holds the code via `htmlFor`, so a screen reader announces one field under this name. Uses your `id` when provided, otherwise a generated one. Dropped inside an outer `Field`, whose own label associates instead when that `Field` generates a target id (not `grouped`/`hasAddons`, no explicit `labelProps.htmlFor`) and you set no `id` here.                                                              |
| `labelProps`       | `React.LabelHTMLAttributes<HTMLLabelElement> & { [key: string]: unknown; }`                                                        | —                 | Props for the label element. An explicit `htmlFor` here overrides the automatic association (no id is generated then).                                                                                                                                                                                                                                                                                                                                                    |
| `id`               | `React.HTMLAttributes<HTMLElement>['id']`                                                                                          | —                 | Applied to the input that holds the code (the labellable control), not the row of boxes.                                                                                                                                                                                                                                                                                                                                                                                  |
| `length`           | `number`                                                                                                                           | `6`               | How many characters the code has. Each gets a box, and it is the input's `maxLength`.                                                                                                                                                                                                                                                                                                                                                                                     |
| `type`             | `'number'` \| `'alphanumeric'`                                                                                                     | `'number'`        | What the code takes. A digit from any script, such as an Arabic-Indic or a Persian one, goes in as its ASCII digit, so the code reaches `onChange`, `onComplete` and the form as `0` to `9`. Anything else typed or pasted is dropped, and the caret stays where it was. The input stays a text field either way, so a code keeps its leading zeros.                                                                                                                      |
| `isMasked`         | `boolean`                                                                                                                          | `false`           | Shows a dot in each filled box in place of its character, and makes the input a password field, so a screen reader doesn't read the code out either.                                                                                                                                                                                                                                                                                                                      |
| `color`            | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'` \| `'black'` \| `'dark'` \| `'light'` \| `'white'` | —                 | Bulma color for the boxes, the colors an `Input` takes.                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `size`             | `'small'` \| `'medium'` \| `'large'`                                                                                               | —                 | Size of the boxes.                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `isRounded`        | `boolean`                                                                                                                          | `false`           | Round boxes.                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `onChange`         | `(value: string) => void`                                                                                                          | —                 | Called with the code each time it changes. A paste replaces the whole code with what was pasted, kept to what `type` takes and cut to `length`, and a paste with nothing the code takes changes nothing.                                                                                                                                                                                                                                                                  |
| `onComplete`       | `(value: string) => void`                                                                                                          | —                 | Called with the code when a change makes it `length` characters long, such as typing the last character, a paste or autofill. It fires once for each change that fills the last box with a new code, and never on a render. A `value` you set yourself doesn't call it.                                                                                                                                                                                                   |
| `labelSize`        | `'small'` \| `'normal'` \| `'medium'` \| `'large'`                                                                                 | —                 | Size for the label (used in horizontal layouts).                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `horizontal`       | `boolean`                                                                                                                          | `false`           | Horizontal field layout.                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `message`          | `React.ReactNode`                                                                                                                  | —                 | Help or validation text under the widget. It describes the control its label names through `aria-describedby`, so a screen reader reads it there. With `color="danger"`, or `messageColor="danger"` on a control with no `color` set, it's an error, so the control is also marked `aria-invalid`, except where only a group could take it, such as `Checkboxes`. Pass `aria-invalid={false}` for a red field that isn't invalid. An `aria-invalid` you pass always wins. |
| `messageColor`     | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'`                                                    | —                 | Bulma color for the message.                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `fieldClassName`   | `string`                                                                                                                           | —                 | Additional CSS classes for the Field wrapper.                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `autoComplete`     | `string`                                                                                                                           | `"one-time-code"` | Lets the browser offer a code it received by text message, and tells a password manager this is a one-time code.                                                                                                                                                                                                                                                                                                                                                          |
| `inputMode`        | `string`                                                                                                                           | —                 | The keyboard a phone shows: `"numeric"` with `type="number"`, `"text"` with `type="alphanumeric"`.                                                                                                                                                                                                                                                                                                                                                                        |
| `pattern`          | `string`                                                                                                                           | —                 | Exactly `length` of what `type` takes, `[0-9]{6}` by default, so a form with `required` won't submit a partial code. Any non-empty partial code fails it, `required` or not.                                                                                                                                                                                                                                                                                              |
| `className`        | `string`                                                                                                                           | —                 | Additional CSS classes for the row of boxes.                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `ref`              | `React.Ref<HTMLInputElement>`                                                                                                      | —                 | Ref forwarded to the input that holds the code.                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `...`              | All standard `<input>` attributes and Bulma helper props                                                                           | —                 | Helper props go on the `.pin-input` `<div>`, the row of boxes, with `className`. The other attributes go on the `<input>` that holds the code. See [Helper Props](../helpers/usebulmaclasses.md)                                                                                                                                                                                                                                                                          |

<!-- /bestax:generated props -->
