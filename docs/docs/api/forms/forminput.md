---
title: FormInput
sidebar_label: FormInput
sidebar_position: 10
description: "The `FormInput` component is an `Input` bound to a field of a form: it shows the field's value, reports each change and blur to the form, and shows the field's error as its own `color` and `message`."
keywords:
  - form input
  - text field
  - validation
  - React Hook Form
  - zod
---

# FormInput

## Overview

<!-- bestax:generated overview -->

The `FormInput` component is an `Input` bound to a field of a form: it shows the field's value, reports each change and blur to the form, and shows the field's error as its own `color` and `message`.

<!-- /bestax:generated overview -->

It comes from `@allxsmith/bestax-forms`, and it's an [`Input`](../form/input.md) with the wiring
done. It takes every prop `Input` takes except `value` and `defaultValue`, which the form holds
now, and `name` says which field of the form it is. For a control of your own, or one with no
bound component, [`FormField`](./formfield.md) does the same job with a `render` function.

---

## Import

<!-- bestax:generated import -->

```tsx
import { FormInput } from '@allxsmith/bestax-forms';
```

<!-- /bestax:generated import -->

[`Form`](./form.md#import) has the install command.

---

## Usage

### Basic Usage

Give it the field's `name` and it's bound. Submit this one empty: each field shows its error,
and focus goes to the first one.

```tsx live
import { z } from 'zod';

function Signup() {
  const schema = z.object({
    name: z.string().min(1, 'Enter your name'),
    email: z.email('Enter an email address'),
  });
  const form = useForm({ schema, defaultValues: { name: '', email: '' } });
  const [saved, setSaved] = useState('');

  return (
    <Form
      form={form}
      aria-label="Sign up"
      onSubmit={values => setSaved(values.email)}
    >
      <FormInput name="name" label="Name" autoComplete="name" />
      <FormInput name="email" label="Email" type="email" autoComplete="email" />
      <FormSubmit>Sign up</FormSubmit>
      <Paragraph mt="3" role="status">
        {saved && `Signed up ${saved}.`}
      </Paragraph>
    </Form>
  );
}
```

### Help Text and the Error

A `message` of yours is help text. The field's error takes its place while there is one, with
`color="danger"` on the input, and your `message` and `color` come back once it's fixed.

```tsx live
import { z } from 'zod';

function Username() {
  const schema = z.object({
    username: z
      .string()
      .min(3, 'Use at least 3 characters')
      .regex(/^[a-z0-9_]+$/, 'Use lowercase letters, digits and underscores'),
  });
  const form = useForm({
    schema,
    defaultValues: { username: '' },
    mode: 'onTouched',
  });

  return (
    <Form form={form} aria-label="Profile" onSubmit={() => {}}>
      <FormInput
        name="username"
        label="Username"
        message="Shown on your profile"
        iconLeftName="user"
      />
      <FormSubmit>Save</FormSubmit>
    </Form>
  );
}
```

### Numbers

The form holds what's typed, as a string, for every `type` you type into. With `type="number"`
the field is still `"42"`, and an empty input is `""`. Turning that into a number is the schema's job:
`z.coerce.number()` does it, and `onSubmit` gets the number. The same goes for trimming, or for
reading an empty string as "no value": write it in the schema, with `transform` or `preprocess`,
so the rule lives in one place and the input stays a plain text field.

```tsx live
import { z } from 'zod';

function Order() {
  const schema = z.object({
    quantity: z.coerce
      .number()
      .int('Whole boxes only')
      .min(1, 'Order at least one'),
  });
  const form = useForm({ schema, defaultValues: { quantity: '' } });
  const [total, setTotal] = useState(0);

  return (
    <Form
      form={form}
      aria-label="Order"
      onSubmit={values => setTotal(values.quantity * 12)}
    >
      <FormInput
        name="quantity"
        label="Boxes"
        type="number"
        inputMode="numeric"
      />
      <FormSubmit>Order</FormSubmit>
      <Paragraph mt="3" role="status">
        {total > 0 && `That's ${total} bottles.`}
      </Paragraph>
    </Form>
  );
}
```

For a number field with steppers, bind [`Numberinput`](../form/numberinput.md), which holds a
number. `FormInput` isn't for `type="checkbox"`, `"radio"` or `"file"`, which hold no text: bind
[`Checkbox`](../form/checkbox.md), [`Radios`](../form/radios.md) or [`File`](../form/file.md).

### Your Own Handlers

An `onChange`, `onBlur` or `ref` of yours still works. Your handler runs first, then the form's.

```tsx live
function Coupon() {
  const form = useForm({ defaultValues: { coupon: '' } });
  const [typed, setTyped] = useState(0);

  return (
    <Form form={form} aria-label="Coupon" onSubmit={() => {}}>
      <FormInput
        name="coupon"
        label="Coupon"
        onChange={() => setTyped(count => count + 1)}
      />
      <Paragraph role="status">Changed {typed} times</Paragraph>
    </Form>
  );
}
```

### Typing the Name

`name` is checked when the control can see the form's type, which it gets from `control`:

```tsx
const form = useForm({ schema, defaultValues: { email: '', seats: 1 } });

<FormInput name="email" control={form.control} />; // fine
<FormInput name="emial" control={form.control} />; // error: not a field
<FormInput name="seats" control={form.control} />; // error: a number field
```

It's held to the fields a text input can show: a string, and an optional or nullable one. Without
`control`, the field still finds its form from the `Form` around it, and `name` is any string.
[`FormField`](./formfield.md#typing-the-name) has the whole story.

### Outside a Form

With `control`, a `FormInput` binds from anywhere, such as a filter that submits nothing.

```tsx live
function Filter() {
  const form = useForm({ defaultValues: { query: '' } });
  const query = form.watch('query');

  return (
    <Block>
      <FormInput
        name="query"
        control={form.control}
        label="Filter"
        placeholder="Type to filter"
      />
      <Paragraph role="status">
        {query ? `Showing matches for ${query}` : 'Showing everything'}
      </Paragraph>
    </Block>
  );
}
```

### Rules Without a Schema

In a form with no `schema`, React Hook Form's `rules` validate the field.

```tsx live
function Discount() {
  const form = useForm({ defaultValues: { code: '' } });

  return (
    <Form form={form} aria-label="Discount" onSubmit={() => {}}>
      <FormInput
        name="code"
        label="Discount code"
        rules={{
          required: 'Enter the code',
          pattern: { value: /^[A-Z]{4}\d{2}$/, message: 'Like SAVE10' },
        }}
      />
      <FormSubmit>Apply</FormSubmit>
    </Form>
  );
}
```

---

## Accessibility

- **The error is the input's description.** `Input` ties its `message` to the `<input>` with
  `aria-describedby`, so a screen reader reads the error after the label when the input takes
  focus, which is where a failed submit puts it.
- **`aria-invalid` is set while the field has an error,** and taken away when the error goes. The
  red border is never the only signal.
- **A failed submit moves focus to the first field with an error.**
- **An error that appears while the user is still typing isn't announced on its own.** The
  default, validating on submit and then as each field is fixed, avoids that. With
  `mode: 'onChange'`, put the error in a live region of your own if it has to be heard at once.
- **Give it a `label`,** as with any `Input`. Everything on the
  [`Input` page](../form/input.md#accessibility) applies.
- **A disabled field is left out of the submitted values,** as a disabled input is left out of a
  native form, and its `rules` are skipped. A disabled [`Fieldset`](../form/fieldset.md) around it
  does the same. A `schema` still checks the whole form, so a field that can be disabled while
  it's empty needs a schema that accepts it empty. Otherwise the submit fails on an error nobody
  can fix.
- **Inside a `Control` of your own, wrap that `Control` in a `Field`.** `Input` renders a `Field`
  for its `message` in a bare `Control`, so the input is mounted again when the error appears or
  clears, and loses focus.

---

## Related Components

- [`Input`](../form/input.md): The control it binds, with every prop it takes.
- [`Form`](./form.md): The form a field binds to.
- [`useForm`](./useform.md): Holds the values and validates them.
- [`FormField`](./formfield.md): Binds a control that has no bound component.
- [`FormPinInput`](./formpininput.md): A bound one-time code.

---

## Additional Resources

- [Storybook: FormInput Stories](https://bestax.io/storybook/?path=/story/forms-forminput--default)
- [React Hook Form: `useController`](https://react-hook-form.com/docs/usecontroller)
- [zod: Coercion](https://zod.dev/api#coercion)

---

## Props

<!-- bestax:generated props -->

| Prop               | Type                                                                                                                               | Default | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`             | `FieldPath<TFieldValues>`                                                                                                          | —       | **Required.** The field's name in the form's values, dotted for a nested one (`address.city`). When `control` is passed, or the type arguments are, it's held to the fields whose value fits this control, so a typo or a field of another type fails the build. With neither, any string is taken.                                                                                                                                                                                                                                                                                                                                                                              |
| `control`          | `Control<TFieldValues, any, TTransformedValues>`                                                                                   | —       | The form's `control`, as `useForm` returns it. Inside a `Form` it's optional, and passing it is what types `name`. Outside a `Form` it's required.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `rules`            | `UseFormFieldOptions<TFieldValues, TName, TTransformedValues>['rules']`                                                            | —       | React Hook Form's validation rules for this field (`required`, `minLength`, `pattern`, `validate` and the rest), for a form with no `schema`. A form with a `schema` validates with that and skips those checks. It still reads `deps`, the names of the fields to check again when this one changes, for an error that depends on both, and still calls `onChange` and `onBlur`.                                                                                                                                                                                                                                                                                                |
| `defaultValue`     | `FieldPathValue<TFieldValues, TName>`                                                                                              | —       | The field's default value, when the form's `defaultValues` gives it none. It's React Hook Form's, not the control's uncontrolled `defaultValue`: the form holds the value either way. Prefer `defaultValues` on `useForm`, which `reset` goes back to.                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `shouldUnregister` | `boolean`                                                                                                                          | `false` | Drops the field's value from the form when the control unmounts.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `disabled`         | `boolean`                                                                                                                          | `false` | Disables the control. As in React Hook Form, a disabled field is left out of the submitted values and its `rules` are skipped. A `schema` still checks the whole form, so it has to accept the value a disabled field holds. A disabled `Fieldset` around the control does the same, whatever this is: the browser disables the control either way.                                                                                                                                                                                                                                                                                                                              |
| `label`            | `React.ReactNode`                                                                                                                  | —       | Field label. Automatically associated with the input via `htmlFor` — uses your `id` when provided, otherwise a generated one. Dropped inside an outer `Field`, whose own label associates instead when that `Field` generates a target id (not `grouped`/`hasAddons`, no explicit `labelProps.htmlFor`) and you set no `id` here.                                                                                                                                                                                                                                                                                                                                                |
| `labelSize`        | `'small'` \| `'normal'` \| `'medium'` \| `'large'`                                                                                 | —       | Size for the label.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `labelProps`       | `React.LabelHTMLAttributes<HTMLLabelElement> & { [key: string]: unknown; }`                                                        | —       | Props for the label element when the component renders its own `Field`; dropped inside an outer `Field` (use that `Field`'s `labelProps` instead). An explicit `htmlFor` key — even `undefined` — overrides the automatic association and no id is generated.                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `horizontal`       | `boolean`                                                                                                                          | `false` | Horizontal field layout.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `iconLeft`         | `IconProps` \| `React.ReactNode`                                                                                                   | —       | Icon props for left icon. Bulma gives control icons `pointer-events: none`, so a clickable node here never receives a click. Put a button beside the input in its own addon `Control` instead.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `iconRight`        | `IconProps` \| `React.ReactNode`                                                                                                   | —       | Icon props for right icon. Bulma gives control icons `pointer-events: none`, so a clickable node here never receives a click. Put a button beside the input in its own addon `Control` instead.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `iconLeftName`     | `string`                                                                                                                           | —       | Shortcut for left icon name.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `iconRightName`    | `string`                                                                                                                           | —       | Shortcut for right icon name.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `iconLeftSize`     | `'small'` \| `'medium'` \| `'large'`                                                                                               | —       | Shortcut for left icon size.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `iconRightSize`    | `'small'` \| `'medium'` \| `'large'`                                                                                               | —       | Shortcut for right icon size.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `hasIconsLeft`     | `boolean`                                                                                                                          | `false` | Force left icon container.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `hasIconsRight`    | `boolean`                                                                                                                          | `false` | Force right icon container.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `isLoading`        | `boolean`                                                                                                                          | `false` | Shows a loading spinner on the `Control` it renders. Under `prefers-reduced-motion: reduce` the spinner stops and stays drawn (with bestax's CSS loaded). The spinner sits at the right edge, where `iconRight` also sits, and the two overlap; leave the right icon out while loading. The spinner is only drawn, so a screen reader hears nothing of it. Say that the field is loading in text that describes it, tied to it with `aria-describedby`, which a screen reader reads when the field takes focus. A load that starts while the user is in the field, such as a search as they type, isn't reliably heard without a live region, such as a `role="status"` element. |
| `isExpanded`       | `boolean`                                                                                                                          | `false` | Expand the control.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `controlSize`      | `'small'` \| `'medium'` \| `'large'`                                                                                               | —       | Control size.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `message`          | `React.ReactNode`                                                                                                                  | —       | Help or validation text under the input. It describes the input through `aria-describedby`, after any ids you pass there.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `messageColor`     | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'`                                                    | —       | Bulma color for the message.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `fieldClassName`   | `string`                                                                                                                           | —       | Additional CSS classes for the Field.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `controlClassName` | `string`                                                                                                                           | —       | Additional CSS classes for the Control.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `color`            | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'` \| `'black'` \| `'dark'` \| `'light'` \| `'white'` | —       | Bulma color modifier for the input.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `size`             | `'small'` \| `'medium'` \| `'large'`                                                                                               | —       | Size modifier for the input.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `isRounded`        | `boolean`                                                                                                                          | `false` | Rounded input corners.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `isStatic`         | `boolean`                                                                                                                          | `false` | Styles the input as static text. It stays editable; add `readOnly` to stop edits.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `isHovered`        | `boolean`                                                                                                                          | `false` | Applies hovered state.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `isFocused`        | `boolean`                                                                                                                          | `false` | Applies focused state.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `className`        | `string`                                                                                                                           | —       | Additional CSS classes to apply.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `readOnly`         | `boolean`                                                                                                                          | `false` | Read-only input.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `ref`              | `React.Ref`                                                                                                                        | —       | Forwarded to the underlying element.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `...`              | All standard `<input>` attributes and Bulma helper props                                                                           | —       | See [Helper Props](../helpers/usebulmaclasses.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |

<!-- /bestax:generated props -->
