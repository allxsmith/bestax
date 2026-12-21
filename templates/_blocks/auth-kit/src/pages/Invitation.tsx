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
  Box,
  Button,
  Checkbox,
  Field,
  Flex,
  Icon,
  Input,
  Media,
  Paragraph,
  PasswordInput,
  Strong,
  Tag,
} from '@allxsmith/bestax-bulma';
import { authApi, type InvitationLink, type Role } from '../api/auth.ts';
import { ApiError } from '../api/client.ts';
import { authConfig } from '../config.ts';
import {
  AccountRow,
  AuthLayout,
  BackLink,
  breakable,
  Callout,
  FormError,
  IconTile,
  OrDivider,
} from '../components/AuthLayout.tsx';
import { errorMessage } from '../errors.ts';
import { A_ROLE, ROLE_ICONS, ROLE_NAMES } from '../roles.ts';
import { sessionContext, useSession } from '../session.ts';

// An invitation's link. It shows who invited which address to what, and
// waits for a press, so a mail scanner that follows links spends nothing.
// Accepting takes a name and the terms, then sign-up's last step makes the
// account: the link proved the address, so no code is emailed. The page
// works signed in or out, since whoever sent the invitation may open it
// from the demo inbox, and says so when the visitor isn't who it's for.

const SPENT =
  'It has expired, been used, or been withdrawn. Invitations work once, for 7 days. Ask whoever invited you to send a new one.';

// The team in a sentence, and to start one.
const inTeam = (name: string | null) => name ?? 'the team';
const TeamTitle = (name: string | null) => name ?? 'The team';

// A day of the year, as the pages say it: "23 December".
const day = (at: number) =>
  new Date(at).toLocaleDateString([], { day: 'numeric', month: 'long' });

const firstName = (name: string) => name.split(' ')[0];

export function RoleTag({ role }: { role: Role }) {
  return (
    <Tag isRounded>
      <Icon name={ROLE_ICONS[role]} size="small" />
      <span>{ROLE_NAMES[role]}</span>
    </Tag>
  );
}

export async function invitationLoader({ request }: LoaderFunctionArgs) {
  const token = new URL(request.url).searchParams.get('token') ?? '';
  try {
    return { token, invitation: await authApi.invitation(token) };
  } catch (error) {
    // A link that can't be used is the page's to say; anything else (the
    // API out of reach) is an error, not an expired invitation.
    if (error instanceof ApiError && error.status === 404)
      return { token, invitation: null };
    throw error;
  }
}

export async function invitationAction({
  request,
  context,
}: ActionFunctionArgs) {
  const form = await request.formData();
  const token = String(form.get('token') ?? '');
  const intent = form.get('intent');
  const { pathname, search } = new URL(request.url);
  try {
    // Signed in as someone else: this session ends, and the page comes
    // back to the same link, signed out.
    if (intent === 'sign-out') {
      if (context.get(sessionContext)) await authApi.signOut();
      return redirect(pathname + search);
    }
    if (intent === 'decline')
      return { declined: await authApi.declineInvitation(token) };
    await authApi.acceptInvitation({
      token,
      name: String(form.get('name') ?? ''),
      terms: form.get('terms') === 'on',
    });
  } catch (error) {
    // A link spent meanwhile: the page loads again, and says so.
    if (error instanceof ApiError && error.code === 'invitation')
      return redirect(pathname + search);
    return { error: errorMessage(error) };
  }
  return redirect('/sign-up/finish');
}

// The team the invitation is for, the address it went to, and the role.
function TeamTile({ invitation }: { invitation: InvitationLink }) {
  const { members } = invitation.team;
  return (
    <Box p="3" mb="5" data-testid="invitation">
      <Media>
        <Media.Left>
          <IconTile icon="users" />
        </Media.Left>
        <Media.Content>
          <Flex justifyContent="space-between" alignItems="center" gap="2">
            <Strong>{TeamTitle(invitation.team.name)}</Strong>
            <RoleTag role={invitation.role} />
          </Flex>
          <Paragraph textColor="grey">
            {members === 1 ? '1 member' : `${members} members`}
          </Paragraph>
          <Paragraph textColor="grey">
            For {breakable(invitation.email)}
          </Paragraph>
        </Media.Content>
      </Media>
    </Box>
  );
}

export function Invitation() {
  const { token, invitation } = useLoaderData<typeof invitationLoader>();
  const result = useActionData<typeof invitationAction>();
  const session = useSession();
  const navigation = useNavigation();
  const intent =
    navigation.state === 'submitting' ? navigation.formData?.get('intent') : '';

  if (result?.declined) {
    const { email, invitedBy } = result.declined;
    return (
      <AuthLayout
        icon="user-xmark"
        title="Invitation declined"
        intro={`You won't join ${inTeam(invitation?.team.name ?? authConfig.teamName ?? null)}, and no account was made for ${email}.`}
      >
        <Callout icon="envelope" tone="info" mb="5">
          We let {invitedBy} know. If you change your mind, ask them to invite
          you again.
        </Callout>
        <Button as={Link} to="/" color="primary" isFullwidth>
          <Icon name="house" />
          <span>Go to the home page</span>
        </Button>
      </AuthLayout>
    );
  }

  if (!invitation) {
    return (
      <AuthLayout
        icon="link-slash"
        tone="danger"
        title="This invitation can't be used"
        footer={<BackLink to="/">Back to the home page</BackLink>}
      >
        <FormError error={SPENT} />
      </AuthLayout>
    );
  }

  const team = inTeam(invitation.team.name);
  const until = day(invitation.expiresAt);

  // Signed in, and not as the address it's for.
  if (session && session.user.email !== invitation.email) {
    return (
      <AuthLayout
        icon="user-slash"
        tone="warning"
        title="This invitation is for someone else"
        intro={
          <>
            It's for <Strong>{invitation.email}</Strong>, to join {team} as{' '}
            {A_ROLE[invitation.role]}. You're signed in as another account.
          </>
        }
      >
        <AccountRow
          name={session.user.name}
          email={session.user.email}
          trailing={<Tag isRounded>Signed in</Tag>}
        />
        <FormError error={result?.error} />
        <Form method="post">
          <input type="hidden" name="token" value={token} />
          <Button
            type="submit"
            name="intent"
            value="sign-out"
            color="primary"
            isFullwidth
            isLoading={intent === 'sign-out'}
          >
            <Icon name="right-from-bracket" />
            <span>Sign out and continue</span>
          </Button>
        </Form>
        <Button as={Link} to={authConfig.signedInPath} isFullwidth mt="3">
          <Icon name="arrow-left" />
          <span>Stay signed in as {firstName(session.user.name)}</span>
        </Button>
        <Paragraph textAlign="centered" textColor="grey" mt="5">
          Signing out ends this session only. The invitation waits until {until}
          .
        </Paragraph>
      </AuthLayout>
    );
  }

  // The address has an account by now, so it's on the team already.
  if (invitation.hasAccount) {
    return (
      <AuthLayout
        icon="users"
        title={`You're already on ${team}`}
        intro={
          <>
            <Strong>{invitation.email}</Strong> has{' '}
            {/^[aeiou]/i.test(authConfig.appName) ? 'an' : 'a'}{' '}
            {authConfig.appName} account, so there's nothing to accept.
            {session ? '' : ' Sign in with it.'}
          </>
        }
      >
        {session ? (
          <Button
            as={Link}
            to={authConfig.signedInPath}
            color="primary"
            isFullwidth
          >
            <Icon name="table-columns" />
            <span>Go to the dashboard</span>
          </Button>
        ) : (
          // The sign-in page's own action signs in, so a wrong password, a
          // second factor and a locked account all land where they do from
          // there.
          <>
            <Form method="post" action="/sign-in">
              <Input
                label="Email"
                name="email"
                type="email"
                iconLeftName="envelope"
                autoComplete="username"
                defaultValue={invitation.email}
                readOnly
              />
              <PasswordInput
                label="Password"
                name="password"
                iconLeftName="lock"
                autoComplete="current-password"
                required
                message={
                  <Link to="/forgot-password">Forgot your password?</Link>
                }
              />
              <Button
                type="submit"
                name="intent"
                value="password"
                color="primary"
                isFullwidth
              >
                <Icon name="right-to-bracket" />
                <span>Sign in</span>
              </Button>
            </Form>
            <OrDivider>Or continue with</OrDivider>
            <Form method="post" action="/sign-in">
              <Button type="submit" name="intent" value="passkey" isFullwidth>
                <Icon name="fingerprint" />
                <span>Sign in with a passkey</span>
              </Button>
            </Form>
          </>
        )}
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      icon="user-plus"
      title={`Join ${team} on ${authConfig.appName}`}
      intro={`${invitation.invitedBy} invited you to join as ${A_ROLE[invitation.role]}.`}
      footer={`This invitation works once, until ${until}.`}
    >
      <TeamTile invitation={invitation} />
      <FormError error={result?.error} />
      <Form method="post">
        <input type="hidden" name="token" value={token} />
        <Input
          label="Your name"
          name="name"
          iconLeftName="user"
          autoComplete="name"
          required
        />
        <Field>
          <Checkbox name="terms" required>
            {' '}
            I agree to the <Link to="/legal/terms">terms of service</Link> and
            the <Link to="/legal/privacy">privacy policy</Link>.
          </Checkbox>
        </Field>
        <Button
          type="submit"
          name="intent"
          value="accept"
          color="primary"
          isFullwidth
          isLoading={intent === 'accept'}
        >
          <span>Accept and continue</span>
          <Icon name="arrow-right" />
        </Button>
        {/* Declining needs no name and no terms. */}
        <Button
          type="submit"
          name="intent"
          value="decline"
          color="ghost"
          isFullwidth
          mt="3"
          formNoValidate
          isLoading={intent === 'decline'}
        >
          Decline
        </Button>
      </Form>
    </AuthLayout>
  );
}

const JOINED_KEY = 'joined-by';

// Who sent the invitation, kept for this tab so the page after the last
// step can name them. Without storage, the page leaves the name out.
export function rememberInviter(name: string | undefined) {
  try {
    if (name) sessionStorage.setItem(JOINED_KEY, name);
    else sessionStorage.removeItem(JOINED_KEY);
  } catch {
    // The page reads the same either way.
  }
}

function inviter() {
  try {
    return sessionStorage.getItem(JOINED_KEY);
  } catch {
    return null;
  }
}

// Where an invited sign-up lands: signed in, on the team.
export function invitationJoinedLoader({ context }: LoaderFunctionArgs) {
  if (!context.get(sessionContext)) throw redirect('/sign-in');
  return { invitedBy: inviter() };
}

export function InvitationJoined() {
  const { invitedBy } = useLoaderData<typeof invitationJoinedLoader>();
  // The loader sends a signed-out visitor to sign in.
  const { user } = useSession()!;
  const team = inTeam(authConfig.teamName ?? null);
  return (
    <AuthLayout
      icon="champagne-glasses"
      tone="success"
      title={`You've joined ${team}`}
      intro={`Welcome, ${firstName(user.name)}. You're ${A_ROLE[user.role]}${invitedBy ? `, and ${invitedBy} can see you on the team` : ''}.`}
    >
      <AccountRow
        name={user.name}
        email={user.email}
        trailing={<RoleTag role={user.role} />}
      />
      <Button
        as={Link}
        to={authConfig.signedInPath}
        color="primary"
        isFullwidth
      >
        <Icon name="table-columns" />
        <span>Go to the dashboard</span>
      </Button>
      <Button
        as={Link}
        to={`${authConfig.signedInPath}/account/security`}
        isFullwidth
        mt="3"
      >
        <Icon name="shield-halved" />
        <span>Review your security</span>
      </Button>
    </AuthLayout>
  );
}
