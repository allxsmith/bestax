---
title: FormFile
sidebar_label: FormFile
sidebar_position: 63
description: "The `FormFile` component is a `File` bound to a field of a form: the form holds the picked files as an array, and the field's error shows as its own `color` and `message`."
keywords:
  - file input
  - upload
  - File
  - validation
  - React Hook Form
---

# FormFile

## Overview

<!-- bestax:generated overview -->

The `FormFile` component is a `File` bound to a field of a form: the form holds the picked files as an array, and the field's error shows as its own `color` and `message`.

<!-- /bestax:generated overview -->

It comes from `@allxsmith/bestax-forms`, and it's a [`File`](../form/file.md) with the wiring done.
It takes every prop `File` takes except `value` and `defaultValue`, which a file input can't have, and `name` says which field of the form it is.

---

## Import

<!-- bestax:generated import -->

```tsx
import { FormFile } from '@allxsmith/bestax-forms';
```

<!-- /bestax:generated import -->

[`Form`](./form.md#import) has the install command.

---

## Usage

### Basic Usage

The form holds a `File[]`, whether the control takes one file or several, and `[]` when nothing is
picked. Submit this one with no file.

```tsx live
import { z } from 'zod';

function ApplyForm() {
  const schema = z.object({
    cv: z.array(z.file()).min(1, 'Attach your CV'),
  });
  const form = useForm({ schema, defaultValues: { cv: [] } });
  const [sent, setSent] = useState('');

  return (
    <Form
      form={form}
      aria-label="Apply"
      onSubmit={values => setSent(values.cv[0].name)}
    >
      <FormFile name="cv" label="CV" accept=".pdf" hasName />
      <FormSubmit>Apply</FormSubmit>
      <Paragraph mt="3" role="status">
        {sent && `Sent ${sent}.`}
      </Paragraph>
    </Form>
  );
}
```

### Checking the Files

`accept` is a hint to the browser's file dialog, so check the type and the size in the schema.
`z.file()` has `max` and `min` for the size in bytes and `mime` for the type. As with a list of
tags, one file's error shows on the control as a whole.

```tsx live
import { z } from 'zod';

function PhotosForm() {
  const schema = z.object({
    photos: z
      .array(
        z
          .file()
          .max(1_000_000, 'Each photo has to be under 1 MB')
          .mime(['image/png', 'image/jpeg'], 'Only PNG and JPEG photos')
      )
      .max(3, 'Three photos at most'),
  });
  const form = useForm({ schema, defaultValues: { photos: [] } });

  return (
    <Form form={form} aria-label="Photos" onSubmit={() => {}}>
      <FormFile
        name="photos"
        label="Photos"
        accept="image/*"
        multiple
        hasName
      />
      <FormSubmit>Upload</FormSubmit>
    </Form>
  );
}
```

That runs in the browser, where anyone can get past it, so the server still checks every upload.

### Resetting

`form.reset()` empties the control along with the field.

```tsx live
function AvatarForm() {
  const form = useForm({ defaultValues: { avatar: [] } });

  return (
    <Form form={form} aria-label="Avatar" onSubmit={() => {}}>
      <FormFile name="avatar" label="Avatar" accept="image/*" hasName />
      <Button type="button" onClick={() => form.reset()}>
        Start over
      </Button>
    </Form>
  );
}
```

A `<button type="reset">` does the same, through the [`Form`](./form.md#resetting).

A browser doesn't let a page fill in a file input, so the control shows what the user picked and
nothing else. Files you give the form yourself, from `defaultValues` or `setValue`, are in the
form and get submitted, but the control shows none. Use a
[`FormDropzone`](./formdropzone.md) when the form starts with files, since it lists them.

### Typing the Name

With `control={form.control}`, `name` is held to the form's fields that hold a `File[]`, as
[`FormInput`](./forminput.md#typing-the-name)'s is to its string fields.

---

## Accessibility

- **The error is the input's description.** `File` ties its `message` to the file input with
  `aria-describedby`, so a screen reader reads the error after the label when the input takes
  focus.
- **`aria-invalid` is set on that input while the field has an error,** and the button turns red.
- **A failed submit moves focus to the input** when it's the first field with an error. It doesn't
  open the file dialog.
- **A reset puts a new, empty input in place of the old one,** so focus on the input itself is lost
  if the form resets while it's there. A reset from a button keeps focus on the button.
- Everything on the [`File` page](../form/file.md#accessibility) applies.

---

## Related Components

- [`File`](../form/file.md): The control it binds, with every prop it takes.
- [`Form`](./form.md): The form a field binds to.
- [`useForm`](./useform.md): Holds the values and validates them.
- [`FormDropzone`](./formdropzone.md): Files to drop, with a list and a way to remove each.
- [`FormField`](./formfield.md): Binds a control that has no bound component.

---

## Additional Resources

- [Storybook: FormFile Stories](https://bestax.io/storybook/?path=/story/forms-formfile--default)
- [React Hook Form: `useController`](https://react-hook-form.com/docs/usecontroller)

---

## Props

<!-- bestax:generated props -->

| Prop               | Type                                                                                                                               | Default | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`             | `FieldPath<TFieldValues>`                                                                                                          | —       | **Required.** The field's name in the form's values, dotted for a nested one (`address.city`). When `control` is passed, or the type arguments are, it's held to the fields whose value fits this control, so a typo or a field of another type fails the build. With neither, any string is taken.                                                                                                                                                                       |
| `control`          | `Control<TFieldValues, any, TTransformedValues>`                                                                                   | —       | The form's `control`, as `useForm` returns it. Inside a `Form` it's optional, and passing it is what types `name`. Outside a `Form` it's required.                                                                                                                                                                                                                                                                                                                        |
| `rules`            | `UseFormFieldOptions<TFieldValues, TName, TTransformedValues>['rules']`                                                            | —       | React Hook Form's validation rules for this field (`required`, `minLength`, `pattern`, `validate` and the rest), for a form with no `schema`. A form with a `schema` validates with that and skips those checks. It still reads `deps`, the names of the fields to check again when this one changes, for an error that depends on both, and still calls `onChange` and `onBlur`.                                                                                         |
| `defaultValue`     | `FieldPathValue<TFieldValues, TName>`                                                                                              | —       | The field's default value, when the form's `defaultValues` gives it none. It's React Hook Form's, not the control's uncontrolled `defaultValue`: the form holds the value either way. Prefer `defaultValues` on `useForm`, which `reset` goes back to.                                                                                                                                                                                                                    |
| `shouldUnregister` | `boolean`                                                                                                                          | `false` | Drops the field's value from the form when the control unmounts.                                                                                                                                                                                                                                                                                                                                                                                                          |
| `disabled`         | `boolean`                                                                                                                          | `false` | Disables the control. As in React Hook Form, a disabled field is left out of the submitted values and its `rules` are skipped. A `schema` still checks the whole form, so it has to accept the value a disabled field holds. A disabled `Fieldset` around the control does the same, whatever this is: the browser disables the control either way.                                                                                                                       |
| `label`            | `React.ReactNode`                                                                                                                  | —       | Field label. Automatically associated with the file input via `htmlFor` — uses your `id` when provided, otherwise a generated one. The input then has two labels (this one plus the wrapping `file-label`); assistive tech reads both. Dropped inside an outer `Field`, whose own label associates instead when that `Field` generates a target id (not `grouped`/`hasAddons`, no explicit `labelProps.htmlFor`) and you set no `id` here.                                |
| `labelProps`       | `React.LabelHTMLAttributes<HTMLLabelElement> & { [key: string]: unknown; }`                                                        | —       | Props for the label element. An explicit `htmlFor` here overrides the automatic association (no id is generated then).                                                                                                                                                                                                                                                                                                                                                    |
| `color`            | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'` \| `'black'` \| `'dark'` \| `'light'` \| `'white'` | —       | Bulma color modifier for the file input.                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `size`             | `'small'` \| `'medium'` \| `'large'`                                                                                               | —       | Size modifier for the file input.                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `isBoxed`          | `boolean`                                                                                                                          | `false` | Boxed file input.                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `isFullwidth`      | `boolean`                                                                                                                          | `false` | Whether the file input expands to full width.                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `isFullWidth`      | `boolean`                                                                                                                          | `false` | **Deprecated.** Use `isFullwidth` instead — `isFullwidth` wins if both are set. Whether the file input expands to full width.                                                                                                                                                                                                                                                                                                                                             |
| `isRight`          | `boolean`                                                                                                                          | `false` | Position the CTA on the right (with `hasName`).                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `isCentered`       | `boolean`                                                                                                                          | `false` | Center the file input within its container.                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `hasName`          | `boolean`                                                                                                                          | `false` | Show a file name area. Without `fileName` it shows what the user picked: the file's name, or a count when `multiple` lets them pick several (see `pickedFilesLabel`). Before a pick there is no name area, and the root takes Bulma's `is-empty`. A reset of the input's form clears the name, but clearing the input from code fires no change event and leaves it showing, so pass `fileName` to control the text then.                                                 |
| `buttonLabel`      | `React.ReactNode`                                                                                                                  | —       | Text on the file CTA button (defaults to "Choose a file…").                                                                                                                                                                                                                                                                                                                                                                                                               |
| `iconLeft`         | `React.ReactNode`                                                                                                                  | —       | Left icon element. It renders inside the `<label>` that names the file input, beside `buttonLabel`, so leave an `Icon` here unnamed (`<Icon name="upload" />`): it is then `aria-hidden`, while an `ariaLabel` would join the input's accessible name.                                                                                                                                                                                                                    |
| `iconRight`        | `React.ReactNode`                                                                                                                  | —       | Right icon element. Sits inside the same `<label>` as `iconLeft`, so the same applies: an `Icon` here with an `ariaLabel` joins the input's accessible name.                                                                                                                                                                                                                                                                                                              |
| `className`        | `string`                                                                                                                           | —       | Additional CSS classes to apply.                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `inputClassName`   | `string`                                                                                                                           | —       | Additional CSS classes for the `<input>`.                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `fileName`         | `string`                                                                                                                           | —       | Text for the file name area (with `hasName`), for a file chosen earlier or your own wording. Setting it takes over from the picked file's name; an empty string shows no name area.                                                                                                                                                                                                                                                                                       |
| `pickedFilesLabel` | `(count: number) => string`                                                                                                        | —       | Builds the text `hasName` shows when several files are picked, from their count, for localization. Default: `` `${count} files` ``, with the count written the way the `locale` of a `LocaleProvider` around it writes numbers. A single pick shows its file's name.                                                                                                                                                                                                      |
| `labelSize`        | `'small'` \| `'normal'` \| `'medium'` \| `'large'`                                                                                 | —       | Size for the label (used in horizontal layouts).                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `horizontal`       | `boolean`                                                                                                                          | `false` | Horizontal field layout.                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `message`          | `React.ReactNode`                                                                                                                  | —       | Help or validation text under the widget. It describes the control its label names through `aria-describedby`, so a screen reader reads it there. With `color="danger"`, or `messageColor="danger"` on a control with no `color` set, it's an error, so the control is also marked `aria-invalid`, except where only a group could take it, such as `Checkboxes`. Pass `aria-invalid={false}` for a red field that isn't invalid. An `aria-invalid` you pass always wins. |
| `messageColor`     | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'`                                                    | —       | Bulma color for the message.                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `fieldClassName`   | `string`                                                                                                                           | —       | Additional CSS classes for the Field wrapper.                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `ref`              | `React.Ref`                                                                                                                        | —       | Forwarded to the underlying element.                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `accept`           | `string`                                                                                                                           | —       | File types the picker offers, as the native attribute takes them (`.pdf`, `image/*`, `application/pdf`). Browsers apply it in the picker only: a file dropped on the input lands whatever its type, so check `files` in `onChange` when the type matters.                                                                                                                                                                                                                 |
| `onChange`         | `(event: React.ChangeEvent<HTMLInputElement>) => void`                                                                             | —       | Called when the user picks files, or drops them on the input. With the extras stylesheet loaded, a drop does what a pick does: it replaces what was picked and fires `input` and `change`. A drop of several files lands only with `multiple`.                                                                                                                                                                                                                            |
| `...`              | All standard `<input>` attributes and Bulma helper props                                                                           | —       | Helper props go on the `.file` wrapper `<div>`, with `className`. The other attributes go on the `<input>`. See [Helper Props](../helpers/usebulmaclasses.md)                                                                                                                                                                                                                                                                                                             |

<!-- /bestax:generated props -->
