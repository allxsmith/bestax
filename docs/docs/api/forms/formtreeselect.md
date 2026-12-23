---
title: FormTreeSelect
sidebar_label: FormTreeSelect
sidebar_position: 27
description: "The `FormTreeSelect` component is a `TreeSelect` bound to a field of a form: the form holds the picked item's value, or an array of the checked ones, and the field's error shows as its own `color` and `message`."
keywords:
  - tree select
  - hierarchy
  - nested options
  - validation
  - React Hook Form
  - zod
---

# FormTreeSelect

## Overview

<!-- bestax:generated overview -->

The `FormTreeSelect` component is a `TreeSelect` bound to a field of a form: the form holds the picked item's value, or an array of the checked ones, and the field's error shows as its own `color` and `message`.

<!-- /bestax:generated overview -->

It comes from `@allxsmith/bestax-forms`, and it's a [`TreeSelect`](../form/treeselect.md) with
the wiring done. It takes every prop `TreeSelect` takes except `value` and `defaultValue`, which
the form holds now, and `name` says which field of the form it is.

---

## Import

<!-- bestax:generated import -->

```tsx
import { FormTreeSelect } from '@allxsmith/bestax-forms';
```

<!-- /bestax:generated import -->

[`Form`](./form.md#import) has the install command.

---

## Usage

### Basic Usage

The field holds the picked item's `value`, or `null` with nothing picked. A user can only go back to
nothing with `clearable`.

```tsx live
import { z } from 'zod';

function Move() {
  const schema = z.object({
    folder: z
      .string()
      .nullable()
      .refine(folder => folder !== null, 'Pick a folder'),
  });
  const form = useForm({ schema, defaultValues: { folder: null } });
  const [moved, setMoved] = useState('');

  return (
    <Form
      form={form}
      aria-label="Move"
      onSubmit={values => setMoved(values.folder)}
    >
      <FormTreeSelect
        name="folder"
        label="Save to"
        placeholder="Pick a folder"
        clearable
        data={[
          {
            value: 'docs',
            label: 'Documents',
            children: [
              { value: 'invoices', label: 'Invoices' },
              { value: 'taxes', label: 'Taxes' },
            ],
          },
          { value: 'photos', label: 'Photos' },
        ]}
      />
      <FormSubmit>Move</FormSubmit>
      <Paragraph mt="3" role="status">
        {moved && `Moved to ${moved}.`}
      </Paragraph>
    </Form>
  );
}
```

### Checkboxes

In the checkbox modes the field holds an array, shaped by `checkedStrategy` as on
[`TreeSelect`](../form/treeselect.md). Write `selectionMode` as a literal, since TypeScript reads
the field's type from it.

```tsx live
import { z } from 'zod';

function Backup() {
  const schema = z.object({
    folders: z.array(z.string()).min(1, 'Pick at least one folder'),
  });
  const form = useForm({ schema, defaultValues: { folders: [] } });

  return (
    <Form form={form} aria-label="Backup" onSubmit={() => {}}>
      <FormTreeSelect
        name="folders"
        label="Back up"
        selectionMode="checkbox"
        checkedStrategy="parent"
        data={[
          {
            value: 'docs',
            label: 'Documents',
            children: [
              { value: 'invoices', label: 'Invoices' },
              { value: 'taxes', label: 'Taxes' },
            ],
          },
          { value: 'photos', label: 'Photos' },
        ]}
      />
      <FormSubmit>Save</FormSubmit>
    </Form>
  );
}
```

### Typing the Name

With `control={form.control}`, `name` is held to the form's string fields, nullable ones included, and in the
checkbox modes to its string array fields, as
[`FormInput`](./forminput.md#typing-the-name)'s is.

---

## Accessibility

- **The error is the field's description,** tied to it with `aria-describedby`, so a screen reader
  reads it after the label.
- **`aria-invalid` is set on the field while there is an error,** and its border turns red.
- **A failed submit moves focus to the field** when it's the first one with an error. The panel stays
  closed.
- **Opening the panel counts as a blur today,** since focus moves into it and `TreeSelect` reports
  that. With `mode: 'onBlur'` or `'onTouched'`, an empty required field shows its error while the
  user is still picking, and the pick clears it.
- Everything on the [`TreeSelect` page](../form/treeselect.md#accessibility) applies.

---

## Related Components

- [`TreeSelect`](../form/treeselect.md): The control it binds, with every prop it takes.
- [`FormCascader`](./formcascader.md): The same data, a column per level.
- [`FormCombobox`](./formcombobox.md): A flat list you can type in.
- [`Form`](./form.md): The form a field binds to.
- [`useForm`](./useform.md): Holds the values and validates them.
- [`FormField`](./formfield.md): Binds a control that has no bound component.

---

## Additional Resources

- [Storybook: FormTreeSelect Stories](https://bestax.io/storybook/?path=/story/forms-formtreeselect--default)
- [React Hook Form: `useController`](https://react-hook-form.com/docs/usecontroller)

---

## Props

<!-- bestax:generated props -->

| Prop                | Type                                                                             | Default         | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ------------------- | -------------------------------------------------------------------------------- | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `onChange`          | `(value: string \| null) => void` \| `(value: string[]) => void`                 | —               | Called with the picked item's value, or `null` when it's cleared, before the form gets it. A form reset doesn't call it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `name`              | `FieldPath<TFieldValues>`                                                        | —               | **Required.** The field's name in the form's values, dotted for a nested one (`address.city`). When `control` is passed, or the type arguments are, it's held to the fields whose value fits this control, so a typo or a field of another type fails the build. With neither, any string is taken.                                                                                                                                                                                                                                                                                                                                                                             |
| `control`           | `Control<TFieldValues, any, TTransformedValues>`                                 | —               | The form's `control`, as `useForm` returns it. Inside a `Form` it's optional, and passing it is what types `name`. Outside a `Form` it's required.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `rules`             | `UseFormFieldOptions<TFieldValues, TName, TTransformedValues>['rules']`          | —               | React Hook Form's validation rules for this field (`required`, `minLength`, `pattern`, `validate` and the rest), for a form with no `schema`. A form with a `schema` validates with that and skips those checks. It still reads `deps`, the names of the fields to check again when this one changes, for an error that depends on both, and still calls `onChange` and `onBlur`.                                                                                                                                                                                                                                                                                               |
| `defaultValue`      | `FieldPathValue<TFieldValues, TName>`                                            | —               | The field's default value, when the form's `defaultValues` gives it none. It's React Hook Form's, not the control's uncontrolled `defaultValue`: the form holds the value either way. Prefer `defaultValues` on `useForm`, which `reset` goes back to.                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `shouldUnregister`  | `boolean`                                                                        | `false`         | Drops the field's value from the form when the control unmounts.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `disabled`          | `boolean`                                                                        | `false`         | Disables the control. As in React Hook Form, a disabled field is left out of the submitted values and its `rules` are skipped. A `schema` still checks the whole form, so it has to accept the value a disabled field holds. A disabled `Fieldset` around the control does the same, whatever this is: the browser disables the control either way.                                                                                                                                                                                                                                                                                                                             |
| `selectionMode`     | `'single'` \| `'checkbox'` \| `'checkbox-independent'`                           | `'single'`      | `'single'`: one item, picked with Enter, Space or a click on its row. `'checkbox'`: any number, with a box on every item. A check reaches every enabled item under it, and a parent with some of them checked is mixed. `'checkbox-independent'`: any number, each box checking its own item, so a parent means the parent alone (Mantine's and Ant Design's `checkStrictly`). The checkbox modes show the value as tags. In every mode, a Space typed during a type-ahead search joins it instead when an item starts with what's been typed and a space.                                                                                                                      |
| `parentsSelectable` | `boolean`                                                                        | `true`          | A parent's row picks the parent. `false` makes the row, Enter and Space open it instead, so only leaves are picked. Cascader, which takes the same `data`, defaults to `false`, as Ant Design's does, since a column per level is how its parents are opened.                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `closeOnSelect`     | `boolean`                                                                        | `true`          | Closes the panel after a pick and puts focus back on the field.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `checkedStrategy`   | `'child'` \| `'parent'` \| `'all'`                                               | `'child'`       | What a checked branch puts in the value, in `'checkbox'`: `'child'` its leaves, `'parent'` its topmost checked item, `'all'` every checked item, parents included. A checked disabled item is in all three, since only its own value checks it. It shapes the value a check, an uncheck, a tag's button or the clear button makes, which `onChange` reports, and not `defaultValue`, a value you pass or the one a form reset puts back. The tags and the hidden inputs show the value as it's held, so a value you pass shows as you pass it, and a branch that loads later changes nothing the form posts. `'checkbox-independent'` always reports exactly the checked items. |
| `ariaCloseLabel`    | `string`                                                                         | —               | Names each tag's button, in place of "Remove" and the item's label, as on Combobox.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `data`              | `TreeItemData[]`                                                                 | —               | **Required.** The tree, as nodes nested through `children`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `label`             | `React.ReactNode`                                                                | —               | The field's label, which names the field through `htmlFor`, and the panel and the tree in it through `aria-labelledby`. Dropped inside an outer `Field`, whose label names them instead.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `id`                | `React.HTMLAttributes<HTMLElement>['id']`                                        | —               | The field's `id`, which the label then points at. The panel's is this one with `-panel` after it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `aria-label`        | `React.AriaAttributes['aria-label']`                                             | —               | Names the field, and the panel and the tree, in place of a `label`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `aria-labelledby`   | `React.AriaAttributes['aria-labelledby']`                                        | —               | The ids of what names the field, and the panel and the tree, in place of a `label`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `aria-describedby`  | `React.AriaAttributes['aria-describedby']`                                       | —               | The ids of what describes the field, ahead of the tags.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `expanded`          | `string[]`                                                                       | —               | The open branches' values when you hold the state, as TreeView's `expanded`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `defaultExpanded`   | `string[]`                                                                       | —               | The branches open to begin with, when TreeSelect holds its own state.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `onExpandedChange`  | `(expanded: string[]) => void`                                                   | —               | Called with the new list whenever a branch opens or closes, opening the panel on the picked item's branch included. Fetch a lazy branch's children from here. The branches a search opens aren't in it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `open`              | `boolean`                                                                        | —               | Whether the panel is open, controlled: opening and closing then only call `onOpenChange`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `defaultOpen`       | `boolean`                                                                        | `false`         | The panel is open to begin with.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `onOpenChange`      | `(open: boolean) => void`                                                        | —               | Called with the new state when the panel opens or closes.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `searchable`        | `boolean`                                                                        | `false`         | Puts a search box at the top of the panel. It matches labels, keeps a match's ancestors and the nodes under it, and opens every branch with a match. A printable key on the field opens the panel with it in the box, and the search empties when the panel closes.                                                                                                                                                                                                                                                                                                                                                                                                             |
| `query`             | `string`                                                                         | —               | The search text when you hold the state.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `defaultQuery`      | `string`                                                                         | —               | The search text to begin with.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `onQueryChange`     | `(query: string) => void`                                                        | —               | Called with the search text as it changes.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `filter`            | `(query: string, item: TreeItemData, path: TreeItemData[]) => boolean`           | —               | Whether a node matches the search, in place of the locale-aware match on its label. It's handed the search text trimmed, the node, and its path from the top node down, the node last, as Cascader's `filter` is. A match's ancestors stay either way. The search runs again when the search text or `data` changes, not when only this does, so one written inline costs nothing.                                                                                                                                                                                                                                                                                              |
| `empty`             | `React.ReactNode`                                                                | —               | What the panel shows when the search matches nothing, such as "No folders match". Announced once.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `itemTemplate`      | `(item: TreeItemData) => React.ReactNode`                                        | —               | Renders a row's content in place of its label. The field and the tags still show the label.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `placeholder`       | `string`                                                                         | —               | What the field shows while nothing is picked.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `form`              | `string`                                                                         | —               | The id of the form the hidden inputs belong to, when it isn't an ancestor.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `required`          | `boolean`                                                                        | `false`         | A value is needed: the field is `aria-required`, and the form won't submit while nothing is picked. The browser's message points at the field, which shows focus, and the next key goes to it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `clearable`         | `boolean`                                                                        | `false`         | Shows a clear button at the field's inline end while something it can take off is picked. It leaves checked disabled items, which no control unchecks.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `color`             | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'`  | —               | Bulma color modifier for the field.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `size`              | `'small'` \| `'medium'` \| `'large'`                                             | —               | The field's size, which the tree in the panel follows.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `isRounded`         | `boolean`                                                                        | `false`         | Rounds the field's corners (Bulma's `is-rounded`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `position`          | `'bottom-left'` \| `'bottom-right'` \| `'top-left'` \| `'top-right'` \| `'auto'` | `'bottom-left'` | Where the panel opens against the field, as on the pickers. Left out, it opens below and lines up with the field's start edge, which is its right edge on a right-to-left page. A corner you pass stays physical, so `bottom-left` lines up the left edges either way. A panel that would run past the viewport's left or right edge keeps its corner and moves sideways, just far enough to fit or, wider than the viewport, to the edge its text starts from.                                                                                                                                                                                                                 |
| `appendToBody`      | `boolean`                                                                        | `false`         | Renders the panel through a portal, into a `ConfigProvider`'s `portalContainer`, else the overlay it's in that takes its popups, such as a `Modal`, else `document.body`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `labels`            | `TreeSelectLabels`                                                               | —               | The visible and accessible strings, in your app's language.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `labelSize`         | `'small'` \| `'normal'` \| `'medium'` \| `'large'`                               | —               | Size for the label (used in horizontal layouts).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `labelProps`        | `React.LabelHTMLAttributes<HTMLLabelElement> & { [key: string]: unknown; }`      | —               | Props for the label element.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `horizontal`        | `boolean`                                                                        | `false`         | Horizontal field layout.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `message`           | `React.ReactNode`                                                                | —               | Help or validation text under the widget. It describes the control its label names through `aria-describedby`, so a screen reader reads it there.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `messageColor`      | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'`  | —               | Bulma color for the message.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `fieldClassName`    | `string`                                                                         | —               | Additional CSS classes for the Field wrapper.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `className`         | `string`                                                                         | —               | Additional CSS classes.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `ref`               | `React.Ref`                                                                      | —               | Forwarded to the underlying element.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `...`               | All standard `<div>` attributes and Bulma helper props                           | —               | See [Helper Props](../helpers/usebulmaclasses.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |

**Types:**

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
- `TreeSelectLabels`: The visible and accessible strings, in your app's language. Its fields:
  - `choose`: `string` — Names the panel and the tree in it. Default `the field's label`.
  - `search`: `string` — Names the search box. Default `'Search'`.
  - `clear`: `string` — Names the clear button. Default `'Clear'`.
  - `loading`: `string` — What a loading branch's row says, as on TreeView. Default `'Loading…'`.
  - `retry`: `string` — The Retry button's text on a failed load's row, as on TreeView. Default `'Retry'`.
  - `loadingAnnouncement`: `(name: string) => string` — What the live region says when an open branch starts loading, built from its name, as on TreeView. Default `` name => `Loading ${name}` ``.
  - `loadedAnnouncement`: `(name: string) => string` — What the live region says when that load finishes, as on TreeView. Default `` name => `${name} loaded` ``.

<!-- /bestax:generated props -->
