import {
  Form,
  Link,
  redirect,
  useActionData,
  useLoaderData,
  useNavigation,
  useSearchParams,
  type ActionFunctionArgs,
  type LoaderFunctionArgs,
} from 'react-router';
import {
  Button,
  Buttons,
  Icon,
  Input,
  Paragraph,
  PinInput,
  Tabs,
} from '@allxsmith/bestax-bulma';
import { authApi, type MfaMethod } from '../api/auth.ts';
import { ApiError } from '../api/client.ts';
import { demoApi } from '../api/demo.ts';
import {
  AuthLayout,
  FormError,
  FormNotice,
} from '../components/AuthLayout.tsx';
import { DemoAuthenticator } from '../components/DemoAuthenticator.tsx';
import { DemoInbox } from '../components/DemoInbox.tsx';
import { errorMessage } from '../errors.ts';
import { syncPasskeys } from '../passkeys.ts';
import { safeNext } from '../session.ts';

// The second step of a two-factor sign-in: a code from the authenticator
// app, a texted code, or a recovery code.

export async function twoFactorLoader({ request }: LoaderFunctionArgs) {
  try {
    return await authApi.secondFactor();
  } catch (error) {
    // Any other failure (the API out of reach, say) is the error page's,
    // where the step can be tried again.
    const over =
      error instanceof ApiError &&
      (error.code === 'expired' || error.code === 'attempts');
    if (!over) throw error;
    // No sign-in in progress, or it ran out of time or tries: start again,
    // keeping where it was going, as the action does.
    const params = new URL(request.url).searchParams;
    params.delete('method');
    params.set('again', error.code);
    throw redirect(`/sign-in?${params}`);
  }
}

export async function twoFactorAction({ request }: ActionFunctionArgs) {
  const form = await request.formData();
  const method = String(form.get('method')) as MfaMethod;
  try {
    if (form.get('intent') === 'text') {
      const { phoneHint } = await authApi.textSignInCode();
      return {
        method: 'sms' as const,
        notice: `We texted a code to your phone ${phoneHint}.`,
        inbox: await demoApi.outbox(),
      };
    }
    const result = await authApi.verifySecondFactor(
      method,
      String(form.get('code') ?? '')
    );
    syncPasskeys(result.passkeys);
    const next =
      new URL(request.url).searchParams.get('next') ?? result.next ?? null;
    return redirect(safeNext(next));
  } catch (error) {
    // Out of tries or out of time, the sign-in is over: start it again,
    // keeping where it was going.
    if (
      error instanceof ApiError &&
      (error.code === 'attempts' || error.code === 'expired')
    ) {
      const params = new URL(request.url).searchParams;
      params.delete('method');
      params.set('again', error.code);
      return redirect(`/sign-in?${params}`);
    }
    return { method, error: errorMessage(error) };
  }
}

const LABELS: Record<MfaMethod, string> = {
  totp: 'Authenticator app',
  sms: 'Text message',
  recovery: 'Recovery code',
};

// What each tab shows: a short word, which its full name above contains,
// so the three fit side by side on a phone.
const SHORT: Record<MfaMethod, string> = {
  totp: 'App',
  sms: 'Text',
  recovery: 'Code',
};

const ICONS: Record<MfaMethod, string> = {
  totp: 'mobile-screen',
  sms: 'comment-sms',
  recovery: 'life-ring',
};

export function TwoFactorSignIn() {
  const { methods, phoneHint } = useLoaderData<typeof twoFactorLoader>();
  const result = useActionData<typeof twoFactorAction>();
  const [params, setParams] = useSearchParams();
  const intent = useNavigation().formData?.get('intent');
  const chosen = (params.get('method') as MfaMethod | null) ?? 'totp';
  const method =
    result?.method && result.method === chosen
      ? result.method
      : methods.includes(chosen)
        ? chosen
        : 'totp';
  // Choosing changes the address in place, so the page stays where it was
  // scrolled, in an app that renders the scroll-memory block's ScrollMemory.
  const choose = (next: MfaMethod) =>
    setParams(
      current => {
        current.set('method', next);
        return current;
      },
      { replace: true, preventScrollReset: true }
    );

  return (
    <AuthLayout
      icon="mobile-screen"
      title="Two-factor sign-in"
      intro="That checked out. Now confirm it's you with a second step."
      footer={
        <>
          Lost all of these?{' '}
          <Link to="/account-recovery">Recover your account</Link>
        </>
      }
    >
      <Tabs
        isFullwidth
        toggle
        value={methods.indexOf(method)}
        onChange={index => choose(methods[index])}
      >
        <Tabs.List>
          {methods.map((each, index) => (
            <Tabs.Tab key={each} index={index} aria-label={LABELS[each]}>
              <Icon name={ICONS[each]} size="small" />
              <span>{SHORT[each]}</span>
            </Tabs.Tab>
          ))}
        </Tabs.List>
        <Tabs.Content>
          {methods.map((each, index) => (
            <Tabs.Content.Item key={each} index={index}>
              {each === method && (
                <SecondFactorForm
                  method={method}
                  phoneHint={phoneHint}
                  // A message stays with the tab that answered it.
                  result={result?.method === method ? result : undefined}
                  intent={intent}
                />
              )}
            </Tabs.Content.Item>
          ))}
        </Tabs.Content>
      </Tabs>
    </AuthLayout>
  );
}

function SecondFactorForm({
  method,
  phoneHint,
  result,
  intent,
}: {
  method: MfaMethod;
  phoneHint: string | null;
  result: Awaited<ReturnType<typeof twoFactorAction>> | undefined;
  intent: unknown;
}) {
  return (
    <>
      <FormError
        error={result && 'error' in result ? result.error : undefined}
      />
      <FormNotice
        notice={result && 'notice' in result ? result.notice : undefined}
      />
      <Form method="post">
        <input type="hidden" name="method" value={method} />
        {method === 'totp' && (
          <PinInput
            label="The six-digit code from your authenticator app"
            name="code"
            length={6}
            required
          />
        )}
        {method === 'sms' && (
          <>
            <Paragraph mb="3">
              We'll text a code to your phone {phoneHint}.
            </Paragraph>
            <PinInput label="Texted code" name="code" length={6} required />
          </>
        )}
        {method === 'recovery' && (
          <Input
            label="Recovery code"
            name="code"
            iconLeftName="life-ring"
            autoComplete="off"
            spellCheck={false}
            required
            message="One of the codes you saved when you turned on two-factor. Each works once."
          />
        )}
        <Buttons>
          <Button
            type="submit"
            name="intent"
            value="verify"
            color="primary"
            isLoading={intent === 'verify'}
          >
            <Icon name="circle-check" />
            <span>Verify</span>
          </Button>
          {method === 'sms' && (
            <Button
              type="submit"
              name="intent"
              value="text"
              formNoValidate
              color="ghost"
              isLoading={intent === 'text'}
            >
              <Icon name="rotate-right" />
              <span>Text me a code</span>
            </Button>
          )}
        </Buttons>
      </Form>
      {method === 'totp' && <DemoAuthenticator />}
      {method === 'sms' && result && 'inbox' in result && (
        <DemoInbox messages={result.inbox} limit={1} />
      )}
    </>
  );
}
