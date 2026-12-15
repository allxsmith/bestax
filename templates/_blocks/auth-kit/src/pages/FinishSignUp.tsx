import {
  Form,
  redirect,
  useActionData,
  useLoaderData,
  useNavigation,
  type ActionFunctionArgs,
} from 'react-router';
import {
  Button,
  Divider,
  Paragraph,
  PasswordInput,
} from '@allxsmith/bestax-bulma';
import { authApi } from '../api/auth.ts';
import { AuthLayout, FormError } from '../components/AuthLayout.tsx';
import { authConfig } from '../config.ts';
import { errorMessage } from '../errors.ts';
import { signUpWithPasskey } from '../passkeys.ts';

// Step three of three: a passkey, or a password. Either one makes the
// account and signs it in.
export async function finishSignUpLoader() {
  const pending = await authApi.pendingSignUp();
  if (!pending) throw redirect('/sign-up');
  if (!pending.verified) throw redirect('/sign-up/verify');
  return { pending };
}

export async function finishSignUpAction({ request }: ActionFunctionArgs) {
  const form = await request.formData();
  try {
    if (form.get('intent') === 'passkey') {
      await signUpWithPasskey();
    } else {
      await authApi.finishSignUpWithPassword(
        String(form.get('password') ?? '')
      );
    }
  } catch (error) {
    return { error: errorMessage(error) };
  }
  return redirect(authConfig.signedInPath);
}

export function FinishSignUp() {
  const { pending } = useLoaderData<typeof finishSignUpLoader>();
  const result = useActionData<typeof finishSignUpAction>();
  const intent = useNavigation().formData?.get('intent');
  return (
    <AuthLayout
      title="Choose how you sign in"
      intro={`Your email is verified, ${pending.name}. A passkey signs you in with your fingerprint, face or screen lock, and there's nothing to remember.`}
    >
      <FormError error={result?.error} />
      <Form method="post">
        <Button
          type="submit"
          name="intent"
          value="passkey"
          color="primary"
          isFullWidth
          isLoading={intent === 'passkey'}
          data-testid="sign-up-passkey"
        >
          Create a passkey
        </Button>
      </Form>
      <Divider my="5" />
      <Paragraph mb="3">Or set a password instead.</Paragraph>
      <Form method="post">
        {/* The email, for a password manager saving the new password. */}
        <input
          type="email"
          name="username"
          autoComplete="username"
          value={pending.email}
          readOnly
          hidden
        />
        <PasswordInput
          label="Password"
          name="password"
          autoComplete="new-password"
          minLength={10}
          required
          message="At least 10 characters."
        />
        <Button
          type="submit"
          name="intent"
          value="password"
          isFullWidth
          isLoading={intent === 'password'}
          data-testid="sign-up-password"
        >
          Use a password
        </Button>
      </Form>
    </AuthLayout>
  );
}
