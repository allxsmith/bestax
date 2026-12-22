---
title: FormDropzone
sidebar_label: FormDropzone
sidebar_position: 64
description: "The `FormDropzone` component is a `Dropzone` bound to a field of a form: the form holds the chosen files as an array, whether picked, dropped or pasted, and the field's error shows as its own `color` and `message`."
keywords:
  - dropzone
  - drag and drop
  - upload
  - validation
  - React Hook Form
---

# FormDropzone

## Overview

<!-- bestax:generated overview -->

The `FormDropzone` component is a `Dropzone` bound to a field of a form: the form holds the chosen files as an array, whether picked, dropped or pasted, and the field's error shows as its own `color` and `message`.

<!-- /bestax:generated overview -->

It comes from `@allxsmith/bestax-forms`, and it's a [`Dropzone`](../form/dropzone.md) with the wiring done.
It takes every prop `Dropzone` takes except `files`, which the form holds now, and `name` says which field of the form it is.

---

## Import

<!-- bestax:generated import -->

```tsx
import { FormDropzone } from '@allxsmith/bestax-forms';
```

<!-- /bestax:generated import -->

[`Form`](./form.md#import) has the install command.

---

## Usage

### Basic Usage

The form holds the list as a `File[]`, and removing a file takes it out of the form. Submit this
one with fewer than two photos.

```tsx live
import { z } from 'zod';

function ListingForm() {
  const schema = z.object({
    photos: z.array(z.file()).min(2, 'Add at least two photos'),
  });
  const form = useForm({ schema, defaultValues: { photos: [] } });
  const [count, setCount] = useState(0);

  return (
    <Form
      form={form}
      aria-label="Listing"
      onSubmit={values => setCount(values.photos.length)}
    >
      <FormDropzone
        name="photos"
        label="Photos"
        accept="image/*"
        multiple
        maxFiles={8}
        hint="Up to eight images"
      />
      <FormSubmit mt="4">Publish</FormSubmit>
      <Paragraph mt="3" role="status">
        {count > 0 && `Published with ${count} photos.`}
      </Paragraph>
    </Form>
  );
}
```

Without `multiple` it takes one file, and the form still holds an array, so the schema reads the
same and the file is `values.photos[0]`.

### Refused Files and the Schema

`Dropzone` checks `accept`, `maxSize` and `maxFiles` as files arrive. A file it refuses never
reaches the form, and it says why under the zone. The schema checks what's left, on submit. So
keep the rules about one file on the control, where the answer is immediate, and the rules about
the answer, such as "at least one", in the schema.

```tsx live
import { z } from 'zod';

function ReportForm() {
  const schema = z.object({
    report: z.array(z.file()).min(1, 'Attach the report'),
  });
  const form = useForm({ schema, defaultValues: { report: [] } });

  return (
    <Form form={form} aria-label="Report" onSubmit={() => {}}>
      <FormDropzone
        name="report"
        label="Report"
        accept=".pdf"
        maxSize={5_000_000}
        hint="One PDF up to 5 MB"
      />
      <FormSubmit mt="4">Send</FormSubmit>
    </Form>
  );
}
```

### Setting and Resetting the Files

The list shows what the form holds, so `form.reset()` and `form.setValue` change it. A line about a
refused file stays through a `form.reset()`, since the form never knew of that file. It goes away
at the next pick or drop.

```tsx live
import { z } from 'zod';

function AttachForm() {
  const schema = z.object({ files: z.array(z.file()) });
  const form = useForm({ schema, defaultValues: { files: [] } });
  const note = () => new window.File(['Call Ada back'], 'note.txt');

  return (
    <Form form={form} aria-label="Attachments" onSubmit={() => {}}>
      <FormDropzone name="files" label="Attachments" multiple />
      <Buttons mt="4">
        <Button onClick={() => form.setValue('files', [note()])}>
          Attach a note
        </Button>
        <Button onClick={() => form.reset()}>Start over</Button>
      </Buttons>
    </Form>
  );
}
```

If the form starts with files, reset it with the values, `form.reset(defaultValues)`. A
`<button type="reset">` resets the browser's form as well, and so does `form.reset()` with no
argument when the form also has a plain input from `form.register`. `Dropzone` answers a reset of
the browser's form by emptying its list, so the files the form started with go too.

It's bound through `onFilesChange`, so one of yours runs before the form's. `onChange` stays the
input's own `change` event.

### Typing the Name

With `control={form.control}`, `name` is held to the form's fields that hold a `File[]`, as
[`FormInput`](./forminput.md#typing-the-name)'s is to its string fields.

---

## Accessibility

- **The error is the input's description.** `Dropzone` ties its `message` to the file input with
  `aria-describedby`, after its `hint` and any refusals, so a screen reader reads the error when
  the input takes focus.
- **`aria-invalid` is set on that input while the field has an error,** and the zone turns red.
- **A failed submit moves focus to the input** when it's the first field with an error. It doesn't
  open the file dialog.
- **A removed file is announced,** as on `Dropzone`. Files that go because of a `form.reset()`
  aren't, so say what happened if the reset isn't the user's own doing.
- Everything on the [`Dropzone` page](../form/dropzone.md#accessibility) applies.

---

## Related Components

- [`Dropzone`](../form/dropzone.md): The control it binds, with every prop it takes.
- [`Form`](./form.md): The form a field binds to.
- [`useForm`](./useform.md): Holds the values and validates them.
- [`FormFile`](./formfile.md): A plain file button.
- [`FormField`](./formfield.md): Binds a control that has no bound component.

---

## Additional Resources

- [Storybook: FormDropzone Stories](https://bestax.io/storybook/?path=/story/forms-formdropzone--default)
- [React Hook Form: `useController`](https://react-hook-form.com/docs/usecontroller)

---

## Props

<!-- bestax:generated props -->

| Prop                  | Type                                                                                                                               | Default | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`                | `FieldPath<TFieldValues>`                                                                                                          | —       | **Required.** The field's name in the form's values, dotted for a nested one (`address.city`). When `control` is passed, or the type arguments are, it's held to the fields whose value fits this control, so a typo or a field of another type fails the build. With neither, any string is taken.                                                                                                                                                                          |
| `control`             | `Control<TFieldValues, any, TTransformedValues>`                                                                                   | —       | The form's `control`, as `useForm` returns it. Inside a `Form` it's optional, and passing it is what types `name`. Outside a `Form` it's required.                                                                                                                                                                                                                                                                                                                           |
| `rules`               | `UseFormFieldOptions<TFieldValues, TName, TTransformedValues>['rules']`                                                            | —       | React Hook Form's validation rules for this field (`required`, `minLength`, `pattern`, `validate` and the rest), for a form with no `schema`. A form with a `schema` validates with that and doesn't read them.                                                                                                                                                                                                                                                              |
| `defaultValue`        | `FieldPathValue<TFieldValues, TName>`                                                                                              | —       | The field's default value, when the form's `defaultValues` gives it none. It's React Hook Form's, not the control's uncontrolled `defaultValue`: the form holds the value either way. Prefer `defaultValues` on `useForm`, which `reset` goes back to.                                                                                                                                                                                                                       |
| `shouldUnregister`    | `boolean`                                                                                                                          | `false` | Drops the field's value from the form when the control unmounts.                                                                                                                                                                                                                                                                                                                                                                                                             |
| `disabled`            | `boolean`                                                                                                                          | `false` | Disables the control. As in React Hook Form, a disabled field is left out of the submitted values and its `rules` are skipped. A `schema` still checks the whole form, so it has to accept the value a disabled field holds. A disabled `Fieldset` around the control does the same, unless this is `false`.                                                                                                                                                                 |
| `label`               | `React.ReactNode`                                                                                                                  | —       | Field label, rendered above the zone. It names the input along with the zone's own text, through `htmlFor` (your `id` when you pass one). Inside an outer `Field` it's dropped, and that `Field`'s label names the input.                                                                                                                                                                                                                                                    |
| `labelProps`          | `React.LabelHTMLAttributes<HTMLLabelElement> & { [key: string]: unknown; }`                                                        | —       | Props for the label element. An explicit `htmlFor` here overrides the automatic association (no id is generated then).                                                                                                                                                                                                                                                                                                                                                       |
| `color`               | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'` \| `'black'` \| `'dark'` \| `'light'` \| `'white'` | —       | Bulma color modifier for the zone, as `File` takes it.                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `size`                | `'small'` \| `'medium'` \| `'large'`                                                                                               | —       | Size modifier for the zone.                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `buttonLabel`         | `React.ReactNode`                                                                                                                  | —       | The zone's text. It's the input's accessible name, so keep it short, and put details such as "PDF up to 5 MB" in `hint`. Default: "Choose or drop a file", or "Choose or drop files" with `multiple`.                                                                                                                                                                                                                                                                        |
| `icon`                | `React.ReactNode`                                                                                                                  | —       | An icon above the zone's text. It sits inside the `<label>` that names the input, so leave an `Icon` here unnamed (`<Icon name="upload" />`).                                                                                                                                                                                                                                                                                                                                |
| `hint`                | `React.ReactNode`                                                                                                                  | —       | A line under the zone that describes the input through `aria-describedby`, such as "PDF up to 5 MB".                                                                                                                                                                                                                                                                                                                                                                         |
| `maxSize`             | `number`                                                                                                                           | —       | The largest file it takes, in bytes. A bigger one is refused with `file-too-large`.                                                                                                                                                                                                                                                                                                                                                                                          |
| `maxFiles`            | `number`                                                                                                                           | —       | With `multiple`, how many files the list holds at most. A drop that would go over adds files up to the limit and refuses the rest with `too-many-files`.                                                                                                                                                                                                                                                                                                                     |
| `onFilesChange`       | `(files: File[]) => void`                                                                                                          | —       | Called with the whole list of chosen files each time it changes.                                                                                                                                                                                                                                                                                                                                                                                                             |
| `onReject`            | `(rejections: DropzoneRejection[]) => void`                                                                                        | —       | Called with the files a pick, drop or paste refused, and why.                                                                                                                                                                                                                                                                                                                                                                                                                |
| `showFileList`        | `boolean`                                                                                                                          | `true`  | Shows the chosen files under the zone, each with its size and a remove button. Turn it off to show them your own way from `onFilesChange`. The refusals still show.                                                                                                                                                                                                                                                                                                          |
| `allowPaste`          | `boolean`                                                                                                                          | `true`  | Takes files pasted while the input has focus, through the same checks as a drop.                                                                                                                                                                                                                                                                                                                                                                                             |
| `preventDocumentDrop` | `boolean`                                                                                                                          | `true`  | While it's on the page, stops the browser opening a file dropped outside any drop target, which would leave the page. Drops on other file inputs and on editable fields are left alone.                                                                                                                                                                                                                                                                                      |
| `removeLabel`         | `(file: File) => string`                                                                                                           | —       | Names a file's remove button, for localization. Default: `` `Remove ${file.name}` ``.                                                                                                                                                                                                                                                                                                                                                                                        |
| `rejectionMessage`    | `(rejection: DropzoneRejection) => string`                                                                                         | —       | The text shown and announced for a refused file, for localization. Default: the file's name and the reason, such as "photo.png: only PDF files".                                                                                                                                                                                                                                                                                                                             |
| `addedMessage`        | `(files: File[]) => string`                                                                                                        | —       | What's announced when files are added, for localization. Default: the file's name and "added", or a count ("2 files added").                                                                                                                                                                                                                                                                                                                                                 |
| `removedMessage`      | `(file: File) => string`                                                                                                           | —       | What's announced when a file is removed, for localization. Default: `` `${file.name} removed` ``.                                                                                                                                                                                                                                                                                                                                                                            |
| `message`             | `React.ReactNode`                                                                                                                  | —       | Help or validation message under the Dropzone. It describes the input through `aria-describedby`, after the hint and any refusals.                                                                                                                                                                                                                                                                                                                                           |
| `className`           | `string`                                                                                                                           | —       | Additional CSS classes for the root.                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `labelSize`           | `'small'` \| `'normal'` \| `'medium'` \| `'large'`                                                                                 | —       | Size for the label (used in horizontal layouts).                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `horizontal`          | `boolean`                                                                                                                          | `false` | Horizontal field layout.                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `messageColor`        | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'`                                                    | —       | Bulma color for the message.                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `fieldClassName`      | `string`                                                                                                                           | —       | Additional CSS classes for the Field wrapper.                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `accept`              | `string`                                                                                                                           | —       | File types it takes, as the native attribute writes them (`.pdf`, `image/*`, `application/pdf`). The picker offers them, and Dropzone checks every pick, drop and paste against them by the same rules, since browsers don't check a dropped file. It goes by a file's name and type, not its contents, so the check is a convenience for the user, not a safeguard: the server still validates every upload.                                                                |
| `multiple`            | `boolean`                                                                                                                          | `false` | Takes several files, and each pick, drop or paste adds to the list. Without it, a new file replaces the one chosen.                                                                                                                                                                                                                                                                                                                                                          |
| `required`            | `boolean`                                                                                                                          | `false` | The browser's own check: a form won't submit with no file chosen.                                                                                                                                                                                                                                                                                                                                                                                                            |
| `onChange`            | `(event: React.ChangeEvent<HTMLInputElement>) => void`                                                                             | —       | Called on the input's `change`, after each pick, drop, paste or removal that changes the files, with `event.target.files` holding the new list.                                                                                                                                                                                                                                                                                                                              |
| `ref`                 | `React.Ref<HTMLInputElement>`                                                                                                      | —       | Forwarded to the `<input>`, so `ref.current.showPicker()` opens the picker from a button of your own. A script that writes the input through it, such as `value = ''` to clear it or a form library setting `files`, changes what the input holds and what the next pick, drop or paste adds to, but no event reports the write, so the list shows it only from the next change. To clear the list at once, reset the form, or control it with `files` and set that to `[]`. |
| `...`                 | All standard `<input>` attributes and Bulma helper props                                                                           | —       | Helper props go on the `.dropzone` root `<div>`, with `className`. The other attributes go on the `<input>`. See [Helper Props](../helpers/usebulmaclasses.md)                                                                                                                                                                                                                                                                                                               |

**Types:**

- `DropzoneRejection`: A file a Dropzone refused, and why. Its fields:
  - `file`: `File` — **Required.** The file.
  - `code`: `'file-invalid-type'` | `'file-too-large'` | `'too-many-files'` — **Required.** Why it was refused: `file-invalid-type` when `accept` doesn't take it, or it's a folder; `file-too-large` when it's over `maxSize`; `too-many-files` when the list is full.

<!-- /bestax:generated props -->
