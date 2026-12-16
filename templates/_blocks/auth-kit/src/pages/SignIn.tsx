import {
  Form,
  Link,
  redirect,
  useActionData,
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
} from '@allxsmith/bestax-bulma';
import { authApi } from '../api/auth.ts';
import { AuthLayout, FormError, OrDivider } from '../components/AuthLayout.tsx';
import { authConfig } from '../config.ts';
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
  // The other ways in keep ?next=, so each lands where this one would.
  const [params] = useSearchParams();
  const next = params.get('next');
  const keepNext = next ? `?next=${encodeURIComponent(next)}` : '';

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
      <FormError error={result?.error} />
      <Form method="post">
        <Input
          label="Email"
          name="email"
          type="email"
          iconLeftName="envelope"
          autoComplete="username webauthn"
          required
          data-testid="email"
        />
        <PasswordInput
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
