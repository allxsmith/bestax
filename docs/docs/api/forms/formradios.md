---
title: FormRadios
sidebar_label: FormRadios
sidebar_position: 24
description: "The `FormRadios` component is a `Radios` group bound to a field of a form: the form holds the picked radio's value, and the field's error shows as the group's `message`."
keywords:
  - radio group
  - radio card
  - single choice
  - validation
  - React Hook Form
  - zod
---

# FormRadios

## Overview

<!-- bestax:generated overview -->

The `FormRadios` component is a `Radios` group bound to a field of a form: the form holds the picked radio's value, and the field's error shows as the group's `message`.

<!-- /bestax:generated overview -->

It comes from `@allxsmith/bestax-forms`, and it's a [`Radios`](../form/radios.md) group with the
wiring done. It takes every prop `Radios` takes except `value` and `defaultValue`, which the form
holds now, and `name` says which field of the form it is.

Reset it with the form's `reset()`. A `<button type="reset">` changes what the browser shows and not
what the form holds, so the two can differ.

---

## Import

<!-- bestax:generated import -->

```tsx
import { FormRadios } from '@allxsmith/bestax-forms';
```

<!-- /bestax:generated import -->

[`Form`](./form.md#import) has the install command.

---

## Usage

### Basic Usage

The field holds the picked radio's value. Give each radio a `value`, and no `name`. Leave
the field out of `defaultValues` for a group that starts with nothing picked.

```tsx live
import { z } from 'zod';

function Shipping() {
  const schema = z.object({
    speed: z.enum(['standard', 'express'], 'Pick a shipping speed'),
  });
  const form = useForm({ schema });
  const [picked, setPicked] = useState('');

  return (
    <Form
      form={form}
      aria-label="Shipping"
      onSubmit={values => setPicked(values.speed)}
    >
      <FormRadios name="speed" label="Shipping">
        <Radio value="standard">Standard</Radio>
        <Radio value="express">Express</Radio>
      </FormRadios>
      <FormSubmit>Continue</FormSubmit>
      <Paragraph mt="3" role="status">
        {picked && `Shipping it ${picked}.`}
      </Paragraph>
    </Form>
  );
}
```

### Cards

There's no bound `RadioCard`, since one card is one option of a field and not a field. Put
[`RadioCard`](../form/radiocard.md)s in the group.

```tsx live
import { z } from 'zod';

function Plans() {
  const schema = z.object({
    plan: z.enum(['free', 'team'], 'Pick a plan'),
  });
  const form = useForm({ schema, defaultValues: { plan: 'free' } });

  return (
    <Form form={form} aria-label="Plans" onSubmit={() => {}}>
      <FormRadios name="plan" label="Plan">
        <RadioCard value="free" title="Free" description="One project." />
        <RadioCard value="team" title="Team" description="Shared projects." />
      </FormRadios>
      <FormSubmit>Continue</FormSubmit>
    </Form>
  );
}
```

### Typing the Name

With `control={form.control}`, `name` is held to the form's string fields, as
[`FormInput`](./forminput.md#typing-the-name)'s is.

---

## Accessibility

- **The error is the group's description,** tied to it with `aria-describedby`, and the group has
  `aria-invalid` while there is one. A screen reader reads both as focus comes into the group.
- **A failed submit moves focus into the group** when it's the first field with an error: to the
  picked radio, or to the first one when none is picked.
- **An error shows in the message, not on the radios:** `Radios` has no `color`.
- **The field counts as touched once focus leaves the whole group,** not as the arrow keys move
  through it.
- Everything on the [`Radios` page](../form/radios.md#accessibility) applies.

---

## Related Components

- [`Radios`](../form/radios.md): The control it binds, with every prop it takes.
- [`RadioCard`](../form/radiocard.md): A radio drawn as a card, for the group.
- [`FormSelect`](./formselect.md): One value from a longer list.
- [`Form`](./form.md): The form a field binds to.
- [`useForm`](./useform.md): Holds the values and validates them.
- [`FormField`](./formfield.md): Binds a control that has no bound component.

---

## Additional Resources

- [Storybook: FormRadios Stories](https://bestax.io/storybook/?path=/story/forms-formradios--default)
- [React Hook Form: `useController`](https://react-hook-form.com/docs/usecontroller)

---

## Props

<!-- bestax:generated props -->

| Prop               | Type                                                                            | Default | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ------------------ | ------------------------------------------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `name`             | `FieldPath<TFieldValues>`                                                       | —       | **Required.** The field's name in the form's values, dotted for a nested one (`address.city`). When `control` is passed, or the type arguments are, it's held to the fields whose value fits this control, so a typo or a field of another type fails the build. With neither, any string is taken.                                                                                                                                                                                                                                                                                                                                                    |
| `control`          | `Control<TFieldValues, any, TTransformedValues>`                                | —       | The form's `control`, as `useForm` returns it. Inside a `Form` it's optional, and passing it is what types `name`. Outside a `Form` it's required.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `rules`            | `UseFormFieldOptions<TFieldValues, TName, TTransformedValues>['rules']`         | —       | React Hook Form's validation rules for this field (`required`, `minLength`, `pattern`, `validate` and the rest), for a form with no `schema`. A form with a `schema` validates with that and doesn't read them.                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `defaultValue`     | `FieldPathValue<TFieldValues, TName>`                                           | —       | The field's default value, when the form's `defaultValues` gives it none. It's React Hook Form's, not the control's uncontrolled `defaultValue`: the form holds the value either way. Prefer `defaultValues` on `useForm`, which `reset` goes back to.                                                                                                                                                                                                                                                                                                                                                                                                 |
| `shouldUnregister` | `boolean`                                                                       | `false` | Drops the field's value from the form when the control unmounts.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `disabled`         | `boolean`                                                                       | `false` | Disables the control. As in React Hook Form, a disabled field is left out of the submitted values and its `rules` are skipped. A `schema` still checks the whole form, so it has to accept the value a disabled field holds. A disabled `Fieldset` around the control does the same, unless this is `false`.                                                                                                                                                                                                                                                                                                                                           |
| `label`            | `React.ReactNode`                                                               | —       | Field label naming the whole group. Automatically associated via `aria-labelledby` on the `role="radiogroup"` wrapper — uses your `labelProps.id` when provided, otherwise a generated one. Dropped inside an outer `Field`, whose own label names the group instead through `aria-labelledby` when that `Field` generates a target id (not `grouped`/`hasAddons`, no explicit `labelProps.htmlFor`). An `aria-label` or `aria-labelledby` you set on the group wins over either label, which still renders but no longer names it. An `aria-labelledby` key counts even when undefined, since it is spread over the group's own.                      |
| `labelProps`       | `React.LabelHTMLAttributes<HTMLLabelElement> & { [key: string]: unknown; }`     | —       | Props for the label element. An explicit `id` here is used as the `aria-labelledby` target instead of a generated one; any `htmlFor` is ignored (a group label names the group, never a single control).                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `className`        | `string`                                                                        | —       | Additional CSS classes to apply.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `onChange`         | `(value: string) => void`                                                       | —       | Fires when the selection changes; receives the value picked. Passed without `value` or `defaultValue`, it still has the group manage the selection, starting from the radio with `defaultChecked`.                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `onFocus`          | `React.FocusEventHandler<HTMLDivElement \| HTMLFieldSetElement>`                | —       | Fires when focus comes into the group from outside it, once, and not as it moves from one radio to the next. The event's `target` is the radio that took focus.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `onBlur`           | `React.FocusEventHandler<HTMLDivElement \| HTMLFieldSetElement>`                | —       | Fires when focus leaves the group as a whole, once, and not as it moves from one radio to the next, as an arrow key moves it. The event's `target` is the radio that lost focus. While this or `onFocus` is set, the group cancels the mouse press on a radio's label, which would otherwise take focus off the group before the click puts it on that radio, so a click from one radio to the next fires neither. A drag can't start a text selection on a label then.                                                                                                                                                                                |
| `children`         | `React.ReactNode`                                                               | —       | **Required.** Radio elements to render in the group.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `as`               | `'div'` \| `'fieldset'`                                                         | `'div'` | The element the group renders as. With `fieldset` it's a native `<fieldset>` that keeps `role="radiogroup"`. Where the group renders a `Field` of its own, that `Field` is the `<fieldset>` and the `label` is its `<legend>`, in the label column when `horizontal`, so the legend names the group with no ids to wire. Your other attributes then go on the `<fieldset>`, while `className` and the helper props stay on the box that lays out the radios. Inside an outer `Field` there's no legend: the group element itself is the `<fieldset>`, named by that `Field`'s label as before. `div`, the default, renders the group as it always has. |
| `labelSize`        | `'small'` \| `'normal'` \| `'medium'` \| `'large'`                              | —       | Size for the label (used in horizontal layouts).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `horizontal`       | `boolean`                                                                       | `false` | Horizontal field layout.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `message`          | `React.ReactNode`                                                               | —       | Help or validation text under the widget. It describes the control its label names through `aria-describedby`, so a screen reader reads it there.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `messageColor`     | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'` | —       | Bulma color for the message.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `fieldClassName`   | `string`                                                                        | —       | Additional CSS classes for the Field wrapper.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `ref`              | `React.Ref<HTMLDivElement \| HTMLFieldSetElement>`                              | —       | Ref forwarded to the group element: the `<div>`, or the `<fieldset>` with `as="fieldset"`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `...`              | Bulma helper props                                                              | —       | See [Helper Props](../helpers/usebulmaclasses.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |

<!-- /bestax:generated props -->
