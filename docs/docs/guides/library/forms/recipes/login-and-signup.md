---
title: Login and Signup
sidebar_label: Login and Signup
sidebar_position: 1
description: Login and signup forms with bestax-forms, with a password confirmation, the right autocomplete tokens and an error from the server.
---

# Login and Signup

The forms nearly every app has. What goes wrong in them is usually small: a missing
`autoComplete`, so the password manager guesses, or an error that tells a stranger which emails
have accounts.

## Login

The server here knows one account, `ada@example.com` with the password `correct horse`. Anything
else is turned down a moment later, with one message for both fields.

The error isn't tied to a field, so it goes in `root.server` and shows in an alert above the
fields, where a screen reader reads it as it appears. Focus goes back to the password, which is
what people retype.

```tsx live
import { z } from 'zod';

function LoginForm() {
  const schema = z.object({
    email: z.email('Enter your email address'),
    password: z.string().min(1, 'Enter your password'),
    remember: z.boolean(),
  });
  const form = useForm({
    schema,
    defaultValues: { email: '', password: '', remember: false },
  });
  const [welcome, setWelcome] = useState('');
  const serverError = form.formState.errors.root?.server;

  // Stands in for your sign-in request.
  const signIn = (email: string, password: string) =>
    new Promise<boolean>(resolve =>
      setTimeout(
        () =>
          resolve(email === 'ada@example.com' && password === 'correct horse'),
        800
      )
    );

  return (
    <Box>
      <Title as="h3" textSize="4">
        Sign in
      </Title>
      <Form
        form={form}
        aria-label="Sign in"
        onSubmit={async values => {
          setWelcome('');
          if (await signIn(values.email, values.password)) {
            setWelcome(`Signed in as ${values.email}.`);
            return;
          }
          form.setError('root.server', {
            message: "That email and password don't match. Try again.",
          });
          form.setFocus('password', { shouldSelect: true });
        }}
      >
        {serverError && (
          <Notification color="danger" role="alert">
            {serverError.message}
          </Notification>
        )}
        <Input
          bind={form.field('email')}
          label="Email"
          type="email"
          autoComplete="username"
        />
        <PasswordInput
          bind={form.field('password')}
          label="Password"
          autoComplete="current-password"
        />
        <Field>
          <Checkbox bind={form.field('remember')}>Keep me signed in</Checkbox>
        </Field>
        <FormSubmit color="primary" isFullwidth>
          Sign in
        </FormSubmit>
        <Paragraph mt="3" role="status">
          {welcome}
        </Paragraph>
      </Form>
    </Box>
  );
}
```

- `autoComplete="username"` on the email and `current-password` on the password are what a
  password manager looks for.
- [`PasswordInput`](../../../../api/form/passwordinput.md#with-bestax-forms) has the show and hide toggle.
- The button shows as loading while the request is out, and a second press does nothing.
- A real app goes to another page once it's signed in. This one stays, so the password is still
  in the field.

## Signup

A signup has a rule across two fields, the confirmation, and a rule only the server knows, whether
the email is free. The first is a `refine` on the schema with a `path`, so the error shows on the
confirmation. The second comes back from the request and goes on the email with `setError`, which
also moves focus there.

`taken@example.com` is taken.

Saying so tells whoever is asking that the address has an account, which the login above takes
care not to. That's a common trade, made for the person who forgot they signed
up. Where it matters, answer the same either way, "Check your email to finish", and let the email
say which it was.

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
    <Box>
      <Title as="h3" textSize="4">
        Create your account
      </Title>
      <Form
        form={form}
        aria-label="Create your account"
        onSubmit={async values => {
          setCreated('');
          const reply = await signUp(values.email);
          if (!reply.ok) {
            form.setError(
              'email',
              {
                message: 'That email already has an account. Sign in instead?',
              },
              { shouldFocus: true }
            );
            return;
          }
          setCreated(
            `Welcome, ${values.name}. Check ${values.email} to finish.`
          );
          form.reset();
        }}
      >
        <Input bind={form.field('name')} label="Name" autoComplete="name" />
        <Input
          bind={form.field('email')}
          label="Email"
          type="email"
          autoComplete="email"
        />
        <Columns>
          <Column sizeTablet="half">
            <PasswordInput
              bind={form.field('password', { rules: { deps: ['confirm'] } })}
              label="Password"
              message="At least 8 characters"
              autoComplete="new-password"
            />
          </Column>
          <Column sizeTablet="half">
            <PasswordInput
              bind={form.field('confirm')}
              label="Password again"
              autoComplete="new-password"
            />
          </Column>
        </Columns>
        <Field>
          <Checkbox bind={form.field('terms')}>
            I accept the terms of service
          </Checkbox>
        </Field>
        <FormSubmit color="primary" isFullwidth>
          Create account
        </FormSubmit>
        <Paragraph mt="3" role="status">
          {created}
        </Paragraph>
      </Form>
    </Box>
  );
}
```

- Both passwords are `autoComplete="new-password"`, so a password manager offers to make one and
  fills both.
- The password's rule is in its help text before anyone breaks it.
- `rules.deps` on the password checks the confirmation again when the password changes, so fixing
  either one clears a mismatch.
- `form.reset()` after the account is made takes the passwords out of the form, and with them out
  of the page.
