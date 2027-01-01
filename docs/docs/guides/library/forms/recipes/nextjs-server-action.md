---
title: Next.js Server Action
sidebar_label: Next.js Server Action
sidebar_position: 5
description: A bestax-forms form that submits to a Next.js Server Action, with one zod schema shared by the browser and the server, and the server's errors shown on the fields.
---

# Next.js Server Action

A form in a Next.js App Router app that saves through a Server Action. The browser checks the
values so the user hears about a mistake at once. The server checks them again with the same
schema, because a Server Action is a public endpoint: anyone can post to it without going through
your form.

A Server Action can't run in this page's preview, so this recipe is code to read. It follows React
Hook Form's [Server Actions guide](https://react-hook-form.com/advanced-usage/server-actions) and
Next.js's [Server Actions guide](https://nextjs.org/docs/app/guides/server-actions), which are the
places to check when either moves on.

## The Schema, Shared

One file, with no `'use client'` and no `'use server'`, so both sides can import it. It also says
what the action answers with.

```ts title="app/profile/schema.ts"
import { z } from 'zod';

export const profileSchema = z.object({
  name: z
    .string()
    .min(1, 'Enter your name')
    .max(80, 'Keep it under 80 characters'),
  handle: z
    .string()
    .min(3, 'Use at least 3 characters')
    .max(30, 'Keep it under 30 characters')
    .regex(/^[a-z0-9-]+$/, 'Use lowercase letters, numbers and dashes'),
  bio: z.string().max(160, 'Keep it under 160 characters'),
});

export type ProfileValues = z.output<typeof profileSchema>;

export type ProfileState =
  | { status: 'idle' }
  | { status: 'success' }
  | {
      status: 'error';
      /** For a failure that isn't one field's. */
      message?: string;
      fieldErrors?: Partial<Record<keyof ProfileValues, string>>;
    };
```

## The Action

The action takes the previous state, which `useActionState` passes first, and the values. The
values are typed `unknown`: the browser's check proves nothing here.

```ts title="app/profile/actions.ts"
'use server';

import { profileSchema, type ProfileState, type ProfileValues } from './schema';
// Yours: the session check and the database.
import { requireUser } from '@/lib/auth';
import { db } from '@/lib/db';

export async function updateProfile(
  _previous: ProfileState,
  input: unknown
): Promise<ProfileState> {
  // Who is asking? The page that renders the form being private isn't a check.
  const user = await requireUser();

  // The same schema the form used, run again on what actually arrived.
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Partial<Record<keyof ProfileValues, string>> = {};
    for (const issue of parsed.error.issues) {
      const name = issue.path[0];
      // No field to put it on: what arrived wasn't the form's shape at all.
      if (name !== 'name' && name !== 'handle' && name !== 'bio') {
        return { status: 'error', message: "That didn't save. Try again." };
      }
      fieldErrors[name] ??= issue.message;
    }
    return { status: 'error', fieldErrors };
  }

  // What only the server knows. The database's unique constraint on the handle
  // is the check: it holds when two requests ask for one handle at once.
  const saved = await db.profile.update(user.id, parsed.data);
  if (saved === 'handle-taken') {
    return {
      status: 'error',
      fieldErrors: { handle: 'That handle is taken' },
    };
  }
  return { status: 'success' };
}
```

- A failure the user can fix is returned, not thrown. A thrown error goes to the nearest error
  boundary, not to the form.
- The answer is sent to the browser, so it holds messages and nothing from the database.
- A schema checks the shape of the values. Whether this user may change this profile is the
  session's to say, which is why the action updates `user.id` and takes no id from the form.

## The Form

`useActionState` gives the action's last answer, a function that calls it, and whether a call is
out. `Form` runs the schema first, so `onSubmit` only fires with valid values, and hands them to
the action inside a transition. The server's field errors go to the form through React Hook Form's
`errors` option, which wants the same object until the answer changes, hence the `useMemo`.

```tsx title="app/profile/profile-form.tsx"
'use client';

import {
  startTransition,
  useActionState,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type { FieldErrors } from 'react-hook-form';
import {
  Notification,
  Paragraph,
  Input,
  TextArea,
} from '@allxsmith/bestax-bulma';
import { Form, FormSubmit, useForm } from '@allxsmith/bestax-forms';
import { updateProfile } from './actions';
import { profileSchema, type ProfileState, type ProfileValues } from './schema';

const idle: ProfileState = { status: 'idle' };

export function ProfileForm({ profile }: { profile: ProfileValues }) {
  const [state, save, isSaving] = useActionState(updateProfile, idle);

  // The server's answer, in the shape the form keeps errors in.
  const serverErrors = useMemo(() => {
    if (state.status !== 'error' || !state.fieldErrors) return undefined;
    const errors: FieldErrors<ProfileValues> = {};
    for (const [name, message] of Object.entries(state.fieldErrors)) {
      errors[name as keyof ProfileValues] = { type: 'server', message };
    }
    return errors;
  }, [state]);

  const form = useForm({
    schema: profileSchema,
    defaultValues: profile,
    errors: serverErrors,
  });

  // Said in a status line that's always on the page, so a screen reader hears
  // it each time. Each answer is a new object, so each save says it again.
  const [saved, setSaved] = useState('');
  useEffect(() => {
    setSaved(state.status === 'success' ? 'Profile saved.' : '');
  }, [state]);

  return (
    <Form
      form={form}
      aria-label="Your profile"
      onInvalid={() => setSaved('')}
      onSubmit={values => {
        setSaved('');
        startTransition(() => save(values));
      }}
    >
      {state.status === 'error' && state.message && (
        <Notification color="danger" role="alert">
          {state.message}
        </Notification>
      )}
      <Input bind={form.field('name')} label="Name" autoComplete="name" />
      <Input
        bind={form.field('handle')}
        label="Handle"
        autoComplete="username"
        autoCapitalize="none"
        message="Lowercase letters, numbers and dashes"
      />
      <TextArea
        bind={form.field('bio')}
        label="Bio"
        message="Up to 160 characters"
      />
      <FormSubmit color="primary" isLoading={isSaving}>
        Save profile
      </FormSubmit>
      <Paragraph mt="3" role="status">
        {saved}
      </Paragraph>
    </Form>
  );
}
```

- `isLoading={isSaving}` is what shows the wait. `onSubmit` returns as soon as the transition
  starts, so the form's own `isSubmitting` is over before the server answers.
- A server error on a field goes when the user edits that field, and the form moves focus to the
  first field the server turned down.
- The action gets a plain object, the values `onSubmit` was given, not a `FormData`.
- This form needs JavaScript in the browser. For one that also works before the page hydrates,
  use a native `<form action>` with `FormData`, as Next.js's
  [Forms guide](https://nextjs.org/docs/app/guides/forms) shows.

## What the Server Still Does

- **Validates again,** with the shared schema, which is why each string in it has a longest
  length. The browser's validation is for the user's
  convenience, and a request can skip it.
- **Checks the session** inside the action, every time.
- **Returns only what the form shows.**
