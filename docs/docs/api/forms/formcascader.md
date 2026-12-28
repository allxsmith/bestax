---
title: FormCascader
sidebar_label: FormCascader
sidebar_position: 28
description: "The `FormCascader` component is a `Cascader` bound to a field of a form: the form holds the picked item's value, and the field's error shows as its own `color` and `message`."
keywords:
  - cascader
  - nested options
  - location picker
  - validation
  - React Hook Form
  - zod
---

# FormCascader

## Overview

<!-- bestax:generated overview -->

The `FormCascader` component is a `Cascader` bound to a field of a form: the form holds the picked item's value, and the field's error shows as its own `color` and `message`.

<!-- /bestax:generated overview -->

It comes from `@allxsmith/bestax-forms`, and it's a [`Cascader`](../form/cascader.md) with the
wiring done. It takes every prop `Cascader` takes except `value` and `defaultValue`, which the form
holds now, and `name` says which field of the form it is.

---

## Import

<!-- bestax:generated import -->

```tsx
import { FormCascader } from '@allxsmith/bestax-forms';
```

<!-- /bestax:generated import -->

[`Form`](./form.md#import) has the install command.

---

## Usage

### Basic Usage

The field holds the picked item's own `value`, not the path to it, or `null` with nothing picked. A
user can only go back to nothing with `clearable`.

```tsx live
import { z } from 'zod';

function Office() {
  const schema = z.object({
    city: z
      .string()
      .nullable()
      .refine(city => city !== null, 'Pick a city'),
  });
  const form = useForm({ schema, defaultValues: { city: null } });
  const [saved, setSaved] = useState('');

  return (
    <Form
      form={form}
      aria-label="Office"
      onSubmit={values => setSaved(values.city)}
    >
      <FormCascader
        name="city"
        label="City"
        placeholder="Pick a city"
        clearable
        data={[
          {
            value: 'germany',
            label: 'Germany',
            children: [
              { value: 'berlin', label: 'Berlin' },
              { value: 'hamburg', label: 'Hamburg' },
            ],
          },
          {
            value: 'japan',
            label: 'Japan',
            children: [{ value: 'kyoto', label: 'Kyoto' }],
          },
        ]}
      />
      <FormSubmit>Save</FormSubmit>
      <Paragraph mt="3" role="status">
        {saved && `Saved ${saved}.`}
      </Paragraph>
    </Form>
  );
}
```

### An Optional Field

Leave the `refine` out and the field can be submitted empty, as `null`.

```tsx live
import { z } from 'zod';

function Trip() {
  const schema = z.object({ stop: z.string().nullable() });
  const form = useForm({ schema, defaultValues: { stop: 'kyoto' } });

  return (
    <Form form={form} aria-label="Trip" onSubmit={() => {}}>
      <FormCascader
        name="stop"
        label="Stop on the way"
        message="Clear it to fly direct"
        clearable
        data={[
          {
            value: 'germany',
            label: 'Germany',
            children: [
              { value: 'berlin', label: 'Berlin' },
              { value: 'hamburg', label: 'Hamburg' },
            ],
          },
          {
            value: 'japan',
            label: 'Japan',
            children: [{ value: 'kyoto', label: 'Kyoto' }],
          },
        ]}
      />
      <FormSubmit>Save</FormSubmit>
    </Form>
  );
}
```

### Typing the Name

With `control={form.control}`, `name` is held to the form's string fields, nullable ones included, as
[`FormInput`](./forminput.md#typing-the-name)'s is.

---

## Accessibility

- **The error is the field's description,** tied to it with `aria-describedby`, so a screen reader
  reads it after the label.
- **`aria-invalid` is set on the field while there is an error,** and its border turns red.
- **A failed submit moves focus to the field** when it's the first one with an error. The panel stays
  closed.
- **The field counts as touched once focus leaves the whole control,** not as it moves into the
  panel. This needs `@allxsmith/bestax-bulma` 5.93.1 or newer.
- Everything on the [`Cascader` page](../form/cascader.md#accessibility) applies.

---

## Related Components

- [`Cascader`](../form/cascader.md): The control it binds, with every prop it takes.
- [`FormTreeSelect`](./formtreeselect.md): The same data, as a tree, with several picks.
- [`FormSelect`](./formselect.md): A native select.
- [`Form`](./form.md): The form a field binds to.
- [`useForm`](./useform.md): Holds the values and validates them.
- [`FormField`](./formfield.md): Binds a control that has no bound component.

---

## Additional Resources

- [Storybook: FormCascader Stories](https://bestax.io/storybook/?path=/story/forms-formcascader--default)
- [React Hook Form: `useController`](https://react-hook-form.com/docs/usecontroller)

---

## Props

<!-- bestax:generated props -->

| Prop                | Type                                                                             | Default         | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ------------------- | -------------------------------------------------------------------------------- | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `onChange`          | `(value: string \| null) => void`                                                | —               | Called with the picked node's value, or `null` when it's cleared, before the form gets it. The field shows its path. A form reset doesn't call it.                                                                                                                                                                                                                                                                                                                        |
| `name`              | `FieldPath<TFieldValues>`                                                        | —               | **Required.** The field's name in the form's values, dotted for a nested one (`address.city`). When `control` is passed, or the type arguments are, it's held to the fields whose value fits this control, so a typo or a field of another type fails the build. With neither, any string is taken.                                                                                                                                                                       |
| `control`           | `Control<TFieldValues, any, TTransformedValues>`                                 | —               | The form's `control`, as `useForm` returns it. Inside a `Form` it's optional, and passing it is what types `name`. Outside a `Form` it's required.                                                                                                                                                                                                                                                                                                                        |
| `rules`             | `UseFormFieldOptions<TFieldValues, TName, TTransformedValues>['rules']`          | —               | React Hook Form's validation rules for this field (`required`, `minLength`, `pattern`, `validate` and the rest), for a form with no `schema`. A form with a `schema` validates with that and skips those checks. It still reads `deps`, the names of the fields to check again when this one changes, for an error that depends on both, and still calls `onChange` and `onBlur`.                                                                                         |
| `defaultValue`      | `FieldPathValue<TFieldValues, TName>`                                            | —               | The field's default value, when the form's `defaultValues` gives it none. It's React Hook Form's, not the control's uncontrolled `defaultValue`: the form holds the value either way. Prefer `defaultValues` on `useForm`, which `reset` goes back to.                                                                                                                                                                                                                    |
| `shouldUnregister`  | `boolean`                                                                        | `false`         | Drops the field's value from the form when the control unmounts.                                                                                                                                                                                                                                                                                                                                                                                                          |
| `disabled`          | `boolean`                                                                        | `false`         | Disables the control. As in React Hook Form, a disabled field is left out of the submitted values and its `rules` are skipped. A `schema` still checks the whole form, so it has to accept the value a disabled field holds. A disabled `Fieldset` around the control does the same, whatever this is: the browser disables the control either way.                                                                                                                       |
| `data`              | `TreeItemData[]`                                                                 | —               | **Required.** The tree, as nodes nested through `children`. The same nodes TreeSelect takes.                                                                                                                                                                                                                                                                                                                                                                              |
| `label`             | `React.ReactNode`                                                                | —               | The field's label, which names the field through `htmlFor`, and the panel and its first column through `aria-labelledby`. Dropped inside an outer `Field`, whose label names them instead.                                                                                                                                                                                                                                                                                |
| `id`                | `React.HTMLAttributes<HTMLDivElement>['id']`                                     | —               | The field's `id`, which the label then points at. The panel's is this one with `-panel` after it.                                                                                                                                                                                                                                                                                                                                                                         |
| `aria-label`        | `React.AriaAttributes['aria-label']`                                             | —               | Names the field, and the panel and its first column, in place of a `label`.                                                                                                                                                                                                                                                                                                                                                                                               |
| `aria-labelledby`   | `React.AriaAttributes['aria-labelledby']`                                        | —               | The ids of what names the field, and the panel and its first column, in place of a `label`.                                                                                                                                                                                                                                                                                                                                                                               |
| `aria-describedby`  | `React.AriaAttributes['aria-describedby']`                                       | —               | The ids of what describes the field.                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `parentsSelectable` | `boolean`                                                                        | `false`         | A parent can be picked too: its row, Enter and Space pick it, and Right or its chevron opens its column. Without it, only leaves are picked, and a parent's row, Enter and Space open its column. TreeSelect, which takes the same `data`, defaults to `true`, as Ant Design's does, so moving a field from one to the other means setting this to keep what it picks.                                                                                                    |
| `closeOnSelect`     | `boolean`                                                                        | `true`          | Closes the panel after a pick and puts focus back on the field.                                                                                                                                                                                                                                                                                                                                                                                                           |
| `expanded`          | `string[]`                                                                       | —               | The values of the items whose columns are open, which is the open path, when you hold the state. Opening the panel opens the picked node's path and reports it through `onExpandedChange`: at once for a click or a key, and only once the panel is on the page when you open it yourself, with `open` or `defaultOpen`. So when you hold this and open the panel yourself, set it to the path you want open.                                                             |
| `defaultExpanded`   | `string[]`                                                                       | `[]`            | The path open to begin with, when the Cascader holds its own state.                                                                                                                                                                                                                                                                                                                                                                                                       |
| `onExpandedChange`  | `(expanded: string[]) => void`                                                   | —               | Called with the new path whenever a column opens or closes, opening the panel on the picked node's path included. Fetch a lazy column's items from here.                                                                                                                                                                                                                                                                                                                  |
| `open`              | `boolean`                                                                        | —               | Whether the panel is open, controlled: opening and closing then only call `onOpenChange`.                                                                                                                                                                                                                                                                                                                                                                                 |
| `defaultOpen`       | `boolean`                                                                        | `false`         | The panel is open to begin with.                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `onOpenChange`      | `(open: boolean) => void`                                                        | —               | Called with the new state when the panel opens or closes.                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `searchable`        | `boolean`                                                                        | `false`         | Puts a search box at the top of the panel. While it has text, the columns give way to a list of matching paths, leaves only unless `parentsSelectable`. A printable key on the field opens the panel with it in the box, and the search empties when the panel closes.                                                                                                                                                                                                    |
| `query`             | `string`                                                                         | —               | The search text when you hold the state.                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `defaultQuery`      | `string`                                                                         | `''`            | The search text to begin with.                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `onQueryChange`     | `(query: string) => void`                                                        | —               | Called with the search text as it changes.                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `filter`            | `(query: string, item: TreeItemData, path: TreeItemData[]) => boolean`           | —               | Whether a path matches the search, in place of the locale-aware match on any of its labels. It's handed the search text trimmed, the node offered, and its path from the top node down, the node last, as TreeSelect's `filter` is. The search runs again when the search text or `data` changes, not when only this does, so one written inline costs nothing.                                                                                                           |
| `empty`             | `React.ReactNode`                                                                | —               | What the panel shows when the search matches nothing, such as "No cities match". Announced once.                                                                                                                                                                                                                                                                                                                                                                          |
| `itemTemplate`      | `(item: TreeItemData) => React.ReactNode`                                        | —               | Renders a row's content in place of its label. The field and search results still show the labels.                                                                                                                                                                                                                                                                                                                                                                        |
| `placeholder`       | `string`                                                                         | —               | What the field shows while nothing is picked.                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `form`              | `string`                                                                         | —               | The id of the form the hidden input belongs to, when it isn't an ancestor.                                                                                                                                                                                                                                                                                                                                                                                                |
| `required`          | `boolean`                                                                        | `false`         | A value is needed: the field is `aria-required`, and the form won't submit while nothing is picked. The browser's message points at the field, which shows focus, and the next key goes to it.                                                                                                                                                                                                                                                                            |
| `clearable`         | `boolean`                                                                        | `false`         | Shows a clear button at the field's inline end while something is picked.                                                                                                                                                                                                                                                                                                                                                                                                 |
| `color`             | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'`  | —               | Bulma color modifier for the field.                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `size`              | `'small'` \| `'medium'` \| `'large'`                                             | —               | The field's size, which the columns follow.                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `isRounded`         | `boolean`                                                                        | `false`         | Rounds the field's corners (Bulma's `is-rounded`).                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `position`          | `'bottom-left'` \| `'bottom-right'` \| `'top-left'` \| `'top-right'` \| `'auto'` | `'bottom-left'` | Where the panel opens against the field, as on the pickers. Left out, it opens below and lines up with the field's start edge, which is its right edge on a right-to-left page. A corner you pass stays physical, so `bottom-left` lines up the left edges either way. A panel that would run past the viewport's left or right edge keeps its corner and moves sideways, just far enough to fit or, wider than the viewport, to the edge its text starts from.           |
| `appendToBody`      | `boolean`                                                                        | `false`         | Renders the panel through a portal, into a `ConfigProvider`'s `portalContainer`, else the overlay it's in that takes its popups, such as a `Modal`, else `document.body`.                                                                                                                                                                                                                                                                                                 |
| `labels`            | `CascaderLabels`                                                                 | —               | The visible and accessible strings, in your app's language.                                                                                                                                                                                                                                                                                                                                                                                                               |
| `labelSize`         | `'small'` \| `'normal'` \| `'medium'` \| `'large'`                               | —               | Size for the label (used in horizontal layouts).                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `labelProps`        | `React.LabelHTMLAttributes<HTMLLabelElement> & { [key: string]: unknown; }`      | —               | Props for the label element.                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `horizontal`        | `boolean`                                                                        | `false`         | Horizontal field layout.                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `message`           | `React.ReactNode`                                                                | —               | Help or validation text under the widget. It describes the control its label names through `aria-describedby`, so a screen reader reads it there. With `color="danger"`, or `messageColor="danger"` on a control with no `color` set, it's an error, so the control is also marked `aria-invalid`, except where only a group could take it, such as `Checkboxes`. Pass `aria-invalid={false}` for a red field that isn't invalid. An `aria-invalid` you pass always wins. |
| `messageColor`      | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'`  | —               | Bulma color for the message.                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `fieldClassName`    | `string`                                                                         | —               | Additional CSS classes for the Field wrapper.                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `className`         | `string`                                                                         | —               | Additional CSS classes.                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `ref`               | `React.Ref<HTMLInputElement>`                                                    | —               | Ref forwarded to the field, the read-only `<input role="combobox">`.                                                                                                                                                                                                                                                                                                                                                                                                      |
| `onFocus`           | `React.FocusEventHandler<HTMLDivElement>`                                        | —               | Called once, as focus comes into the control from outside it, and not as it moves between its parts: the field and its panel.                                                                                                                                                                                                                                                                                                                                             |
| `onBlur`            | `React.FocusEventHandler<HTMLDivElement>`                                        | —               | Called once, as focus leaves the control as a whole, and not as it moves between its parts: the field and its panel.                                                                                                                                                                                                                                                                                                                                                      |
| `...`               | All standard `<div>` attributes and Bulma helper props                           | —               | See [Helper Props](../helpers/usebulmaclasses.md)                                                                                                                                                                                                                                                                                                                                                                                                                         |

**Types:**

- `CascaderLabels`: The visible and accessible strings, in your app's language. Its fields:
  - `choose`: `string` — Names the panel and its first column. Default `the field's label`.
  - `search`: `string` — Names the search box and its results. Default `'Search'`.
  - `clear`: `string` — Names the clear button. Default `'Clear'`.
  - `separator`: `string` — Sits between the path's labels in the field and in search results. Default `' / '`.
  - `opens`: `string` — Describes an item that opens a column, since a listbox's option can't say it has items of its own. Default `'Opens a column'`.
  - `loading`: `string` — What a loading column's row says, as on TreeView. Default `'Loading…'`.
  - `retry`: `string` — The Retry button's text on a failed load's row, as on TreeView. Default `'Retry'`.
  - `loadingAnnouncement`: `(name: string) => string` — What the live region says when a column starts loading, built from the name of the item that opened it, as on TreeView. Default `` name => `Loading ${name}` ``.
  - `loadedAnnouncement`: `(name: string) => string` — What the live region says when that load finishes, as on TreeView. Default `` name => `${name} loaded` ``.
- `TreeItemData`: One node in a TreeSelect's `data`: Combobox's item fields plus TreeView.Item's, with `children` for the nodes under it. Its fields:
  - `value`: `string` — **Required.** What the value holds and `name` posts. Unique in the whole tree.
  - `label`: `string` — What the row, the field and the tags show, and what search matches. The `value` when it's left out.
  - `disabled`: `boolean` — Reachable, but never picked, checked, opened or closed.
  - `icon`: `React.ReactNode` — A picture before the label: an `Icon` name, or a node. Hidden from assistive tech.
  - `children`: `TreeItemData[]` — The nodes under this one.
  - `hasChildren`: `boolean` — Shows the node as a parent before its children are known, for a branch that loads when it opens.
  - `isLoading`: `boolean` — Its children are on their way: an open branch ends in a row that says so, and the live region says it too.
  - `loadError`: `React.ReactNode` — Its children didn't load: an open branch ends in this message, with a Retry button when there's an `onRetry`.
  - `onRetry`: `() => void` — Called by the Retry button on a failed load's row. Set `isLoading` while the retry runs.

<!-- /bestax:generated props -->
