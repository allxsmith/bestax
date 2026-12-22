---
title: FormAutocomplete
sidebar_label: FormAutocomplete
sidebar_position: 14
description: "The `FormAutocomplete` component is an `Autocomplete` bound to a field of a form: the form holds the text in the field, whether typed or picked from the suggestions, and the field's error shows as its own `color` and `message`."
keywords:
  - autocomplete
  - suggestions
  - typeahead
  - validation
  - React Hook Form
---

# FormAutocomplete

## Overview

<!-- bestax:generated overview -->
<!-- /bestax:generated overview -->

It comes from `@allxsmith/bestax-forms`, and it's an [`Autocomplete`](../form/autocomplete.md)
with the wiring done. It takes every prop `Autocomplete` takes except `value`, which the form
holds now, and `name` says which field of the form it is.

The field's value is **the text in the input**. Typing sets it, picking a suggestion sets it to
that suggestion's text, and the clear button sets it to an empty string.

---

## Import

<!-- bestax:generated import -->
<!-- /bestax:generated import -->

[`Form`](./form.md#import) has the install command.

---

## Usage

### Basic Usage

Anything can be typed into an autocomplete, so a field that has to be one of the suggestions
needs the schema to say so. Type a city that isn't in the list and save.

```tsx live
function Delivery() {
  const cities = ['Bergen', 'Oslo', 'Stavanger', 'Trondheim'];
  const schema = z.object({
    city: z.string().refine(city => cities.includes(city), {
      message: 'Pick a city from the list',
    }),
  });
  const form = useForm({ schema, defaultValues: { city: '' } });
  const [saved, setSaved] = useState('');

  return (
    <Form
      form={form}
      aria-label="Delivery"
      onSubmit={values => setSaved(values.city)}
    >
      <FormAutocomplete
        name="city"
        label="City"
        data={cities}
        openOnFocus
        clearable
      />
      <FormSubmit>Save</FormSubmit>
      <Paragraph mt="3" role="status">
        {saved && `Delivering to ${saved}.`}
      </Paragraph>
    </Form>
  );
}
```

### Free Text With Suggestions

Leave the list out of the schema and the suggestions are only help: the form takes whatever is
typed.

```tsx live
function Role() {
  const schema = z.object({ role: z.string().min(2, 'Enter your role') });
  const form = useForm({ schema, defaultValues: { role: '' } });

  return (
    <Form form={form} aria-label="Role" onSubmit={() => {}}>
      <FormAutocomplete
        name="role"
        label="Role"
        message="Pick one or type your own"
        data={['Designer', 'Developer', 'Product manager', 'Writer']}
        openOnFocus
      />
      <FormSubmit>Save</FormSubmit>
    </Form>
  );
}
```

### Keeping an Id Beside the Text

With object data, the field still holds the text that shows. `onSelect` is `Autocomplete`'s own
and still fires with the picked item, or `null` on Clear, so set a second field from it.

```tsx live
function Assignee() {
  const people = [
    { value: 'u1', label: 'Ada Lovelace' },
    { value: 'u2', label: 'Grace Hopper' },
    { value: 'u3', label: 'Katherine Johnson' },
  ];
  const schema = z.object({
    assignee: z.string(),
    assigneeId: z.string().min(1, 'Pick someone from the list'),
  });
  const form = useForm({
    schema,
    defaultValues: { assignee: '', assigneeId: '' },
  });
  const id = form.watch('assigneeId');

  return (
    <Form form={form} aria-label="Assign" onSubmit={() => {}}>
      <FormAutocomplete
        name="assignee"
        label="Assignee"
        data={people}
        clearable
        onInput={() => form.setValue('assigneeId', '')}
        onSelect={item =>
          form.setValue(
            'assigneeId',
            item && typeof item !== 'string' ? item.value : ''
          )
        }
      />
      <Paragraph role="status">{id ? `Id ${id}` : 'Nobody picked'}</Paragraph>
      <FormSubmit>Assign</FormSubmit>
    </Form>
  );
}
```

Your `onInput` runs before the form's, on typing, a pick and Clear, and `onSelect` runs after it
on a pick, which is why the id set there survives. For a field whose value is the id itself, bind
a [`Combobox`](../form/combobox.md) instead.

### What `onChange` and `defaultValue` Mean Here

- **`onChange`** is what it is on `Autocomplete`: the DOM `change` event bubbling up to the
  wrapper, which doesn't fire on a pick or on Clear. The form doesn't listen to it. `onInput` is
  the one that reports the text.
- **`defaultValue`** is the form's default for the field, as on every bound control. Prefer
  `defaultValues` on `useForm`.

### Typing the Name

With `control={form.control}`, `name` is held to the form's string fields, as
[`FormInput`](./forminput.md#typing-the-name)'s is.

---

## Accessibility

- **The error is the input's description.** `Autocomplete` ties its `message` to the text input
  with `aria-describedby`, and puts `aria-invalid` on that input, not on the wrapper.
- **A failed submit moves focus to the input** when it's the first field with an error. With
  `openOnFocus`, that opens the suggestions too.
- **Picking a suggestion with the mouse keeps focus in the input,** so the field isn't marked
  touched, or validated on blur, until focus leaves it for real.
- **Say in the label or the help text when the value has to come from the list,** so the error
  isn't the first place it's said.
- Everything on the [`Autocomplete` page](../form/autocomplete.md#accessibility) applies.

---

## Related Components

- [`Autocomplete`](../form/autocomplete.md): The control it binds, with every prop it takes.
- [`Form`](./form.md): The form a field binds to.
- [`useForm`](./useform.md): Holds the values and validates them.
- [`FormInput`](./forminput.md): A bound text input with no suggestions.
- [`FormField`](./formfield.md): Binds a control that has no bound component.

---

## Additional Resources

- [Storybook: FormAutocomplete Stories](https://bestax.io/storybook/?path=/story/forms-formautocomplete--default)
- [React Hook Form: `useController`](https://react-hook-form.com/docs/usecontroller)
- [zod: Refinements](https://zod.dev/api#refinements)

---

## Props

<!-- bestax:generated props -->
<!-- /bestax:generated props -->
