---
title: File
sidebar_label: File
description: The `File` component provides a Bulma-styled file input, supporting color, size, boxed/fullwidth/align styles, icons, "has name", and filename display.
---

# File

## Overview

<!-- bestax:generated overview -->

The `File` component provides a Bulma-styled file input, supporting color, size, boxed/fullwidth/align styles, icons, "has name", and filename display.

<!-- /bestax:generated overview -->

It is highly customizable for all file upload UI needs.

---

## Import

<!-- bestax:generated import -->

```tsx
import { File, Icon } from '@allxsmith/bestax-bulma';
```

<!-- /bestax:generated import -->

---

## Usage

`File` is a self-contained Bulma file widget. It detects whether it's already inside a `Field` and skips rendering its own field wrapper if so. For typical use, pass `buttonLabel`, `iconLeft`, and any modifier props (`hasName`, `isBoxed`, `isFullwidth`, `isRight`, `isCentered`, `color`, `size`) — Bulma doesn't document file inputs in addons or grouped layouts, so the convenience form covers every case. Use `label` only when you want an additional Bulma `<label class="label">` rendered above the widget.

### Default

A basic file input. The `buttonLabel` prop sets the text on the CTA button, and `iconLeft` adds an icon for visual context.

```tsx live
<File
  buttonLabel="Choose a file…"
  iconLeft={<Icon name="upload" aria-hidden="true" />}
/>
```

---

### With Filename Display

Set `hasName` to show the name of the file the user picks. There is no name area before a pick, so pick a file below to see it appear. Until then the `File` carries Bulma's `is-empty`. With `multiple`, picking several files shows how many ("3 files"), and `pickedFilesLabel` words that count for another language. A reset of the input's form clears the name.

```tsx live
<File
  hasName
  buttonLabel="Choose a file…"
  iconLeft={<Icon name="upload" aria-hidden="true" />}
/>
```

Pass `fileName` to set the text yourself, for a file chosen earlier or your own wording. It takes over from the picked file's name, so update it from `onChange` if it should follow the pick. The examples below use it to show a name without a pick.

```tsx live
<File
  hasName
  fileName="resume.pdf"
  buttonLabel="Choose a file…"
  iconLeft={<Icon name="upload" aria-hidden="true" />}
/>
```

---

### Dropping Files

A file dragged from the desktop and dropped on a `File` lands on its input the way a picked one does. It replaces what was picked, and the input fires `input` and `change`, so `hasName` shows it and `onChange` gets it. Several files land at once only with `multiple`. Browsers apply `accept` in the picker only, so a dropped file arrives whatever its type: check `event.target.files` in `onChange` when the type matters. Drop a file on the example below.

```tsx live
<File
  isBoxed
  hasName
  multiple
  accept=".pdf,application/pdf"
  buttonLabel="Choose or drop PDFs…"
  iconLeft={<Icon name="upload" aria-hidden="true" />}
/>
```

The drop comes from the bestax extras (`extras.css`, or `bestax.css`, which includes them), which lift the transparent input above the CTA. With Bulma's CSS alone the CTA covers the input, and a drop on it does nothing.

---

### CTA on Right

Combine `isRight` with `hasName` to put the CTA button on the right and the filename on the left.

```tsx live
<File
  hasName
  isRight
  fileName="contract.pdf"
  buttonLabel="Choose a file…"
  iconLeft={<Icon name="upload" aria-hidden="true" />}
/>
```

---

### Full Width

`isFullwidth` makes the file input take the full width of its container — pairs well with `hasName` so the filename area expands.

```tsx live
<File
  hasName
  isFullwidth
  fileName="picture.png"
  buttonLabel="Choose a file…"
  iconLeft={<Icon name="upload" aria-hidden="true" />}
/>
```

---

### Boxed

`isBoxed` stacks the icon over the text into a square box.

```tsx live
<File
  isBoxed
  buttonLabel="Choose a file…"
  iconLeft={<Icon name="upload" aria-hidden="true" />}
/>
```

---

### Boxed with Name

Combine `isBoxed` and `hasName` for a boxed widget that also shows the filename.

```tsx live
<File
  isBoxed
  hasName
  fileName="holiday.jpg"
  buttonLabel="Choose a file…"
  iconLeft={<Icon name="upload" aria-hidden="true" />}
/>
```

---

### Colors

The `color` prop applies Bulma color modifiers. The four examples below match the combinations Bulma's docs show.

```tsx live
<>
  <File
    color="primary"
    buttonLabel="Choose a file…"
    iconLeft={<Icon name="upload" aria-hidden="true" />}
  />
  <File
    color="info"
    hasName
    fileName="resume.pdf"
    buttonLabel="Choose a file…"
    iconLeft={<Icon name="upload" aria-hidden="true" />}
  />
  <File
    color="warning"
    isBoxed
    buttonLabel="Choose a file…"
    iconLeft={<Icon name="cloud-upload-alt" aria-hidden="true" />}
  />
  <File
    color="danger"
    isBoxed
    hasName
    fileName="resume.pdf"
    buttonLabel="Choose a file…"
    iconLeft={<Icon name="cloud-upload-alt" aria-hidden="true" />}
  />
</>
```

---

### Sizes

The `size` prop controls the file input's size.

```tsx live
<>
  <File
    size="small"
    buttonLabel="Choose a file…"
    iconLeft={<Icon name="upload" aria-hidden="true" />}
  />
  <File
    buttonLabel="Choose a file…"
    iconLeft={<Icon name="upload" aria-hidden="true" />}
  />
  <File
    size="medium"
    buttonLabel="Choose a file…"
    iconLeft={<Icon name="upload" aria-hidden="true" />}
  />
  <File
    size="large"
    buttonLabel="Choose a file…"
    iconLeft={<Icon name="upload" aria-hidden="true" />}
  />
</>
```

---

### Sizes with Name

Combine `size` with `hasName` to scale the filename display alongside the button.

```tsx live
<>
  <File
    size="small"
    hasName
    fileName="sample.txt"
    buttonLabel="Choose a file…"
    iconLeft={<Icon name="upload" aria-hidden="true" />}
  />
  <File
    hasName
    fileName="sample.txt"
    buttonLabel="Choose a file…"
    iconLeft={<Icon name="upload" aria-hidden="true" />}
  />
  <File
    size="medium"
    hasName
    fileName="sample.txt"
    buttonLabel="Choose a file…"
    iconLeft={<Icon name="upload" aria-hidden="true" />}
  />
  <File
    size="large"
    hasName
    fileName="sample.txt"
    buttonLabel="Choose a file…"
    iconLeft={<Icon name="upload" aria-hidden="true" />}
  />
</>
```

---

### Sizes with Boxed

Combine `size` with `isBoxed` for boxed file inputs at every size.

```tsx live
<>
  <File
    size="small"
    isBoxed
    buttonLabel="Choose a file…"
    iconLeft={<Icon name="upload" aria-hidden="true" />}
  />
  <File
    isBoxed
    buttonLabel="Choose a file…"
    iconLeft={<Icon name="upload" aria-hidden="true" />}
  />
  <File
    size="medium"
    isBoxed
    buttonLabel="Choose a file…"
    iconLeft={<Icon name="upload" aria-hidden="true" />}
  />
  <File
    size="large"
    isBoxed
    buttonLabel="Choose a file…"
    iconLeft={<Icon name="upload" aria-hidden="true" />}
  />
</>
```

---

### Sizes with Boxed and Name

For a boxed file input that also shows the filename, combine `isBoxed`, `hasName`, and `size`.

```tsx live
<>
  <File
    size="small"
    isBoxed
    hasName
    fileName="summary.docx"
    buttonLabel="Choose a file…"
    iconLeft={<Icon name="upload" aria-hidden="true" />}
  />
  <File
    isBoxed
    hasName
    fileName="summary.docx"
    buttonLabel="Choose a file…"
    iconLeft={<Icon name="upload" aria-hidden="true" />}
  />
  <File
    size="medium"
    isBoxed
    hasName
    fileName="summary.docx"
    buttonLabel="Choose a file…"
    iconLeft={<Icon name="upload" aria-hidden="true" />}
  />
  <File
    size="large"
    isBoxed
    hasName
    fileName="summary.docx"
    buttonLabel="Choose a file…"
    iconLeft={<Icon name="upload" aria-hidden="true" />}
  />
</>
```

---

### Alignment: Centered

`isCentered` centers the widget within its parent container.

```tsx live
<File
  color="info"
  isCentered
  isBoxed
  hasName
  fileName="centered.pdf"
  buttonLabel="Choose a file…"
  iconLeft={<Icon name="upload" aria-hidden="true" />}
/>
```

---

### Alignment: Right

`isRight` aligns the widget to the right of its parent.

```tsx live
<File
  color="primary"
  isRight
  hasName
  fileName="right.pdf"
  buttonLabel="Choose a file…"
  iconLeft={<Icon name="upload" aria-hidden="true" />}
/>
```

---

### Context-Aware Rendering

The `File` component is context-aware: it detects whether it is already inside a `Field` and skips rendering its own field wrapper if so. Use `label` to add a Bulma `<label class="label">` above the widget; use `buttonLabel` to set the CTA text.

:::note
File renders no `Control` of its own (it is a self-contained widget). The "With Field and Control Wrappers" example below shows that wrapping File in a Control is harmless but doesn't change its rendering.
:::

#### Default (with label)

The simplest usage — `label` adds a Field label above the widget.

```tsx live
<File
  label="Document"
  buttonLabel="Choose a file…"
  iconLeft={<Icon name="upload" aria-hidden="true" />}
/>
```

---

#### With Field Wrapper

For manual layout control (e.g., horizontal forms), wrap in `Field`. The component detects it's inside a Field and skips rendering its own.

A labeled `Field` that holds the File directly names its input with no extra wiring. In a horizontal form the label sits on the outer `Field` and the File in an inner one, which starts its own scope, so these examples wire the label by hand with `labelProps={{ htmlFor }}` and a matching `id`.

```tsx live
function example() {
  return (
    <Field
      horizontal
      label="Document"
      labelProps={{ htmlFor: 'document-field' }}
    >
      <Field.Body>
        <Field>
          <File
            id="document-field"
            buttonLabel="Choose a file…"
            iconLeft={<Icon name="upload" aria-hidden="true" />}
          />
        </Field>
      </Field.Body>
    </Field>
  );
}
```

---

#### With Field and Control Wrappers

For full manual composition, wrap in both `Field` and `Control`. The outer Field is detected and File's own Field wrapper is skipped.

```tsx live
function example() {
  return (
    <Field
      horizontal
      label="Document"
      labelProps={{ htmlFor: 'document-field-control' }}
    >
      <Field.Body>
        <Field>
          <Control iconLeftName="paperclip">
            <File
              id="document-field-control"
              buttonLabel="Choose a file…"
              iconLeft={<Icon name="upload" aria-hidden="true" />}
            />
          </Control>
        </Field>
      </Field.Body>
    </Field>
  );
}
```

Inside a `Control` with no `Field` around it, `File` renders no `Field` of its own either, unless you give it `label`, `message`, `horizontal` or `fieldClassName`. Those need a `Field`, so with any of them it keeps its own `Field` inside the `Control` and warns in development. Wrap the `Control` in a `Field`, as above, and set the `label`, `horizontal` and class name on that `Field` instead.

---

### With bestax-forms

`bind={form.field('…')}` ties this component to a field of a form from [`@allxsmith/bestax-forms`](../forms/useform.md#bind-a-control): the form holds the picked files, validates them with a schema, and shows the field's error as the control's `color` and `message`.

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
      <File bind={form.field('cv')} label="CV" accept=".pdf" hasName />
      <FormSubmit>Apply</FormSubmit>
      <Paragraph mt="3" role="status">
        {sent && `Sent ${sent}.`}
      </Paragraph>
    </Form>
  );
}
```

#### Checking the Files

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
      <File
        bind={form.field('photos')}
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

#### Resetting

`form.reset()` empties the control along with the field.

```tsx live
function AvatarForm() {
  const form = useForm({ defaultValues: { avatar: [] } });

  return (
    <Form form={form} aria-label="Avatar" onSubmit={() => {}}>
      <File
        bind={form.field('avatar')}
        label="Avatar"
        accept="image/*"
        hasName
      />
      <Button type="button" onClick={() => form.reset()}>
        Start over
      </Button>
    </Form>
  );
}
```

A `<button type="reset">` does the same, through the [`Form`](../forms/form.md#resetting).

A browser doesn't let a page fill in a file input, so the control shows what the user picked and
nothing else. Files you give the form yourself, from `defaultValues` or `setValue`, are in the
form and get submitted, but the control shows none. Use a
[`Dropzone`](./dropzone.md#with-bestax-forms) when the form starts with files, since it lists them.

---

## Accessibility

- The root is a `<div class="file">` with a nested `<label>` and `<input type="file">`.
- The label is always clickable.
- Dropping a file is never the only way to choose one: the same input opens the picker on a click, and on Enter or Space once it has focus.
- The focus ring shows for keyboard focus only, drawn inside the CTA in Bulma's focus color, width and style (`--bulma-focus-h`, `--bulma-focus-s`, `--bulma-focus-l`, `--bulma-focus-width`, `--bulma-focus-style`). On a colored `File` it takes the CTA's text color instead, so it shows against the fill. It comes from the bestax extras (`extras.css`, or `bestax.css`, which includes them); with Bulma's CSS alone the input shows no focus ring.
- When `File` renders its own `Field` (that is, outside an existing one), the Field-level `label` prop is automatically associated with the file input via `htmlFor`, so the input then has two labels (the Field label plus the wrapping CTA label); assistive technology reads both. An explicit `labelProps.htmlFor` overrides the association and no id is generated. Inside a labeled `Field`, that `Field`'s label is associated with the file input the same way, so the input again has two labels.
- The name area sits inside the CTA's label, so with `hasName` its text joins the input's accessible name ("Choose a file… resume.pdf"). Browsers can also expose a picked file on the input itself, so a screen reader may read the name twice. It stays in the label because text you pass in `fileName`, such as a file uploaded earlier, reaches assistive technology only from there.
- Add `aria-label` to the `<input>` for accessibility if your label is not plain text.
- The `message` describes the file input through `aria-describedby`, after any ids you pass there, so a screen reader reads it when the input takes focus.
- **Errors:** with a `message`, `color="danger"` marks the file input `aria-invalid`, and so does `messageColor="danger"` when you set no `color`, so a screen reader hears that it's invalid as well as why. Pass `aria-invalid={false}` when red doesn't mean an error. An `aria-invalid` you pass always wins.

---

## Related Components

- [`Field`](./field.md): For labeled/grouped fields.
- [`Icon`](../elements/icon.md): For file icons.
- [Helper Props](../helpers/usebulmaclasses.md)

---

## Additional Resources

- [Bulma File Documentation](https://bulma.io/documentation/form/file/)
- [Storybook: File Stories](https://bestax.io/storybook/?path=/story/form-file--default)

---

## Props

<!-- bestax:generated props -->

| Prop               | Type                                                                                                                               | Default | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `label`            | `React.ReactNode`                                                                                                                  | —       | Field label. Automatically associated with the file input via `htmlFor` — uses your `id` when provided, otherwise a generated one. The input then has two labels (this one plus the wrapping `file-label`); assistive tech reads both. Dropped inside an outer `Field`, whose own label associates instead when that `Field` generates a target id (not `grouped`/`hasAddons`, no explicit `labelProps.htmlFor`) and you set no `id` here.                                                                                                                            |
| `labelProps`       | `React.LabelHTMLAttributes<HTMLLabelElement> & { [key: string]: unknown; }`                                                        | —       | Props for the label element. An explicit `htmlFor` here overrides the automatic association (no id is generated then).                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `color`            | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'` \| `'black'` \| `'dark'` \| `'light'` \| `'white'` | —       | Bulma color modifier for the file input.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `size`             | `'small'` \| `'medium'` \| `'large'`                                                                                               | —       | Size modifier for the file input.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `isBoxed`          | `boolean`                                                                                                                          | `false` | Boxed file input.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `isFullwidth`      | `boolean`                                                                                                                          | `false` | Whether the file input expands to full width.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `isFullWidth`      | `boolean`                                                                                                                          | `false` | **Deprecated.** Use `isFullwidth` instead — `isFullwidth` wins if both are set. Whether the file input expands to full width.                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `isRight`          | `boolean`                                                                                                                          | `false` | Position the CTA on the right (with `hasName`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `isCentered`       | `boolean`                                                                                                                          | `false` | Center the file input within its container.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `hasName`          | `boolean`                                                                                                                          | `false` | Show a file name area. Without `fileName` it shows what the user picked: the file's name, or a count when `multiple` lets them pick several (see `pickedFilesLabel`). Before a pick there is no name area, and the root takes Bulma's `is-empty`. A reset of the input's form clears the name, but clearing the input from code fires no change event and leaves it showing, so pass `fileName` to control the text then.                                                                                                                                             |
| `buttonLabel`      | `React.ReactNode`                                                                                                                  | —       | Text on the file CTA button (defaults to "Choose a file…").                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `iconLeft`         | `React.ReactNode`                                                                                                                  | —       | Left icon element. It renders inside the `<label>` that names the file input, beside `buttonLabel`, so leave an `Icon` here unnamed (`<Icon name="upload" />`): it is then `aria-hidden`, while an `ariaLabel` would join the input's accessible name.                                                                                                                                                                                                                                                                                                                |
| `iconRight`        | `React.ReactNode`                                                                                                                  | —       | Right icon element. Sits inside the same `<label>` as `iconLeft`, so the same applies: an `Icon` here with an `ariaLabel` joins the input's accessible name.                                                                                                                                                                                                                                                                                                                                                                                                          |
| `className`        | `string`                                                                                                                           | —       | Additional CSS classes to apply.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `inputClassName`   | `string`                                                                                                                           | —       | Additional CSS classes for the `<input>`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `fileName`         | `string`                                                                                                                           | —       | Text for the file name area (with `hasName`), for a file chosen earlier or your own wording. Setting it takes over from the picked file's name; an empty string shows no name area.                                                                                                                                                                                                                                                                                                                                                                                   |
| `pickedFilesLabel` | `(count: number) => string`                                                                                                        | —       | Builds the text `hasName` shows when several files are picked, from their count, for localization. Default: `` `${count} files` ``, with the count written the way the `locale` of a `LocaleProvider` around it writes numbers. A single pick shows its file's name.                                                                                                                                                                                                                                                                                                  |
| `bind`             | `FieldBinding<globalThis.File[] \| null \| undefined>`                                                                             | —       | Ties the input to one field of a form: `form.field(name)` from `@allxsmith/bestax-forms` makes one, and `FieldBinding` says how to write your own. The form then holds the picked files, as an array with `multiple` or without, a change and a blur reach it, and the field's error shows as its `color` and `message`. It takes the place of `name`. A browser lets nobody hand a file input its files, so the input shows what the user picked, and is emptied when the form's value becomes anything else. To show files the form starts with, bind a `Dropzone`. |
| `labelSize`        | `'small'` \| `'normal'` \| `'medium'` \| `'large'`                                                                                 | —       | Size for the label (used in horizontal layouts).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `horizontal`       | `boolean`                                                                                                                          | `false` | Horizontal field layout.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `message`          | `React.ReactNode`                                                                                                                  | —       | Help or validation text under the widget. It describes the control its label names through `aria-describedby`, so a screen reader reads it there. With `color="danger"`, or `messageColor="danger"` on a control with no `color` set, it's an error, so the control is also marked `aria-invalid`, except where only a group could take it, such as `Checkboxes`. Pass `aria-invalid={false}` for a red field that isn't invalid. An `aria-invalid` you pass always wins.                                                                                             |
| `messageColor`     | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'`                                                    | —       | Bulma color for the message.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `fieldClassName`   | `string`                                                                                                                           | —       | Additional CSS classes for the Field wrapper.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `ref`              | `React.Ref<HTMLInputElement>`                                                                                                      | —       | Forwarded to the underlying element.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `accept`           | `string`                                                                                                                           | —       | File types the picker offers, as the native attribute takes them (`.pdf`, `image/*`, `application/pdf`). Browsers apply it in the picker only: a file dropped on the input lands whatever its type, so check `files` in `onChange` when the type matters.                                                                                                                                                                                                                                                                                                             |
| `onChange`         | `(event: React.ChangeEvent<HTMLInputElement>) => void`                                                                             | —       | Called when the user picks files, or drops them on the input. With the extras stylesheet loaded, a drop does what a pick does: it replaces what was picked and fires `input` and `change`. A drop of several files lands only with `multiple`.                                                                                                                                                                                                                                                                                                                        |
| `...`              | All standard `<input>` attributes and Bulma helper props                                                                           | —       | Helper props go on the `.file` wrapper `<div>`, with `className`. The other attributes go on the `<input>`. See [Helper Props](../helpers/usebulmaclasses.md)                                                                                                                                                                                                                                                                                                                                                                                                         |

**Types:**

- `FieldBinding`: What a control's `bind` takes: one field of a form. `form.field('email')` from `@allxsmith/bestax-forms` makes one, and so can any other holder of a form's values, such as a store of your own. `connect` returns an element that reads the field and calls `draw` with it. That element is where the field's state lives, so a change to one field renders its control and not the form around it. Its fields:
  - `connect`: `( draw: (field: FieldState<any>) => React.ReactElement, options: FieldBindingOptions ) => React.ReactElement` — **Required.** Returns an element that reads the field and calls `draw` with it.
  - `valueType`: `TValue` — Never set. It carries the type of what the field holds, for TypeScript.
- `FieldBindingOptions`: What a control tells the field it's bound to. Its fields:
  - `disabled`: `boolean` — The control's own `disabled`, for a form that leaves a disabled field out.
- `FieldState`: A field of a form, as whoever holds the form hands it to a control: what the field holds now, how to change it, and its error. It's written in the field's own terms, not in props, so a form library, or a store of your own, needs to know nothing about the control on the other end. The control turns it into its own props: which prop holds the value, what counts as empty, and how an error shows. Its fields:
  - `name`: `string` — **Required.** The field's name, which the control's `name` becomes.
  - `value`: `TValue` | `null` | `undefined` — **Required.** What the field holds. `undefined` and `null` show as the control's empty value.
  - `setValue`: `(value: TValue) => void` — **Required.** Called with the new value, not an event, each time the user changes it.
  - `onBlur`: `() => void` — Called when focus leaves the control as a whole.
  - `ref`: `React.Ref<any>` — Gets the element the control forwards its ref to. In some controls that's an element around the part that takes focus, so focus it with `focusControl`.
  - `disabled`: `boolean` — Disables the control. Left out, the control's own `disabled` stands.
  - `error`: `React.ReactNode` — The field's error, or nothing while it has none. The control turns red, is marked `aria-invalid`, and shows this as its `message` in place of the help text. `true` is an error with nothing to say: the control is marked, and its `message` stays the caller's. A group of checkboxes and an inline picker are never marked, since ARIA doesn't support that on them, so give those an error with words.

<!-- /bestax:generated props -->

---

## CSS & Sass Variables

<!-- bestax:generated cssvars -->

`File` registers these variables on its own `.file` element. Override them there (or via `className`) — a value set on an ancestor is only inherited, and loses to the component-level declaration. See [Theme](../helpers/theme.md).

| CSS Variable                             | Sass Variable                     | Default                          |
| ---------------------------------------- | --------------------------------- | -------------------------------- |
| `--bulma-file-radius`                    | `$file-radius`                    | `var(--bulma-radius)`            |
| `--bulma-file-name-border-color`         | `$file-name-border-color`         | `var(--bulma-border)`            |
| `--bulma-file-name-border-style`         | `$file-name-border-style`         | `solid`                          |
| `--bulma-file-name-border-width`         | `$file-name-border-width`         | `1px 1px 1px 0`                  |
| `--bulma-file-name-max-width`            | `$file-name-max-width`            | `16em`                           |
| `--bulma-file-h`                         | `$file-h`                         | `var(--bulma-scheme-h)`          |
| `--bulma-file-s`                         | `$file-s`                         | `var(--bulma-scheme-s)`          |
| `--bulma-file-background-l`              | `$file-background-l`              | `var(--bulma-scheme-main-ter-l)` |
| `--bulma-file-background-l-delta`        | `$file-background-l-delta`        | `0%`                             |
| `--bulma-file-hover-background-l-delta`  | `$file-hover-background-l-delta`  | `-5%`                            |
| `--bulma-file-active-background-l-delta` | `$file-active-background-l-delta` | `-10%`                           |
| `--bulma-file-border-l`                  | `$file-border-l`                  | `var(--bulma-border-l)`          |
| `--bulma-file-border-l-delta`            | `$file-border-l-delta`            | `0%`                             |
| `--bulma-file-hover-border-l-delta`      | `$file-hover-border-l-delta`      | `-10%`                           |
| `--bulma-file-active-border-l-delta`     | `$file-active-border-l-delta`     | `-20%`                           |
| `--bulma-file-cta-color-l`               | `$file-cta-color-l`               | `var(--bulma-text-strong-l)`     |
| `--bulma-file-name-color-l`              | `$file-name-color-l`              | `var(--bulma-text-strong-l)`     |
| `--bulma-file-color-l-delta`             | `$file-color-l-delta`             | `0%`                             |
| `--bulma-file-hover-color-l-delta`       | `$file-hover-color-l-delta`       | `-5%`                            |
| `--bulma-file-active-color-l-delta`      | `$file-active-color-l-delta`      | `-10%`                           |

<!-- /bestax:generated cssvars -->
