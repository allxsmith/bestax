---
title: FormPasswordInput
sidebar_label: FormPasswordInput
sidebar_position: 12
description: "The `FormPasswordInput` component is a `PasswordInput` bound to a field of a form: it shows the field's value behind its show and hide toggle, reports each change and blur to the form, and shows the field's error as its own `color` and `message`."
keywords:
  - password
  - sign in
  - confirm password
  - validation
  - React Hook Form
---

# FormPasswordInput

## Overview

<!-- bestax:generated overview -->
<!-- /bestax:generated overview -->

It comes from `@allxsmith/bestax-forms`, and it's a [`PasswordInput`](../form/passwordinput.md)
with the wiring done. It takes every prop `PasswordInput` takes except `value` and
`defaultValue`, which the form holds now, and `name` says which field of the form it is.

---

## Import

<!-- bestax:generated import -->
<!-- /bestax:generated import -->

[`Form`](./form.md#import) has the install command.

---

## Usage

### Basic Usage

A sign-in form. Set `autoComplete` as you would on any password field, so a password manager
fills it.

```tsx live
function SignIn() {
  const schema = z.object({
    email: z.email('Enter an email address'),
    password: z.string().min(1, 'Enter your password'),
  });
  const form = useForm({ schema, defaultValues: { email: '', password: '' } });
  const [who, setWho] = useState('');

  return (
    <Form
      form={form}
      aria-label="Sign in"
      onSubmit={values => setWho(values.email)}
    >
      <FormInput name="email" label="Email" type="email" autoComplete="email" />
      <FormPasswordInput
        name="password"
        label="Password"
        autoComplete="current-password"
      />
      <FormSubmit>Sign in</FormSubmit>
      <Paragraph mt="3" role="status">
        {who && `Signed in as ${who}.`}
      </Paragraph>
    </Form>
  );
}
```

### Confirming a Password

A rule that reads two fields goes on the schema's object, with `refine`. `path` names the field
the error shows on.

```tsx live
function NewPassword() {
  const schema = z
    .object({
      password: z.string().min(8, 'Use at least 8 characters'),
      confirm: z.string().min(1, 'Type the password again'),
    })
    .refine(values => values.password === values.confirm, {
      message: "The passwords don't match",
      path: ['confirm'],
    });
  const form = useForm({
    schema,
    defaultValues: { password: '', confirm: '' },
  });
  const [saved, setSaved] = useState(false);

  return (
    <Form form={form} aria-label="New password" onSubmit={() => setSaved(true)}>
      <FormPasswordInput
        name="password"
        label="New password"
        message="At least 8 characters"
        autoComplete="new-password"
      />
      <FormPasswordInput
        name="confirm"
        label="Confirm password"
        autoComplete="new-password"
      />
      <FormSubmit>Save</FormSubmit>
      <Paragraph mt="3" role="status">
        {saved && 'Password saved.'}
      </Paragraph>
    </Form>
  );
}
```

### Show and Hide as Words

Every `PasswordInput` prop passes through, `variant` and `labels` included.

```tsx live
function Words() {
  const form = useForm({ defaultValues: { password: '' } });

  return (
    <Form form={form} aria-label="Password" onSubmit={() => {}}>
      <FormPasswordInput
        name="password"
        label="Password"
        variant="text"
        autoComplete="current-password"
        rules={{ required: 'Enter your password' }}
      />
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

- **The error is the input's description.** `PasswordInput` ties its `message` to the `<input>`
  with `aria-describedby`, so a screen reader reads the error after the label when the input
  takes focus, which is where a failed submit puts it.
- **`aria-invalid` is set on the input while the field has an error,** not on the toggle, which
  keeps its own name and pressed state.
- **Set `autoComplete`,** `current-password` to sign in and `new-password` to choose one, so
  password managers and browsers fill and offer the right thing.
- **Say a password's rules before the error does,** in the `message`, so nobody has to fail once
  to learn them.
- Everything on the [`PasswordInput` page](../form/passwordinput.md#accessibility) applies.

---

## Related Components

- [`PasswordInput`](../form/passwordinput.md): The control it binds, with every prop it takes.
- [`Form`](./form.md): The form a field binds to.
- [`useForm`](./useform.md): Holds the values and validates them.
- [`FormInput`](./forminput.md): A bound text input, for the email beside it.
- [`FormField`](./formfield.md): Binds a control that has no bound component.

---

## Additional Resources

- [Storybook: FormPasswordInput Stories](https://bestax.io/storybook/?path=/story/forms-formpasswordinput--default)
- [React Hook Form: `useController`](https://react-hook-form.com/docs/usecontroller)
- [zod: Refinements](https://zod.dev/api#refinements)

---

## Props

<!-- bestax:generated props -->
<!-- /bestax:generated props -->
