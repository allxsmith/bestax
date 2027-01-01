---
title: Forms
sidebar_label: Forms
description: Build a validated form with @allxsmith/bestax-forms, which binds React Hook Form to bestax-bulma's controls and checks the values with zod or any Standard Schema validator.
keywords:
  - forms
  - React Hook Form
  - zod
  - valibot
  - Standard Schema
  - form validation
  - bestax-forms
---

# Forms

**bestax-forms** binds [React Hook Form](https://react-hook-form.com) to bestax-bulma's form
controls, in a package of its own, `@allxsmith/bestax-forms`. You write a schema, bind each
control to a field with one prop, and the controls show their own errors: the danger color, `aria-invalid`, and the message where
the help text was. The schema is zod in these examples, and any
[Standard Schema](https://standardschema.dev) validator works.

Send this one empty, then fix it.

```tsx live
import { z } from 'zod';

function ContactForm() {
  const schema = z.object({
    name: z.string().min(1, 'Enter your name'),
    email: z.email('Enter an email address, like ada@example.com'),
    topic: z.enum(['sales', 'support', 'other'], 'Pick a topic'),
    message: z.string().min(20, 'Tell us a little more, 20 characters or so'),
  });
  const form = useForm({
    schema,
    defaultValues: { name: '', email: '', topic: undefined, message: '' },
  });
  const [sent, setSent] = useState('');

  return (
    <Form
      form={form}
      aria-label="Contact us"
      onSubmit={values => {
        setSent(`Thanks, ${values.name}. We'll write to ${values.email}.`);
        form.reset();
      }}
    >
      <Columns>
        <Column sizeTablet="half">
          <Input bind={form.field('name')} label="Name" autoComplete="name" />
        </Column>
        <Column sizeTablet="half">
          <Input
            bind={form.field('email')}
            label="Email"
            type="email"
            autoComplete="email"
          />
        </Column>
      </Columns>
      <Select bind={form.field('topic')} label="Topic">
        <option value="">Pick a topic</option>
        <option value="sales">Sales</option>
        <option value="support">Support</option>
        <option value="other">Something else</option>
      </Select>
      <TextArea
        bind={form.field('message')}
        label="Message"
        message="What can we help with?"
      />
      <FormSubmit color="primary">Send</FormSubmit>
      <Paragraph mt="3" role="status">
        {sent}
      </Paragraph>
    </Form>
  );
}
```

---

## Installation

The package needs bestax-bulma and its stylesheet, as any bestax app has. Add it with React Hook
Form, which it takes from your app, and the validator you write schemas with:

<PackageManagerTabs>

```bash
pnpm add @allxsmith/bestax-forms react-hook-form zod
```

</PackageManagerTabs>

Starting a new app? `pnpm create bestax@latest my-app --forms` adds the forms package, React
Hook Form and zod, with a working form on the starter page to change into your own.

There's no stylesheet to import. An error is drawn with the control's own `color` and `message`,
which Bulma already styles. In a Next.js App Router app, a file that calls `useForm` starts with
`'use client'`.

```tsx
import { Input } from '@allxsmith/bestax-bulma';
import { Form, FormSubmit, useForm } from '@allxsmith/bestax-forms';
import { z } from 'zod';
```

---

## A First Form

A form is a schema, the form itself, the `<form>` element and the controls in it. In your app,
write the schema outside the component, as here. The live examples on this page keep it inside
because a live example is one function.

```tsx
// What the values have to be.
const schema = z.object({
  email: z.email('Enter an email address'),
});

function Subscribe() {
  // The form. It's React Hook Form's own object.
  const form = useForm({ schema, defaultValues: { email: '' } });

  return (
    // The <form> element. onSubmit runs once the values pass the schema.
    <Form form={form} onSubmit={values => subscribe(values.email)}>
      {/* A control bound to a field by its name. */}
      <Input
        bind={form.field('email')}
        label="Email"
        type="email"
        autoComplete="email"
      />
      <FormSubmit>Subscribe</FormSubmit>
    </Form>
  );
}
```

- **[`useForm`](../../../api/forms/useform.md)** is React Hook Form's hook with a `schema`
  option. It returns React Hook Form's own object with `field` added, so `form.setValue`,
  `form.reset`, `form.formState` and the rest are there, and what's written about React Hook Form
  applies.
- **[`Form`](../../../api/forms/form.md)** renders the `<form>`, runs the validation on submit and
  hands the form to everything inside it. A failed submit moves focus to the first field with an
  error.
- **`bind={form.field('email')}`** ties a control to a field. It's a prop of every bestax-bulma form
  control, so there's no second set of components to learn: an `Input` is still an `Input`.
  TypeScript checks the name against the schema, and that the control can hold the field.
- **[`FormSubmit`](../../../api/forms/formsubmit.md)** is a submit `Button` that shows as loading,
  and drops a second click, while `onSubmit` is waiting on a promise.

Give every field a value in `defaultValues`. A text field starts as `''`, a checkbox as `false`.
A select or a radio group that should start with nothing picked takes `undefined`, written out,
when `''` isn't one of the values its schema allows. A field with no entry at all keeps the form
dirty after a reset, as [Resetting a Form](#resetting-a-form) explains.

---

## Validating with zod

### Types from the Schema

The schema is the one place the form's shape is written. The field names, the value each control
holds and the `values` that reach `onSubmit` are all typed from it, so there's no interface to
keep in step. When you want the type by name, zod gives it to you.

```tsx
const schema = z.object({
  email: z.email('Enter an email address'),
  seats: z.coerce.number<string>().int().min(1),
});

type Fields = z.input<typeof schema>; // { email: string; seats: string }
type Values = z.output<typeof schema>; // { email: string; seats: number }
```

The two differ when the schema changes a value on the way through. The fields hold the input
type, which is what was typed, and `onSubmit` gets the output type.

### Messages

A message is the last argument of the check it belongs to, and it's what the control shows. Write
it as what to do next, since it's read out as the field's description when focus lands there.

```tsx
z.string().min(1, 'Enter your name');
z.email('Enter an email address, like ada@example.com');
z.string().min(8, 'Use at least 8 characters');
z.enum(['monthly', 'yearly'], 'Pick how often to bill');
```

A control's own `message` is its help text. It shows until the field has an error, and comes back
when the error is fixed.

### Optional Fields and Numbers

An empty text input holds `''`, not `undefined`, so `.optional()` alone doesn't make a text field
optional: the format check still runs on the empty string. Say that empty is fine.

A number typed into an input is a string too. `z.coerce.number<string>()` turns it into a number
for `onSubmit`, and the type in the angle brackets tells TypeScript the field holds a string.
An empty string coerces to `0`, so a minimum of `1` is what catches a field left empty.

```tsx live
import { z } from 'zod';

function TeamForm() {
  const schema = z.object({
    team: z.string().min(1, 'Name the team'),
    // Optional: a full address, or nothing at all.
    website: z.httpUrl('Enter a full address, with https://').or(z.literal('')),
    seats: z.coerce
      .number<string>('Enter a number')
      .int('Enter a whole number')
      .min(1, 'A team needs at least one seat')
      .max(50, 'Ask us about teams over 50'),
  });
  const form = useForm({
    schema,
    defaultValues: { team: '', website: '', seats: '5' },
  });
  const [saved, setSaved] = useState('');

  return (
    <Form
      form={form}
      aria-label="Create a team"
      onSubmit={values =>
        setSaved(
          `${values.team}: ${values.seats} seats, and seats is a ${typeof values.seats}.`
        )
      }
    >
      <Input
        bind={form.field('team')}
        label="Team name"
        autoComplete="organization"
      />
      <Input
        bind={form.field('website')}
        label="Website"
        type="url"
        autoComplete="url"
        message="Optional"
      />
      <Input
        bind={form.field('seats')}
        label="Seats"
        inputMode="numeric"
        message="You can add more later"
      />
      <FormSubmit color="primary">Create team</FormSubmit>
      <Paragraph mt="3" role="status">
        {saved}
      </Paragraph>
    </Form>
  );
}
```

A bound control doesn't trim, coerce or read an empty string as "no value". That's the schema's
job, so the rule lives in one place and the server can run the same one.

[`Numberinput`](../../../api/form/numberinput.md#with-bestax-forms) is the other way to take a number. The
form holds a number there, so the schema is `z.number()` with nothing to coerce, and an input the
user clears holds `null`. A number that may be left out is `z.number().nullable()`, since
`.optional()` alone turns down the `null`.

### Checks Across Two Fields

A rule that reads more than one field goes on the object, with `refine`. Its `path` names the
field that shows the error, which should be the one the user fixes.

```tsx live
import { z } from 'zod';

function TripForm() {
  const schema = z
    .object({
      email: z.email('Enter an email address'),
      confirmEmail: z.string(),
      adults: z.coerce
        .number<string>('Enter a number')
        .int('Enter a whole number')
        .min(1, 'At least one adult'),
      children: z.coerce
        .number<string>('Enter a number')
        .int('Enter a whole number')
        .min(0, "That can't be negative"),
    })
    .refine(values => values.email === values.confirmEmail, {
      message: "The two addresses don't match",
      path: ['confirmEmail'],
    })
    .refine(values => values.adults + values.children <= 6, {
      message: 'A cabin sleeps six. Book a second one for a bigger group.',
      path: ['children'],
    });
  const form = useForm({
    schema,
    defaultValues: { email: '', confirmEmail: '', adults: '2', children: '0' },
  });
  const [booked, setBooked] = useState('');

  return (
    <Form
      form={form}
      aria-label="Book a cabin"
      onSubmit={values =>
        setBooked(`Booked for ${values.adults + values.children}.`)
      }
    >
      <Input
        bind={form.field('email', { rules: { deps: ['confirmEmail'] } })}
        label="Email"
        type="email"
        autoComplete="email"
      />
      <Input
        bind={form.field('confirmEmail')}
        label="Email again"
        type="email"
        autoComplete="email"
      />
      <Columns isMobile>
        <Column>
          <Input
            bind={form.field('adults', { rules: { deps: ['children'] } })}
            label="Adults"
            inputMode="numeric"
          />
        </Column>
        <Column>
          <Input
            bind={form.field('children')}
            label="Children"
            inputMode="numeric"
          />
        </Column>
      </Columns>
      <FormSubmit color="primary">Book</FormSubmit>
      <Paragraph mt="3" role="status">
        {booked}
      </Paragraph>
    </Form>
  );
}
```

After a submit, React Hook Form checks a field again when that field changes, and only that
field. So lowering Adults wouldn't clear the error on Children by itself. `rules.deps` names the
fields to check along with this one, and a form with a schema still reads it, which is what
Adults and Email have here, in the second argument of `form.field`.

---

## Another Validator

`schema` takes anything that implements Standard Schema, with no adapter: zod, valibot, ArkType
and others. Here's the contact form's schema in [valibot](https://valibot.dev). Nothing else in
the form changes.

```tsx
import { Input } from '@allxsmith/bestax-bulma';
import * as v from 'valibot';
import { Form, FormSubmit, useForm } from '@allxsmith/bestax-forms';

const schema = v.object({
  name: v.pipe(v.string(), v.minLength(1, 'Enter your name')),
  email: v.pipe(v.string(), v.email('Enter an email address')),
});

function ContactForm() {
  const form = useForm({ schema, defaultValues: { name: '', email: '' } });

  return (
    <Form form={form} onSubmit={values => send(values)}>
      <Input bind={form.field('name')} label="Name" autoComplete="name" />
      <Input
        bind={form.field('email')}
        label="Email"
        type="email"
        autoComplete="email"
      />
      <FormSubmit>Send</FormSubmit>
    </Form>
  );
}
```

Install the validator you pick in place of zod. bestax-forms depends on neither.

---

## When a Field Is Checked

By default nothing is checked until the first submit. After that, a field is checked again each
time it changes, so an error clears the moment it's fixed. That's the quiet setting,
and it's a good one: nobody is told off for a field they haven't finished.

`mode` moves the first check, and `reValidateMode` the checks after a submit. Both are React Hook
Form's options.

| `mode`                 | A field is first checked                    |
| ---------------------- | ------------------------------------------- |
| `'onSubmit'` (default) | when the form is submitted                  |
| `'onTouched'`          | when the user leaves it, then as it changes |
| `'onBlur'`             | each time the user leaves it                |
| `'onChange'`           | on every change                             |
| `'all'`                | on blur and on change                       |

After a submit `reValidateMode` takes over from every `mode` but `'all'`, and its default is
`'onChange'`. Set `reValidateMode: 'onBlur'` to go on checking only when the user leaves a field.

This one checks a field when you leave it. Tab through it without typing.

```tsx live
import { z } from 'zod';

function AddressForm() {
  const schema = z.object({
    street: z.string().min(1, 'Enter the street and number'),
    city: z.string().min(1, 'Enter the city'),
    postcode: z
      .string()
      .regex(/^\d{4,5}$/, 'Enter the postcode, four or five digits'),
  });
  const form = useForm({
    schema,
    mode: 'onTouched',
    defaultValues: { street: '', city: '', postcode: '' },
  });
  const [saved, setSaved] = useState(false);

  return (
    <Form form={form} aria-label="Address" onSubmit={() => setSaved(true)}>
      <Input
        bind={form.field('street')}
        label="Street"
        autoComplete="address-line1"
      />
      <Columns isMobile>
        <Column sizeMobile="two-thirds">
          <Input
            bind={form.field('city')}
            label="City"
            autoComplete="address-level2"
          />
        </Column>
        <Column>
          <Input
            bind={form.field('postcode')}
            label="Postcode"
            inputMode="numeric"
            autoComplete="postal-code"
          />
        </Column>
      </Columns>
      <FormSubmit color="primary">Save address</FormSubmit>
      <Paragraph mt="3" role="status">
        {saved && 'Address saved.'}
      </Paragraph>
    </Form>
  );
}
```

An error that appears while someone is still typing isn't read out by a screen reader on its own,
since the control only describes itself when it takes focus. With `'onChange'`, put the message in
a live region of your own if it has to be heard at once.

---

## Reading and Setting Values

`useForm` returns React Hook Form's object, and its hooks work with it as they do there. Import
them from `react-hook-form`: bestax-forms doesn't re-export them, so there's one copy and one set
of docs.

- [`useWatch`](https://react-hook-form.com/docs/usewatch) reads values as they change, and renders
  again only when the ones it names do.
- `form.setValue` sets a field from code. Pass `shouldValidate` when the new value should clear or
  raise an error, and `shouldDirty` when it counts as an edit.
- `form.getValues` reads without subscribing, for a handler that only needs the value now.
- `form.reset` puts every field back to its default, or to the values you pass.
- [`useFormContext`](https://react-hook-form.com/docs/useformcontext) reads the form from inside a
  `Form`, in a component that wasn't handed it. To bind a control there, use
  [`bindField`](../../../api/forms/bindfield.md).

```tsx live
import { useWatch } from 'react-hook-form';
import { z } from 'zod';

function PlanForm() {
  const prices = { starter: 8, team: 15 };
  const schema = z.object({
    plan: z.enum(['starter', 'team']),
    seats: z.coerce
      .number<string>('Enter a number')
      .int('Enter a whole number')
      .min(1, 'At least one seat'),
    yearly: z.boolean(),
  });
  const form = useForm({
    schema,
    defaultValues: { plan: 'starter', seats: '3', yearly: false },
  });
  const [plan, seats, yearly] = useWatch({
    control: form.control,
    name: ['plan', 'seats', 'yearly'],
  });
  const monthly = prices[plan] * (Number(seats) || 0) * (yearly ? 0.8 : 1);
  const [done, setDone] = useState('');

  return (
    <Form
      form={form}
      aria-label="Choose a plan"
      onSubmit={values => setDone(`${values.seats} seats on ${values.plan}.`)}
    >
      <Radios bind={form.field('plan')} label="Plan">
        <Radio value="starter">Starter, $8 a seat</Radio>
        <Radio value="team">Team, $15 a seat</Radio>
      </Radios>
      <Input bind={form.field('seats')} label="Seats" inputMode="numeric" />
      <Field>
        <Switch bind={form.field('yearly')}>Bill yearly and save 20%</Switch>
      </Field>
      <Paragraph role="status">
        <Strong>${monthly.toFixed(2)}</Strong> a month
      </Paragraph>
      <Buttons>
        <FormSubmit color="primary">Subscribe</FormSubmit>
        <Button
          type="button"
          onClick={() =>
            form.setValue('seats', '10', {
              shouldValidate: true,
              shouldDirty: true,
            })
          }
        >
          Make it 10 seats
        </Button>
        <Button
          type="button"
          onClick={() => {
            form.reset();
            setDone('');
          }}
        >
          Start over
        </Button>
      </Buttons>
      <Paragraph role="status">{done}</Paragraph>
    </Form>
  );
}
```

The buttons that don't submit are `type="button"`. A button inside a `<form>` submits it unless it says
otherwise, which is HTML's rule and not this package's.

---

## A Control of Your Own

Every bestax-bulma form control takes `bind`. A control that doesn't, one of your own or another
library's, binds with
[`FormField`](../../../api/forms/formfield.md). Its `render` gets a `field` to spread: the
field's `name`, `value`, `onChange`, `onBlur`, `ref` and `disabled`, and while the field has an error,
`color="danger"`, `aria-invalid`, `message` and `messageColor`. A bestax text control
such as `Input`, `Select` or `TextArea` takes all of those. For a control that doesn't, pick out
what it takes and show the message yourself.

[`SegmentedControl`](../../../api/components/segmentedcontrol.md) has a `value` and an `onChange`
and no `message`, so the message goes in a `Paragraph` under it, tied to the group with
`aria-describedby`.

Pass `ref` along too. It's what a failed submit focuses, and for a group like this one the form
moves focus to the first control inside it.

```tsx live
import { z } from 'zod';

function TicketForm() {
  const schema = z.object({
    subject: z.string().min(1, 'Say what went wrong, in a few words'),
    priority: z.enum(['low', 'normal', 'urgent'], 'Pick a priority'),
  });
  const form = useForm({
    schema,
    defaultValues: { subject: '', priority: undefined },
  });
  const [filed, setFiled] = useState('');
  const id = React.useId();

  return (
    <Form
      form={form}
      aria-label="File a ticket"
      onSubmit={values => setFiled(`Filed as ${values.priority}.`)}
    >
      <Input bind={form.field('subject')} label="Subject" />
      <FormField
        name="priority"
        control={form.control}
        render={({ field: { value, onChange, onBlur, ref, message } }) => (
          <Field>
            <Paragraph id={`${id}-label`} textWeight="semibold" mb="2">
              Priority
            </Paragraph>
            <SegmentedControl
              aria-labelledby={`${id}-label`}
              aria-describedby={message ? `${id}-error` : undefined}
              value={value ?? null}
              onChange={onChange}
              onBlur={onBlur}
              ref={ref}
            >
              <SegmentedControl.Segment value="low">
                Low
              </SegmentedControl.Segment>
              <SegmentedControl.Segment value="normal">
                Normal
              </SegmentedControl.Segment>
              <SegmentedControl.Segment value="urgent">
                Urgent
              </SegmentedControl.Segment>
            </SegmentedControl>
            {message && (
              <Paragraph id={`${id}-error`} textColor="danger" textSize="7">
                {message}
              </Paragraph>
            )}
          </Field>
        )}
      />
      <FormSubmit color="primary">File ticket</FormSubmit>
      <Paragraph mt="3" role="status">
        {filed}
      </Paragraph>
    </Form>
  );
}
```

To use the same control in several forms, write the binding once with
[`useFormField`](../../../api/forms/useformfield.md), the hook `FormField` is made of, or give the
control a [`bind` of its own](../../../api/forms/bindfield.md#a-control-of-your-own).

---

## What to Know

### A Schema Still Checks a Disabled Field

React Hook Form leaves a disabled field out of the submitted values. A schema checks the whole
form all the same, with whatever the disabled field holds, which for an untouched text field is
`''`. So a schema that requires a field the form can disable blocks the submit on an error nobody
can fix.

Let the schema accept the field as it stands, and say when it's required with a check across
fields.

```tsx live
import { useWatch } from 'react-hook-form';
import { z } from 'zod';

function BillingForm() {
  const schema = z
    .object({
      name: z.string().min(1, 'Enter the name for the invoice'),
      isCompany: z.boolean(),
      // On its own the field asks for nothing: it's disabled for a person.
      vat: z.string(),
    })
    .refine(values => !values.isCompany || values.vat.length > 0, {
      message: 'Enter the VAT number',
      path: ['vat'],
    });
  const form = useForm({
    schema,
    defaultValues: { name: '', isCompany: false, vat: '' },
  });
  const isCompany = useWatch({ control: form.control, name: 'isCompany' });
  const [saved, setSaved] = useState('');

  return (
    <Form
      form={form}
      aria-label="Billing details"
      onSubmit={values => setSaved(JSON.stringify(values))}
    >
      <Input bind={form.field('name')} label="Name" autoComplete="name" />
      <Field>
        <Checkbox bind={form.field('isCompany', { rules: { deps: ['vat'] } })}>
          I'm buying for a company
        </Checkbox>
      </Field>
      <Input
        bind={form.field('vat')}
        label="VAT number"
        disabled={!isCompany}
        message="Companies only"
      />
      <FormSubmit color="primary">Save</FormSubmit>
      <Paragraph mt="3" role="status">
        {saved}
      </Paragraph>
    </Form>
  );
}
```

The checkbox names the VAT field in `rules.deps`, so unticking it after a failed submit checks
the VAT field again and its error goes.

A control inside a disabled [`Fieldset`](../../../api/form/fieldset.md) counts as disabled too.

### Errors from the Server

Some things only the server knows: the email is taken, the card was declined, the request never
arrived. Return a promise from `onSubmit` so the form waits, and put what comes back where it
belongs with `form.setError`. A field's name puts the error on that field. `root.server` holds one
that belongs to the whole form, which you render yourself, in an alert so it's read out.

The server here is a function in the example. It takes a second, turns down
`taken@example.com`, and fails when the switch is on.

```tsx live
import { z } from 'zod';

function InviteForm() {
  const schema = z.object({
    email: z.email('Enter an email address'),
    offline: z.boolean(),
  });
  const form = useForm({
    schema,
    defaultValues: { email: 'taken@example.com', offline: false },
  });
  const [sent, setSent] = useState('');
  const serverError = form.formState.errors.root?.server;

  // Stands in for a request to your API.
  const invite = (email: string, offline: boolean) =>
    new Promise<{ ok: boolean; field?: 'email'; message?: string }>(
      (resolve, reject) =>
        setTimeout(() => {
          if (offline) reject(new Error('Network error'));
          else if (email === 'taken@example.com')
            resolve({
              ok: false,
              field: 'email',
              message: 'That address already has an invite',
            });
          else resolve({ ok: true });
        }, 1000)
    );

  return (
    <Form
      form={form}
      aria-label="Invite a teammate"
      onSubmit={async values => {
        setSent('');
        try {
          const reply = await invite(values.email, values.offline);
          if (reply.ok) {
            setSent(`Invite sent to ${values.email}.`);
            form.reset({ email: '', offline: values.offline });
          } else {
            form.setError(
              'email',
              { message: reply.message },
              { shouldFocus: true }
            );
          }
        } catch {
          form.setError('root.server', {
            message: "We couldn't reach the server. Try again in a moment.",
          });
        }
      }}
    >
      {serverError && (
        <Notification color="danger" role="alert">
          {serverError.message}
        </Notification>
      )}
      <Input
        bind={form.field('email')}
        label="Teammate's email"
        type="email"
        autoComplete="off"
      />
      <Field>
        <Switch bind={form.field('offline')}>Make the server fail</Switch>
      </Field>
      <FormSubmit color="primary">Send invite</FormSubmit>
      <Paragraph mt="3" role="status">
        {sent}
      </Paragraph>
    </Form>
  );
}
```

React Hook Form clears a `root` error on the next submit, and a field's server error when that
field next validates. An error `onSubmit` throws isn't caught for you, so catch what you expect,
as above.

### Resetting a Form

`form.reset()` puts every field back to its default and clears the errors, the touched and dirty
state, and the submit count. Pass values, in the shape the fields hold, to make them the new defaults,
which is what you want after a save: the form then holds what was saved, and `formState.isDirty` is false again.

That holds for the fields `defaultValues` names. A field with no entry there leaves
`formState.isDirty` true after `form.reset()`, though it shows as empty again. So give every field
a default: `''` for text, `false` for a checkbox, `[]` for a `File` or a `Dropzone`, and
`undefined`, written out, for a select or a radio group with nothing picked.

```tsx
<Form
  form={form}
  onSubmit={async values => {
    const saved = await save(values);
    form.reset(saved);
  }}
>
  {fields}
</Form>
```

To fill a form with values that arrive later, such as a profile being loaded, call
`form.reset(profile)` when they arrive, or pass them as React Hook Form's `values` option.

A `<button type="reset">` in the form goes back to the defaults too, the ones `useForm` was given
or the last ones `form.reset(values)` set. To reset to other values from that button, prevent the
event in the `Form`'s `onReset` and call `form.reset(values)` there. The
[`Form` page](../../../api/forms/form.md#resetting) has the rest.

---

## Moving from 1.x

In 1.x each control had a double that was bound to a field, `FormInput` beside `Input` and so on. From
2.0.0 there are none: the controls take a field themselves. It needs bestax-bulma 5.103.0 or later.

Before:

```tsx
import { FormInput, FormNumberinput } from '@allxsmith/bestax-forms';

<FormInput name="email" label="Email" />
<FormNumberinput name="guests" label="Guests" rules={{ min: 1 }} />
```

After:

```tsx
import { Input, Numberinput } from '@allxsmith/bestax-bulma';

<Input bind={form.field('email')} label="Email" />
<Numberinput bind={form.field('guests', { rules: { min: 1 } })} label="Guests" />
```

- **The name** drops its `Form`, and the import moves to bestax-bulma. Give a component with no
  `form` in reach `bind={bindField('email')}`.
- **`rules`, `defaultValue`, `shouldUnregister` and `disabled`** go in `form.field`'s second
  argument. `control` goes away, since `form.field` has it. A `disabled` on the control still works.
- **Everything else** on the component stays as it is, handlers and refs included.
- **`Form`, `FormField`, `FormSubmit`, `useForm` and `useFormField`** work as they did.
- **Names are checked now.** `form.field('emial')` is a type error, and so is a field whose value the
  control can't hold.

## When Plain React Is Enough

bestax-bulma's controls don't need a form library, and nothing here changes them. A search box, a
single toggle, a filter bar or a form whose only rule is "not empty" is fine in `useState`:

```tsx live
function Search() {
  const [query, setQuery] = useState('');
  const [searched, setSearched] = useState('');

  return (
    <form
      role="search"
      onSubmit={event => {
        event.preventDefault();
        setSearched(query);
      }}
    >
      <Field hasAddons>
        <Control isExpanded>
          <Input
            aria-label="Search the docs"
            type="search"
            value={query}
            onChange={event => setQuery(event.target.value)}
          />
        </Control>
        <Control>
          <Button type="submit" color="primary">
            Search
          </Button>
        </Control>
      </Field>
      <Paragraph mt="3" role="status">
        {searched && `Searching for "${searched}".`}
      </Paragraph>
    </form>
  );
}
```

Reach for bestax-forms when a form has several fields, rules that depend on each other, errors
that come back from a server, or values you want typed from one schema. The
[Form components guide](../form.md) covers the controls themselves, with or without it.

---

## Recipes

The [recipes](./recipes/index.md) are whole forms to copy: login and signup, a username checked
against the server while you type, rows you add and remove, a form in steps, fields that depend on
other fields, file uploads, errors from a server, and a Next.js Server Action.

---

## API Reference

- [`useForm`](../../../api/forms/useform.md), [`Form`](../../../api/forms/form.md) and
  [`FormSubmit`](../../../api/forms/formsubmit.md)
- [`FormField`](../../../api/forms/formfield.md) and
  [`useFormField`](../../../api/forms/useformfield.md), for a control of your own
- [`bindField`](../../../api/forms/bindfield.md), for a component that doesn't hold the form
- Each control's own page in the API reference, under "With bestax-forms", such as
  [`Select`](../../../api/form/select.md#with-bestax-forms)
- [React Hook Form's docs](https://react-hook-form.com/docs) and
  [zod's docs](https://zod.dev)
