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
import {
  Button,
  Input,
  Paragraph,
  PasswordInput,
  Strong,
} from '@allxsmith/bestax-bulma';
import { authApi } from '../api/auth.ts';
import { demoApi } from '../api/demo.ts';
import { AuthLayout, FormError } from '../components/AuthLayout.tsx';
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
        title="Check your email"
        footer={<Link to="/sign-in">Back to sign in</Link>}
      >
        <Paragraph>
          We sent <Strong>{result.email}</Strong> a link to choose a new
          password. It works once, for 30 minutes.
        </Paragraph>
        <DemoInbox messages={result.inbox} limit={1} />
      </AuthLayout>
    );
  }
  return (
    <AuthLayout
      title="Reset your password"
      intro="Enter your email and we'll send you a link to choose a new password."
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

export async function resetPasswordLoader({ request }: LoaderFunctionArgs) {
  const token = new URL(request.url).searchParams.get('token') ?? '';
  try {
    return { token, ...(await authApi.passwordReset(token)) };
  } catch (error) {
    return { token, error: errorMessage(error) };
  }
}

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
  return redirect('/sign-in?reset=done');
}

export function ResetPassword() {
  const link = useLoaderData<typeof resetPasswordLoader>();
  const result = useActionData<typeof resetPasswordAction>();
  const busy = useNavigation().state === 'submitting';
  if ('error' in link) {
    return (
      <AuthLayout
        title="This link can't be used"
        footer={<Link to="/forgot-password">Send a new link</Link>}
      >
        <FormError error={link.error} />
      </AuthLayout>
    );
  }
  return (
    <AuthLayout
      title="Choose a new password"
      intro={
        <>
          For <Strong>{link.email}</Strong>. Every device signed in to this
          account will be signed out.
        </>
      }
    >
      <FormError error={result?.error} />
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
          autoComplete="new-password"
          minLength={10}
          required
          message="At least 10 characters."
        />
        <Button type="submit" color="primary" isFullWidth isLoading={busy}>
          Save the new password
        </Button>
      </Form>
    </AuthLayout>
  );
}
