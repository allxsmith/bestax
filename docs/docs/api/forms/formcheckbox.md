---
title: FormCheckbox
sidebar_label: FormCheckbox
sidebar_position: 20
description: "The `FormCheckbox` component is a `Checkbox` bound to a field of a form: the form holds `true` or `false`, and the field's error shows under the box and is announced with it."
keywords:
  - checkbox
  - terms
  - boolean
  - validation
  - React Hook Form
  - zod
---

# FormCheckbox

## Overview

<!-- bestax:generated overview -->

The `FormCheckbox` component is a `Checkbox` bound to a field of a form: the form holds `true` or `false`, and the field's error shows under the box and is announced with it.

<!-- /bestax:generated overview -->

It comes from `@allxsmith/bestax-forms`, and it's a [`Checkbox`](../form/checkbox.md) with the
wiring done. It takes every prop `Checkbox` takes except `checked` and `defaultChecked`, which the
form holds now, plus a `message`, and `name` says which field of the form it is.

Reset it with the form's `reset()`. A `<button type="reset">` changes what the browser shows and not
what the form holds, so the two can differ.

---

## Import

<!-- bestax:generated import -->

```tsx
import { FormCheckbox } from '@allxsmith/bestax-forms';
```

<!-- /bestax:generated import -->

[`Form`](./form.md#import) has the install command.

---

## Usage

### Basic Usage

The field holds `true` or `false`. Say in the schema that a box has to be checked, and submit this
one without checking it.

It has no `label` or `Field` of its own, as `Checkbox` doesn't, so put it in a `Field` for the
spacing a form's fields have.

```tsx live
import { z } from 'zod';

function Join() {
  const schema = z.object({
    terms: z.boolean().refine(agreed => agreed, 'Accept the terms to go on'),
  });
  const form = useForm({ schema, defaultValues: { terms: false } });
  const [done, setDone] = useState(false);

  return (
    <Form form={form} aria-label="Join" onSubmit={() => setDone(true)}>
      <Field>
        <FormCheckbox name="terms">I accept the terms</FormCheckbox>
      </Field>
      <FormSubmit>Join</FormSubmit>
      <Paragraph mt="3" role="status">
        {done && 'Welcome.'}
      </Paragraph>
    </Form>
  );
}
```

### Help Text and the Error

`Checkbox` has no `message`, so `FormCheckbox` adds one. It shows under the box, and the field's
error takes its place while there is one.

```tsx live
import { z } from 'zod';

function Newsletter() {
  const schema = z.object({ weekly: z.boolean() });
  const form = useForm({ schema, defaultValues: { weekly: true } });

  return (
    <Form form={form} aria-label="Newsletter" onSubmit={() => {}}>
      <Field>
        <FormCheckbox name="weekly" message="One email, on Fridays">
          Send me the weekly digest
        </FormCheckbox>
      </Field>
      <FormSubmit>Save</FormSubmit>
    </Form>
  );
}
```

### Several Boxes

For a set of boxes that fill one array, use [`FormCheckboxes`](./formcheckboxes.md) with
[`Checkbox`](../form/checkbox.md)es in it.

### Typing the Name

With `control={form.control}`, `name` is held to the form's boolean fields, as
[`FormInput`](./forminput.md#typing-the-name)'s is. `value` is `Checkbox`'s own, what a
native post sends for a checked box, and the form never reads it.

---

## Accessibility

- **The error is the box's description.** It's tied to the `<input>` with `aria-describedby`, after
  any ids of yours, so a screen reader reads it after the box's name and state.
- **`aria-invalid` is set on the `<input>` while the field has an error.** The danger color shows on
  the box's focus ring and on its fill when it's checked, so on an unchecked box you've left, the
  message is what shows the error.
- **A failed submit moves focus to the box** when it's the first field with an error.
- Everything on the [`Checkbox` page](../form/checkbox.md#accessibility) applies.

---

## Related Components

- [`Checkbox`](../form/checkbox.md): The control it binds, with every prop it takes.
- [`FormCheckboxes`](./formcheckboxes.md): Several boxes that fill one array.
- [`FormSwitch`](./formswitch.md): The same field, drawn as a switch.
- [`Form`](./form.md): The form a field binds to.
- [`useForm`](./useform.md): Holds the values and validates them.
- [`FormField`](./formfield.md): Binds a control that has no bound component.

---

## Additional Resources

- [Storybook: FormCheckbox Stories](https://bestax.io/storybook/?path=/story/forms-formcheckbox--default)
- [React Hook Form: `useController`](https://react-hook-form.com/docs/usecontroller)

---

## Props

<!-- bestax:generated props -->

| Prop               | Type                                                                            | Default | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ------------------ | ------------------------------------------------------------------------------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`             | `FieldPath<TFieldValues>`                                                       | —       | **Required.** The field's name in the form's values, dotted for a nested one (`address.city`). When `control` is passed, or the type arguments are, it's held to the fields whose value fits this control, so a typo or a field of another type fails the build. With neither, any string is taken.                                                                                                                                                                                                                                                                                                                                                                          |
| `control`          | `Control<TFieldValues, any, TTransformedValues>`                                | —       | The form's `control`, as `useForm` returns it. Inside a `Form` it's optional, and passing it is what types `name`. Outside a `Form` it's required.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `rules`            | `UseFormFieldOptions<TFieldValues, TName, TTransformedValues>['rules']`         | —       | React Hook Form's validation rules for this field (`required`, `minLength`, `pattern`, `validate` and the rest), for a form with no `schema`. A form with a `schema` validates with that and doesn't read them.                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `defaultValue`     | `FieldPathValue<TFieldValues, TName>`                                           | —       | The field's default value, when the form's `defaultValues` gives it none. It's React Hook Form's, not the control's uncontrolled `defaultValue`: the form holds the value either way. Prefer `defaultValues` on `useForm`, which `reset` goes back to.                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `shouldUnregister` | `boolean`                                                                       | `false` | Drops the field's value from the form when the control unmounts.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `disabled`         | `boolean`                                                                       | `false` | Disables the control. As in React Hook Form, a disabled field is left out of the submitted values and its `rules` are skipped. A `schema` still checks the whole form, so it has to accept the value a disabled field holds. A disabled `Fieldset` around the control does the same, unless this is `false`.                                                                                                                                                                                                                                                                                                                                                                 |
| `message`          | `React.ReactNode`                                                               | —       | Help text under the control, which describes its `<input>` through `aria-describedby`. The field's error takes its place while there is one.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `messageColor`     | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'` | —       | Bulma color for the message. An error's is `danger`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `color`            | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'` | —       | Color of the checkbox.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `size`             | `'small'` \| `'normal'` \| `'medium'` \| `'large'`                              | —       | Size of the checkbox.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `textColor`        | [Bulma color](../helpers/valid-values.md) \| `'inherit'` \| `'current'`         | —       | Text color helper.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `indeterminate`    | `boolean`                                                                       | —       | Shows the mixed state, as in a "Select all" box when some of what it covers is checked. It's a look and an announcement only: `checked` is still the value, and a click still toggles `checked`. Set to `true` or `false`, it's controlled: a browser clears the mixed state on a click, so the component sets it again from this prop after every click and every render. Unset isn't `false`. The component leaves the input's own `indeterminate` property alone, so a ref can set it, and going from set to unset clears it once and hands it back. It has no HTML attribute, so server-rendered markup can't carry it, and a mixed box renders unmixed until hydration. |
| `className`        | `string`                                                                        | —       | Additional CSS classes, on the outer `<label>`. That's the element that declares the `--bulma-checkbox-*` variables, so a class is how to set one: `style` and the other input attributes go to the `<input>`. Name `.styled-checkbox` beside your class in the selector, so it beats the label's own declaration whatever order the stylesheets load in. A `color` prop declares the fills again on `.styled-checkbox.is-<color>`, which ties that selector, so leave `color` unset when a class sets them.                                                                                                                                                                 |
| `children`         | `React.ReactNode`                                                               | —       | The label/content for the checkbox.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `ref`              | `React.Ref`                                                                     | —       | Forwarded to the underlying element.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `...`              | All standard `<input>` attributes and Bulma helper props                        | —       | Helper props go on the outer `<label>`, with `className`. The other attributes go on the `<input>`. See [Helper Props](../helpers/usebulmaclasses.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |

<!-- /bestax:generated props -->
