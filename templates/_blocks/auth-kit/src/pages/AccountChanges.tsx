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
import { Button, Icon, Strong } from '@allxsmith/bestax-bulma';
import { authApi } from '../api/auth.ts';
import { demoApi } from '../api/demo.ts';
import { authConfig } from '../config.ts';
import {
  AccountRow,
  AuthLayout,
  BackLink,
  Callout,
  FormError,
} from '../components/AuthLayout.tsx';
import { DemoInbox } from '../components/DemoInbox.tsx';
import { errorMessage } from '../errors.ts';
import { syncPasskeys } from '../passkeys.ts';

// The pages an account change leaves behind: the link an email change sends
// the old address, and the page a deleted account lands on.

// The undo link. It shows what it undoes and whose account it is, and only
// a press of its button uses it, so a mail scanner that follows links
// can't spend it. It works signed in or out.
export async function undoEmailLoader({ request }: LoaderFunctionArgs) {
  const token = new URL(request.url).searchParams.get('token') ?? '';
  try {
    return { token, ...(await authApi.emailUndoLink(token)) };
  } catch (error) {
    return { token, error: errorMessage(error) };
  }
}

// Undoing ends every session and takes the password away, since whoever
// made the change had a session and may know it. So the page goes straight
// on to a new password, with the reset link the undo hands out.
export async function undoEmailAction({ request }: ActionFunctionArgs) {
  const form = await request.formData();
  let reset: string;
  try {
    const undone = await authApi.undoEmailChange(
      String(form.get('token') ?? '')
    );
    reset = undone.reset;
    // The passkeys' username goes back to the old address.
    syncPasskeys(undone.passkeys);
  } catch (error) {
    return { error: errorMessage(error) };
  }
  return redirect(`/reset-password?token=${encodeURIComponent(reset)}`);
}

export function UndoEmailChange() {
  const link = useLoaderData<typeof undoEmailLoader>();
  const result = useActionData<typeof undoEmailAction>();
  const busy = useNavigation().state === 'submitting';
  if ('error' in link) {
    return (
      <AuthLayout
        icon="link-slash"
        tone="danger"
        title="This link can't be used"
        footer={<BackLink to="/sign-in">Back to sign in</BackLink>}
      >
        <FormError error={link.error} />
      </AuthLayout>
    );
  }
  return (
    <AuthLayout
      icon="envelope"
      tone="warning"
      title="Undo the email change"
      intro={
        <>
          This account's email was changed to <Strong>{link.now}</Strong>. If it
          wasn't you, undo it: your old address comes back and every device is
          signed out.
        </>
      }
      footer="Made the change yourself? Then there's nothing to do."
    >
      <AccountRow name={link.name} email={link.email} />
      <FormError error={result?.error} />
      <Form method="post">
        <input type="hidden" name="token" value={link.token} />
        <Button
          type="submit"
          color="danger"
          isLight
          isFullwidth
          isLoading={busy}
        >
          <Icon name="rotate-left" />
          <span>Undo the change</span>
        </Button>
      </Form>
    </AuthLayout>
  );
}

const DELETED_KEY = 'deleted-account';

// The deleted account's address, kept for this tab only so the next page's
// demo inbox can show the goodbye email. A real backend has no outbox, and
// the page says nothing of whose account it was.
export function rememberDeletedAccount(email: string) {
  try {
    sessionStorage.setItem(DELETED_KEY, email);
  } catch {
    // Without storage, the page shows no inbox.
  }
}

function deletedAccount() {
  try {
    return sessionStorage.getItem(DELETED_KEY);
  } catch {
    return null;
  }
}

export async function accountDeletedLoader() {
  const email = deletedAccount();
  return { inbox: email ? await demoApi.outbox(email) : null };
}

export function AccountDeleted() {
  const { inbox } = useLoaderData<typeof accountDeletedLoader>();
  return (
    <AuthLayout
      icon="user-xmark"
      title="Your account is deleted"
      intro="Everything in it is gone, and every device is signed out."
    >
      <Callout icon="fingerprint" tone="info" mb="5">
        We asked your browser to forget this account's passkey. If your password
        manager still lists one for {authConfig.appName}, you can delete it
        there.
      </Callout>
      <Button as={Link} to="/" color="primary" isFullwidth>
        <Icon name="house" />
        <span>Back to the home page</span>
      </Button>
      <Button as={Link} to="/sign-up" isFullwidth mt="3">
        <Icon name="user-plus" />
        <span>Create a new account</span>
      </Button>
      <DemoInbox messages={inbox} limit={1} />
    </AuthLayout>
  );
}
