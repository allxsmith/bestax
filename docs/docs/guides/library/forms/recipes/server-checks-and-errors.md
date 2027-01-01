---
title: Server Checks and Errors
sidebar_label: Server Checks and Errors
sidebar_position: 2
description: A username checked against the server while you type, without stale answers, and field errors from a server put back on the fields they belong to.
---

# Server Checks and Errors

Some rules live on the server: a username is taken, a promo code has expired. A form can ask
while the user types, and it has to listen when the answer comes back with the submit.

## A Check While You Type

A username field that asks the server whether the name is free. This is what makes it behave.

- **It waits for a pause.** The request goes out once the typing stops for a moment, not on every
  key.
- **A late answer is dropped.** Replies don't arrive in the order the requests left. Each request
  remembers whether a newer one has started, and an answer to an old question is thrown away. The
  server here takes longest over the shortest names. Type `ada`, wait for "Checking…", then add
  `-l`: the answer for `ada-l` comes back first, and the late one for `ada` never shows.
- **The submit asks again.** The check while typing is a courtesy, and worth a rate limit on the
  server, since it answers anyone. The name can be taken between
  the check and the submit, so the request that creates the account is the one that counts.

`ada`, `grace` and `admin` are taken.

```tsx live
import { useWatch } from 'react-hook-form';
import { z } from 'zod';

function UsernameForm() {
  const schema = z.object({
    username: z
      .string()
      .min(3, 'Use at least 3 characters')
      .regex(/^[a-z0-9-]+$/, 'Use lowercase letters, numbers and dashes'),
  });
  const form = useForm({ schema, defaultValues: { username: '' } });
  const username = useWatch({ control: form.control, name: 'username' });
  const [check, setCheck] = useState('');
  const [heard, setHeard] = useState('');
  const [claimed, setClaimed] = useState('');

  // Stands in for your API. The shortest names take longest, so replies cross.
  const isTaken = (name: string) =>
    new Promise<boolean>(resolve =>
      setTimeout(
        () => resolve(['ada', 'grace', 'admin'].includes(name)),
        name.length > 3 ? 300 : 2000
      )
    );

  useEffect(() => {
    setCheck('');
    setHeard('');
    if (!schema.shape.username.safeParse(username).success) return;
    // Set by the cleanup below once a newer value has replaced this one.
    let stale = false;
    const timer = setTimeout(async () => {
      setCheck('Checking…');
      const taken = await isTaken(username);
      if (stale) return;
      if (taken) {
        const message = `${username} is taken. Try another.`;
        setCheck('');
        form.setError('username', { type: 'taken', message });
        // The field shows it. This says it, since focus is already there.
        setHeard(message);
      } else {
        setCheck(`${username} is free.`);
      }
    }, 400);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [username]);

  return (
    <Form
      form={form}
      aria-label="Pick a username"
      onSubmit={async values => {
        setCheck('');
        setClaimed('');
        // The check that counts.
        const taken = await isTaken(values.username);
        // A check from the typing may have answered meanwhile. This one replaces it.
        setCheck('');
        if (taken) {
          const message = `${values.username} is taken. Try another.`;
          form.setError(
            'username',
            { type: 'taken', message },
            { shouldFocus: true }
          );
          setHeard(message);
          return;
        }
        setClaimed(`You're ${values.username} now.`);
      }}
    >
      <Input
        bind={form.field('username')}
        label="Username"
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        message="Lowercase letters, numbers and dashes"
        onChange={() => {
          // An answer about the old name says nothing about the new one.
          if (form.getFieldState('username').error?.type === 'taken') {
            form.clearErrors('username');
          }
        }}
      />
      <Paragraph role="status" textColor="success">
        {check}
      </Paragraph>
      <Span role="status" visibility="sr-only">
        {heard}
      </Span>
      <FormSubmit color="primary">Claim it</FormSubmit>
      <Paragraph mt="3" role="status">
        {claimed}
      </Paragraph>
    </Form>
  );
}
```

- The answer is in a `role="status"` element, so a screen reader hears "ada-l is free" without
  focus moving. A taken name goes on the field itself with `setError`, which draws it in the
  danger color and makes the message the input's description. A description that changes while
  focus is in the field often isn't read, so the same words go in a status element that only a
  screen reader gets.
- An error set with `setError` belongs to the value it was about. Typing clears it here, since the
  form doesn't check a field on change until the first submit.
- The effect's cleanup is the guard against stale answers while typing. It runs when the name
  changes, before the next effect, so `stale` is true for every request but the newest.
- The schema is inside the component here because a live example is one function. In an app it
  sits outside the component.

## Errors from the Server

A server that validates sends back more than one kind of bad news: errors that belong to a field,
errors that belong to the whole form, and no answer at all. Put each where the user will look for
it.

The server here returns `fieldErrors`, keyed by field name, the shape most APIs use. The loop
puts each one on its field and moves focus to the first. An error for a field the form doesn't
have, and a request that fails outright, go in `root.server` and show in an alert. The promo code
here trips one: the server answers about the `plan` it would change, a field this form doesn't have.

Submit it as it is, then fix the fields it marks and clear the promo code. Turn the switch on to lose the connection.

```tsx live
import { z } from 'zod';

function AccountForm() {
  const schema = z.object({
    email: z.email('Enter an email address'),
    handle: z.string().min(3, 'Use at least 3 characters'),
    promo: z.string(),
    offline: z.boolean(),
  });
  const form = useForm({
    schema,
    defaultValues: {
      email: 'taken@example.com',
      handle: 'admin',
      promo: 'SPRING',
      offline: false,
    },
  });
  const [saved, setSaved] = useState('');
  const serverError = form.formState.errors.root?.server;
  const fields = ['email', 'handle', 'promo'] as const;

  // Stands in for your API, which validates again and knows more than the form.
  const save = (values: { email: string; handle: string; promo: string }) =>
    new Promise<{ fieldErrors?: Record<string, string> }>(resolve =>
      setTimeout(() => {
        const fieldErrors: Record<string, string> = {};
        if (values.email === 'taken@example.com')
          fieldErrors.email = 'That email is already in use';
        if (values.handle === 'admin')
          fieldErrors.handle = "That handle isn't available";
        if (values.promo === 'SPRING')
          fieldErrors.plan = "The SPRING code doesn't apply to your plan";
        resolve(Object.keys(fieldErrors).length ? { fieldErrors } : {});
      }, 900)
    );

  return (
    <Form
      form={form}
      aria-label="Account details"
      onSubmit={async ({ offline, ...values }) => {
        setSaved('');
        try {
          if (offline) throw new Error('Network error');
          const { fieldErrors = {} } = await save(values);
          const known = fields.filter(name => fieldErrors[name]);
          known.forEach((name, index) =>
            form.setError(
              name,
              { type: 'server', message: fieldErrors[name] },
              { shouldFocus: index === 0 }
            )
          );
          const unknown = Object.keys(fieldErrors).filter(
            name => !known.some(field => field === name)
          );
          if (unknown.length) {
            form.setError('root.server', {
              message: unknown.map(name => fieldErrors[name]).join(' '),
            });
          }
          if (!known.length && !unknown.length) setSaved('Saved.');
        } catch {
          form.setError('root.server', {
            message:
              "We couldn't reach the server. Your changes aren't saved yet.",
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
        label="Email"
        type="email"
        autoComplete="email"
      />
      <Input
        bind={form.field('handle')}
        label="Handle"
        autoComplete="username"
        autoCapitalize="none"
      />
      <Input bind={form.field('promo')} label="Promo code" message="Optional" />
      <Field>
        <Switch bind={form.field('offline')}>Lose the connection</Switch>
      </Field>
      <FormSubmit color="primary">Save</FormSubmit>
      <Paragraph mt="3" role="status">
        {saved}
      </Paragraph>
    </Form>
  );
}
```

- A server error on a field goes when that field changes, and a `root` error goes on the next
  submit. Neither blocks the submit: the form sends again and the server answers again.
- Only names the form knows are passed to `setError`. A server can name a field the form doesn't
  show, and that message still has to be seen.
- The form keeps what was typed when the request fails, so trying again is one press.
