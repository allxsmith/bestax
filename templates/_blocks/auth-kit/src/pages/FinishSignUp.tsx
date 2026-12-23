import {
  Form,
  redirect,
  useActionData,
  useLoaderData,
  useNavigation,
  type ActionFunctionArgs,
} from 'react-router';
import {
  Avatar,
  Box,
  Button,
  Group,
  Icon,
  Media,
  Paragraph,
  PasswordInput,
  Strong,
  Tag,
} from '@allxsmith/bestax-bulma';
import { authApi } from '../api/auth.ts';
import { ApiError } from '../api/client.ts';
import {
  AuthLayout,
  Callout,
  FormError,
  OrDivider,
} from '../components/AuthLayout.tsx';
import { authConfig } from '../config.ts';
import { errorMessage } from '../errors.ts';
import { signUpWithPasskey } from '../passkeys.ts';
import { A_ROLE } from '../roles.ts';
import { rememberInviter } from './Invitation.tsx';

// Step three of three: a passkey, or a password. Either one makes the
// account and signs it in. A sign-up an invitation started comes straight
// here, its address proved by the link, and joins the team as it finishes.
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
      await signUpWithPasskey(request.signal);
    } else {
      await authApi.finishSignUpWithPassword(
        String(form.get('password') ?? '')
      );
    }
  } catch (error) {
    // The invitation was revoked, sent again or used while this page was
    // open: its own page says so.
    if (error instanceof ApiError && error.code === 'invitation')
      return redirect('/invitation');
    return { error: errorMessage(error) };
  }
  // An invited sign-up lands on the page that says it joined the team, and
  // names whoever sent the invitation.
  if (form.has('invited')) {
    rememberInviter(String(form.get('invited')));
    return redirect('/invitation/joined');
  }
  return redirect(authConfig.signedInPath);
}

export function FinishSignUp() {
  const { pending } = useLoaderData<typeof finishSignUpLoader>();
  const result = useActionData<typeof finishSignUpAction>();
  const intent = useNavigation().formData?.get('intent');
  const invitation = pending.invitation;
  const team = invitation?.team ?? 'the team';
  const invited = invitation && (
    <input type="hidden" name="invited" value={invitation.invitedBy} />
  );
  return (
    <AuthLayout
      icon="wand-magic-sparkles"
      title="Choose how you sign in"
      intro={
        invitation
          ? `Last step, ${pending.name}, and you're on ${team}.`
          : `Your email is verified, ${pending.name}.`
      }
    >
      {invitation && (
        <Callout
          icon="users"
          tone="info"
          title={`Joining ${team} as ${A_ROLE[invitation.role]}`}
          mb="4"
          data-testid="joining"
        >
          Your invitation confirmed {pending.email}, so there's no code to
          enter.
        </Callout>
      )}
      <FormError error={result?.error} />
      <Box
        hasShadow={false}
        bgColor="primary"
        backgroundColorShade="soft"
        p="4"
      >
        <Media>
          <Media.Left>
            <Avatar
              icon={<Icon name="fingerprint" />}
              shape="rounded"
              size="48x48"
              color="primary"
              aria-hidden
            />
          </Media.Left>
          <Media.Content>
            <Group gap="2" alignItems="center" mb="1">
              <Strong>A passkey</Strong>
              <Tag color="primary" isRounded>
                Recommended
              </Tag>
            </Group>
            <Paragraph textColor="grey">
              Your fingerprint, face or screen lock. Nothing to remember, and
              nothing to phish.
            </Paragraph>
          </Media.Content>
        </Media>
        <Form method="post">
          {invited}
          <Button
            type="submit"
            name="intent"
            value="passkey"
            color="primary"
            isFullwidth
            mt="4"
            isLoading={intent === 'passkey'}
            data-testid="sign-up-passkey"
          >
            <Icon name="fingerprint" />
            <span>Create a passkey</span>
          </Button>
        </Form>
      </Box>
      <OrDivider>Or set a password</OrDivider>
      <Form method="post">
        {invited}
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
          iconLeftName="lock"
          autoComplete="new-password"
          minLength={10}
          required
          message="At least 10 characters."
        />
        <Button
          type="submit"
          name="intent"
          value="password"
          isFullwidth
          isLoading={intent === 'password'}
          data-testid="sign-up-password"
        >
          <Icon name="lock" />
          <span>Use a password</span>
        </Button>
      </Form>
    </AuthLayout>
  );
}
