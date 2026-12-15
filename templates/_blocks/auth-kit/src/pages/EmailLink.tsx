import {
  Form,
  Link,
  redirect,
  useActionData,
  useLoaderData,
  useNavigation,
  type ActionFunctionArgs,
  type LoaderFunctionArgs,
} from 'react-router';
import { Button, Input, Paragraph, Strong } from '@allxsmith/bestax-bulma';
import { authApi, needsSecondFactor } from '../api/auth.ts';
import { demoApi } from '../api/demo.ts';
import { AuthLayout, FormError } from '../components/AuthLayout.tsx';
import { DemoInbox } from '../components/DemoInbox.tsx';
import { errorMessage } from '../errors.ts';
import { syncPasskeys } from '../passkeys.ts';
import { safeNext } from '../session.ts';

// Sign in with a link sent by email: ask for one, then open it.

export async function emailLinkAction({ request }: ActionFunctionArgs) {
  const form = await request.formData();
  const next = new URL(request.url).searchParams.get('next');
  try {
    const { email } = await authApi.emailSignInLink(
      String(form.get('email') ?? ''),
      next
    );
    return { email, inbox: await demoApi.outbox(email) };
  } catch (error) {
    return { error: errorMessage(error) };
  }
}

export function EmailLink() {
  const result = useActionData<typeof emailLinkAction>();
  const busy = useNavigation().state === 'submitting';
  if (result && 'email' in result) {
    return (
      <AuthLayout
        title="Check your email"
        footer={<Link to="/sign-in">Back to sign in</Link>}
      >
        <Paragraph>
          If <Strong>{result.email}</Strong> has an account, a sign-in link is
          on its way. It works once, for 15 minutes.
        </Paragraph>
        <DemoInbox messages={result.inbox} limit={1} />
      </AuthLayout>
    );
  }
  return (
    <AuthLayout
      title="Email me a sign-in link"
      intro="No password needed: open the link we send and you're in."
      footer={<Link to="/sign-in">Back to sign in</Link>}
    >
      <FormError error={result?.error} />
      <Form method="post">
        <Input
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          required
        />
        <Button type="submit" color="primary" isFullWidth isLoading={busy}>
          Send the link
        </Button>
      </Form>
    </AuthLayout>
  );
}

// The link's page shows who it signs in, and a button that uses it. Opening
// the link alone uses nothing, so a mail scanner that follows links can't
// spend it.
export async function confirmEmailLinkLoader({ request }: LoaderFunctionArgs) {
  const token = new URL(request.url).searchParams.get('token') ?? '';
  try {
    return { token, ...(await authApi.signInLink(token)) };
  } catch (error) {
    return { token, error: errorMessage(error) };
  }
}

export async function confirmEmailLinkAction({ request }: ActionFunctionArgs) {
  const form = await request.formData();
  try {
    const result = await authApi.confirmSignInLink(
      String(form.get('token') ?? '')
    );
    if (needsSecondFactor(result)) return redirect('/sign-in/two-factor');
    syncPasskeys(result.passkeys);
    return redirect(safeNext(result.next));
  } catch (error) {
    return { error: errorMessage(error) };
  }
}

export function ConfirmEmailLink() {
  const link = useLoaderData<typeof confirmEmailLinkLoader>();
  const result = useActionData<typeof confirmEmailLinkAction>();
  const busy = useNavigation().state === 'submitting';
  if ('error' in link) {
    return (
      <AuthLayout
        title="This link can't be used"
        footer={<Link to="/sign-in/link">Send a new link</Link>}
      >
        <FormError error={link.error} />
      </AuthLayout>
    );
  }
  return (
    <AuthLayout title="Sign in with this link">
      <Paragraph mb="4">
        Sign in as <Strong>{link.email}</Strong>?
      </Paragraph>
      <FormError error={result?.error} />
      <Form method="post">
        <input type="hidden" name="token" value={link.token} />
        <Button type="submit" color="primary" isFullWidth isLoading={busy}>
          Sign in
        </Button>
      </Form>
    </AuthLayout>
  );
}
