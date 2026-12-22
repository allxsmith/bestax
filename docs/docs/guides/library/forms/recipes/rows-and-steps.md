---
title: Rows and Steps
sidebar_label: Rows and Steps
sidebar_position: 3
description: A form with rows you add and remove, using React Hook Form's useFieldArray, and a form in steps that checks each step before the next, with focus put where the user expects it.
---

# Rows and Steps

Two forms that change shape while they're filled in. What they share is focus: when a row or a
step appears or goes, the form has to say where the user is now.

## Rows You Add and Remove

An invoice with line items. The rows come from React Hook Form's
[`useFieldArray`](https://react-hook-form.com/docs/usefieldarray), imported from
`react-hook-form`, and each row's controls are named by index: `items.0.description`.

Where focus goes:

- **Add** puts focus in the new row's first field.
- **Remove** puts focus in the first field of the row that took its place, or of the last row when
  the bottom one went. The button that had focus is gone, and without this the browser would drop
  focus to the top of the page.
- Each change is also said in a status line, for someone who can't see the row arrive or leave.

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
      <FormInput name="client" label="Bill to" autoComplete="organization" />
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

- Use `field.id` as the `key`, not the index. React Hook Form makes the id so a row keeps its
  state when the ones above it go.
- The legend numbers each row, and the Remove button's name carries the number too, so "Remove
  item 2" is clear when it's read on its own.
- The last row can't be removed, since the schema asks for one. The button is disabled then, and
  the schema's `min(1)` is still there for values that arrive another way.
- Passing `control={form.control}` is what lets TypeScript check a name built from an index.

## A Form in Steps

One form, shown a step at a time. There's one `useForm` and one schema, so the values of every
step are there at the end and one submit sends them. A step that isn't showing keeps its values:
React Hook Form holds a field's value after its control unmounts.

- **Next** checks the fields of the step that's showing, with `form.trigger` and their names. If
  one fails, focus goes to it and the step stays.
- **When the step changes, focus goes to its heading**, forward or back. The heading says "Step 2
  of 3" and the step's name, so a screen reader announces where the user has landed, and Tab goes
  on into the step's first field.
- **The last step submits.** If the schema fails on a field of a step that isn't showing, the
  form goes to the first step with an error.

```tsx live
import { z } from 'zod';

function OnboardingForm() {
  const schema = z.object({
    email: z.email('Enter an email address'),
    password: z.string().min(8, 'Use at least 8 characters'),
    name: z.string().min(1, 'Enter your name'),
    role: z.enum(['design', 'engineering', 'other'], 'Pick the closest one'),
    updates: z.boolean(),
    terms: z.boolean().refine(agreed => agreed, 'Accept the terms to finish'),
  });
  const form = useForm({
    schema,
    defaultValues: {
      email: '',
      password: '',
      name: '',
      updates: true,
      terms: false,
    },
  });
  const steps = [
    { label: 'Account', fields: ['email', 'password'] },
    { label: 'About you', fields: ['name', 'role'] },
    { label: 'Finish', fields: ['updates', 'terms'] },
  ] as const;
  const [step, setStep] = useState(0);
  const [done, setDone] = useState('');
  const heading = React.useRef<HTMLDivElement>(null);
  const moved = React.useRef(false);

  // Focus the heading after a move, once the new step has rendered.
  useEffect(() => {
    if (moved.current) heading.current?.focus();
  }, [step]);

  const go = (to: number) => {
    moved.current = true;
    setStep(to);
  };
  const next = async () => {
    const valid = await form.trigger(steps[step].fields, { shouldFocus: true });
    if (valid) go(step + 1);
  };

  return (
    <Form
      form={form}
      aria-label="Set up your account"
      onSubmit={values => setDone(`All set, ${values.name}.`)}
      onInvalid={errors => {
        // An error on a step that isn't showing: go to the first step with one.
        const first = steps.findIndex(({ fields }) =>
          fields.some(name => errors[name])
        );
        if (first !== -1 && first !== step) go(first);
      }}
    >
      <Steps
        value={step}
        items={steps.map(({ label }) => ({ label }))}
        mb="5"
      />
      <div tabIndex={-1} ref={heading}>
        <Title as="h3" size="5">
          Step {step + 1} of {steps.length}: {steps[step].label}
        </Title>
      </div>
      {step === 0 && (
        <>
          <FormInput
            name="email"
            label="Email"
            type="email"
            autoComplete="email"
          />
          <FormPasswordInput
            name="password"
            label="Password"
            message="At least 8 characters"
            autoComplete="new-password"
          />
        </>
      )}
      {step === 1 && (
        <>
          <FormInput name="name" label="Name" autoComplete="name" />
          <FormSelect name="role" label="What you do">
            <option value="">Pick one</option>
            <option value="design">Design</option>
            <option value="engineering">Engineering</option>
            <option value="other">Something else</option>
          </FormSelect>
        </>
      )}
      {step === 2 && (
        <>
          <Field>
            <FormSwitch name="updates">Email me product updates</FormSwitch>
          </Field>
          <Field>
            <FormCheckbox name="terms">
              I accept the terms of service
            </FormCheckbox>
          </Field>
        </>
      )}
      <Buttons mt="5">
        {step > 0 && (
          <Button type="button" onClick={() => go(step - 1)}>
            Back
          </Button>
        )}
        {step < steps.length - 1 ? (
          <Button type="button" color="primary" onClick={next}>
            Next
          </Button>
        ) : (
          <FormSubmit color="primary">Create account</FormSubmit>
        )}
      </Buttons>
      <Paragraph role="status">{done}</Paragraph>
    </Form>
  );
}
```

- Next is `type="button"`, so it never submits. Enter in a text field can still submit a form
  early: a browser does that when the field is the only text field showing. The schema then fails
  on the steps to come, and `onInvalid` moves the form to the first step with an error.
- The heading sits in a `<div>` with `tabIndex={-1}`, so code can focus it and Tab doesn't stop on it.
- Back doesn't check anything. Nobody should have to fix a field to go and look at an earlier
  answer.
