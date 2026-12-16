import {
  Form,
  Link,
  redirect,
  useActionData,
  useLoaderData,
  useNavigation,
  type ActionFunctionArgs,
} from 'react-router';
import {
  Button,
  Buttons,
  Icon,
  PinInput,
  Strong,
} from '@allxsmith/bestax-bulma';
import { authApi } from '../api/auth.ts';
import { demoApi } from '../api/demo.ts';
import {
  AuthLayout,
  FormError,
  FormNotice,
} from '../components/AuthLayout.tsx';
import { DemoInbox } from '../components/DemoInbox.tsx';
import { errorMessage } from '../errors.ts';

// Step two of three: the six-digit code from the email.
export async function verifyEmailLoader() {
  const pending = await authApi.pendingSignUp();
  if (!pending) throw redirect('/sign-up');
  if (pending.verified) throw redirect('/sign-up/finish');
  return { pending, inbox: await demoApi.outbox(pending.email) };
}

export async function verifyEmailAction({ request }: ActionFunctionArgs) {
  const form = await request.formData();
  try {
    if (form.get('intent') === 'resend') {
      await authApi.resendSignUpCode();
      return { notice: 'We sent a new code.' };
    }
    await authApi.verifySignUp(String(form.get('code') ?? ''));
  } catch (error) {
    return { error: errorMessage(error) };
  }
  return redirect('/sign-up/finish');
}

export function VerifyEmail() {
  const { pending, inbox } = useLoaderData<typeof verifyEmailLoader>();
  const result = useActionData<typeof verifyEmailAction>();
  const navigation = useNavigation();
  const intent = navigation.formData?.get('intent');
  return (
    <AuthLayout
      icon="envelope-circle-check"
      title="Check your email"
      intro={
        <>
          We sent a six-digit code to <Strong>{pending.email}</Strong>. It
          expires in ten minutes.
        </>
      }
      footer={<Link to="/sign-up">Use a different email</Link>}
    >
      <FormError
        error={result && 'error' in result ? result.error : undefined}
      />
      <FormNotice
        notice={result && 'notice' in result ? result.notice : undefined}
      />
      <Form method="post">
        <PinInput label="Verification code" name="code" length={6} required />
        <Buttons>
          <Button
            type="submit"
            name="intent"
            value="verify"
            color="primary"
            isLoading={intent === 'verify'}
          >
            <Icon name="circle-check" />
            <span>Verify email</span>
          </Button>
          <Button
            type="submit"
            name="intent"
            value="resend"
            formNoValidate
            color="ghost"
            isLoading={intent === 'resend'}
          >
            <Icon name="rotate-right" />
            <span>Send a new code</span>
          </Button>
        </Buttons>
      </Form>
      <DemoInbox messages={inbox} limit={1} />
    </AuthLayout>
  );
}
