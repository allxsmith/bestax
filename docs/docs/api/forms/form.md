---
title: Form
sidebar_label: Form
sidebar_position: 1
description: 'The `Form` component renders a `<form>` wired to a form from `useForm`: it validates on submit, calls `onSubmit` with the valid values, and provides the form to every field inside.'
keywords:
  - form
  - validation
  - React Hook Form
  - zod
  - Standard Schema
---

# Form

## Overview

<!-- bestax:generated overview -->

The `Form` component renders a `<form>` wired to a form from `useForm`: it validates on submit, calls `onSubmit` with the valid values, and provides the form to every field inside.

<!-- /bestax:generated overview -->

It comes from `@allxsmith/bestax-forms`, a package of its own that binds
[React Hook Form](https://react-hook-form.com) to the bestax form controls. A form is four pieces:
[`useForm`](./useform.md) holds the values and validates them, with a [zod](https://zod.dev) schema
or any other [Standard Schema](https://standardschema.dev) validator, `Form` renders the `<form>`,
a [`FormField`](./formfield.md) binds each control, and a [`FormSubmit`](./formsubmit.md) submits
it. `@allxsmith/bestax-bulma` itself still ships no form library, so a form you hold in
`useState`, or bind with another library, works as it always has.

---

## Import

<!-- bestax:generated import -->

```tsx
import { Form } from '@allxsmith/bestax-forms';
```

<!-- /bestax:generated import -->

Install the package with React Hook Form, which it takes as a peer, and the validator you use.
The examples here use zod.

<PackageManagerTabs>

```bash
pnpm add @allxsmith/bestax-forms react-hook-form zod
```

</PackageManagerTabs>

It also takes React, React DOM and `@allxsmith/bestax-bulma` as peers, the copies your app already
has. Its components are client components: in a Next.js App Router app, a file that calls
`useForm` or passes `render` starts with `'use client'`.

---

## Usage

### Basic Usage

Give `useForm` a schema and the default values, hand the form to `Form`, and bind each control
with a `FormField`. `onSubmit` runs only once the values pass the schema. Submit this one empty
and each field shows its error, with focus on the first.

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
      onSubmit={values => setSaved(`Signed up ${values.email}`)}
    >
      <FormField
        name="name"
        render={({ field }) => <Input label="Name" {...field} />}
      />
      <FormField
        name="email"
        render={({ field }) => <Input label="Email" type="email" {...field} />}
      />
      <FormSubmit color="primary">Sign up</FormSubmit>
      {saved && (
        <Notification color="success" mt="4" role="status">
          {saved}
        </Notification>
      )}
    </Form>
  );
}
```

### Waiting on the Server

Return a promise from `onSubmit` and the form is submitting until it settles: `FormSubmit` shows
as loading and drops a second click. For an error the server sends back, call `form.setError`. A
field's name puts it on that field, and `root.server` holds one that belongs to the whole form,
which you render yourself.

```tsx live
import { z } from 'zod';

function SignIn() {
  const schema = z.object({
    email: z.email('Enter an email address'),
    password: z.string().min(1, 'Enter your password'),
  });
  const form = useForm({
    schema,
    defaultValues: { email: 'ada@example.com', password: 'wrong' },
  });
  const serverError = form.formState.errors.root?.server;

  return (
    <Form
      form={form}
      aria-label="Sign in"
      onSubmit={async () => {
        // Stands in for a request the server turns down.
        await new Promise(resolve => setTimeout(resolve, 800));
        form.setError('root.server', {
          message: "That email and password don't match",
        });
      }}
    >
      {serverError && (
        <Notification color="danger" role="alert">
          {serverError.message}
        </Notification>
      )}
      <FormField
        name="email"
        render={({ field }) => <Input label="Email" type="email" {...field} />}
      />
      <FormField
        name="password"
        render={({ field }) => (
          <Input label="Password" type="password" {...field} />
        )}
      />
      <FormSubmit color="primary">Sign in</FormSubmit>
    </Form>
  );
}
```

An error `onSubmit` throws, or a promise it returns that rejects, isn't caught for you. It
surfaces as an unhandled rejection, the way it does with React Hook Form's own `handleSubmit`, so
your error reporting sees it, and `formState.isSubmitSuccessful` stays false. Catch what you
expect inside `onSubmit` and show it with `form.setError`, as above.

### Handling an Invalid Submit

`onInvalid` gets the errors when a submit finds the values invalid, for a summary or a log line.
The fields already show their own errors, so most forms don't need it.

```tsx live
import { z } from 'zod';

function Invite() {
  const schema = z.object({
    email: z.email('Enter an email address'),
    seats: z.number().min(1, 'Invite at least one person'),
  });
  const form = useForm({ schema, defaultValues: { email: '', seats: 0 } });
  const [summary, setSummary] = useState('');

  return (
    <Form
      form={form}
      aria-label="Invite"
      onSubmit={() => setSummary('Sent')}
      onInvalid={errors =>
        setSummary(`${Object.keys(errors).length} fields need fixing`)
      }
    >
      <FormField
        name="email"
        render={({ field }) => <Input label="Email" type="email" {...field} />}
      />
      <FormField
        name="seats"
        render={({ field }) => <Numberinput label="Seats" {...field} />}
      />
      <FormSubmit>Send invite</FormSubmit>
      <Paragraph mt="3" role="status">
        {summary}
      </Paragraph>
    </Form>
  );
}
```

### The Form Element's Props

Every other prop goes to the `<form>`, and the ref does too: an `id` for a submit button outside
the form, an `aria-label`, `autoComplete`, a `className`. The Bulma helper props work as they do
on any bestax component.

```tsx live
function Search() {
  const form = useForm({ defaultValues: { query: '' } });
  const [query, setQuery] = useState('');

  return (
    <Form
      form={form}
      role="search"
      aria-label="Search the docs"
      autoComplete="off"
      p="4"
      onSubmit={values => setQuery(values.query)}
    >
      <FormField
        name="query"
        render={({ field }) => (
          <Input label="Search" type="search" {...field} />
        )}
      />
      <FormSubmit>Search</FormSubmit>
      <Paragraph mt="3" role="status">
        {query && `Searching for ${query}`}
      </Paragraph>
    </Form>
  );
}
```

### Reading the Form Inside

`Form` wraps its children in React Hook Form's `FormProvider`, so anything inside reads the form
with React Hook Form's own hooks, `useFormContext`, `useWatch` and `useFormState`, imported from
`react-hook-form`. A `FormField` and a `FormSubmit` find it the same way.

```tsx
import { useWatch } from 'react-hook-form';

function Greeting() {
  const name = useWatch({ name: 'name' });
  return <Paragraph>Hello, {name || 'stranger'}.</Paragraph>;
}
```

### Resetting

A `<button type="reset">` puts the form back to its default values, the ones `useForm` was given
or the last ones `form.reset(values)` set. The `Form` runs the browser's reset and then the form's
own, so what a field shows and what the form holds agree. With the browser's reset alone, a
checkbox, a radio or a select would go back to what it first showed while the form kept its value.

```tsx
<Form form={form} onSubmit={save}>
  {/* The fields. */}
  <Buttons>
    <FormSubmit color="primary">Save</FormSubmit>
    <Button type="reset">Start over</Button>
  </Buttons>
</Form>
```

`onReset` runs first. Call `event.preventDefault()` in it to keep the form as it is, after a
confirm the user turned down for example. That cancels a reset button's reset only.

To set other values on a reset, prevent the event and call `form.reset(values)`. Don't set them
another way in `onReset`, with `form.setValues()` for example, without preventing the event: the
`Form` takes that for React Hook Form's own reset and leaves the fields to the browser's.

```tsx
<Form
  form={form}
  onSubmit={save}
  onReset={event => {
    event.preventDefault();
    form.reset(lastSaved);
  }}
>
  {/* The fields and a reset button. */}
</Form>
```

`form.reset()` from code is React Hook Form's own, with the options you give it, such as
`keepErrors`. It resets the values whatever `onReset` does, and most of the time without calling
it: React Hook Form resets the `<form>` itself only for `form.reset()` with no values in a form
that has an input from `form.register`. In a form of `FormField`s and bound controls alone,
`onReset` hears of a reset button and nothing else. `form.reset(values)` sets new values and new
defaults, and a reset button goes back to those from then on.

### A Form Inside a Form's Modal

HTML has no nested forms, but a `Modal` or a `Dialog` written inside a `Form` renders elsewhere in
the page through a portal, so a form in it is legal, and React still sends its events up to the
components around it in your JSX. The `Form` answers only its own `<form>`'s submit and reset, so
a form in a `Modal` inside a `Form` is its own form: submitting or resetting it leaves the outer
one alone, and the outer `onSubmit` and `onReset` don't hear of it.

```tsx
<Form form={pageForm} onSubmit={savePage}>
  {/* The page's fields. */}
  <Modal isActive={adding} onClose={close} modalCardTitle="Add a tag">
    <Form form={tagForm} onSubmit={addTag}>
      {/* The tag's fields, bound to tagForm. */}
    </Form>
  </Modal>
</Form>
```

A field in that modal reads the nearest `Form`, which is the inner one. Other events, a `change`
or a `keydown`, still reach handlers of your own on the outer form.

### When You Don't Need It

A search box, a single toggle, or a form whose only rule is "not empty" is fine in plain React
state, and bestax-bulma's controls work there as they always have. Reach for this package when a
form has several fields, rules that depend on each other, errors that come back from the server,
or values you want typed from one schema.

---

## Accessibility

- **It's a native `<form>`,** so Enter in a field submits it and a submit button works with no
  script of yours. Give it an `aria-label` or `aria-labelledby` when a page has more than one
  form, which also makes it a `form` landmark.
- **`noValidate` is on by default,** so the browser's own validation bubbles stay out of the way
  and the form's errors are the ones that show. Native attributes such as `required` still tell
  assistive technology about a field.
- **After a failed submit, focus moves to the first field with an error.** That's React Hook
  Form's `shouldFocusError`, on by default. "First" is the order the fields mounted in, which is
  their order on the page unless you add fields later.
- **Each field's error is that control's description,** tied with `aria-describedby`, and the
  control gets `aria-invalid`. A screen reader reads the label, that it's invalid, and the error
  when focus lands there. [`FormField`](./formfield.md#accessibility) has the details.
- **A form-level error is yours to render.** Put it in an element with `role="alert"`, as the
  example above does, so it's announced when it appears.
- **While the form submits,** [`FormSubmit`](./formsubmit.md#accessibility) is marked busy and
  keeps focus.

---

## Related Components

- [`useForm`](./useform.md): Holds the form's values and validates them with a schema.
- [`FormField`](./formfield.md): Binds one field to a form control.
- [`FormSubmit`](./formsubmit.md): The submit button, loading while the form submits.
- [`useFormField`](./useformfield.md): The hook behind `FormField`, for a bound control of your own.
- [`Field`](../form/field.md): Bulma's label, control and help text, which the form controls render.
- [Helper Props](../helpers/usebulmaclasses.md): Bulma helper props for spacing, color, etc.

---

## Additional Resources

- [Storybook: Form Stories](https://bestax.io/storybook/?path=/story/forms-form--default)
- [React Hook Form: `useForm`](https://react-hook-form.com/docs/useform)
- [React Hook Form: `handleSubmit`](https://react-hook-form.com/docs/useform/handlesubmit)
- [Standard Schema](https://standardschema.dev)
- [zod](https://zod.dev)

---

## Props

<!-- bestax:generated props -->

| Prop         | Type                                                                    | Default | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ------------ | ----------------------------------------------------------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `form`       | `UseFormReturn<TFieldValues, TContext, TTransformedValues>`             | —       | **Required.** The form, as `useForm` returns it. Everything inside reads it from context, so a `FormField`, a `FormSubmit` or React Hook Form's own `useFormContext` needs no `control`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `onSubmit`   | `SubmitHandler<TTransformedValues>`                                     | —       | **Required.** Called with the form's values once they're valid, and with the submit event. With a `schema` the values are what the schema gives back, so a transform or a coercion has already run. While a promise it returns is pending, `formState.isSubmitting` is true. An error it throws, or a promise it returns that rejects, isn't caught: it surfaces as an unhandled rejection, as it does with React Hook Form's `handleSubmit`, and `formState.isSubmitSuccessful` stays false. Catch what you expect inside it, and show it with `form.setError`. Only this `<form>`'s own submit counts. A form in a `Modal` written inside this one is a form of its own: React sends its submit up through the portal, and the `Form` leaves it alone.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `onInvalid`  | `SubmitErrorHandler<TFieldValues>`                                      | —       | Called with the form's errors when a submit finds the values invalid, and with the submit event. React Hook Form moves focus to the first field with an error once this has run, and waits for a promise it returns, so don't move focus yourself in it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `noValidate` | `boolean`                                                               | `true`  | Turns the browser's own validation bubbles off, so the form's validation is the one that speaks. Pass `false` to have both.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `onReset`    | `React.FormEventHandler<HTMLFormElement>`                               | —       | Called first when the `<form>` is reset: by a `<button type="reset">`, and by `form.reset()` with no values in a form that has an input from `form.register`, the one case where React Hook Form resets the `<form>` itself. In a form of bound controls and `FormField`s alone, a `form.reset()` from code doesn't call it. After a reset button, unless this calls `preventDefault()`, the `Form` runs the browser's reset and then puts every field back to the form's default values through React Hook Form. The browser's reset alone would put a checkbox, a radio or a select back to what it first showed while the form kept its value, so a box could look empty and still submit `true`. To set other values on a reset, call `preventDefault()` in it and then `form.reset(values)`. They become the defaults. Without the `preventDefault()`, `form.reset(values)` still works and the fields show its values once the browser's reset has run, but setting them another way doesn't: the `Form` takes a `form.setValues()` made here for React Hook Form's own reset, and leaves the fields to the browser's. It hears this `<form>`'s own reset only, not the reset of a form in a `Modal` written inside this one. `preventDefault()` cancels a reset button's reset only. A `form.reset()` from code resets the values whatever this does, and whether or not it's called. |
| `textColor`  | [Bulma color](../helpers/valid-values.md) \| `'inherit'` \| `'current'` | —       | Text color helper.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `bgColor`    | [Bulma color](../helpers/valid-values.md) \| `'inherit'` \| `'current'` | —       | Background color helper.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `className`  | `string`                                                                | —       | Additional CSS classes.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `children`   | `React.ReactNode`                                                       | —       | Content rendered inside the component.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `ref`        | `React.Ref`                                                             | —       | Forwarded to the underlying element.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `...`        | All standard HTML attributes and Bulma helper props                     | —       | See [Helper Props](../helpers/usebulmaclasses.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |

<!-- /bestax:generated props -->
