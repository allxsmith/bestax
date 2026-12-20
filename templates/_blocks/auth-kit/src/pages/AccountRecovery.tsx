import {
  Form,
  Link,
  redirect,
  useActionData,
  useLoaderData,
  useNavigation,
  useRevalidator,
  type ActionFunctionArgs,
  type LoaderFunctionArgs,
} from 'react-router';
import { useEffect } from 'react';
import {
  Button,
  Buttons,
  Icon,
  Input,
  PasswordInput,
  PinInput,
  Strong,
} from '@allxsmith/bestax-bulma';
import { authApi } from '../api/auth.ts';
import { demoApi } from '../api/demo.ts';
import {
  AuthLayout,
  BackLink,
  Callout,
  FormError,
} from '../components/AuthLayout.tsx';
import { DemoInbox } from '../components/DemoInbox.tsx';
import { errorMessage } from '../errors.ts';

// Account recovery, for someone who has lost every way in. The code goes to
// the account's email, and then the request waits a day, while the email
// offers a way to cancel it, before a new password can be set. Finishing
// takes off two-factor and every passkey.

export async function accountRecoveryLoader() {
  const recovery = await authApi.recovery();
  return {
    recovery,
    // Whether the hold is over, as of this load; the page loads again when
    // it ends.
    ready: recovery?.readyAt != null && recovery.readyAt <= Date.now(),
    demo: await demoApi.available(),
    inbox: recovery ? await demoApi.outbox(recovery.email) : null,
  };
}

export async function accountRecoveryAction({ request }: ActionFunctionArgs) {
  const form = await request.formData();
  try {
    switch (form.get('intent')) {
      case 'start':
        await authApi.startRecovery(String(form.get('email') ?? ''));
        return null;
      case 'verify':
        await authApi.verifyRecovery(String(form.get('code') ?? ''));
        return null;
      case 'restart':
        await authApi.restartRecovery();
        return null;
      case 'skip':
        await demoApi.skipRecoveryHold();
        return null;
      case 'complete':
        await authApi.completeRecovery(String(form.get('password') ?? ''));
        return redirect('/sign-in?recovered=done');
      default:
        return { error: 'Unknown request.' };
    }
  } catch (error) {
    return { error: errorMessage(error) };
  }
}

export function AccountRecovery() {
  const { recovery, ready, demo, inbox } =
    useLoaderData<typeof accountRecoveryLoader>();
  const result = useActionData<typeof accountRecoveryAction>();
  const intent = useNavigation().formData?.get('intent');
  const error = result && 'error' in result ? result.error : undefined;
  const revalidator = useRevalidator();

  // On hold: look again once the hold ends.
  useEffect(() => {
    if (!recovery?.readyAt || ready) return;
    const timer = setTimeout(
      () => void revalidator.revalidate(),
      Math.max(recovery.readyAt - Date.now(), 0) + 500
    );
    return () => clearTimeout(timer);
  }, [recovery?.readyAt, ready, revalidator]);

  const footer = <BackLink to="/sign-in">Back to sign in</BackLink>;

  if (!recovery) {
    return (
      <AuthLayout
        icon="life-ring"
        title="Recover your account"
        intro="Lost your password, your authenticator, your phone and your recovery codes? Start with your email address."
        footer={footer}
      >
        <FormError error={error} />
        <Form method="post">
          <Input
            label="Email"
            name="email"
            type="email"
            iconLeftName="envelope"
            autoComplete="email"
            required
          />
          <Button
            type="submit"
            name="intent"
            value="start"
            color="primary"
            isFullwidth
            isLoading={intent === 'start'}
          >
            <Icon name="paper-plane" />
            <span>Send a code</span>
          </Button>
        </Form>
      </AuthLayout>
    );
  }

  if (!recovery.verified) {
    return (
      <AuthLayout
        icon="envelope-circle-check"
        title="Check your email"
        intro={
          <>
            If <Strong>{recovery.email}</Strong> has an account, we sent it a
            six-digit code.
          </>
        }
        footer={footer}
      >
        <FormError error={error} />
        <Form method="post">
          <PinInput label="Code" name="code" length={6} required />
          <Buttons>
            <Button
              type="submit"
              name="intent"
              value="verify"
              color="primary"
              isLoading={intent === 'verify'}
            >
              <span>Continue</span>
              <Icon name="arrow-right" />
            </Button>
            <Button
              type="submit"
              name="intent"
              value="restart"
              formNoValidate
              color="ghost"
              isLoading={intent === 'restart'}
            >
              Use a different email
            </Button>
          </Buttons>
        </Form>
        <DemoInbox messages={inbox} limit={1} />
      </AuthLayout>
    );
  }

  if (!ready) {
    return (
      <AuthLayout
        icon="hourglass-half"
        tone="warning"
        title="Your request is on hold"
        footer={footer}
      >
        <Callout
          icon="clock"
          tone="warning"
          title={`Ready ${new Date(recovery.readyAt!).toLocaleString()}`}
          mb="4"
        >
          To protect your account, recovery waits a day. We emailed{' '}
          {recovery.email} a link to cancel it, so if someone else started this,
          the owner can stop it. Come back here after that time to choose a new
          password.
        </Callout>
        <FormError error={error} />
        {demo && (
          <Form method="post">
            <Buttons>
              <Button
                type="submit"
                name="intent"
                value="skip"
                isFullwidth
                isLoading={intent === 'skip'}
              >
                <Icon name="wand-magic-sparkles" />
                <span>Skip the wait (demo only)</span>
              </Button>
            </Buttons>
          </Form>
        )}
        <DemoInbox messages={inbox} limit={1} />
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      icon="key"
      title="Choose a new password"
      intro="Finishing turns off two-factor and removes your passkeys, and signs out every device. Set them up again once you're in."
      footer={footer}
    >
      <FormError error={error} />
      <Form method="post">
        <input
          type="email"
          name="username"
          autoComplete="username"
          value={recovery.email}
          readOnly
          hidden
        />
        <PasswordInput
          label="New password"
          name="password"
          iconLeftName="lock"
          autoComplete="new-password"
          minLength={10}
          required
          message="At least 10 characters."
        />
        <Button
          type="submit"
          name="intent"
          value="complete"
          color="primary"
          isFullwidth
          isLoading={intent === 'complete'}
        >
          <Icon name="life-ring" />
          <span>Recover my account</span>
        </Button>
      </Form>
    </AuthLayout>
  );
}

// The cancel link from the email recovery sends to the account.
export async function cancelRecoveryLoader({ request }: LoaderFunctionArgs) {
  const token = new URL(request.url).searchParams.get('token') ?? '';
  try {
    return { token, ...(await authApi.recoveryToCancel(token)) };
  } catch (error) {
    return { token, error: errorMessage(error) };
  }
}

export async function cancelRecoveryAction({ request }: ActionFunctionArgs) {
  const form = await request.formData();
  try {
    await authApi.cancelRecovery(String(form.get('token') ?? ''));
    return {
      notice: 'Recovery cancelled. Nothing about your account changed.',
    };
  } catch (error) {
    return { error: errorMessage(error) };
  }
}

export function CancelRecovery() {
  const link = useLoaderData<typeof cancelRecoveryLoader>();
  const result = useActionData<typeof cancelRecoveryAction>();
  const busy = useNavigation().state === 'submitting';
  const done = result && 'notice' in result;
  return (
    <AuthLayout
      icon={done ? 'shield-halved' : 'triangle-exclamation'}
      tone={done ? 'success' : 'danger'}
      title="Cancel account recovery"
      intro={
        'email' in link && !done ? (
          <>
            Someone asked to recover <Strong>{link.email}</Strong>. If it wasn't
            you, cancel it, then change your password.
          </>
        ) : undefined
      }
      footer={
        done ? undefined : <BackLink to="/sign-in">Go to sign in</BackLink>
      }
    >
      {/* Once cancelled, the loader runs again on a link now spent: its
          error isn't news. */}
      <FormError
        error={
          done
            ? undefined
            : 'error' in link
              ? link.error
              : result && 'error' in result
                ? result.error
                : undefined
        }
      />
      {done && (
        <>
          <Callout
            icon="circle-check"
            tone="success"
            title="Recovery cancelled"
            mb="4"
            role="status"
            data-testid="notice"
          >
            {result.notice}
          </Callout>
          <Button as={Link} to="/sign-in" color="primary" isFullwidth>
            <Icon name="right-to-bracket" />
            <span>Go to sign in</span>
          </Button>
        </>
      )}
      {'email' in link && !done && (
        <Form method="post">
          <input type="hidden" name="token" value={link.token} />
          <Button type="submit" color="danger" isFullwidth isLoading={busy}>
            <Icon name="shield-halved" />
            <span>Cancel the recovery</span>
          </Button>
        </Form>
      )}
    </AuthLayout>
  );
}
