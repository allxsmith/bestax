---
title: FormInput
sidebar_label: FormInput
sidebar_position: 10
description: "The `FormInput` component is an `Input` bound to a field of a form: it shows the field's value, reports each change and blur to the form, and shows the field's error as its own `color` and `message`."
keywords:
  - form input
  - text field
  - validation
  - React Hook Form
  - zod
---

# FormInput

## Overview

<!-- bestax:generated overview -->
<!-- /bestax:generated overview -->

It comes from `@allxsmith/bestax-forms`, and it's an [`Input`](../form/input.md) with the wiring
done. It takes every prop `Input` takes except `value` and `defaultValue`, which the form holds
now, and `name` says which field of the form it is. For a control of your own, or one with no
bound component, [`FormField`](./formfield.md) does the same job with a `render` function.

---

## Import

<!-- bestax:generated import -->
<!-- /bestax:generated import -->

[`Form`](./form.md#import) has the install command.

---

## Usage

### Basic Usage

Give it the field's `name` and it's bound. Submit this one empty: each field shows its error,
and focus goes to the first one.

```tsx live
function Signup() {
  const schema = z.object({
    name: z.string().min(1, 'Enter your name'),
    email: z.email('Enter an email address'),
  });
  const form = useForm({ schema, defaultValues: { name: '', email: '' } });
  const [saved, setSaved] = useState('');

  return (
    <Form
      form={form}
      aria-label="Sign up"
      onSubmit={values => setSaved(values.email)}
    >
      <FormInput name="name" label="Name" autoComplete="name" />
      <FormInput name="email" label="Email" type="email" autoComplete="email" />
      <FormSubmit>Sign up</FormSubmit>
      <Paragraph mt="3" role="status">
        {saved && `Signed up ${saved}.`}
      </Paragraph>
    </Form>
  );
}
```

### Help Text and the Error

A `message` of yours is help text. The field's error takes its place while there is one, with
`color="danger"` on the input, and your `message` and `color` come back once it's fixed.

```tsx live
function Username() {
  const schema = z.object({
    username: z
      .string()
      .min(3, 'Use at least 3 characters')
      .regex(/^[a-z0-9_]+$/, 'Use lowercase letters, digits and underscores'),
  });
  const form = useForm({
    schema,
    defaultValues: { username: '' },
    mode: 'onTouched',
  });

  return (
    <Form form={form} aria-label="Profile" onSubmit={() => {}}>
      <FormInput
        name="username"
        label="Username"
        message="Shown on your profile"
        iconLeftName="user"
      />
      <FormSubmit>Save</FormSubmit>
    </Form>
  );
}
```

### Numbers

The form holds what's typed, as a string, whatever the `type`. With `type="number"` the field is
still `"42"`, and an empty input is `""`. Turning that into a number is the schema's job:
`z.coerce.number()` does it, and `onSubmit` gets the number. The same goes for trimming, or for
reading an empty string as "no value": write it in the schema, with `transform` or `preprocess`,
so the rule lives in one place and the input stays a plain text field.

```tsx live
function Order() {
  const schema = z.object({
    quantity: z.coerce
      .number()
      .int('Whole boxes only')
      .min(1, 'Order at least one'),
  });
  const form = useForm({ schema, defaultValues: { quantity: '' } });
  const [total, setTotal] = useState(0);

  return (
    <Form
      form={form}
      aria-label="Order"
      onSubmit={values => setTotal(values.quantity * 12)}
    >
      <FormInput
        name="quantity"
        label="Boxes"
        type="number"
        inputMode="numeric"
      />
      <FormSubmit>Order</FormSubmit>
      <Paragraph mt="3" role="status">
        {total > 0 && `That's ${total} bottles.`}
      </Paragraph>
    </Form>
  );
}
```

For a number field with steppers, bind [`Numberinput`](../form/numberinput.md), which holds a
number.

### Your Own Handlers

An `onChange`, `onBlur` or `ref` of yours still works. Your handler runs first, then the form's.

```tsx live
function Coupon() {
  const form = useForm({ defaultValues: { coupon: '' } });
  const [typed, setTyped] = useState(0);

  return (
    <Form form={form} aria-label="Coupon" onSubmit={() => {}}>
      <FormInput
        name="coupon"
        label="Coupon"
        onChange={() => setTyped(count => count + 1)}
      />
      <Paragraph role="status">Changed {typed} times</Paragraph>
    </Form>
  );
}
```

### Typing the Name

`name` is checked when the control can see the form's type, which it gets from `control`:

```tsx
const form = useForm({ schema, defaultValues: { email: '', seats: 1 } });

<FormInput name="email" control={form.control} />; // fine
<FormInput name="emial" control={form.control} />; // error: not a field
<FormInput name="seats" control={form.control} />; // error: a number field
```

It's held to the fields a text input can show: a string, and an optional or nullable one. Without
`control`, the field still finds its form from the `Form` around it, and `name` is any string.
[`FormField`](./formfield.md#typing-the-name) has the whole story.

### Outside a Form

With `control`, a `FormInput` binds from anywhere, such as a filter that submits nothing.

```tsx live
function Filter() {
  const form = useForm({ defaultValues: { query: '' } });
  const query = form.watch('query');

  return (
    <Block>
      <FormInput
        name="query"
        control={form.control}
        label="Filter"
        placeholder="Type to filter"
      />
      <Paragraph role="status">
        {query ? `Showing matches for ${query}` : 'Showing everything'}
      </Paragraph>
    </Block>
  );
}
```

### Rules Without a Schema

In a form with no `schema`, React Hook Form's `rules` validate the field.

```tsx live
function Discount() {
  const form = useForm({ defaultValues: { code: '' } });

  return (
    <Form form={form} aria-label="Discount" onSubmit={() => {}}>
      <FormInput
        name="code"
        label="Discount code"
        rules={{
          required: 'Enter the code',
          pattern: { value: /^[A-Z]{4}\d{2}$/, message: 'Like SAVE10' },
        }}
      />
      <FormSubmit>Apply</FormSubmit>
    </Form>
  );
}
```

---

## Accessibility

- **The error is the input's description.** `Input` ties its `message` to the `<input>` with
  `aria-describedby`, so a screen reader reads the error after the label when the input takes
  focus, which is where a failed submit puts it.
- **`aria-invalid` is set while the field has an error,** and taken away when the error goes. The
  red border is never the only signal.
- **A failed submit moves focus to the first field with an error.**
- **An error that appears while the user is still typing isn't announced on its own.** The
  default, validating on submit and then as each field is fixed, avoids that. With
  `mode: 'onChange'`, put the error in a live region of your own if it has to be heard at once.
- **Give it a `label`,** as with any `Input`. Everything on the
  [`Input` page](../form/input.md#accessibility) applies.
- **A disabled field is left out of the submitted values,** as a disabled input is left out of a
  native form's.

---

## Related Components

- [`Input`](../form/input.md): The control it binds, with every prop it takes.
- [`Form`](./form.md): The form a field binds to.
- [`useForm`](./useform.md): Holds the values and validates them.
- [`FormField`](./formfield.md): Binds a control that has no bound component.
- [`FormPinInput`](./formpininput.md): A bound one-time code.

---

## Additional Resources

- [Storybook: FormInput Stories](https://bestax.io/storybook/?path=/story/forms-forminput--default)
- [React Hook Form: `useController`](https://react-hook-form.com/docs/usecontroller)
- [zod: Coercion](https://zod.dev/api#coercion)

---

## Props

<!-- bestax:generated props -->
<!-- /bestax:generated props -->
