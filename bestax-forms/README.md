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
import { Input } from '@allxsmith/bestax-bulma';
import { z } from 'zod';
import { Form, FormSubmit, useForm } from '@allxsmith/bestax-forms';

const schema = z.object({
  name: z.string().min(1, 'Enter your name'),
  email: z.email('Enter an email address'),
});

function Signup() {
  const form = useForm({ schema, defaultValues: { name: '', email: '' } });

  return (
    <Form form={form} onSubmit={values => save(values)}>
      <Input bind={form.field('name')} label="Name" autoComplete="name" />
      <Input
        bind={form.field('email')}
        label="Email"
        type="email"
        autoComplete="email"
      />
      <FormSubmit color="primary">Sign up</FormSubmit>
    </Form>
  );
}
```

- **[`useForm`](https://bestax.io/docs/api/forms/useform)** is React Hook Form's `useForm` with a
  `schema` option, which validates the form and types its values, and a `field` method, which binds
  a control. The rest of what it returns is React Hook Form's own.
- **[`form.field(name)`](https://bestax.io/docs/api/forms/useform#bind-a-control)** goes in the
  `bind` prop of any bestax-bulma form control, from `Input` to `Dropzone`. The control then holds
  the field's value and shows its error. There's no second set of controls to import. Inside a
  component with no `form` in reach, [`bindField(name)`](https://bestax.io/docs/api/forms/bindfield)
  does the same.
- **[`Form`](https://bestax.io/docs/api/forms/form)** renders the `<form>`, provides the form to
  everything inside, and calls `onSubmit` with the valid values.
- **[`FormSubmit`](https://bestax.io/docs/api/forms/formsubmit)** is a submit `Button` that loads
  while the form submits.
- **[`FormField`](https://bestax.io/docs/api/forms/formfield)** binds a control that has no `bind`
  prop, such as one of your own or another library's. Its `render` gets the value, the handlers and
  the field's error.
- **[`useFormField`](https://bestax.io/docs/api/forms/useformfield)** is the hook `FormField` is
  written with.

## Design

- **React Hook Form, all of it.** The package wraps React Hook Form and hides none of it, so its
  docs, its other hooks and what you already know about it apply. It's a peer, the copy your app
  has.
- **Your validator.** `schema` takes anything that implements Standard Schema, which zod, valibot
  and ArkType do. None of them is a dependency.
- **bestax-bulma stays free of a form library.** Its `bind` prop takes a small object that any
  form library could make, and this package makes it from React Hook Form. A form held in
  `useState`, or bound with another library, works with the controls as it always has.
- **A keystroke renders one control.** Each bound control listens to its own field, so typing in
  one doesn't render the component that holds the form.
- **Errors where a screen reader finds them.** A field's error is its control's description, the
  control is marked invalid, and a failed submit moves focus to the first field with an error.
- **Client components.** Each module is marked `'use client'`, so it imports into a Next.js App
  Router app as it is.

## Documentation

- [Forms guide](https://bestax.io/docs/guides/library/forms)
- [Form recipes](https://bestax.io/docs/guides/library/forms/recipes), whole forms to copy: login and signup, server errors, rows, steps, uploads
- [API reference](https://bestax.io/docs/category/forms)
- [Storybook](https://bestax.io/storybook/?path=/docs/forms-form--docs)
- [Forms tracker](https://github.com/allxsmith/bestax/issues/2911), for what's planned

## License

MIT
