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
import { Form, FormInput, FormSubmit, useForm } from '@allxsmith/bestax-forms';

const schema = z.object({
  name: z.string().min(1, 'Enter your name'),
  email: z.email('Enter an email address'),
});

function Signup() {
  const form = useForm({ schema, defaultValues: { name: '', email: '' } });

  return (
    <Form form={form} onSubmit={values => save(values)}>
      <FormInput name="name" label="Name" autoComplete="name" />
      <FormInput name="email" label="Email" type="email" autoComplete="email" />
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
- **A bound control** is a bestax-bulma form control with `Form` in front of its name:
  [`FormInput`](https://bestax.io/docs/api/forms/forminput) is `Input`. It takes the control's own
  props and the `name` of its field, and shows the field's error. They're
  [listed below](#bound-controls).
- **[`FormSubmit`](https://bestax.io/docs/api/forms/formsubmit)** is a submit `Button` that loads
  while the form submits.
- **[`FormField`](https://bestax.io/docs/api/forms/formfield)** binds one field to a
  control that has no bound component, such as one of your own. Its `render` gets props to spread
  on a bestax control, with the field's error among them as `color="danger"`, `aria-invalid` and
  `message`.
- **[`useFormField`](https://bestax.io/docs/api/forms/useformfield)** is the hook `FormField` is
  written with, for a bound control of your own.

## Bound controls

- **Text:** [`FormInput`](https://bestax.io/docs/api/forms/forminput),
  [`FormTextArea`](https://bestax.io/docs/api/forms/formtextarea),
  [`FormPasswordInput`](https://bestax.io/docs/api/forms/formpasswordinput),
  [`FormPinInput`](https://bestax.io/docs/api/forms/formpininput),
  [`FormAutocomplete`](https://bestax.io/docs/api/forms/formautocomplete)
- **Choices:** [`FormCheckbox`](https://bestax.io/docs/api/forms/formcheckbox),
  [`FormCheckboxes`](https://bestax.io/docs/api/forms/formcheckboxes),
  [`FormCheckboxCard`](https://bestax.io/docs/api/forms/formcheckboxcard),
  [`FormSwitch`](https://bestax.io/docs/api/forms/formswitch),
  [`FormRadios`](https://bestax.io/docs/api/forms/formradios),
  [`FormSelect`](https://bestax.io/docs/api/forms/formselect),
  [`FormCombobox`](https://bestax.io/docs/api/forms/formcombobox),
  [`FormTreeSelect`](https://bestax.io/docs/api/forms/formtreeselect),
  [`FormCascader`](https://bestax.io/docs/api/forms/formcascader)
- **Numbers:** [`FormNumberinput`](https://bestax.io/docs/api/forms/formnumberinput),
  [`FormSlider`](https://bestax.io/docs/api/forms/formslider),
  [`FormRate`](https://bestax.io/docs/api/forms/formrate)
- **Dates and times:** [`FormDateInput`](https://bestax.io/docs/api/forms/formdateinput),
  [`FormDateRangeInput`](https://bestax.io/docs/api/forms/formdaterangeinput),
  [`FormMultiDateInput`](https://bestax.io/docs/api/forms/formmultidateinput),
  [`FormTimeInput`](https://bestax.io/docs/api/forms/formtimeinput),
  [`FormTimeRangeInput`](https://bestax.io/docs/api/forms/formtimerangeinput),
  [`FormDateTimeInput`](https://bestax.io/docs/api/forms/formdatetimeinput),
  [`FormTimeGrid`](https://bestax.io/docs/api/forms/formtimegrid)
- **Colors, tags and files:** [`FormColorInput`](https://bestax.io/docs/api/forms/formcolorinput),
  [`FormColorPicker`](https://bestax.io/docs/api/forms/formcolorpicker),
  [`FormTaginput`](https://bestax.io/docs/api/forms/formtaginput),
  [`FormFile`](https://bestax.io/docs/api/forms/formfile),
  [`FormDropzone`](https://bestax.io/docs/api/forms/formdropzone)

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

- [Forms guide](https://bestax.io/docs/guides/library/forms)
- [Form recipes](https://bestax.io/docs/guides/library/forms/recipes), whole forms to copy: login and signup, server errors, rows, steps, uploads
- [API reference](https://bestax.io/docs/category/forms)
- [Storybook](https://bestax.io/storybook/?path=/docs/forms-form--docs)
- [Forms tracker](https://github.com/allxsmith/bestax/issues/2911), for what's planned

## License

MIT
