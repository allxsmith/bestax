import { useState } from 'react';
import {
  Form,
  Link,
  redirect,
  useActionData,
  useLoaderData,
  useNavigation,
  useSearchParams,
  type ActionFunctionArgs,
} from 'react-router';
import type { AuthenticationResponseJSON } from '@simplewebauthn/browser';
import {
  Button,
  Buttons,
  Icon,
  Input,
  PasswordInput,
  Span,
  Strong,
} from '@allxsmith/bestax-bulma';
import { authApi, needsSecondFactor } from '../api/auth.ts';
import { ApiError } from '../api/client.ts';
import { demoApi, type DemoAccount } from '../api/demo.ts';
import {
  AuthLayout,
  Callout,
  FormError,
  FormNotice,
  OrDivider,
} from '../components/AuthLayout.tsx';
import { authConfig, teamName } from '../config.ts';
import { errorMessage } from '../errors.ts';
import {
  finishPasskeySignIn,
  signInWithPasskey,
  syncPasskeys,
  usePasskeyAutofill,
} from '../passkeys.ts';
import { safeNext } from '../session.ts';
import { AccountLocked } from './Lockout.tsx';

// Three ways in through one action: a password, the passkey button, and a
// passkey picked from the email field's autofill list.
// The sign-in's ?next=, and nothing else from its address, for the next
// step to keep.
function keepNextOf(request: Request) {
  const next = new URL(request.url).searchParams.get('next');
  return next ? `?next=${encodeURIComponent(next)}` : '';
}

// The demo account the page offers: the first whose seeded password still
// signs in with nothing more to do, so one without two-factor on. A real backend
// has no demo accounts, and the page then offers none.
export async function signInLoader() {
  const accounts = await demoApi.accounts().catch(() => null);
  const demo = accounts?.find(
    account => account.password && !account.hasTwoFactor
  );
  return { demo: demo ?? null };
}

export async function signInAction({ request }: ActionFunctionArgs) {
  const form = await request.formData();
  const intent = form.get('intent');
  try {
    if (intent === 'autofill') {
      // The browser already handed over the passkey; the API checks it.
      const response = JSON.parse(
        String(form.get('response'))
      ) as AuthenticationResponseJSON;
      await finishPasskeySignIn(response, String(form.get('rpID')), true);
    } else if (intent === 'passkey') {
      await signInWithPasskey(request.signal);
    } else {
      const result = await authApi.signInWithPassword({
        email: String(form.get('email') ?? ''),
        password: String(form.get('password') ?? ''),
      });
      // Two-factor is on: the second factor gets its own page, which keeps
      // ?next=.
      if (needsSecondFactor(result)) {
        return redirect(`/sign-in/two-factor${keepNextOf(request)}`);
      }
      syncPasskeys(result.passkeys);
    }
  } catch (error) {
    // Too many wrong passwords: the locked page, with what the lock emailed
    // in the demo inbox.
    if (error instanceof ApiError && error.code === 'password_locked') {
      const email = String(form.get('email') ?? '');
      const inbox = await demoApi.outbox(email).catch(() => null);
      return { locked: true as const, inbox };
    }
    return { error: errorMessage(error) };
  }
  return redirect(safeNext(new URL(request.url).searchParams.get('next')));
}

// What to sign in with, said where the visitor is about to type it, and a
// button that types it for them.
function DemoAccountNotice({
  demo,
  fills,
  onUse,
}: {
  demo: DemoAccount;
  // How many times the button has filled the form.
  fills: number;
  onUse: () => void;
}) {
  return (
    <Callout
      icon="flask"
      tone="info"
      title="Try the demo"
      mb="4"
      data-testid="demo-account"
    >
      Sign in with{' '}
      <Strong style={{ overflowWrap: 'anywhere' }}>{demo.email}</Strong> and the
      password <Strong>{demo.password}</Strong>.{' '}
      <Button
        type="button"
        size="small"
        ml="1"
        onClick={onUse}
        data-testid="use-demo-account"
      >
        Fill it in
      </Button>
      {/* Said to a screen reader each time the button fills the form: a
          new element each time, so a second press is announced too. */}
      <Span role="status" visibility="sr-only">
        {fills > 0 && <Span key={fills}>Filled in. Press Sign in.</Span>}
      </Span>
    </Callout>
  );
}

export function SignIn() {
  const { demo } = useLoaderData<typeof signInLoader>();
  // How many times the demo account's button has filled the form. Each
  // press starts the fields again with it, over whatever was typed.
  const [fills, setFills] = useState(0);
  const filled = fills && demo ? demo : undefined;
  const result = useActionData<typeof signInAction>();
  const navigation = useNavigation();
  const intent =
    navigation.state === 'submitting' ? navigation.formData?.get('intent') : '';
  // Each answer from the action, a failed one included, starts autofill
  // again, so the list is there for the next try.
  usePasskeyAutofill(result);
  // The other ways in keep ?next=, so each lands where this one would.
  const [params] = useSearchParams();
  const next = params.get('next');
  const keepNext = next ? `?next=${encodeURIComponent(next)}` : '';
  // A two-factor sign-in that ran out of tries or time comes back here.
  const again =
    params.get('again') === 'attempts'
      ? 'Too many tries at the second step. Sign in again.'
      : params.get('again') === 'expired'
        ? 'That sign-in took too long. Sign in again.'
        : undefined;
  const notice =
    params.get('recovered') === 'done'
      ? 'Your account is recovered. Sign in with your new password, then set up two-factor and a passkey again.'
      : undefined;
  // Signed out by the idle timeout.
  const timedOut = !result && params.get('timedout') === '1';
  // Signed out because an owner took the account off the team.
  const removed = !result && params.get('removed') === '1';

  if (result && 'locked' in result)
    return <AccountLocked inbox={result.inbox} />;

  return (
    <AuthLayout
      title="Sign in"
      intro={`Welcome back to ${authConfig.appName}.`}
      footer={
        <>
          New here? <Link to="/sign-up">Create an account</Link>
        </>
      }
    >
      <FormError error={result?.error ?? again} />
      <FormNotice notice={result ? undefined : notice} />
      {timedOut && (
        <Callout
          icon="stopwatch"
          tone="info"
          mb="4"
          role="status"
          data-testid="notice"
        >
          You were away for a while, so we signed you out to keep your account
          safe. Sign in to pick up where you left off.
        </Callout>
      )}
      {removed && (
        <Callout
          icon="user-xmark"
          tone="info"
          title={`You're no longer on ${teamName()}`}
          mb="4"
          role="status"
          data-testid="notice"
        >
          An owner removed you, so you're signed out and your account is gone.
          If that's a surprise, ask them to invite you again.
        </Callout>
      )}
      {demo && (
        <DemoAccountNotice
          demo={demo}
          fills={fills}
          onUse={() => setFills(fills + 1)}
        />
      )}
      <Form method="post">
        {/* The fields keep their own state, so the password is never put
            in the markup as typed. Filling in the demo account starts
            them again with its email and password. */}
        <Input
          key={`email-${fills}`}
          label="Email"
          name="email"
          type="email"
          iconLeftName="envelope"
          autoComplete="username webauthn"
          defaultValue={filled?.email}
          required
          data-testid="email"
        />
        <PasswordInput
          key={`password-${fills}`}
          defaultValue={filled?.password}
          label="Password"
          name="password"
          iconLeftName="lock"
          autoComplete="current-password"
          required
          message={<Link to="/forgot-password">Forgot your password?</Link>}
        />
        <Button
          type="submit"
          name="intent"
          value="password"
          color="primary"
          isFullwidth
          isLoading={intent === 'password'}
        >
          <Icon name="right-to-bracket" />
          <span>Sign in</span>
        </Button>
      </Form>
      <OrDivider>Or continue with</OrDivider>
      <Form method="post">
        <Button
          type="submit"
          name="intent"
          value="passkey"
          isFullwidth
          isLoading={intent === 'passkey' || intent === 'autofill'}
          data-testid="sign-in-passkey"
        >
          <Icon name="fingerprint" />
          <span>Sign in with a passkey</span>
        </Button>
      </Form>
      <Buttons mt="3">
        <Button as={Link} to={`/sign-in/link${keepNext}`} isFullwidth>
          <Icon name="envelope" />
          <span>Email me a sign-in link</span>
        </Button>
        <Button as={Link} to={`/sign-in/sso${keepNext}`} isFullwidth>
          <Icon name="building" />
          <span>Continue with SSO</span>
        </Button>
      </Buttons>
    </AuthLayout>
  );
}
