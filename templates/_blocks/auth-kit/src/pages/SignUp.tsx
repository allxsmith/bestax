import {
  Form,
  Link,
  redirect,
  useActionData,
  useNavigation,
  type ActionFunctionArgs,
} from 'react-router';
import { Button, Checkbox, Field, Icon, Input } from '@allxsmith/bestax-bulma';
import { authApi } from '../api/auth.ts';
import { AuthLayout, FormError } from '../components/AuthLayout.tsx';
import { errorMessage } from '../errors.ts';

// Step one of three: who you are and the terms. The API emails a code and
// keeps the sign-up in progress in a cookie of its own.
export async function signUpAction({ request }: ActionFunctionArgs) {
  const form = await request.formData();
  try {
    await authApi.startSignUp({
      name: String(form.get('name') ?? ''),
      email: String(form.get('email') ?? ''),
      terms: form.get('terms') === 'on',
    });
  } catch (error) {
    return { error: errorMessage(error) };
  }
  return redirect('/sign-up/verify');
}

export function SignUp() {
  const result = useActionData<typeof signUpAction>();
  const busy = useNavigation().state === 'submitting';
  return (
    <AuthLayout
      title="Create your account"
      intro="Two minutes, and no card. We'll email you a code to check the address is yours."
      footer={
        <>
          Have an account? <Link to="/sign-in">Sign in</Link>
        </>
      }
    >
      <FormError error={result?.error} />
      <Form method="post">
        <Input
          label="Name"
          name="name"
          iconLeftName="user"
          autoComplete="name"
          required
        />
        <Input
          label="Email"
          name="email"
          type="email"
          iconLeftName="envelope"
          autoComplete="email"
          required
        />
        <Field>
          <Checkbox name="terms" required>
            {' '}
            I agree to the <Link to="/legal/terms">terms of service</Link> and
            the <Link to="/legal/privacy">privacy policy</Link>.
          </Checkbox>
        </Field>
        <Button type="submit" color="primary" isFullwidth isLoading={busy}>
          <span>Continue</span>
          <Icon name="arrow-right" />
        </Button>
      </Form>
    </AuthLayout>
  );
}
