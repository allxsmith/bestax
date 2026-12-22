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

The `FormAutocomplete` component is an `Autocomplete` bound to a field of a form: the form holds the text in the field, whether typed or picked from the suggestions, and the field's error shows as its own `color` and `message`.

<!-- /bestax:generated overview -->

It comes from `@allxsmith/bestax-forms`, and it's an [`Autocomplete`](../form/autocomplete.md)
with the wiring done. It takes every prop `Autocomplete` takes except `value`, which the form
holds now, and `name` says which field of the form it is.

The field's value is **the text in the input**. Typing sets it, picking a suggestion sets it to
that suggestion's text, and the clear button sets it to an empty string.

---

## Import

<!-- bestax:generated import -->

```tsx
import { FormAutocomplete } from '@allxsmith/bestax-forms';
```

<!-- /bestax:generated import -->

[`Form`](./form.md#import) has the install command.

---

## Usage

### Basic Usage

Anything can be typed into an autocomplete, so a field that has to be one of the suggestions
needs the schema to say so. Type a city that isn't in the list and save.

```tsx live
import { z } from 'zod';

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
import { z } from 'zod';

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
import { z } from 'zod';

function Assignee() {
  const people = [
    { value: 'u1', label: 'Ada Lovelace' },
    { value: 'u2', label: 'Grace Hopper' },
    { value: 'u3', label: 'Katherine Johnson' },
  ];
  const schema = z
    .object({ assignee: z.string(), assigneeId: z.string() })
    .refine(values => values.assigneeId !== '', {
      message: 'Pick someone from the list',
      path: ['assignee'],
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
- **Moving focus to the clear button counts as a blur today,** since `Autocomplete` reports
  `onBlur` from its wrapper. With `mode: 'onBlur'` or `'onTouched'`, pressing Clear can show an
  error for the text it's about to remove, until the field is next validated.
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

| Prop                     | Type                                                                            | Default   | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ------------------------ | ------------------------------------------------------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`                   | `FieldPath<TFieldValues>`                                                       | —         | **Required.** The field's name in the form's values, dotted for a nested one (`address.city`). When `control` is passed, or the type arguments are, it's held to the fields whose value fits this control, so a typo or a field of another type fails the build. With neither, any string is taken.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `control`                | `Control<TFieldValues, any, TTransformedValues>`                                | —         | The form's `control`, as `useForm` returns it. Inside a `Form` it's optional, and passing it is what types `name`. Outside a `Form` it's required.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `rules`                  | `UseFormFieldOptions<TFieldValues, TName, TTransformedValues>['rules']`         | —         | React Hook Form's validation rules for this field (`required`, `minLength`, `pattern`, `validate` and the rest), for a form with no `schema`. A form with a `schema` validates with that and doesn't read them.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `defaultValue`           | `FieldPathValue<TFieldValues, TName>`                                           | —         | The field's default value, when the form's `defaultValues` gives it none. It's React Hook Form's, not the control's uncontrolled `defaultValue`: the form holds the value either way. Prefer `defaultValues` on `useForm`, which `reset` goes back to.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `shouldUnregister`       | `boolean`                                                                       | `false`   | Drops the field's value from the form when the control unmounts.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `disabled`               | `boolean`                                                                       | `false`   | Disables the control. As in React Hook Form, a disabled field is left out of the submitted values and its `rules` are skipped. A `schema` still checks the whole form, so it has to accept the value a disabled field holds. A disabled `Fieldset` around the control does the same, whatever this is: the browser disables the control either way.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `label`                  | `React.ReactNode`                                                               | —         | Field label, associated with the text input via `htmlFor`: through your `id` when provided, otherwise a generated one. Dropped inside an outer `Field`, whose label names the input instead when it points at it. The `Field` points its label there itself when the Autocomplete has no `id` and no inner `Field` sits between them (and the `Field` is not `grouped` or `hasAddons`); a label you wire by hand with `labelProps.htmlFor` points at the input with that `id`. The label naming the input also names the open suggestion list, through `aria-labelledby`, when it has an id: this label always does, and an outer `Field`'s does unless you wired it by hand without an `id` in its `labelProps`. Otherwise the list is named "Suggestions", or `labels.suggestions`.                                                                                                                                                       |
| `labelProps`             | `React.LabelHTMLAttributes<HTMLLabelElement> & { [key: string]: unknown; }`     | —         | Props for the label element. An explicit `htmlFor` here overrides the automatic association (the input then gets no generated id). While the label names the input, the suggestion list's `aria-labelledby` points at it, through an `id` here when you give one and a generated one otherwise.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `id`                     | `React.HTMLAttributes<HTMLElement>['id']`                                       | —         | Applied to the inner text input (the labellable control), not the wrapper div.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `data`                   | `AutocompleteItem[]` \| `string[]`                                              | `[]`      | **Required.** The options data to display. The list shows the options that contain what's typed, ignoring case, and inside a `LocaleProvider` with a `locale`, ignoring accents too where that language does, so "cafe" finds "Café".                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `selected`               | `AutocompleteItem` \| `string` \| `null`                                        | —         | **Deprecated.** Nothing reads it, and `onSelect` is what reports a pick. It will be removed in the next major version. Does nothing: Autocomplete doesn't read it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `placeholder`            | `string`                                                                        | —         | Placeholder text for the input.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `field`                  | `string`                                                                        | `'label'` | Object property to use as the display field.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `clearable`              | `boolean`                                                                       | `false`   | Whether to show a clear button while the input holds a value. It hides while the input is disabled, and gives way to a loading spinner at the same right edge: the one `loading` draws, or that of a `Control` with `isLoading` around the Autocomplete. It's named "Clear", or `labels.clear`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `labels`                 | `{ clear?: string; suggestions?: string }`                                      | —         | The accessible names it gives its parts, in your app's language. A `LocaleProvider` doesn't change them.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `openOnFocus`            | `boolean`                                                                       | `false`   | Open dropdown when input is focused.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `keepFirst`              | `boolean`                                                                       | `false`   | Keep the first option highlighted whenever the list opens, Up Arrow and Alt+Down Arrow included, and whenever the text in the field changes. While the list is open on a highlighted option that isn't disabled, Enter picks it rather than submitting a form around the field.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `keepOpen`               | `boolean`                                                                       | `false`   | Keep dropdown open after selection.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `selectOnClickOutside`   | `boolean`                                                                       | `false`   | Select highlighted item on click outside.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `maxHeight`              | `number`                                                                        | `200`     | Maximum dropdown height in pixels.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `dropdown`               | `boolean`                                                                       | `false`   | **Deprecated.** It will be removed in the next major version, with nothing in its place. Does nothing: Autocomplete doesn't read it, and always shows its suggestions in a dropdown.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `loading`                | `boolean`                                                                       | `false`   | Show a loading spinner in the input. Under `prefers-reduced-motion: reduce` the spinner stops and stays drawn (with bestax's CSS loaded).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `checkInfiniteScroll`    | `boolean`                                                                       | `false`   | Enables infinite scroll detection in the dropdown.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `infiniteScrollDistance` | `number`                                                                        | `50`      | Distance in pixels from the bottom to trigger `onInfiniteScroll`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `color`                  | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'` | —         | Input color variant.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `size`                   | `'small'` \| `'medium'` \| `'large'`                                            | —         | Size variant.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `form`                   | `string`                                                                        | —         | Optional id of the form the input belongs to.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `required`               | `boolean`                                                                       | `false`   | Marks the field as required for native HTML form validation.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `onInput`                | `(value: string) => void`                                                       | —         | Callback when input value changes.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `onSelect`               | `(item: AutocompleteItem \| string \| null) => void`                            | —         | Callback when item is selected.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `onActiveChange`         | `(active: boolean) => void`                                                     | —         | Callback when dropdown active state changes.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `onInfiniteScroll`       | `() => void`                                                                    | —         | Callback when scrolled to bottom (infinite scroll).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `itemTemplate`           | `(item: AutocompleteItem \| string) => React.ReactNode`                         | —         | Custom render for items.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `header`                 | `React.ReactNode`                                                               | —         | Custom header at the top of the dropdown. It sits above the list of options rather than in it, so assistive technology doesn't count it as one.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `footer`                 | `React.ReactNode`                                                               | —         | Custom footer at the bottom of the dropdown. It sits below the list of options rather than in it, so assistive technology doesn't count it as one.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `empty`                  | `React.ReactNode`                                                               | —         | A message the dropdown shows in place of the options when nothing matches. Keep it to text: `Tab` closes the list, so a keyboard user can't reach a link or button in it. It sits beside the list of options rather than in it, so the input's `aria-expanded` stays false while it shows. When the user's typing leaves nothing that matches, a polite status region announces its text: once each time the matches run out. The text is read when they first run out, and isn't read again as it changes while they stay out, so a message that names the query is heard for that first query only. Keep it static. Opening the list without typing, or emptying the field, announces nothing. While `loading`, or a `Control` with `isLoading` around the Autocomplete, is on, it waits, and it's announced once loading ends with nothing matching. Without `empty`, the dropdown closes when nothing matches and nothing is announced. |
| `labelSize`              | `'small'` \| `'normal'` \| `'medium'` \| `'large'`                              | —         | Size for the label (used in horizontal layouts).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `horizontal`             | `boolean`                                                                       | `false`   | Horizontal field layout.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `message`                | `React.ReactNode`                                                               | —         | Help or validation text under the widget. It describes the control its label names through `aria-describedby`, so a screen reader reads it there.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `messageColor`           | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'` | —         | Bulma color for the message.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `fieldClassName`         | `string`                                                                        | —         | Additional CSS classes for the Field wrapper.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `className`              | `string`                                                                        | —         | Additional CSS classes.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `ref`                    | `React.Ref<HTMLInputElement>`                                                   | —         | Ref forwarded to the input element.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `...`                    | All standard `<div>` attributes and Bulma helper props                          | —         | See [Helper Props](../helpers/usebulmaclasses.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |

**Types:**

- `AutocompleteItem`: An item in the Autocomplete dropdown list. Its fields:
  - `value`: `string` — **Required.** The value used for filtering and selection.
  - `label`: `string` — Display label (optional).
  - `disabled`: `boolean` — Whether the item is disabled and unselectable.

<!-- /bestax:generated props -->
