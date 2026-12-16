import {
  Form,
  Link,
  useActionData,
  useLoaderData,
  useNavigation,
  useSearchParams,
  type ActionFunctionArgs,
  type LoaderFunctionArgs,
} from 'react-router';
import { Button, Icon } from '@allxsmith/bestax-bulma';
import { authApi } from '../api/auth.ts';
import type { OutboxMessage } from '../api/demo.ts';
import {
  AccountRow,
  AuthLayout,
  BackLink,
  Callout,
  FormError,
} from '../components/AuthLayout.tsx';
import { DemoInbox } from '../components/DemoInbox.tsx';
import { errorMessage } from '../errors.ts';

// A password lock: too many wrong passwords pause them for a while
// (mocks/lockout.ts). The sign-in form shows this the moment a lock starts,
// with the demo inbox, and it has an address of its own too, for the page
// viewer, with nothing in the inbox. It says the same whether or not the
// email has an account.

export function AccountLocked({
  inbox,
}: {
  // What the lock sent, for the demo inbox.
  inbox?: OutboxMessage[] | null;
}) {
  // The passkey keeps ?next=, so it lands where the password would have.
  const [params] = useSearchParams();
  const next = params.get('next');
  const keepNext = next ? `?next=${encodeURIComponent(next)}` : '';
  const busy = useNavigation().state === 'submitting';
  return (
    <AuthLayout
      icon="lock"
      tone="warning"
      title="Your account is locked"
      intro="Too many wrong passwords. To keep it safe, password sign-in is paused for 15 minutes."
      footer={<BackLink to={`/sign-in${keepNext}`}>Back to sign in</BackLink>}
    >
      <Callout icon="envelope" tone="warning" mb="5" data-testid="locked">
        We emailed the address, with a link that unlocks it now if the account
        has a password. A passkey still signs in while it's locked.
      </Callout>
      <Form method="post" action={`/sign-in${keepNext}`}>
        <Button
          type="submit"
          name="intent"
          value="passkey"
          color="primary"
          isFullwidth
          isLoading={busy}
          data-testid="locked-passkey"
        >
          <Icon name="fingerprint" />
          <span>Sign in with a passkey</span>
        </Button>
      </Form>
      <Button as={Link} to="/forgot-password" isFullwidth mt="3">
        <Icon name="key" />
        <span>Reset your password</span>
      </Button>
      <DemoInbox messages={inbox} limit={1} />
    </AuthLayout>
  );
}

// The link the lock emails. It shows whose account it unlocks, and a button
// that uses it, so a mail scanner that follows links can't spend it.
export async function unlockLoader({ request }: LoaderFunctionArgs) {
  const token = new URL(request.url).searchParams.get('token') ?? '';
  try {
    return { token, ...(await authApi.unlockLink(token)) };
  } catch (error) {
    return { token, error: errorMessage(error) };
  }
}

export async function unlockAction({ request }: ActionFunctionArgs) {
  const form = await request.formData();
  try {
    await authApi.unlock(String(form.get('token') ?? ''));
    return { unlocked: true as const };
  } catch (error) {
    return { error: errorMessage(error) };
  }
}

export function UnlockAccount() {
  const link = useLoaderData<typeof unlockLoader>();
  const result = useActionData<typeof unlockAction>();
  const busy = useNavigation().state === 'submitting';
  // Before the link's own state: the loader runs again after the press, on
  // the link now spent.
  if (result && 'unlocked' in result) {
    return (
      <AuthLayout
        icon="lock-open"
        tone="success"
        title="Your account is unlocked"
      >
        <Callout
          icon="circle-check"
          tone="success"
          title="Password sign-in is back on"
          mb="5"
          role="status"
          data-testid="notice"
        >
          If the wrong passwords weren't yours, someone may be guessing it.
          Choose a new one to be safe.
        </Callout>
        <Button as={Link} to="/sign-in" color="primary" isFullwidth>
          <Icon name="right-to-bracket" />
          <span>Go to sign in</span>
        </Button>
        <Button as={Link} to="/forgot-password" isFullwidth mt="3">
          <Icon name="key" />
          <span>Choose a new password</span>
        </Button>
      </AuthLayout>
    );
  }
  if ('error' in link) {
    return (
      <AuthLayout
        icon="link-slash"
        tone="danger"
        title="This link can't be used"
        footer={<BackLink to="/sign-in">Back to sign in</BackLink>}
      >
        <FormError error={link.error} />
      </AuthLayout>
    );
  }
  return (
    <AuthLayout
      icon="lock-open"
      title="Unlock your account"
      intro="This link turns password sign-in back on, once. Press the button to use it."
    >
      <AccountRow name={link.name} email={link.email} />
      <FormError error={result?.error} />
      <Form method="post">
        <input type="hidden" name="token" value={link.token} />
        <Button type="submit" color="primary" isFullwidth isLoading={busy}>
          <Icon name="lock-open" />
          <span>Unlock my account</span>
        </Button>
      </Form>
    </AuthLayout>
  );
}
