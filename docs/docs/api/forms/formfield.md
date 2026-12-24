---
title: FormField
sidebar_label: FormField
sidebar_position: 2
description: "The `FormField` component binds one field of a form to any form control: its `render` gets props to spread on the control, with the field's error among them."
keywords:
  - form field
  - Controller
  - validation
  - React Hook Form
---

# FormField

## Overview

<!-- bestax:generated overview -->

The `FormField` component binds one field of a form to any form control: its `render` gets props to spread on the control, with the field's error among them.

<!-- /bestax:generated overview -->

It comes from `@allxsmith/bestax-forms`, and it's React Hook Form's
[`Controller`](https://react-hook-form.com/docs/usecontroller/controller) for bestax controls.
`render` gets `field`, which carries what React Hook Form's does (`name`, `value`, `onChange`,
`onBlur`, `ref` and `disabled`), plus the field's error in the props a bestax control already
takes: `color="danger"`, `aria-invalid` and `message`. So one spread binds the control and shows
its error.

---

## Import

<!-- bestax:generated import -->

```tsx
import { FormField } from '@allxsmith/bestax-forms';
```

<!-- /bestax:generated import -->

[`Form`](./form.md#import) has the install command.

---

## Usage

### Basic Usage

Name the field and spread `field` on the control. Leave this one with a bad address and the error
shows under it.

```tsx live
import { z } from 'zod';

function Newsletter() {
  const schema = z.object({ email: z.email('Enter an email address') });
  const form = useForm({
    schema,
    defaultValues: { email: '' },
    mode: 'onTouched',
  });

  return (
    <Form form={form} aria-label="Newsletter" onSubmit={() => {}}>
      <FormField
        name="email"
        render={({ field }) => <Input label="Email" type="email" {...field} />}
      />
      <FormSubmit>Subscribe</FormSubmit>
    </Form>
  );
}
```

### Help Text and the Error

Spread `field` **after** the control's own props. The error props are there only while the field
has an error, so a `message` and `color` of your own show the rest of the time, and come back
once the error is fixed.

```tsx live
import { z } from 'zod';

function Username() {
  const schema = z.object({
    username: z.string().min(3, 'Use at least 3 characters'),
  });
  const form = useForm({
    schema,
    defaultValues: { username: '' },
    mode: 'onChange',
  });

  return (
    <Form form={form} aria-label="Profile" onSubmit={() => {}}>
      <FormField
        name="username"
        render={({ field }) => (
          <Input
            label="Username"
            message="Shown on your profile"
            messageColor="info"
            {...field}
          />
        )}
      />
    </Form>
  );
}
```

An error with no message, such as one from `rules={{ required: true }}`, turns the control red
and sets `aria-invalid`, and leaves your help text where it is.

### Controls That Pass a Value

A bestax control's `onChange` passes either an event, as `Input`, `Select` and `TextArea` do, or
the new value, as `Numberinput`, `Slider`, `Rate` and the pickers do. `field.onChange` takes both,
so they bind the same way.

```tsx live
import { z } from 'zod';

function Booking() {
  const schema = z.object({
    guests: z.number().min(1, 'At least one guest').max(8, 'Eight at most'),
    nights: z.number().min(2, 'The minimum stay is two nights'),
  });
  const form = useForm({ schema, defaultValues: { guests: 2, nights: 1 } });

  return (
    <Form form={form} aria-label="Booking" onSubmit={() => {}}>
      <FormField
        name="guests"
        render={({ field }) => <Numberinput label="Guests" {...field} />}
      />
      <FormField
        name="nights"
        render={({ field }) => (
          <Slider label="Nights" min={1} max={14} {...field} />
        )}
      />
      <FormSubmit>Save</FormSubmit>
    </Form>
  );
}
```

### Checkboxes and Switches

A checkbox holds a boolean in `checked`, not `value`, so take `value` out of `field` and pass it
as `checked`. `field.onChange` reads `checked` from the event of a checkbox. A `Checkbox` has no
`message` of its own, so take that out too, render it beside the box, and tie the two with
`aria-describedby`.

```tsx live
import { z } from 'zod';

function Terms() {
  const schema = z.object({
    terms: z.boolean().refine(agreed => agreed, 'Accept the terms to go on'),
  });
  const form = useForm({ schema, defaultValues: { terms: false } });
  const [done, setDone] = useState(false);

  return (
    <Form form={form} aria-label="Terms" onSubmit={() => setDone(true)}>
      <FormField
        name="terms"
        render={({ field: { value, message, messageColor, ...field } }) => (
          <Field>
            <Checkbox
              checked={value}
              aria-describedby={message ? 'terms-error' : undefined}
              {...field}
            >
              I accept the terms
            </Checkbox>
            {message && (
              <Paragraph id="terms-error" textColor={messageColor}>
                {message}
              </Paragraph>
            )}
          </Field>
        )}
      />
      <FormSubmit>Continue</FormSubmit>
      <Paragraph mt="3" role="status">
        {done && 'Thanks.'}
      </Paragraph>
    </Form>
  );
}
```

### Files and Multiple Selects

Two controls don't take the plain spread, because the browser holds their value differently.

A file input's value can't be set from script, so a [`File`](../form/file.md) takes no `value`,
and the files are on the event's `target.files`. Take `value` out of `field` and hand the form the
files yourself.

```tsx
<FormField
  name="avatar"
  render={({ field: { value, onChange, ...field } }) => (
    <File
      label="Avatar"
      accept="image/*"
      {...field}
      onChange={event => onChange(event.target.files)}
    />
  )}
/>
```

A [`Select`](../form/select.md) with `multiple` reports one string on `event.target.value`, so
read the selected options into an array.

```tsx
<FormField
  name="toppings"
  render={({ field: { onChange, ...field } }) => (
    <Select
      label="Toppings"
      multiple
      {...field}
      onChange={event =>
        onChange(
          Array.from(event.target.selectedOptions, option => option.value)
        )
      }
    >
      <option value="olives">Olives</option>
      <option value="capers">Capers</option>
    </Select>
  )}
/>
```

### Typing the Name

How much TypeScript checks depends on what the field can see.

- **With `control={form.control}`,** `name` has to be one of the form's fields, dotted for a
  nested one (`address.city`), and `field.value` has that field's type. A typo fails the build.
- **With neither,** `name` is any string and `field.value` is `any`. The field still finds the
  form from the `Form` around it at runtime, but TypeScript can't read a type out of React
  context, so a wrong name isn't caught until the field renders with no value.
- **With type arguments,** `<FormField<Values, 'email'> name="email" />` is checked the same as
  with `control`. TypeScript infers all of a component's type arguments or none, so the name is
  spelled twice.

Passing `control` is the short way to get both checks, and it's what the examples in the Forms
docs do where the types matter.

```tsx
const form = useForm({ schema, defaultValues: { email: '', age: 18 } });

<FormField
  name="email" // checked against the schema's fields
  control={form.control}
  render={({ field }) => <Input label="Email" {...field} />} // field.value is a string
/>;
```

### Outside a Form

A field doesn't have to sit inside a `Form`. Pass it the form's `control` and it binds from
anywhere, such as a filter bar that submits nothing.

```tsx live
function Filters() {
  const form = useForm({ defaultValues: { query: '' } });
  const query = form.watch('query');

  return (
    <Block>
      <FormField
        name="query"
        control={form.control}
        render={({ field }) => (
          <Input label="Filter" placeholder="Type to filter" {...field} />
        )}
      />
      <Paragraph role="status">
        {query ? `Showing matches for ${query}` : 'Showing everything'}
      </Paragraph>
    </Block>
  );
}
```

### Rules Without a Schema

In a form with no `schema`, React Hook Form's own `rules` validate the field.

```tsx live
function Discount() {
  const form = useForm({ defaultValues: { code: '' } });

  return (
    <Form form={form} aria-label="Discount" onSubmit={() => {}}>
      <FormField
        name="code"
        rules={{
          required: 'Enter the code',
          pattern: { value: /^[A-Z]{4}\d{2}$/, message: 'Like SAVE10' },
        }}
        render={({ field }) => <Input label="Discount code" {...field} />}
      />
      <FormSubmit>Apply</FormSubmit>
    </Form>
  );
}
```

### A Control With No `color` Prop

`field` carries `color="danger"` while the field has an error, and a control like `Input` or
`Select` draws its border in it. A group such as `Checkboxes` or `Radios` has no `color` prop of
its own, so there `color` is the text color helper every bestax component takes, and the error
turns the options' text red. If you'd rather the text stayed as it is, take `color` out of the
props you spread. The message is still red, since `messageColor` carries that, and `aria-invalid`
still marks the group.

```tsx
<FormField
  name="toppings"
  rules={{ required: 'Pick at least one' }}
  render={({ field: { color, ...field } }) => (
    <Checkboxes label="Toppings" {...field}>
      <Checkbox value="cheese">Cheese</Checkbox>
      <Checkbox value="olives">Olives</Checkbox>
    </Checkboxes>
  )}
/>
```

### A Native Element

`field` is shaped for bestax controls. A plain `<input>` doesn't take `message` or `messageColor`,
so for one, pick out what it takes and render the error yourself, or use React Hook Form's own
`register`, which `useForm` returns.

```tsx
<FormField
  name="email"
  render={({ field: { message, messageColor, color, ...field } }) => (
    <label>
      Email
      <input {...field} aria-describedby="email-error" />
      <span id="email-error">{message}</span>
    </label>
  )}
/>
```

---

## Accessibility

- **The error is the control's description.** A bestax control ties its `message` to the element
  its label names with `aria-describedby`, so a screen reader reads the error after the label
  when the control takes focus, which is where a failed submit puts it.
- **`aria-invalid` is set while the field has an error,** on the element the label names, and
  taken away when the error goes. The red border is never the only signal.
- **Red of your own on a valid field:** a bestax control that's red and has a `message` marks itself
  invalid. A bound control such as [`FormInput`](./forminput.md) knows the field has no error and
  passes `aria-invalid={false}` for you. In a `FormField`, pass it yourself, before you spread
  `field`.
- **An error that appears while the user is still in the field isn't announced on its own:** the
  description of a focused control changing is not something screen readers reliably speak. The
  default, validating on submit and then as the user fixes each field, avoids that. With
  `mode: 'onChange'`, put the error in a live region of your own if it has to be heard at once.
- **Spread `field` after your own props,** so the error's `message` and `aria-invalid` are the
  ones that reach the control.
- **`field.ref` has to reach the control,** which spreading `field` does. It's how the form moves
  focus to the first invalid field. Where a control's ref holds the element around what takes
  focus, as `Combobox`'s, `Checkboxes`' and `Radios`' do, the form focuses the tab stop inside it.
- **A control with no `message` of its own,** such as [`Checkbox`](../form/checkbox.md), needs the
  error rendered beside it and tied to it with `aria-describedby`, as the
  [checkbox example](#checkboxes-and-switches) does.

---

## Related Components

- [`Form`](./form.md): The form a field binds to.
- [`useForm`](./useform.md): Holds the values and validates them.
- [`useFormField`](./useformfield.md): The hook this component calls, for a bound control of your own.
- [`Input`](../form/input.md): A text input, whose `onChange` passes an event.
- [`Numberinput`](../form/numberinput.md): A number input, whose `onChange` passes the value.
- [`Field`](../form/field.md): Bulma's label, control and help text.

---

## Additional Resources

- [Storybook: FormField Stories](https://bestax.io/storybook/?path=/story/forms-formfield--default)
- [React Hook Form: `Controller`](https://react-hook-form.com/docs/usecontroller/controller)
- [React Hook Form: `useController`](https://react-hook-form.com/docs/usecontroller)
- [WAI-ARIA: `aria-invalid`](https://www.w3.org/TR/wai-aria-1.2/#aria-invalid)

---

## Props

<!-- bestax:generated props -->

| Prop               | Type                                                                                             | Default | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| ------------------ | ------------------------------------------------------------------------------------------------ | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `name`             | `FieldPath<TFieldValues>`                                                                        | —       | **Required.** The field's name in the form's values, dotted for a nested one (`address.city`). It's checked against the form's fields when `control` is passed, or the type arguments are. With neither, any string is taken and `field.value` is `any`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `control`          | `Control<TFieldValues, any, TTransformedValues>`                                                 | —       | The form's `control`, as `useForm` returns it. Inside a `Form` it's optional, and passing it is what types `name` and `field.value`. Outside a `Form` it's required.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `rules`            | `UseFormFieldOptions<TFieldValues, TName, TTransformedValues>['rules']`                          | —       | React Hook Form's validation rules for this field (`required`, `min`, `pattern`, `validate` and the rest), for a form with no `schema`. A form with a `schema` validates with that and skips those checks. It still reads `deps`, the names of the fields to check again when this one changes, for an error that depends on both, and still calls `onChange` and `onBlur`.                                                                                                                                                                                                                                                                                                                                                          |
| `defaultValue`     | `FieldPathValue<TFieldValues, TName>`                                                            | —       | The field's default value, when the form's `defaultValues` gives it none. Prefer `defaultValues` on `useForm`, which `reset` goes back to.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `shouldUnregister` | `boolean`                                                                                        | `false` | Drops the field's value from the form when the control unmounts.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `disabled`         | `boolean`                                                                                        | `false` | Disables the control, through `field.disabled`. As in React Hook Form, a disabled field's value is `undefined` in the submitted values and its `rules` aren't checked. A field in a disabled `Fieldset` is disabled whatever this says, as in the browser. A `schema` still checks the whole form, with the value a disabled field holds, so let the schema accept a field the form can disable.                                                                                                                                                                                                                                                                                                                                     |
| `render`           | `( props: UseFormFieldReturn<TFieldValues, TName, FormFieldCallerProps> ) => React.ReactElement` | —       | **Required.** Renders the control. `field` is ready to spread on a bestax form control: `name`, `value`, `onChange`, `onBlur`, `ref` and `disabled`, plus `color="danger"`, `aria-invalid` and the error's `message` while the field has an error. Spread it after the control's own props, so the error takes the place of a help `message` of yours and the help comes back once the error is gone. `fieldState` and `formState` are React Hook Form's. A control with no `color` prop of its own, `Checkboxes` or `Radios` for example, reads `color` as the text color helper, so the error turns its options' text red. Take `color` out of `field` before the spread to keep the text as it is. The message is red either way. |

**Types:**

- `FormFieldCallerProps`: The props of a control that `useFormField` merges with the field's: the caller's own handlers and ref, and anything else the control takes. Its fields:
  - `onChange`: `(...event: any[]) => void` — Runs before the form's own, with the same arguments.
  - `onBlur`: `(...event: any[]) => void` — Runs before the form's own, with the same arguments.
  - `ref`: `React.Ref<any>` — Gets the control's element, as the form does.
- `UseFormFieldReturn`: What `useFormField` returns, and what `FormField` hands its `render`. Its fields:
  - `field`: `Omit<TProps, keyof FormFieldControlProps> & FormFieldControlProps<TFieldValues, TName>` — **Required.** Props to spread on a bestax form control: the binding, the error while there is one, and the control's own props when they were passed in.
  - `fieldState`: `ControllerFieldState` — **Required.** React Hook Form's state of the field: `invalid`, `isTouched`, `isDirty`, `isValidating` and `error`.
  - `formState`: `UseFormStateReturn<TFieldValues>` — **Required.** React Hook Form's state of the whole form.

<!-- /bestax:generated props -->
