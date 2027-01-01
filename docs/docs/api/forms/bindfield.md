---
title: bindField
sidebar_label: bindField
sidebar_position: 4.5
description: bindField ties a bestax form control to a field of the form around it, in a component that doesn't hold the form. It's what form.field is written with.
keywords:
  - bindField
  - bind
  - useFormContext
  - React Hook Form
---

# bindField

## Overview

`bindField` makes the `bind` of a bestax form control from a field's name, and finds the form it's rendered in by itself.

It comes from `@allxsmith/bestax-forms`, and it's what [`form.field`](./useform.md#bind-a-control)
is written with. Where you have the form, use `form.field`, which knows the form's fields. Reach for
`bindField` in a component inside a [`Form`](./form.md) that isn't handed one, such as a set of
address fields several forms share.

---

## Import

```tsx
import { bindField } from '@allxsmith/bestax-forms';
```

[`Form`](./form.md#import) has the install command.

---

## Usage

### Fields Several Forms Share

`AddressFields` takes no form. Each control finds the one around it.

```tsx live
import { z } from 'zod';

function Delivery() {
  const address = z.object({
    street: z.string().min(1, 'Enter a street'),
    city: z.string().min(1, 'Enter a city'),
  });
  const schema = z.object({ home: address });
  const form = useForm({
    schema,
    defaultValues: { home: { street: '', city: '' } },
  });

  const AddressFields = ({ at }: { at: string }) => (
    <>
      <Input
        label="Street"
        autoComplete="address-line1"
        bind={bindField(`${at}.street`)}
      />
      <Input
        label="City"
        autoComplete="address-level2"
        bind={bindField(`${at}.city`)}
      />
    </>
  );

  return (
    <Form form={form} aria-label="Delivery" onSubmit={() => {}}>
      {AddressFields({ at: 'home' })}
      <FormSubmit>Save</FormSubmit>
    </Form>
  );
}
```

### Typing the Name

On its own `bindField` takes any name. Pass the form's `control` and the name is checked against the
form's fields, and the control against the field, as `form.field` does it. React Hook Form's
`useFormContext` has the `control` of the form around you.

```tsx
import { useFormContext } from 'react-hook-form';

function CityField() {
  const { control } = useFormContext<{ city: string }>();
  return <Input label="City" bind={bindField('city', { control })} />;
}
```

### Outside a Form

With `control` it needs no `Form` around it. With neither, rendering the control throws, with a
message that names the field.

---

## API

```ts
function bindField<TFieldValues, TName, TTransformedValues>(
  name: TName,
  options?: FieldOptions<TFieldValues, TName, TTransformedValues>
): FieldBinding<FieldPathValue<TFieldValues, TName>>;
```

It isn't a hook, so it can be called in a loop, in a condition, or in the control's props.

| Option             | Type                   | Default | Description                                                                                  |
| ------------------ | ---------------------- | ------- | -------------------------------------------------------------------------------------------- |
| `control`          | `Control`              | —       | The form's `control`. Needed outside a `Form`, and what types the name.                      |
| `rules`            | `RegisterOptions`      | —       | React Hook Form's validation rules, for a form with no schema.                               |
| `defaultValue`     | the field's value type | —       | The field's default, when the form's `defaultValues` has none.                               |
| `shouldUnregister` | `boolean`              | `false` | Drops the field's value when the control unmounts.                                           |
| `disabled`         | `boolean`              | —       | Disables the control and leaves the field out of the submitted values, as its own prop does. |

### A Control of Your Own

`bindField` and `form.field` return a `FieldBinding`, a type of bestax-bulma's that names no form
library. A control of yours can take one too: `connect` hands you the field, and renders again when
it changes.

```tsx
import type { FieldBinding } from '@allxsmith/bestax-bulma';

function Thumbs({ bind }: { bind: FieldBinding<boolean | null> }) {
  return bind.connect(
    field => (
      <Button
        aria-pressed={!!field.value}
        onClick={() => field.setValue(!field.value)}
        onBlur={field.onBlur}
        ref={field.ref}
      >
        Helpful
      </Button>
    ),
    {}
  );
}

<Thumbs bind={form.field('isHelpful')} />;
```

---

## Accessibility

- The control it binds does the work: its error is its description, it's marked `aria-invalid`, and
  a failed submit moves focus to the first one with an error.
- Give each control a `label`. Binding a field names nothing for a screen reader.

---

## Related Components

- [`useForm`](./useform.md): Holds the values, and has `field` for the component that calls it.
- [`Form`](./form.md): The form a field binds to.
- [`FormField`](./formfield.md): Binds a control through a `render` prop.

---

## Additional Resources

- [React Hook Form: `useController`](https://react-hook-form.com/docs/usecontroller)
- [React Hook Form: `useFormContext`](https://react-hook-form.com/docs/useformcontext)
