---
title: FormSwitch
sidebar_label: FormSwitch
sidebar_position: 23
description: "The `FormSwitch` component is a `Switch` bound to a field of a form: the form holds `true` while it's on and `false` while it's off, and the field's error shows under the switch and is announced with it."
keywords:
  - switch
  - toggle
  - boolean
  - validation
  - React Hook Form
  - zod
---

# FormSwitch

## Overview

<!-- bestax:generated overview -->

The `FormSwitch` component is a `Switch` bound to a field of a form: the form holds `true` while it's on and `false` while it's off, and the field's error shows under the switch and is announced with it.

<!-- /bestax:generated overview -->

It comes from `@allxsmith/bestax-forms`, and it's a [`Switch`](../form/switch.md) with the
wiring done. It takes every prop `Switch` takes except `checked` and `defaultChecked`, which the
form holds now, plus a `message`, and `name` says which field of the form it is.

---

## Import

<!-- bestax:generated import -->

```tsx
import { FormSwitch } from '@allxsmith/bestax-forms';
```

<!-- /bestax:generated import -->

[`Form`](./form.md#import) has the install command.

---

## Usage

### Basic Usage

The field holds `true` while the switch is on and `false` while it's off.

It has no `label` or `Field` of its own, as `Switch` doesn't, so put it in a `Field` for the
spacing a form's fields have.

```tsx live
import { z } from 'zod';

function Alerts() {
  const schema = z.object({ signIns: z.boolean(), offers: z.boolean() });
  const form = useForm({
    schema,
    defaultValues: { signIns: true, offers: false },
  });
  const [saved, setSaved] = useState('');

  return (
    <Form
      form={form}
      aria-label="Alerts"
      onSubmit={values => setSaved(values.signIns ? 'on' : 'off')}
    >
      <Field>
        <FormSwitch name="signIns" message="From a device we don't know">
          Email me about sign-ins
        </FormSwitch>
      </Field>
      <Field>
        <FormSwitch name="offers">Email me offers</FormSwitch>
      </Field>
      <FormSubmit>Save</FormSubmit>
      <Paragraph mt="3" role="status">
        {saved && `Sign-in alerts are ${saved}.`}
      </Paragraph>
    </Form>
  );
}
```

### The Error

A rule that needs the switch on, or on only with something else, goes in the schema. The error shows
under the switch, in place of its `message`.

```tsx live
import { z } from 'zod';

function Backups() {
  const schema = z.object({
    backups: z.boolean().refine(on => on, 'This plan needs backups on'),
  });
  const form = useForm({ schema, defaultValues: { backups: false } });

  return (
    <Form form={form} aria-label="Backups" onSubmit={() => {}}>
      <Field>
        <FormSwitch name="backups" message="Kept for 30 days" isRounded>
          Daily backups
        </FormSwitch>
      </Field>
      <FormSubmit>Save</FormSubmit>
    </Form>
  );
}
```

### Typing the Name

With `control={form.control}`, `name` is held to the form's boolean fields, as
[`FormInput`](./forminput.md#typing-the-name)'s is. `value` is `Switch`'s own, what a
native post sends for a switch that's on, and the form never reads it.

---

## Accessibility

- **The error is the switch's description.** It's tied to the `<input>` with `aria-describedby`,
  after any ids of yours, so a screen reader reads it after the switch's name and state.
- **`aria-invalid` is set on the `<input>` while the field has an error.** The danger color shows on
  the switch's focus ring and on its track when it's on, so on a switch that's off and that you've
  left, the message is what shows the error.
- **A failed submit moves focus to the switch** when it's the first field with an error.
- Everything on the [`Switch` page](../form/switch.md#accessibility) applies.

---

## Related Components

- [`Switch`](../form/switch.md): The control it binds, with every prop it takes.
- [`FormCheckbox`](./formcheckbox.md): The same field, drawn as a checkbox.
- [`Form`](./form.md): The form a field binds to.
- [`useForm`](./useform.md): Holds the values and validates them.
- [`FormField`](./formfield.md): Binds a control that has no bound component.

---

## Additional Resources

- [Storybook: FormSwitch Stories](https://bestax.io/storybook/?path=/story/forms-formswitch--default)
- [React Hook Form: `useController`](https://react-hook-form.com/docs/usecontroller)

---

## Props

<!-- bestax:generated props -->

| Prop               | Type                                                                            | Default | Description                                                                                                                                                                                                                                                                                                                                                                       |
| ------------------ | ------------------------------------------------------------------------------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`             | `FieldPath<TFieldValues>`                                                       | —       | **Required.** The field's name in the form's values, dotted for a nested one (`address.city`). When `control` is passed, or the type arguments are, it's held to the fields whose value fits this control, so a typo or a field of another type fails the build. With neither, any string is taken.                                                                               |
| `control`          | `Control<TFieldValues, any, TTransformedValues>`                                | —       | The form's `control`, as `useForm` returns it. Inside a `Form` it's optional, and passing it is what types `name`. Outside a `Form` it's required.                                                                                                                                                                                                                                |
| `rules`            | `UseFormFieldOptions<TFieldValues, TName, TTransformedValues>['rules']`         | —       | React Hook Form's validation rules for this field (`required`, `minLength`, `pattern`, `validate` and the rest), for a form with no `schema`. A form with a `schema` validates with that and skips those checks. It still reads `deps`, the names of the fields to check again when this one changes, for an error that depends on both, and still calls `onChange` and `onBlur`. |
| `defaultValue`     | `FieldPathValue<TFieldValues, TName>`                                           | —       | The field's default value, when the form's `defaultValues` gives it none. It's React Hook Form's, not the control's uncontrolled `defaultValue`: the form holds the value either way. Prefer `defaultValues` on `useForm`, which `reset` goes back to.                                                                                                                            |
| `shouldUnregister` | `boolean`                                                                       | `false` | Drops the field's value from the form when the control unmounts.                                                                                                                                                                                                                                                                                                                  |
| `disabled`         | `boolean`                                                                       | `false` | Disables the control. As in React Hook Form, a disabled field is left out of the submitted values and its `rules` are skipped. A `schema` still checks the whole form, so it has to accept the value a disabled field holds. A disabled `Fieldset` around the control does the same, whatever this is: the browser disables the control either way.                               |
| `message`          | `React.ReactNode`                                                               | —       | Help text under the control, which describes its `<input>` through `aria-describedby`. The field's error takes its place while there is one.                                                                                                                                                                                                                                      |
| `messageColor`     | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'` | —       | Bulma color for the message. An error's is `danger`.                                                                                                                                                                                                                                                                                                                              |
| `color`            | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'` | —       | Color variant for the switch.                                                                                                                                                                                                                                                                                                                                                     |
| `size`             | `'small'` \| `'normal'` \| `'medium'` \| `'large'`                              | —       | Size of the switch. A small one draws 18px tall and takes the rest of its 24px target from a transparent band right below it, so leave it room below: stacked flush on another switch or a control, it keeps the 18px.                                                                                                                                                            |
| `isRounded`        | `boolean`                                                                       | `false` | Use rounded switch style.                                                                                                                                                                                                                                                                                                                                                         |
| `isThin`           | `boolean`                                                                       | `false` | Use thin switch style. With no text, a thin switch is only as tall as its track and takes the rest of its 24px target from a transparent band right below it, so leave it room below: stacked flush on another switch or a control, it keeps the height it draws.                                                                                                                 |
| `isOutlined`       | `boolean`                                                                       | `false` | Use outlined switch style.                                                                                                                                                                                                                                                                                                                                                        |
| `isRtl`            | `boolean`                                                                       | `false` | Right-to-left layout (label on left).                                                                                                                                                                                                                                                                                                                                             |
| `passiveType`      | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'` | —       | Color when the switch is in the off/passive state.                                                                                                                                                                                                                                                                                                                                |
| `textColor`        | [Bulma color](../helpers/valid-values.md) \| `'inherit'` \| `'current'`         | —       | Text color helper.                                                                                                                                                                                                                                                                                                                                                                |
| `children`         | `React.ReactNode`                                                               | —       | Label content for the switch.                                                                                                                                                                                                                                                                                                                                                     |
| `role`             | `React.AriaRole`                                                                | —       | The input's role. Unset, the input is a native checkbox, so a screen reader announces the switch as a checkbox. Pass `"switch"` to have it announced as a switch. The input's checked state still carries the value, so `checked`, `onChange` and the form value work the same either way.                                                                                        |
| `className`        | `string`                                                                        | —       | Additional CSS classes.                                                                                                                                                                                                                                                                                                                                                           |
| `onChange`         | `(event: React.ChangeEvent<HTMLInputElement>) => void`                          | —       | Callback when switch state changes.                                                                                                                                                                                                                                                                                                                                               |
| `ref`              | `React.Ref<HTMLInputElement>`                                                   | —       | Ref forwarded to the input element.                                                                                                                                                                                                                                                                                                                                               |
| `...`              | All standard `<input>` attributes and Bulma helper props                        | —       | Helper props go on the outer `<label>`, with `className`. The other attributes go on the `<input>`. See [Helper Props](../helpers/usebulmaclasses.md)                                                                                                                                                                                                                             |

<!-- /bestax:generated props -->
