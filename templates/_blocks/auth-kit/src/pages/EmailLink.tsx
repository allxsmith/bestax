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
import { Button, Icon, Input, Strong } from '@allxsmith/bestax-bulma';
import { authApi, needsSecondFactor } from '../api/auth.ts';
import { demoApi } from '../api/demo.ts';
import {
  AccountRow,
  AuthLayout,
  BackLink,
  FormError,
} from '../components/AuthLayout.tsx';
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
        icon="envelope-circle-check"
        title="Check your email"
        intro={
          <>
            If <Strong>{result.email}</Strong> has an account, a sign-in link is
            on its way. It works once, for 15 minutes.
          </>
        }
        footer={<BackLink to="/sign-in">Back to sign in</BackLink>}
      >
        <DemoInbox messages={result.inbox} limit={1} />
      </AuthLayout>
    );
  }
  return (
    <AuthLayout
      icon="link"
      title="Email me a sign-in link"
      intro="No password needed: open the link we send and you're in."
      footer={<BackLink to="/sign-in">Back to sign in</BackLink>}
    >
      <FormError error={result?.error} />
      <Form method="post">
        <Input
          label="Email"
          name="email"
          type="email"
          iconLeftName="envelope"
          autoComplete="email"
          required
        />
        <Button type="submit" color="primary" isFullwidth isLoading={busy}>
          <Icon name="paper-plane" />
          <span>Send the link</span>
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
    // The second step keeps where the link was going, so if it runs out,
    // signing in again still goes there.
    if (needsSecondFactor(result))
      return redirect(
        result.next
          ? `/sign-in/two-factor?next=${encodeURIComponent(result.next)}`
          : '/sign-in/two-factor'
      );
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
        icon="link-slash"
        tone="danger"
        title="This link can't be used"
        footer={<Link to="/sign-in/link">Send a new link</Link>}
      >
        <FormError error={link.error} />
      </AuthLayout>
    );
  }
  return (
    <AuthLayout
      icon="link"
      title="Sign in with this link"
      intro="This link signs in once. Press the button to use it."
    >
      <AccountRow email={link.email} />
      <FormError error={result?.error} />
      <Form method="post">
        <input type="hidden" name="token" value={link.token} />
        <Button type="submit" color="primary" isFullwidth isLoading={busy}>
          <Icon name="right-to-bracket" />
          <span>Sign in</span>
        </Button>
      </Form>
    </AuthLayout>
  );
}
