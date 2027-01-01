---
title: useForm
sidebar_label: useForm
sidebar_position: 4
description: useForm is React Hook Form's useForm with a schema option, which validates the form with zod or any Standard Schema validator, and form.field, which binds bestax controls to its fields.
keywords:
  - useForm
  - React Hook Form
  - zod
  - valibot
  - Standard Schema
  - schema validation
---

# useForm

## Overview

`useForm` is React Hook Form's `useForm` with one more option, `schema`, which validates the form with a zod schema or any other Standard Schema validator and types the form's values from it.

It comes from `@allxsmith/bestax-forms`. It returns React Hook Form's own object with one method
added, [`field`](#bind-a-control), which ties a bestax control to one of the form's fields. The
rest is as React Hook Form made it: `control`, `formState`, `setValue`, `setError`, `reset`, `watch` and the rest. So
everything written about [React Hook Form](https://react-hook-form.com/docs/useform) applies, and
its other hooks (`useWatch`, `useFieldArray`, `useFormContext`) work with the form as they do
there. Without `schema` it's React Hook Form's hook as it is.

---

## Import

```tsx
import { useForm } from '@allxsmith/bestax-forms';
```

[`Form`](./form.md#import) has the install command.

---

## Usage

### With a zod Schema

Pass the schema and the default values. The fields are typed from the schema, the form validates
with it, and `onSubmit` gets what the schema gives back.

```tsx live
import { z } from 'zod';

function Profile() {
  const schema = z.object({
    name: z.string().min(1, 'Enter your name'),
    website: z.url('Enter a full address, with https://').or(z.literal('')),
  });
  const form = useForm({ schema, defaultValues: { name: '', website: '' } });
  const [saved, setSaved] = useState('');

  return (
    <Form
      form={form}
      aria-label="Profile"
      onSubmit={values => setSaved(JSON.stringify(values))}
    >
      <Input label="Name" bind={form.field('name')} />
      <Input label="Website" message="Optional" bind={form.field('website')} />
      <FormSubmit>Save</FormSubmit>
      <Paragraph mt="3" role="status">
        {saved}
      </Paragraph>
    </Form>
  );
}
```

### Bind a Control

`form.field(name)` goes in the `bind` prop of any bestax form control. That's the whole binding:
the control shows the field's value, reports each change and blur, turns red with the field's error
in place of its help text, and takes focus when a submit finds it invalid first. Everything else
about the control stays yours.

```tsx live
import { z } from 'zod';

function Trip() {
  const schema = z.object({
    traveler: z.string().min(1, 'Enter a name'),
    leaving: z.date('Pick a day'),
    bags: z.number('Say how many bags').max(3, 'Three bags at most'),
    window: z.boolean(),
  });
  const form = useForm({
    schema,
    defaultValues: {
      traveler: '',
      leaving: undefined,
      bags: 1,
      window: false,
    },
  });
  const [booked, setBooked] = useState('');

  return (
    <Form
      form={form}
      aria-label="Trip"
      onSubmit={values => setBooked(values.traveler)}
    >
      <Input
        label="Traveler"
        autoComplete="name"
        bind={form.field('traveler')}
      />
      <DateInput label="Leaving" bind={form.field('leaving')} />
      <Numberinput
        label="Bags"
        min={0}
        message="Each up to 20 kg"
        bind={form.field('bags')}
      />
      <Field>
        <Checkbox bind={form.field('window')}>Window seat</Checkbox>
      </Field>
      <FormSubmit>Book</FormSubmit>
      <Paragraph mt="3" role="status">
        {booked && `Booked for ${booked}.`}
      </Paragraph>
    </Form>
  );
}
```

- **TypeScript checks both ends.** A name the form doesn't have fails the build, and so does a
  control that can't hold the field: `bags` is a number, so it doesn't fit an `Input`.
- **Only the control renders as you type.** The field is read inside the control, so a keystroke
  doesn't render the component that called `useForm`.
- **It isn't a hook.** Call it in a loop or a condition, with a nested field's dotted name
  (``form.field(`rows.${index}.city`)``).
- **The second argument** takes React Hook Form's options for the field:
  `form.field('code', { rules: { required: 'Enter the code' } })`. `rules` are for a form with no
  `schema`, save `rules.deps`, which a form with one reads too.
- **The field takes the place of** the control's `name`, `value` and `defaultValue`. A default goes
  in `defaultValues`. Your `onChange`, `onBlur` and `ref` still work, and run before the form's.

A component that isn't handed the form binds with [`bindField`](./bindfield.md). A control that
isn't bestax's binds with [`FormField`](./formfield.md).

### Input and Output Types

A schema can change a value on the way through: a coercion, a transform, a default. The fields
hold the schema's **input** type and `onSubmit` gets its **output** type, and TypeScript knows
both. Here the field holds what was typed, a string, and `onSubmit` gets a number.

```tsx live
import { z } from 'zod';

function Age() {
  const schema = z.object({
    age: z.coerce
      .number('Enter a number')
      .int('Enter a whole number')
      .min(18, 'You have to be 18 or older'),
  });
  const form = useForm({ schema, defaultValues: { age: '' } });
  const [result, setResult] = useState('');

  return (
    <Form
      form={form}
      aria-label="Age"
      onSubmit={values => setResult(`${values.age} is a ${typeof values.age}`)}
    >
      <Input label="Age" inputMode="numeric" bind={form.field('age')} />
      <FormSubmit>Check</FormSubmit>
      <Paragraph mt="3" role="status">
        {result}
      </Paragraph>
    </Form>
  );
}
```

### Rules Across Fields

A rule that reads more than one field goes on the schema, with a `path` that says which field
shows the error. With no path the issue lands on `formState.errors.root`.

```tsx live
import { z } from 'zod';

function Password() {
  const schema = z
    .object({
      password: z.string().min(8, 'Use at least 8 characters'),
      confirm: z.string(),
    })
    .refine(values => values.password === values.confirm, {
      message: "The passwords don't match",
      path: ['confirm'],
    });
  const form = useForm({
    schema,
    defaultValues: { password: '', confirm: '' },
  });
  const [done, setDone] = useState(false);

  return (
    <Form form={form} aria-label="Password" onSubmit={() => setDone(true)}>
      <Input
        label="New password"
        type="password"
        bind={form.field('password')}
      />
      <Input
        label="Type it again"
        type="password"
        bind={form.field('confirm')}
      />
      <FormSubmit>Change password</FormSubmit>
      <Paragraph mt="3" role="status">
        {done && 'Password changed.'}
      </Paragraph>
    </Form>
  );
}
```

### When It Validates

React Hook Form's `mode` says when a field is first checked, and `reValidateMode` when it's
checked again after a submit. The defaults are the quiet ones: nothing until the first submit,
then each field as it changes. `mode: 'onTouched'` checks a field when the user leaves it.

```tsx
const form = useForm({ schema, defaultValues, mode: 'onTouched' });
```

### Disabled Fields

React Hook Form leaves a disabled field out of the submitted values and skips its `rules`. A
schema isn't a rule of one field: it checks the whole form each time, with the value the disabled
field holds, which for an untouched text field is `''`. So a schema that requires a field the form
can disable blocks the submit on something nobody can fix. Let the schema accept that field as it
stands, or say when it's required with a rule across fields.

```tsx
const schema = z
  .object({
    isCompany: z.boolean(),
    // Disabled unless it's a company, so the field alone asks for nothing.
    vat: z.string(),
  })
  .refine(values => !values.isCompany || values.vat.length > 0, {
    path: ['vat'],
    message: 'Enter the VAT number',
  });
```

A field in a disabled [`Fieldset`](../form/fieldset.md) is disabled too, whatever its own
`disabled` says, as in the browser.

### Another Validator

`schema` takes anything that implements [Standard Schema](https://standardschema.dev), which zod,
valibot, ArkType and others do, so no adapter is needed.

```tsx
import * as v from 'valibot';

const schema = v.object({
  email: v.pipe(v.string(), v.email('Enter an email address')),
});

const form = useForm({ schema, defaultValues: { email: '' } });
```

### Without a Schema

Leave `schema` out and it's React Hook Form's hook: pass a `resolver` of your own, or put
`rules` on each field, as `form.field(name, { rules })`. `schema` and `resolver` together
are a type error. If both arrive anyway, the schema is used and development builds warn.

```tsx
const form = useForm<{ code: string }>({ defaultValues: { code: '' } });
```

---

## API

```ts
// With a schema: the value types come from it.
function useForm<TSchema extends FormSchema, TContext = unknown>(
  options: UseFormSchemaOptions<TSchema, TContext>
): BestaxForm<FormSchemaInput<TSchema>, TContext, FormSchemaOutput<TSchema>>;

// Without one: React Hook Form's own signature.
function useForm<
  TFieldValues,
  TContext = unknown,
  TTransformedValues = TFieldValues,
>(
  options?: UseFormOptions<TFieldValues, TContext, TTransformedValues>
): BestaxForm<TFieldValues, TContext, TTransformedValues>;
```

### Options

Every [option of React Hook Form's `useForm`](https://react-hook-form.com/docs/useform)
(`defaultValues`, `values`, `mode`, `reValidateMode`, `criteriaMode`, `shouldFocusError`,
`shouldUnregister`, `disabled` and the rest), plus:

| Option     | Type                                          | Default | Description                                                                                                                                                                                                 |
| ---------- | --------------------------------------------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `schema`   | `FormSchema` (a Standard Schema v1 validator) | —       | Validates the form's values and types them: the fields hold its input type and `onSubmit` gets its output type. Each issue becomes the error of the field its path names. Keep it the same between renders. |
| `resolver` | `Resolver`                                    | —       | React Hook Form's, for a form with no `schema`. Not taken together with `schema`.                                                                                                                           |

With `criteriaMode: 'all'`, a field's error lists every issue the schema reported for it in
`error.types`, and `error.message` is the first.

Define the schema outside the component, or memoize it: the resolver is rebuilt when the schema
object changes.

### Returns

React Hook Form's [`UseFormReturn`](https://react-hook-form.com/docs/useform#return), the same
object each render, with one method added. Pass it to [`Form`](./form.md) as `form`.

| Method  | Type                                                       | Description                                                                                                                                                                    |
| ------- | ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `field` | `(name, options?) => FieldBinding<the field's value type>` | Makes the `bind` of a bestax control from a field's name. `options` are React Hook Form's `useController` options: `rules`, `defaultValue`, `shouldUnregister` and `disabled`. |

### Types

| Type                            | What it is                                                               |
| ------------------------------- | ------------------------------------------------------------------------ |
| `BestaxForm<TFieldValues>`      | What the hook returns, to type a prop that takes a form.                 |
| `FormSchema<TInput, TOutput>`   | A validator `schema` takes: a Standard Schema v1 validator of an object. |
| `FormSchemaInput<TSchema>`      | The values the fields hold: the schema's input type.                     |
| `FormSchemaOutput<TSchema>`     | The values `onSubmit` gets: the schema's output type.                    |
| `UseFormSchemaOptions<TSchema>` | The options with a `schema`.                                             |
| `UseFormOptions<TFieldValues>`  | The options without one, which are React Hook Form's `UseFormProps`.     |

---

## Accessibility

- The hook renders nothing. What it decides is **when** errors appear, through `mode` and
  `reValidateMode`. The defaults wait for a submit, which then moves focus to the first invalid
  field, where a screen reader reads its error. An error that appears while the user is typing
  isn't announced on its own, so prefer the defaults or `onTouched` over `onChange`.
- `shouldFocusError` is on by default. Leave it on unless you move focus somewhere better
  yourself, such as to an error summary.
- Write messages that say what to do ("Enter an email address"), not only what went wrong
  ("Invalid"). The message is what a screen reader reads as the field's description.

---

## Related Components

- [`Form`](./form.md): Renders the `<form>` and provides the form to what's inside.
- [`bindField`](./bindfield.md): Binds a control in a component that doesn't hold the form.
- [`FormField`](./formfield.md): Binds one field to a control of your own.
- [`FormSubmit`](./formsubmit.md): The submit button.
- [`useFormField`](./useformfield.md): The hook behind `FormField`.

---

## Additional Resources

- [React Hook Form: `useForm`](https://react-hook-form.com/docs/useform)
- [Standard Schema](https://standardschema.dev)
- [zod](https://zod.dev)
- [valibot](https://valibot.dev)
