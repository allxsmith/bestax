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
  Divider,
  Input,
  Paragraph,
  PasswordInput,
} from '@allxsmith/bestax-bulma';
import { authApi, needsSecondFactor } from '../api/auth.ts';
import {
  AuthLayout,
  FormError,
  FormNotice,
} from '../components/AuthLayout.tsx';
import { errorMessage } from '../errors.ts';
import {
  finishPasskeySignIn,
  signInWithPasskey,
  syncPasskeys,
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
      const result = await authApi.signInWithPassword({
        email: String(form.get('email') ?? ''),
        password: String(form.get('password') ?? ''),
      });
      // Two-factor is on: the second factor gets its own page, which keeps
      // ?next=.
      if (needsSecondFactor(result)) {
        return redirect(`/sign-in/two-factor${new URL(request.url).search}`);
      }
      syncPasskeys(result.passkeys);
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
  const notice =
    params.get('reset') === 'done'
      ? 'Your password is changed. Sign in with the new one.'
      : params.get('recovered') === 'done'
        ? 'Your account is recovered. Sign in with your new password, then set up two-factor and a passkey again.'
        : undefined;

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
      <FormNotice notice={result ? undefined : notice} />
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
          message={<Link to="/forgot-password">Forgot your password?</Link>}
        />
        <Button
          type="submit"
          name="intent"
          value="password"
          color="primary"
          isFullWidth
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
          isFullWidth
          isLoading={intent === 'passkey' || intent === 'autofill'}
          data-testid="sign-in-passkey"
        >
          Sign in with a passkey
        </Button>
      </Form>
      <Buttons mt="3">
        <Button as={Link} to={`/sign-in/link${keepNext}`} isFullWidth>
          Email me a sign-in link
        </Button>
        <Button as={Link} to={`/sign-in/sso${keepNext}`} isFullWidth>
          Continue with SSO
        </Button>
      </Buttons>
    </AuthLayout>
  );
}
