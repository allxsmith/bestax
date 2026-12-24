---
slug: bestax-forms
title: 'bestax-forms: React Hook Form, Wired to Bulma'
description: 'bestax-forms connects React Hook Form to the form controls in bestax, a React component library for Bulma. Write a zod schema, name your fields, and each error shows on its own control.'
authors: [asmith]
tags: [forms, react, bulma]
canonical_url: https://bestax.io/blog/bestax-forms
publish_to_devto: true
image: /img/bestax-forms.png
cover_image: /img/bestax-forms.png
---

![bestax-forms, drawn as pixel art under the headline bestax-forms and the line React Hook Form wired to Bulma: a small form with a filled name field, an email field outlined in red with the message enter an email address under it, and a teal send button.](/img/bestax-forms.svg)

`@allxsmith/bestax-forms` is out. It connects [React Hook Form](https://react-hook-form.com) to the form controls in bestax, a React component library for [Bulma](https://bulma.io), checks the values with [zod](https://zod.dev) or any other [Standard Schema](https://standardschema.dev) validator, and shows each field's error on its own control. You write a schema and name your fields, and the package does the wiring.

<!-- truncate -->

## What Changed Since August

In August I wrote [Form Library Agnostic](/blog/forms-without-a-form-library), which said bestax ships no form library and none is coming. The first half still holds for `@allxsmith/bestax-bulma`, the component library: it has no form library in it, and a form held in `useState`, or bound with a library you already use, works the way it did.

The second half I'm walking back, with a package of its own. The controls were there, but nothing connected them to form state and validation, and every form wrote that part by hand. I wanted a bestax form to be short to write, on a library people already know. So `bestax-forms` is separate and optional. You install it when you want it, and the component library doesn't change if you don't.

It's built on React Hook Form because it's the one most people use, it has no dependencies, and it supports the React versions bestax does.

## A First Form

Send this one empty, then fix it.

```tsx live
import { z } from 'zod';

function TrialForm() {
  const schema = z.object({
    name: z.string().min(1, 'Enter your name'),
    email: z.email('Enter an email address, like ada@example.com'),
    plan: z.enum(['free', 'team'], 'Pick a plan'),
    updates: z.boolean(),
  });
  const form = useForm({
    schema,
    defaultValues: { name: '', email: '', plan: undefined, updates: true },
  });
  const [sent, setSent] = useState('');

  return (
    <Form
      form={form}
      aria-label="Start a trial"
      onSubmit={values =>
        setSent(`Thanks, ${values.name}. The ${values.plan} plan is yours.`)
      }
    >
      <FormInput name="name" label="Name" autoComplete="name" />
      <FormInput
        name="email"
        label="Email"
        type="email"
        autoComplete="email"
        message="We only write about your account"
      />
      <FormSelect name="plan" label="Plan">
        <option value="">Pick a plan</option>
        <option value="free">Free</option>
        <option value="team">Team</option>
      </FormSelect>
      <Field>
        <FormSwitch name="updates">Email me product updates</FormSwitch>
      </Field>
      <FormSubmit color="primary">Start trial</FormSubmit>
      <Paragraph mt="3" role="status">
        {sent}
      </Paragraph>
    </Form>
  );
}
```

There are four pieces, and none of them is new to learn if you know React Hook Form:

- **`useForm`** is React Hook Form's `useForm` with one more option, `schema`. It returns what React Hook Form returns, so `form.setValue`, `form.reset`, `form.formState`, and the rest are all there.
- **`Form`** renders the `<form>`, runs the schema on submit, and calls `onSubmit` with the valid values, typed from the schema.
- **A bound control** is a bestax control with `Form` in front of its name. `FormInput` is `Input`, `FormSelect` is `Select`, `FormSwitch` is `Switch`. It takes the control's own props, plus the `name` of its field.
- **`FormSubmit`** is a submit button that shows as loading while `onSubmit` waits on a promise.

There's a bound version of bestax's form controls, from a text input to a date picker, a tag input, and a file dropzone. The [API reference](/docs/api/forms/form) has a page for each.

## What an Error Does

![What an error does, drawn as pixel art: a form with an email field outlined in red and the message enter an email address under it, and four numbered tags beside it reading color, message, focus, and announced.](/img/bestax-forms-error.png)

A field's error isn't a new element you place. It goes through props the control already takes, so it looks like Bulma and reads right to a screen reader:

- **Color.** The control turns Bulma's danger color.
- **Message.** The schema's message shows where the help text was. Fix the field and the help text comes back.
- **Focus.** A failed submit moves focus to the first field with an error.
- **Announced.** The control is marked `aria-invalid`, and the message is its description, so a screen reader reads it when focus lands there.

So write each message as what to do next. "Enter an email address" is more use to someone hearing it than "Invalid".

Nothing is checked until the first submit. After that a field is checked again each time it changes, so an error clears the moment it's fixed. That's React Hook Form's default, and its `mode` option moves it.

## Two Recipes

The docs have a set of [form recipes](/docs/guides/library/forms/recipes), whole forms to copy. Here are two of them, running.

![Form recipes, drawn as pixel art: two rows of four gray game cartridges, their labels reading login, signup, server, rows, steps, depends, upload, and next.js.](/img/bestax-forms-recipes.png)

### A Signup That Hears Back from the Server

Some things only the server knows, like whether an email is taken. Return a promise from `onSubmit` so the form waits, then put the answer on the field with `form.setError`. The server here is a function in the example, and `taken@example.com` is taken.

```tsx live
import { z } from 'zod';

function SignupForm() {
  const schema = z
    .object({
      name: z.string().min(1, 'Enter your name'),
      email: z.email('Enter an email address, like ada@example.com'),
      password: z.string().min(8, 'Use at least 8 characters'),
      confirm: z.string().min(1, 'Type the password again'),
      terms: z.boolean().refine(agreed => agreed, 'Accept the terms to go on'),
    })
    .refine(values => values.password === values.confirm, {
      message: "The two passwords don't match",
      path: ['confirm'],
    });
  const form = useForm({
    schema,
    defaultValues: {
      name: '',
      email: '',
      password: '',
      confirm: '',
      terms: false,
    },
  });
  const [created, setCreated] = useState('');

  // Stands in for your signup request.
  const signUp = (email: string) =>
    new Promise<{ ok: boolean }>(resolve =>
      setTimeout(() => resolve({ ok: email !== 'taken@example.com' }), 800)
    );

  return (
    <Form
      form={form}
      aria-label="Create your account"
      onSubmit={async values => {
        setCreated('');
        const reply = await signUp(values.email);
        if (!reply.ok) {
          form.setError(
            'email',
            { message: 'That email already has an account. Sign in instead?' },
            { shouldFocus: true }
          );
          return;
        }
        setCreated(`Welcome, ${values.name}. Check ${values.email} to finish.`);
        form.reset();
      }}
    >
      <FormInput name="name" label="Name" autoComplete="name" />
      <FormInput name="email" label="Email" type="email" autoComplete="email" />
      <Columns>
        <Column sizeTablet="half">
          <FormPasswordInput
            name="password"
            label="Password"
            message="At least 8 characters"
            autoComplete="new-password"
            control={form.control}
            rules={{ deps: ['confirm'] }}
          />
        </Column>
        <Column sizeTablet="half">
          <FormPasswordInput
            name="confirm"
            label="Password again"
            autoComplete="new-password"
          />
        </Column>
      </Columns>
      <Field>
        <FormCheckbox name="terms">I accept the terms of service</FormCheckbox>
      </Field>
      <FormSubmit color="primary" isFullwidth>
        Create account
      </FormSubmit>
      <Paragraph mt="3" role="status">
        {created}
      </Paragraph>
    </Form>
  );
}
```

The password check that needs both fields is one `refine` on the schema, with a `path` that says which field shows it. The button loads while the server answers, and "that email is taken" lands on the email field with focus, the same way a schema error would.

### Rows You Add and Remove

An invoice with line items. The rows come from React Hook Form's own [`useFieldArray`](https://react-hook-form.com/docs/usefieldarray), imported from `react-hook-form`. bestax-forms doesn't wrap it or re-export it, so there's one copy and one set of docs.

```tsx live
import { useFieldArray, useWatch } from 'react-hook-form';
import { z } from 'zod';

function InvoiceForm() {
  const schema = z.object({
    client: z.string().min(1, 'Enter who the invoice is for'),
    items: z
      .array(
        z.object({
          description: z.string().min(1, 'Say what it was'),
          quantity: z.coerce
            .number<string>('Enter a number')
            .int('Enter a whole number')
            .min(1, 'At least one'),
          price: z.coerce
            .number<string>('Enter a price')
            .min(0.01, 'Enter a price'),
        })
      )
      .min(1, 'Add at least one item'),
  });
  const blank = { description: '', quantity: '1', price: '' };
  const form = useForm({
    schema,
    defaultValues: { client: '', items: [blank] },
  });
  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: 'items',
  });
  const items = useWatch({ control: form.control, name: 'items' });
  const total = items.reduce(
    (sum, item) =>
      sum + (Number(item.quantity) || 0) * (Number(item.price) || 0),
    0
  );
  const [news, setNews] = useState('');
  const [sent, setSent] = useState('');

  const count = (items: number) => (items === 1 ? '1 item' : `${items} items`);
  const removeRow = (index: number) => {
    remove(index);
    setNews(`Item ${index + 1} removed. ${count(fields.length - 1)} left.`);
    // Once the row is gone, the next one has its index. The last row has none after it.
    const next = Math.min(index, fields.length - 2);
    setTimeout(() => form.setFocus(`items.${next}.description`));
  };

  return (
    <Form
      form={form}
      aria-label="New invoice"
      onSubmit={values =>
        setSent(
          `Invoice for ${values.client} sent, with ${count(values.items.length)}.`
        )
      }
    >
      <FormInput name="client" label="Bill to" autoComplete="off" />
      {fields.map((field, index) => (
        <Fieldset key={field.id} legend={`Item ${index + 1}`} mb="4">
          <FormInput
            name={`items.${index}.description`}
            control={form.control}
            label="Description"
          />
          <Columns isMobile>
            <Column>
              <FormInput
                name={`items.${index}.quantity`}
                control={form.control}
                label="Quantity"
                inputMode="numeric"
              />
            </Column>
            <Column>
              <FormInput
                name={`items.${index}.price`}
                control={form.control}
                label="Price each"
                inputMode="decimal"
              />
            </Column>
          </Columns>
          <Button
            type="button"
            size="small"
            disabled={fields.length === 1}
            onClick={() => removeRow(index)}
          >
            Remove item {index + 1}
          </Button>
        </Fieldset>
      ))}
      <Buttons>
        <Button
          type="button"
          onClick={() => {
            // `append` focuses the new row's first field for us.
            append(blank);
            setNews(`Item ${fields.length + 1} added.`);
          }}
        >
          Add an item
        </Button>
        <FormSubmit color="primary">Send invoice</FormSubmit>
      </Buttons>
      <Paragraph>
        Total <Strong>${total.toFixed(2)}</Strong>
      </Paragraph>
      <Paragraph role="status">{news}</Paragraph>
      <Paragraph role="status">{sent}</Paragraph>
    </Form>
  );
}
```

The part people usually have to work out is focus. Add a row and focus goes to its first field. Remove one and focus goes to the row that took its place, since the button you pressed is gone. Both are also said in a status line, for someone who can't see the row arrive or leave.

The rest of the recipes are a [login](/docs/guides/library/forms/recipes/login-and-signup), a [username checked on the server while you type](/docs/guides/library/forms/recipes/server-checks-and-errors), a [form in steps](/docs/guides/library/forms/recipes/rows-and-steps), [fields that depend on other fields and a file upload](/docs/guides/library/forms/recipes/dependent-fields-and-uploads), and a [Next.js Server Action](/docs/guides/library/forms/recipes/nextjs-server-action) that shares one schema with its form.

## Bring Your Own Library

![Bring your own library, drawn as pixel art: three plugs labeled usestate, bestax-forms, and your library, each wired down into one wide socket panel labeled controls.](/img/bestax-forms-byo.png)

None of this is required. The controls are still plain React: a value in, a change handler out, and an error shown through `color` and `message`. This is the whole of a validated field with no form library at all, and it works today the way it did in August:

```tsx
function Signup() {
  const [email, setEmail] = useState('');
  const [touched, setTouched] = useState(false);
  const error =
    touched && !email.includes('@') ? 'Enter an email address' : undefined;

  return (
    <Input
      label="Email"
      type="email"
      value={email}
      onChange={event => setEmail(event.target.value)}
      onBlur={() => setTouched(true)}
      color={error ? 'danger' : undefined}
      message={error}
      messageColor={error ? 'danger' : undefined}
    />
  );
}
```

That same surface is what another form library needs, so Formik, TanStack Form, or one you wrote plugs into the controls the way React Hook Form does. bestax-forms is one binding, not the only one.

Inside the package there's room to bring your own too:

- **Your validator.** `schema` takes anything that implements Standard Schema, which zod, [valibot](https://valibot.dev), and [ArkType](https://arktype.io) do. None of them is a dependency of the package. The examples use zod.
- **Your control.** [`FormField`](/docs/api/forms/formfield) binds a field to a control that has no bound version, such as one of your own.
- **React Hook Form's own hooks.** `useWatch`, `useFieldArray`, and `useFormContext` work with a form as they do anywhere else, and you import them from `react-hook-form`.

## How to Start

In an app that already has bestax-bulma, add the package with React Hook Form, which it takes from your app, and the validator you write schemas with:

```bash
pnpm add @allxsmith/bestax-forms react-hook-form zod
```

Starting a new app? The scaffolder has a flag for it:

```bash
pnpm create bestax@latest my-app --forms
```

That adds the forms package, React Hook Form, and zod, with a working contact form on the starter page to change into your own.

There's no stylesheet to import, since an error is drawn with what Bulma already styles. In a Next.js App Router app, a file that calls `useForm` starts with `'use client'`.

## The Rough Edges

A few things to know before they catch you:

- **Every field needs a default.** A field with no entry in `defaultValues` leaves the form dirty after `form.reset()`, even though it shows as empty again. A text field takes `''`, a checkbox `false`, and a select or radio group with nothing picked takes `undefined`, written out, the way the first form on this page does. I got this wrong in the guide's own examples and fixed them this week.
- **A schema still checks a disabled field.** React Hook Form leaves a disabled field out of the submitted values, but the schema sees the whole form. A field the form can disable needs a schema that accepts what it holds when it's off.
- **The bound controls don't coerce.** A number typed into a text input is a string, and an empty input is `''`, not `undefined`. Turning one into the other is the schema's job, so the rule lives in one place.
- **There's a floor on bestax-bulma.** The forms work came with fixes to the controls themselves (where a ref lands, when blur fires, what a reset restores), so the package has a peer range on `@allxsmith/bestax-bulma` and on React Hook Form. If your package manager warns about a peer, update that one first.

## Documentation

- The [Forms guide](/docs/guides/library/forms): a first form, validating with zod, another validator, and when plain React is enough
- The [form recipes](/docs/guides/library/forms/recipes), whole forms to copy
- The API reference, starting with [`useForm`](/docs/api/forms/useform) and [`Form`](/docs/api/forms/form)
- The [forms tracker](https://github.com/allxsmith/bestax/issues/2911), for what's planned and what the audit of the controls turned up
