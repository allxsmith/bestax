# @allxsmith/bestax-forms

[![npm version](https://img.shields.io/npm/v/@allxsmith/bestax-forms.svg)](https://www.npmjs.com/package/@allxsmith/bestax-forms)
[![npm downloads](https://img.shields.io/npm/dm/@allxsmith/bestax-forms.svg)](https://www.npmjs.com/package/@allxsmith/bestax-forms)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/allxsmith/bestax/badge)](https://scorecard.dev/viewer/?uri=github.com/allxsmith/bestax)
[![OpenSSF Best Practices](https://www.bestpractices.dev/projects/14361/badge)](https://www.bestpractices.dev/projects/14361)
[![Security policy](https://img.shields.io/badge/security-policy-blue.svg)](https://github.com/allxsmith/bestax/blob/main/SECURITY.md)

Forms for [bestax-bulma](https://bestax.io): [React Hook Form](https://react-hook-form.com) bound
to the form controls, validated with [zod](https://zod.dev) or any other
[Standard Schema](https://standardschema.dev) validator, with each field's error shown on its
control.

```bash
npm install @allxsmith/bestax-forms react-hook-form zod
```

```tsx
import { z } from 'zod';
import { Input } from '@allxsmith/bestax-bulma';
import { Form, FormField, FormSubmit, useForm } from '@allxsmith/bestax-forms';

const schema = z.object({
  name: z.string().min(1, 'Enter your name'),
  email: z.email('Enter an email address'),
});

function Signup() {
  const form = useForm({ schema, defaultValues: { name: '', email: '' } });

  return (
    <Form form={form} onSubmit={values => save(values)}>
      <FormField
        name="name"
        control={form.control}
        render={({ field }) => <Input label="Name" {...field} />}
      />
      <FormField
        name="email"
        control={form.control}
        render={({ field }) => <Input label="Email" type="email" {...field} />}
      />
      <FormSubmit color="primary">Sign up</FormSubmit>
    </Form>
  );
}
```

- **[`useForm`](https://bestax.io/docs/api/forms/useform)** is React Hook Form's `useForm` with one
  more option, `schema`, which validates the form and types its values. It returns what React Hook
  Form returns, unchanged.
- **[`Form`](https://bestax.io/docs/api/forms/form)** renders the `<form>`, provides the form to
  everything inside, and calls `onSubmit` with the valid values.
- **[`FormField`](https://bestax.io/docs/api/forms/formfield)** binds one field to any control. Its
  `render` gets props to spread on a bestax control, with the field's error among them as
  `color="danger"`, `aria-invalid` and `message`.
- **[`FormSubmit`](https://bestax.io/docs/api/forms/formsubmit)** is a submit `Button` that loads
  while the form submits.
- **[`useFormField`](https://bestax.io/docs/api/forms/useformfield)** is the hook `FormField` is
  written with, for a bound control of your own.

## Design

- **React Hook Form, all of it.** The package wraps React Hook Form and hides none of it, so its
  docs, its other hooks and what you already know about it apply. It's a peer, the copy your app
  has.
- **Your validator.** `schema` takes anything that implements Standard Schema, which zod, valibot
  and ArkType do. None of them is a dependency.
- **bestax-bulma stays free of a form library.** The binding is this package. A form held in
  `useState`, or bound with another library, works with the controls as it always has.
- **Errors where a screen reader finds them.** A field's error is its control's description, the
  control is marked invalid, and a failed submit moves focus to the first field with an error.
- **Client components.** Each module is marked `'use client'`, so it imports into a Next.js App
  Router app as it is.

## Documentation

- [Form](https://bestax.io/docs/api/forms/form), with the install steps
- [FormField](https://bestax.io/docs/api/forms/formfield)
- [FormSubmit](https://bestax.io/docs/api/forms/formsubmit)
- [useForm](https://bestax.io/docs/api/forms/useform)
- [useFormField](https://bestax.io/docs/api/forms/useformfield)
- [The plan](https://github.com/allxsmith/bestax/issues/2911): a bound component for each form
  control, a guide and recipes are on the way.

## License

MIT
