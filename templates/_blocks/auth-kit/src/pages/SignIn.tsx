import {
  Form,
  Link,
  redirect,
  useActionData,
  useNavigation,
  type ActionFunctionArgs,
} from 'react-router';
import type { AuthenticationResponseJSON } from '@simplewebauthn/browser';
import {
  Button,
  Divider,
  Input,
  Paragraph,
  PasswordInput,
} from '@allxsmith/bestax-bulma';
import { authApi } from '../api/auth.ts';
import { AuthLayout, FormError } from '../components/AuthLayout.tsx';
import { errorMessage } from '../errors.ts';
import {
  finishPasskeySignIn,
  signInWithPasskey,
  usePasskeyAutofill,
} from '../passkeys.ts';
import { safeNext } from '../session.ts';

// Three ways in through one action: a password, the passkey button, and a
// passkey picked from the email field's autofill list.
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
      await signInWithPasskey();
    } else {
      await authApi.signInWithPassword({
        email: String(form.get('email') ?? ''),
        password: String(form.get('password') ?? ''),
      });
    }
  } catch (error) {
    return { error: errorMessage(error) };
  }
  return redirect(safeNext(new URL(request.url).searchParams.get('next')));
}

export function SignIn() {
  const result = useActionData<typeof signInAction>();
  const navigation = useNavigation();
  const intent =
    navigation.state === 'submitting' ? navigation.formData?.get('intent') : '';
  // Each answer from the action, a failed one included, starts autofill
  // again, so the list is there for the next try.
  usePasskeyAutofill(result);

  return (
    <AuthLayout
      title="Sign in"
      footer={
        <>
          New here? <Link to="/sign-up">Create an account</Link>
        </>
      }
    >
      <FormError error={result?.error} />
      <Form method="post">
        <Input
          label="Email"
          name="email"
          type="email"
          autoComplete="username webauthn"
          required
          data-testid="email"
        />
        <PasswordInput
          label="Password"
          name="password"
          autoComplete="current-password"
          required
        />
        <Button
          type="submit"
          name="intent"
          value="password"
          color="primary"
          isFullwidth
          isLoading={intent === 'password'}
        >
          Sign in
        </Button>
      </Form>
      <Divider my="5" />
      <Paragraph mb="3">
        Or use the passkey on this device or your phone. No email needed.
      </Paragraph>
      <Form method="post">
        <Button
          type="submit"
          name="intent"
          value="passkey"
          isFullwidth
          isLoading={intent === 'passkey' || intent === 'autofill'}
          data-testid="sign-in-passkey"
        >
          Sign in with a passkey
        </Button>
      </Form>
    </AuthLayout>
  );
}
