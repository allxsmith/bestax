---
title: useFormField
sidebar_label: useFormField
sidebar_position: 5
description: useFormField binds one field of a form to a bestax form control and merges the field's error into the control's props. It's the hook FormField is written with, for a control of your own.
keywords:
  - useFormField
  - useController
  - custom control
  - React Hook Form
---

# useFormField

## Overview

`useFormField` binds one field of a form to a bestax form control, and returns the control's props with the field's value, handlers and error merged in.

It comes from `@allxsmith/bestax-forms`, and it's the hook [`FormField`](./formfield.md) is written
with. A bestax control needs none of this: it takes a field through its `bind` prop, as
[`form.field(name)`](./useform.md#bind-a-control). Reach for the hook when a control of yours wants
the field's props merged with the caller's, or its state.
It's React Hook Form's [`useController`](https://react-hook-form.com/docs/usecontroller) with the
error added the way a bestax control shows one.

---

## Import

```tsx
import { useFormField } from '@allxsmith/bestax-forms';
```

[`Form`](./form.md#import) has the install command.

---

## Usage

### A Bound Control

Split the field's options from the control's own props, pass both to the hook, and spread the
`field` it returns. The second argument is what makes the merge: the caller's `message` and
`color` show until the field has an error, their `onChange` and `onBlur` run before the form's,
and their `ref` gets the element along with the form's.

```tsx
import { forwardRef } from 'react';
import { ColorInput, type ColorInputProps } from '@allxsmith/bestax-bulma';
import {
  useFormField,
  type UseFormFieldOptions,
} from '@allxsmith/bestax-forms';

type BrandColorInputProps = Omit<
  ColorInputProps,
  'name' | 'value' | 'defaultValue'
> &
  Pick<UseFormFieldOptions, 'name' | 'control' | 'rules'>;

export const BrandColorInput = forwardRef<
  HTMLInputElement,
  BrandColorInputProps
>(({ name, control, rules, ...props }, ref) => {
  const { field } = useFormField({ name, control, rules }, { ...props, ref });
  return <ColorInput {...field} />;
});
```

```tsx
<Form form={form} onSubmit={save}>
  <BrandColorInput
    name="accent"
    label="Accent color"
    message="Used for links"
  />
</Form>
```

### Checking the Name Against the Value

`FormFieldName<Values, Value>` is the names of the form's fields whose value fits a control, so a
control of yours can refuse a field of the wrong type: a text input takes a `string` field and
turns down a `number` one. The check runs when the control is given the form's `control`, or its
type arguments. It's React Hook Form's `FieldPathByValue`.

```tsx
import type { FieldValues } from 'react-hook-form';
import type {
  FormFieldName,
  UseFormFieldOptions,
} from '@allxsmith/bestax-forms';

type BrandColorInputProps<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FormFieldName<TFieldValues, string> = FormFieldName<
    TFieldValues,
    string
  >,
> = Omit<ColorInputProps, 'name' | 'value' | 'defaultValue'> &
  UseFormFieldOptions<TFieldValues, TName>;
```

### Reading the Field's State

The hook also returns React Hook Form's `fieldState` (`invalid`, `isTouched`, `isDirty`, `error`)
and `formState`, for a control that shows more than the error.

```tsx
const { field, fieldState } = useFormField({ name: 'bio' }, props);
return (
  <TextArea
    {...field}
    message={fieldState.isDirty ? 'Unsaved' : field.message}
  />
);
```

---

## API

```ts
function useFormField<TFieldValues, TName, TTransformedValues, TProps>(
  options: UseFormFieldOptions<TFieldValues, TName, TTransformedValues>,
  props?: TProps
): UseFormFieldReturn<TFieldValues, TName, TProps>;
```

### Options

React Hook Form's [`useController` options](https://react-hook-form.com/docs/usecontroller).

| Option             | Type                   | Default | Description                                                                                        |
| ------------------ | ---------------------- | ------- | -------------------------------------------------------------------------------------------------- |
| `name`             | a field's name         | —       | The field, dotted for a nested one. Required.                                                      |
| `control`          | `Control`              | —       | The form's `control`. Needed outside a `Form`, and what types `name` and the value.                |
| `rules`            | `RegisterOptions`      | —       | React Hook Form's validation rules, for a form with no schema.                                     |
| `defaultValue`     | the field's value type | —       | The field's default, when the form's `defaultValues` has none.                                     |
| `shouldUnregister` | `boolean`              | `false` | Drops the field's value when the control unmounts.                                                 |
| `disabled`         | `boolean`              | —       | Disables the control, and leaves the field out of the submitted values, as React Hook Form's does. |

The second argument, `props`, is the control's own props from the caller. The hook reads its
`onChange`, `onBlur` and `ref`, and passes the rest through.

It throws when there's neither a `Form` around it nor a `control`, with a message that says so.

### Returns

| Value        | Type                   | Description                                                                                                                 |
| ------------ | ---------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `field`      | the control's props    | `props`, with `name`, `value`, `onChange`, `onBlur`, `ref` and `disabled` from the form, and the error props while invalid. |
| `fieldState` | `ControllerFieldState` | React Hook Form's state of the field.                                                                                       |
| `formState`  | `UseFormStateReturn`   | React Hook Form's state of the form.                                                                                        |

While the field has an error, `field` also has:

| Prop           | Value      | Description                                                                                |
| -------------- | ---------- | ------------------------------------------------------------------------------------------ |
| `color`        | `'danger'` | Draws the control in Bulma's danger color.                                                 |
| `aria-invalid` | `true`     | Tells assistive technology the value isn't valid.                                          |
| `message`      | `string`   | The error's message. Left out for an error that has none, so the caller's help text stays. |
| `messageColor` | `'danger'` | Draws the message in the danger color. Set along with `message`.                           |

A control that's red and has a `message` marks itself invalid. So when the props you pass in are
red with a `message` (a danger `color`, `inputColor` or `messageColor`) and the field has no error,
`field` has `aria-invalid={false}`, unless you passed an `aria-invalid` of your own.

A control that holds a list or an object, such as a tag input or a date range, can have errors on
its items rather than on the field itself. Then `message` is the first message found among them,
so the control still says what's wrong.

### Types

| Type                                  | What it is                                                             |
| ------------------------------------- | ---------------------------------------------------------------------- |
| `UseFormFieldOptions`                 | The options: React Hook Form's `UseControllerProps`.                   |
| `UseFormFieldReturn`                  | What the hook returns, and what `FormField` hands `render`.            |
| `FormFieldControlProps`               | The binding and the error props, without a control's own.              |
| `FormFieldErrorProps`                 | The four error props.                                                  |
| `FormFieldCallerProps`                | The props the hook reads from the caller: `onChange`, `onBlur`, `ref`. |
| `FormFieldName<TFieldValues, TValue>` | The names of the fields whose value fits `TValue`.                     |

---

## Accessibility

- The error reaches the control as `aria-invalid` and as its `message`, which a bestax control
  ties to the element its label names with `aria-describedby`. Spread `field` as the last props
  on the control so neither is overwritten.
- Pass the caller's `ref` in the second argument rather than putting it on the control yourself.
  The form needs its own ref on the element to move focus to the first invalid field, and the
  hook hands the element to both.
- A control that doesn't take `message`, such as a checkbox, needs the error rendered next to it
  and tied to it. [`FormField`'s page](./formfield.md#basic-usage) shows one way.

---

## Related Components

- [`FormField`](./formfield.md): The component written with this hook, for a control used once.
- [`Form`](./form.md): Provides the form the hook reads.
- [`useForm`](./useform.md): Holds the form.
- [`useMergedRef`](../helpers/usemergedref.md): Merges refs, which the hook uses for the control's.

---

## Additional Resources

- [React Hook Form: `useController`](https://react-hook-form.com/docs/usecontroller)
- [React Hook Form: TypeScript, `FieldPathByValue`](https://react-hook-form.com/ts#FieldPathByValue)
