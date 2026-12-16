import {
  Form,
  Link,
  useActionData,
  useLoaderData,
  useNavigation,
  type ActionFunctionArgs,
  type LoaderFunctionArgs,
} from 'react-router';
import {
  Button,
  Icon,
  Input,
  PasswordInput,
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

// A forgotten password: ask for a reset link, then choose a new password.

export async function forgotPasswordAction({ request }: ActionFunctionArgs) {
  const form = await request.formData();
  try {
    const { email } = await authApi.forgotPassword(
      String(form.get('email') ?? '')
    );
    return { email, inbox: await demoApi.outbox(email) };
  } catch (error) {
    return { error: errorMessage(error) };
  }
}

export function ForgotPassword() {
  const result = useActionData<typeof forgotPasswordAction>();
  const busy = useNavigation().state === 'submitting';
  if (result && 'email' in result) {
    return (
      <AuthLayout
        icon="envelope-circle-check"
        title="Check your email"
        intro={
          <>
            If <Strong>{result.email}</Strong> has an account, a link to choose
            a new password is on its way. It works once, for 30 minutes.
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
      icon="key"
      title="Reset your password"
      intro="Enter your email and we'll send you a link to choose a new password."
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

export async function resetPasswordLoader({ request }: LoaderFunctionArgs) {
  const token = new URL(request.url).searchParams.get('token') ?? '';
  try {
    return { token, ...(await authApi.passwordReset(token)) };
  } catch (error) {
    return { token, error: errorMessage(error) };
  }
}

// The page says the password changed itself, rather than sending the
// visitor on to sign in: a reset link works signed in as someone else too,
// and the sign-in page would send them on to the app.
export async function resetPasswordAction({ request }: ActionFunctionArgs) {
  const form = await request.formData();
  try {
    await authApi.resetPassword(
      String(form.get('token') ?? ''),
      String(form.get('password') ?? '')
    );
  } catch (error) {
    return { error: errorMessage(error) };
  }
  return { done: true as const };
}

export function ResetPassword() {
  const link = useLoaderData<typeof resetPasswordLoader>();
  const result = useActionData<typeof resetPasswordAction>();
  const busy = useNavigation().state === 'submitting';
  if (result && 'done' in result) {
    return (
      <AuthLayout
        icon="circle-check"
        tone="success"
        title="Your password is changed"
      >
        <Callout
          icon="circle-check"
          tone="success"
          title="Signed out everywhere"
          mb="4"
          role="status"
          data-testid="notice"
        >
          Every device signed in to the account is signed out. Sign in with the
          new password.
        </Callout>
        <Button as={Link} to="/sign-in" color="primary" isFullwidth>
          <Icon name="right-to-bracket" />
          <span>Sign in</span>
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
        footer={<Link to="/forgot-password">Send a new link</Link>}
      >
        <FormError error={link.error} />
      </AuthLayout>
    );
  }
  return (
    <AuthLayout
      icon="key"
      title="Choose a new password"
      intro={
        <>
          For <Strong>{link.email}</Strong>.{' '}
          {link.afterUndo
            ? 'Someone else may know the old one.'
            : 'Every device signed in to this account will be signed out.'}
        </>
      }
    >
      {link.afterUndo && (
        <Callout
          icon="circle-check"
          tone="success"
          title="Your old email is back"
          mb="4"
          role="status"
          data-testid="notice"
        >
          Every device is signed out. After the new password, check the
          account's passkeys and two-factor.
        </Callout>
      )}
      <FormError
        error={result && 'error' in result ? result.error : undefined}
      />
      <Form method="post">
        <input type="hidden" name="token" value={link.token} />
        {/* The email, for a password manager saving the new password. */}
        <input
          type="email"
          name="username"
          autoComplete="username"
          value={link.email}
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
        <Button type="submit" color="primary" isFullwidth isLoading={busy}>
          <Icon name="key" />
          <span>Save the new password</span>
        </Button>
      </Form>
    </AuthLayout>
  );
}
