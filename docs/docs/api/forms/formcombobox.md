---
title: FormCombobox
sidebar_label: FormCombobox
sidebar_position: 26
description: "The `FormCombobox` component is a `Combobox` given `data` and bound to a field of a form: the form holds the picked item's value, or an array of them with `multiple`, and the field's error shows as its `message`."
keywords:
  - combobox
  - searchable select
  - multi-select
  - tags
  - validation
  - React Hook Form
  - zod
---

# FormCombobox

## Overview

<!-- bestax:generated overview -->

The `FormCombobox` component is a `Combobox` given `data` and bound to a field of a form: the form holds the picked item's value, or an array of them with `multiple`, and the field's error shows as its `message`.

<!-- /bestax:generated overview -->

It comes from `@allxsmith/bestax-forms`, and it's a [`Combobox`](../form/combobox.md) given
`data`, with the wiring done. It takes every prop `Combobox` takes with `data` except `value` and
`defaultValue`, which the form holds now, and `name` says which field of the form it is.

---

## Import

<!-- bestax:generated import -->

```tsx
import { FormCombobox } from '@allxsmith/bestax-forms';
```

<!-- /bestax:generated import -->

[`Form`](./form.md#import) has the install command.

---

## Usage

### Basic Usage

The field holds the picked item's `value`, or `null` with nothing picked. Emptying the text and
leaving the field clears it. Text that was typed and not picked never reaches the form.

```tsx live
import { z } from 'zod';

function Address() {
  const schema = z.object({
    country: z
      .string()
      .nullable()
      .refine(country => country !== null, 'Pick a country'),
  });
  const form = useForm({ schema, defaultValues: { country: null } });
  const [saved, setSaved] = useState('');

  return (
    <Form
      form={form}
      aria-label="Address"
      onSubmit={values => setSaved(values.country)}
    >
      <FormCombobox
        name="country"
        label="Country"
        data={[
          { value: 'ca', label: 'Canada' },
          { value: 'fr', label: 'France' },
          { value: 'jp', label: 'Japan' },
        ]}
        placeholder="Type to search"
        empty="No countries match"
      />
      <FormSubmit>Save</FormSubmit>
      <Paragraph mt="3" role="status">
        {saved && `Saved ${saved}.`}
      </Paragraph>
    </Form>
  );
}
```

### Several Values

With `multiple`, the field holds an array, and the picks show as tags. Write `multiple` as a
literal, since TypeScript reads the field's type from it.

```tsx live
import { z } from 'zod';

function Reviewers() {
  const schema = z.object({
    reviewers: z.array(z.string()).min(2, 'Pick two reviewers'),
  });
  const form = useForm({ schema, defaultValues: { reviewers: ['Ada'] } });

  return (
    <Form form={form} aria-label="Reviewers" onSubmit={() => {}}>
      <FormCombobox
        name="reviewers"
        label="Reviewers"
        data={['Ada', 'Grace', 'Linus', 'Margaret']}
        multiple
      />
      <FormSubmit>Request review</FormSubmit>
    </Form>
  );
}
```

### A Combobox From Parts

A `Combobox` built from `Combobox.Input` and `Combobox.Menu` keeps no value of its own, so there's
nothing here to bind. Hold the text in your own state, set the field from `onSelect`, and bind it
with [`FormField`](./formfield.md).

### Typing the Name

With `control={form.control}`, `name` is held to the form's string fields, nullable ones included, and with
`multiple` to its string array fields, as
[`FormInput`](./forminput.md#typing-the-name)'s is.

---

## Accessibility

- **The error is the text field's description,** tied to it with `aria-describedby`, and the text
  field has `aria-invalid` while there is one. With `multiple`, the picked tags are in the
  description too.
- **A failed submit moves focus to the text field** when it's the first field with an error.
- **An error shows in the message, not on the text field:** `Combobox` has no `color`.
- **The field counts as touched once focus leaves the whole control,** not as it moves to the list or
  to a tag's remove button. This needs a `@allxsmith/bestax-bulma` release newer than 5.93.0.
- Everything on the [`Combobox` page](../form/combobox.md#accessibility) applies.

---

## Related Components

- [`Combobox`](../form/combobox.md): The control it binds, with every prop it takes.
- [`FormAutocomplete`](./formautocomplete.md): Free text with suggestions.
- [`FormSelect`](./formselect.md): A native select.
- [`Form`](./form.md): The form a field binds to.
- [`useForm`](./useform.md): Holds the values and validates them.
- [`FormField`](./formfield.md): Binds a control that has no bound component.

---

## Additional Resources

- [Storybook: FormCombobox Stories](https://bestax.io/storybook/?path=/story/forms-formcombobox--default)
- [React Hook Form: `useController`](https://react-hook-form.com/docs/usecontroller)

---

## Props

<!-- bestax:generated props -->

| Prop               | Type                                                                             | Default         | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ------------------ | -------------------------------------------------------------------------------- | --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`             | `FieldPath<TFieldValues>`                                                        | —               | **Required.** The field's name in the form's values, dotted for a nested one (`address.city`). When `control` is passed, or the type arguments are, it's held to the fields whose value fits this control, so a typo or a field of another type fails the build. With neither, any string is taken.                                                                                                                                                                                                                                                                                                                                                                                                |
| `control`          | `Control<TFieldValues, any, TTransformedValues>`                                 | —               | The form's `control`, as `useForm` returns it. Inside a `Form` it's optional, and passing it is what types `name`. Outside a `Form` it's required.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `rules`            | `UseFormFieldOptions<TFieldValues, TName, TTransformedValues>['rules']`          | —               | React Hook Form's validation rules for this field (`required`, `minLength`, `pattern`, `validate` and the rest), for a form with no `schema`. A form with a `schema` validates with that and skips those checks. It still reads `deps`, the names of the fields to check again when this one changes, for an error that depends on both, and still calls `onChange` and `onBlur`.                                                                                                                                                                                                                                                                                                                  |
| `defaultValue`     | `FieldPathValue<TFieldValues, TName>`                                            | —               | The field's default value, when the form's `defaultValues` gives it none. It's React Hook Form's, not the control's uncontrolled `defaultValue`: the form holds the value either way. Prefer `defaultValues` on `useForm`, which `reset` goes back to.                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `shouldUnregister` | `boolean`                                                                        | `false`         | Drops the field's value from the form when the control unmounts.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `disabled`         | `boolean`                                                                        | `false`         | Disables the control. As in React Hook Form, a disabled field is left out of the submitted values and its `rules` are skipped. A `schema` still checks the whole form, so it has to accept the value a disabled field holds. A disabled `Fieldset` around the control does the same, whatever this is: the browser disables the control either way.                                                                                                                                                                                                                                                                                                                                                |
| `data`             | `(string \| ComboboxItemData)[]`                                                 | —               | **Required.** The items, for a Combobox that renders the field, the menu, the list, the groups and the empty message itself. A string is an item whose label is its value, and an object is `{ value, label?, disabled?, group? }`. Typing filters the items by label, ignoring case, and inside a `LocaleProvider` with a `locale`, ignoring accents too where that language does, so "cafe" finds "Café". The Combobox keeps the value. Leave it out to build the Combobox from parts.                                                                                                                                                                                                           |
| `multiple`         | `boolean`                                                                        | `false`         | Several values can be picked. The list stays open after a pick, it's `aria-multiselectable`, and each item's `checked` is its `aria-selected`. With `data`, the value is an array, and the picks show as tags under the field, inside its Field, each with a button that takes it off. The field's description lists them, since its text is the search.                                                                                                                                                                                                                                                                                                                                           |
| `onChange`         | `(value: string \| null) => void` \| `(value: string[]) => void`                 | —               | Called with the new value, with `data`, when a pick, a tag's button or a field left empty changes it: an item's `value` or `null`, or with `multiple` the array.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `ariaCloseLabel`   | `string`                                                                         | —               | Names each tag's button, in place of "Remove" and the item's label, as Taginput's does. The button is then described by its tag's label, so it still says which tag it takes off.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `placeholder`      | `string`                                                                         | —               | The field's placeholder, with `data`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `empty`            | `React.ReactNode`                                                                | —               | What the menu shows in place of the list, with `data`, when nothing matches the typing, such as "No countries match". It's announced the way `Combobox.Empty` is. Without it, the menu closes while nothing matches.                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `itemTemplate`     | `(item: ComboboxItemData) => React.ReactNode`                                    | —               | Renders an item's content, with `data`, in place of its label. It's handed the item from `data`, a string there arriving as `{ value, label }`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `required`         | `boolean`                                                                        | `false`         | A value is needed, with `data`. The field is `required` while nothing is picked, so the browser's own check stops the form the way it does for Autocomplete's field, and it's `aria-required` the whole time. The check reads the field's text, which Enter, the list closing or leaving the field puts back to the pick.                                                                                                                                                                                                                                                                                                                                                                          |
| `form`             | `string`                                                                         | —               | The id of the form the value posts with, with `data`, for a field outside it. It goes on the hidden inputs, and on the field so that form checks `required` too.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `id`               | `React.HTMLAttributes<HTMLElement>['id']`                                        | —               | The field's `id`, with `data`, which the label then points at, and so can a label of your own. Built from parts, it lands on `div.combobox`, so give `Combobox.Input` the `id` instead.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `aria-label`       | `React.AriaAttributes['aria-label']`                                             | —               | Names the field and the list, with `data`, in place of a `label`. Built from parts, it lands on `div.combobox`, so put it on `Combobox.Input`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `aria-labelledby`  | `React.AriaAttributes['aria-labelledby']`                                        | —               | The ids of what names the field and the list, with `data`, in place of a `label`. Built from parts, it lands on `div.combobox`, so put it on `Combobox.Input`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `children`         | `never`                                                                          | —               | With `data`, the Combobox renders its own parts.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `label`            | `React.ReactNode`                                                                | —               | The field's label, which names `Combobox.Input` through `htmlFor`, and the list through `aria-labelledby`. Dropped inside an outer `Field`, whose label names both instead when it points at the field. When `Combobox.Input` has an `id` of its own, server markup names the field through `aria-labelledby` until the page hydrates and the label's `for` catches up.                                                                                                                                                                                                                                                                                                                            |
| `labelProps`       | `React.LabelHTMLAttributes<HTMLLabelElement> & { [key: string]: unknown; }`      | —               | Props for the label element. An explicit `htmlFor` takes over the association: give `Combobox.Input` the same `id`, and the list is still named after the label.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `open`             | `boolean`                                                                        | —               | Controlled open state. When set, opening and closing only report through `onOpenChange`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `defaultOpen`      | `boolean`                                                                        | `false`         | Initial open state when uncontrolled.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `onOpenChange`     | `(open: boolean) => void`                                                        | —               | Called with the open state asked for: `true` from typing, a click in the field or Down Arrow, and `false` from Escape, Tab, a pick with one value, focus leaving or a press outside. Fires in controlled and uncontrolled use.                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `onSelect`         | `(value: string) => void`                                                        | —               | Called with an item's `value` when it's picked with Enter or a click. A disabled item is never picked. With `data`, `onChange` reports the value that follows. Built from parts, the Combobox keeps no value and doesn't change the text in the field: update yours here.                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `keepFirst`        | `boolean`                                                                        | `false`         | Highlights the first enabled item whenever the list opens or its items change, so Enter picks the top match. It only highlights: leaving the field still picks nothing, and so does Tab.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `inline`           | `boolean`                                                                        | `false`         | The list is always on screen, in the flow under the field, as in a Popover or a page panel. There's no menu, so nothing closes it, and Escape goes to whatever is around it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `position`         | `'bottom-left'` \| `'bottom-right'` \| `'top-left'` \| `'top-right'` \| `'auto'` | `'bottom-left'` | Where the menu opens against the field: below (`bottom-*`) or above (`top-*`), lined up with its left or right edge. `auto` picks the one that keeps the list in the viewport, preferring below. The same union Popover takes. Left out, it opens below and lines up with the field's start edge, which is its right edge on a right-to-left page, so a menu wider than the field doesn't hang off the screen. A corner you pass stays physical, so `bottom-left` lines up the left edges on either page. A panel that would run past the viewport's left or right edge keeps its corner and moves sideways, just far enough to fit or, wider than the viewport, to the edge its text starts from. |
| `appendToBody`     | `boolean`                                                                        | `false`         | Renders the menu through `Portal`, into the `portalContainer` a `ConfigProvider` sets, else the overlay it's in that takes its popups, such as a `Modal`, else `document.body`, fixed to the viewport at the field, so a container that clips its overflow can't cut it off. It then shows from the commit after hydration, never in server markup. Theming variables set on an ancestor reach it only when the portal's container is inside that ancestor, as with Popover.                                                                                                                                                                                                                       |
| `size`             | `'small'` \| `'medium'` \| `'large'`                                             | —               | Sizes the field and the items together.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `labelSize`        | `'small'` \| `'normal'` \| `'medium'` \| `'large'`                               | —               | Size for the label (used in horizontal layouts).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `horizontal`       | `boolean`                                                                        | `false`         | Horizontal field layout.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `message`          | `React.ReactNode`                                                                | —               | Help or validation text under the widget. It describes the control its label names through `aria-describedby`, so a screen reader reads it there.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `messageColor`     | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'`  | —               | Bulma color for the message.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `fieldClassName`   | `string`                                                                         | —               | Additional CSS classes for the Field wrapper.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `className`        | `string`                                                                         | —               | Additional CSS classes.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `ref`              | `React.Ref`                                                                      | —               | Forwarded to the underlying element.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `...`              | All standard `<div>` attributes and Bulma helper props                           | —               | See [Helper Props](../helpers/usebulmaclasses.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |

**Types:**

- `ComboboxItemData`: One item in a Combobox's `data`. A string there is an item whose label is its value. Its fields:
  - `value`: `string` — **Required.** What `onSelect` and `onChange` hand back, and what `name` posts. Unique within the Combobox.
  - `label`: `string` — What the item shows, and what typing matches. The `value` when it's left out.
  - `disabled`: `boolean` — Can't be picked. The arrows still reach it, so a screen reader user finds it.
  - `group`: `string` — The heading the item goes under. Groups show in the order `data` first names them, and the items with no group show together where the first of them is.

<!-- /bestax:generated props -->
