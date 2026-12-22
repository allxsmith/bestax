---
title: FormTextArea
sidebar_label: FormTextArea
sidebar_position: 11
description: "The `FormTextArea` component is a `TextArea` bound to a field of a form: it shows the field's text, reports each change and blur to the form, and shows the field's error as its own `color` and `message`."
keywords:
  - textarea
  - multiline text
  - validation
  - React Hook Form
  - zod
---

# FormTextArea

## Overview

<!-- bestax:generated overview -->
<!-- /bestax:generated overview -->

It comes from `@allxsmith/bestax-forms`, and it's a [`TextArea`](../form/textarea.md) with the
wiring done. It takes every prop `TextArea` takes except `value` and `defaultValue`, which the
form holds now, and `name` says which field of the form it is.

---

## Import

<!-- bestax:generated import -->
<!-- /bestax:generated import -->

[`Form`](./form.md#import) has the install command.

---

## Usage

### Basic Usage

Send this one with only a word or two in it.

```tsx live
function Feedback() {
  const schema = z.object({
    feedback: z
      .string()
      .min(10, 'Tell us a little more')
      .max(280, 'Keep it under 280 characters'),
  });
  const form = useForm({ schema, defaultValues: { feedback: '' } });
  const [sent, setSent] = useState(false);

  return (
    <Form form={form} aria-label="Feedback" onSubmit={() => setSent(true)}>
      <FormTextArea
        name="feedback"
        label="Feedback"
        message="Up to 280 characters"
        rows={4}
      />
      <FormSubmit>Send</FormSubmit>
      <Paragraph mt="3" role="status">
        {sent && 'Thanks, we got it.'}
      </Paragraph>
    </Form>
  );
}
```

### A Count as Help Text

The form holds the text, so `form.watch` can read it for a count. Your `message` shows while
there's no error, and the error takes its place.

```tsx live
function Bio() {
  const schema = z.object({
    bio: z.string().max(80, 'Keep it to 80 characters'),
  });
  const form = useForm({
    schema,
    defaultValues: { bio: '' },
    mode: 'onChange',
  });
  const length = form.watch('bio').length;

  return (
    <Form form={form} aria-label="Profile" onSubmit={() => {}}>
      <FormTextArea
        name="bio"
        label="Bio"
        message={`${length} of 80`}
        hasAutoSize
      />
      <FormSubmit>Save</FormSubmit>
    </Form>
  );
}
```

### Trimming and Empty Text

The form holds the text as typed. Trimming it, or reading an empty box as "no value", is the
schema's job, so the rule lives in one place:

```tsx
const schema = z.object({
  // Trimmed, and `undefined` when nothing is left.
  note: z
    .string()
    .trim()
    .transform(text => text || undefined),
});
```

### Typing the Name

With `control={form.control}`, `name` is held to the form's string fields, as
[`FormInput`](./forminput.md#typing-the-name)'s is.

---

## Accessibility

- **The error is the text area's description.** `TextArea` ties its `message` to the
  `<textarea>` with `aria-describedby`, so a screen reader reads the error after the label when
  the text area takes focus, which is where a failed submit puts it.
- **`aria-invalid` is set while the field has an error,** and taken away when the error goes.
- **A count that changes on each key isn't announced,** which is what you want while typing. Say
  the limit in the label or the help text too, so it's known before the error.
- Everything on the [`TextArea` page](../form/textarea.md#accessibility) applies.

---

## Related Components

- [`TextArea`](../form/textarea.md): The control it binds, with every prop it takes.
- [`Form`](./form.md): The form a field binds to.
- [`useForm`](./useform.md): Holds the values and validates them.
- [`FormInput`](./forminput.md): A bound one-line input.
- [`FormField`](./formfield.md): Binds a control that has no bound component.

---

## Additional Resources

- [Storybook: FormTextArea Stories](https://bestax.io/storybook/?path=/story/forms-formtextarea--default)
- [React Hook Form: `useController`](https://react-hook-form.com/docs/usecontroller)
- [zod: Strings](https://zod.dev/api#strings)

---

## Props

<!-- bestax:generated props -->
<!-- /bestax:generated props -->
