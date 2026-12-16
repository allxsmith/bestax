import {
  cloneElement,
  useId,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';
import {
  Form,
  Link,
  useActionData,
  useLoaderData,
  useNavigation,
  redirect,
  useResolvedPath,
  useSubmit,
  type ActionFunctionArgs,
} from 'react-router';
import {
  startAuthentication,
  startRegistration,
  WebAuthnAbortService,
} from '@simplewebauthn/browser';
import {
  Button,
  Buttons,
  Card,
  Column,
  Columns,
  Dropdown,
  Flex,
  Group,
  Icon,
  Input,
  Media,
  Modal,
  Paragraph,
  PasswordInput,
  PinInput,
  Strong,
  Table,
  Tag,
} from '@allxsmith/bestax-bulma';
import { accountApi } from '../api/account.ts';
import { ApiError } from '../api/client.ts';
import {
  Callout,
  FormError,
  FormNotice,
  IconTile,
  OrDivider,
} from '../components/AuthLayout.tsx';
import { CardTitle, PageHeading } from '../components/PageHeading.tsx';
import { errorMessage } from '../errors.ts';
import { syncPasskeys } from '../passkeys.ts';

// The security center: how the account signs in, where it's signed in, and
// what happened lately. A change that adds or takes away a way in asks the
// visitor to confirm it's them first (step-up), then goes ahead.

export async function securityLoader() {
  return accountApi.security();
}

type Fields = Record<string, string>;

// Cancel in the "Add a passkey" dialog. It ends the browser's prompt when
// one is open. While a check still runs before it, there's no prompt yet,
// so the add is marked to stop before it opens one. Each submission starts
// unmarked.
let addingCancelled = false;
function cancelAdding() {
  addingCancelled = true;
  WebAuthnAbortService.cancelCeremony();
}

async function perform(fields: Fields) {
  switch (fields.intent) {
    case 'add-passkey': {
      const { options } = await accountApi.addPasskeyOptions();
      if (addingCancelled)
        throw new Error('The passkey request was cancelled.');
      const response = await startRegistration({ optionsJSON: options });
      const { passkey, passkeys } = await accountApi.addPasskey(response);
      syncPasskeys(passkeys);
      return { added: passkey };
    }
    case 'rename-passkey':
      await accountApi.renamePasskey(fields.id, fields.name);
      return { notice: 'Passkey renamed.' };
    case 'remove-passkey': {
      // The browser and password manager stop offering it too.
      const { passkeys } = await accountApi.removePasskey(fields.id);
      syncPasskeys(passkeys);
      return { notice: 'Passkey removed.' };
    }
    case 'change-password':
      await accountApi.changePassword(fields.password);
      return {
        notice: `${fields.had ? 'Password changed' : 'Password set'}. Every other device is signed out.`,
      };
    case 'sign-out-device':
      await accountApi.signOutDevice(fields.id);
      return { notice: 'That device is signed out.' };
    case 'sign-out-others': {
      const { count } = await accountApi.signOutOthers();
      return {
        notice:
          count === 1
            ? 'One other device is signed out.'
            : `${count} other devices are signed out.`,
      };
    }
    default:
      throw new Error('That isn’t something this page does.');
  }
}

// The fresh check, by the way the visitor picked.
async function stepUp(fields: Fields) {
  if (fields.method === 'passkey') {
    const { options } = await accountApi.stepUpOptions();
    const response = await startAuthentication({ optionsJSON: options });
    return accountApi.stepUp({ method: 'passkey', response });
  }
  if (fields.method === 'code')
    return accountApi.stepUp({ method: 'code', code: fields.code });
  return accountApi.stepUp({ method: 'password', password: fields.password });
}

// A session that ended meanwhile (another device changed the password, say)
// goes to sign in, and comes back here after.
function signInAgainIf(error: unknown, request: Request) {
  if (error instanceof ApiError && error.status === 401) {
    const { pathname } = new URL(request.url);
    throw redirect(`/sign-in?next=${encodeURIComponent(pathname)}`);
  }
}

// What the step-up dialog offers, for the change it holds. The change goes
// into the page as data, so a new password never rides along: after the
// check, its dialog asks for it.
async function askToStepUp(fields: Fields, request: Request) {
  try {
    const { methods } = await accountApi.stepUpOptions();
    const { password: _secret, ...retry } = fields;
    return { methods, retry };
  } catch (error) {
    signInAgainIf(error, request);
    throw error;
  }
}

// Makes a change. One that needs a fresh check comes back asking for it.
async function attempt(fields: Fields, request: Request) {
  try {
    return { intent: fields.intent, ...(await perform(fields)) };
  } catch (error) {
    signInAgainIf(error, request);
    // An add cancelled while it waited doesn't go on to ask for a check.
    const cancelled = () =>
      fields.intent === 'add-passkey' && addingCancelled
        ? {
            intent: fields.intent,
            error: 'The passkey request was cancelled.',
          }
        : undefined;
    if (error instanceof ApiError && error.code === 'step_up') {
      const stepUp = cancelled()
        ? undefined
        : await askToStepUp(fields, request);
      return cancelled() ?? { intent: fields.intent, stepUp };
    }
    return { intent: fields.intent, error: errorMessage(error) };
  }
}

export async function securityAction({ request }: ActionFunctionArgs) {
  addingCancelled = false;
  const form = Object.fromEntries(await request.formData()) as Fields;
  // A change that needs the check before its own dialog (a new password)
  // asks for it first.
  if (form.intent === 'check-first')
    return {
      intent: form.for,
      stepUp: await askToStepUp({ intent: form.for }, request),
    };
  if (form.intent !== 'step-up') return attempt(form, request);
  // A step-up carries the change it was asked for, and makes it once the
  // check passes. A check that fails asks again; a change that fails after
  // it says so on the page.
  let fields: Fields;
  try {
    fields = JSON.parse(form.retry) as Fields;
  } catch {
    return { intent: 'step-up', error: 'Start the change again.' };
  }
  try {
    await stepUp(form);
  } catch (error) {
    signInAgainIf(error, request);
    return {
      intent: fields.intent,
      error: errorMessage(error),
      stepUp: await askToStepUp(fields, request),
    };
  }
  // The passkey prompt just used the click that started it, and a browser
  // may want a fresh one before it makes a passkey, so adding one waits for
  // a Continue. A new password's dialog opens now, to take it.
  if (
    (form.method === 'passkey' && fields.intent === 'add-passkey') ||
    fields.intent === 'change-password'
  )
    return { intent: fields.intent, confirmed: true };
  return attempt(fields, request);
}

function when(at: number) {
  const date = new Date(at);
  const today = new Date();
  return date.toDateString() === today.toDateString()
    ? `Today, ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
    : date.toLocaleDateString([], { day: 'numeric', month: 'short' });
}

// What a step-up is for, in the dialog's first line.
const STEP_UP_FOR: Record<string, string> = {
  'add-passkey': 'Adding a passkey',
  'remove-passkey': 'Removing a passkey',
  'change-password': 'A new password',
  'sign-out-others': 'Signing out everywhere else',
};

export function SecurityCenter() {
  const state = useLoaderData<typeof securityLoader>();
  // The two-factor page beside this one, wherever the app puts the account
  // pages.
  const twoFactorPath = useResolvedPath('../two-factor', {
    relative: 'path',
  }).pathname;
  const result = useActionData<typeof securityAction>();
  const navigation = useNavigation();
  const submit = useSubmit();
  const sent = navigation.state === 'submitting' ? navigation.formData : null;
  const submitting = sent?.get('intent');
  // The change being made, through a step-up or not.
  const doing =
    submitting === 'step-up'
      ? (JSON.parse(String(sent?.get('retry'))) as Fields).intent
      : submitting;
  // Which dialog is open, and for which passkey. A dialog closes as its form
  // is sent, and the page shows how it went.
  const [dialog, setDialog] = useState<
    | { kind: 'rename' | 'remove'; id: string; name: string }
    | { kind: 'password' }
    | null
  >(null);
  const close = () => setDialog(null);
  // A dialog the action's answer opens (the step-up, a passkey added) shows
  // until it's put away; the next answer, even the same again, opens it anew.
  const [closed, setClosed] = useState<typeof result>(undefined);
  const putAway = () => setClosed(result);
  const answer = result !== closed ? result : undefined;
  const added = answer && 'added' in answer ? answer.added : undefined;
  const confirmed = answer && 'confirmed' in answer ? answer.intent : '';
  const stepUp = answer && 'stepUp' in answer ? answer.stepUp : undefined;
  const error =
    result && 'error' in result && !('stepUp' in result) ? result.error : '';

  return (
    <>
      <PageHeading icon="shield-halved" title="Security">
        How you sign in, where you're signed in, and what happened lately.
      </PageHeading>
      <FormError error={error || undefined} />
      <FormNotice
        notice={result && 'notice' in result ? result.notice : undefined}
      />

      <Card
        mb="5"
        header={
          <CardTitle
            icon="fingerprint"
            action={
              !state.organization && (
                <Form method="post">
                  <Button
                    type="submit"
                    name="intent"
                    value="add-passkey"
                    color="primary"
                    size="small"
                    isLoading={doing === 'add-passkey'}
                  >
                    <Icon name="plus" />
                    <span>Add a passkey</span>
                  </Button>
                </Form>
              )
            }
          >
            Passkeys
          </CardTitle>
        }
      >
        <Paragraph textColor="grey" mb="3">
          {state.organization
            ? `Your organization signs you in, at ${state.organization}.`
            : 'Sign in with your fingerprint, face or screen lock.'}
        </Paragraph>
        {state.organization ? null : state.passkeys.length ? (
          <Table isFullwidth data-testid="passkeys">
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Name</Table.Th>
                <Table.Th visibilityMobile="hidden">Added</Table.Th>
                <Table.Th visibilityMobile="hidden">Last used</Table.Th>
                <Table.Th>
                  <Strong visibility="sr-only">Actions</Strong>
                </Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {state.passkeys.map(passkey => (
                <Table.Tr key={passkey.id}>
                  <Table.Td isVcentered>
                    <Flex gap="2" alignItems="center">
                      <Icon name="fingerprint" textColor="grey" />
                      <Group gap="2" alignItems="center" flexWrap="wrap">
                        <Strong>{passkey.name}</Strong>
                        <Tag isRounded>
                          {passkey.synced ? 'Synced' : 'This device'}
                        </Tag>
                      </Group>
                    </Flex>
                  </Table.Td>
                  <Table.Td visibilityMobile="hidden" isVcentered>
                    {when(passkey.createdAt)}
                  </Table.Td>
                  <Table.Td visibilityMobile="hidden" isVcentered>
                    {passkey.lastUsedAt ? when(passkey.lastUsedAt) : 'Never'}
                  </Table.Td>
                  <Table.Td textAlign="right" isVcentered isNarrow>
                    <Dropdown
                      right
                      closeOnClick
                      label={
                        <Icon
                          name="ellipsis"
                          ariaLabel={`Actions for ${passkey.name}`}
                        />
                      }
                    >
                      <Dropdown.Item
                        as="button"
                        onClick={() =>
                          setDialog({
                            kind: 'rename',
                            id: passkey.id,
                            name: passkey.name,
                          })
                        }
                      >
                        Rename
                      </Dropdown.Item>
                      <Dropdown.Item
                        as="button"
                        onClick={() =>
                          setDialog({
                            kind: 'remove',
                            id: passkey.id,
                            name: passkey.name,
                          })
                        }
                      >
                        Remove
                      </Dropdown.Item>
                    </Dropdown>
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        ) : (
          <Paragraph>
            No passkeys yet. Add one and it signs you in from then on.
          </Paragraph>
        )}
      </Card>

      <Columns mb="2">
        <Column>
          <Card
            fullHeight
            header={<CardTitle icon="mobile-screen">Two-factor</CardTitle>}
          >
            <Paragraph textColor="grey" mb="3">
              A code after a password or an emailed link.
            </Paragraph>
            <Flex
              justifyContent="space-between"
              alignItems="center"
              gap="3"
              flexWrap="wrap"
            >
              <Group gap="2" alignItems="center">
                <Icon
                  name={state.twoFactor ? 'shield-halved' : 'circle-minus'}
                  textColor={state.twoFactor ? 'success' : 'grey'}
                />
                <span>
                  {state.twoFactor ? 'On, with an authenticator app' : 'Off'}
                </span>
              </Group>
              <Button as={Link} to={twoFactorPath} size="small">
                <span>{state.twoFactor ? 'Manage' : 'Turn on'}</span>
                <Icon name="arrow-right" />
              </Button>
            </Flex>
          </Card>
        </Column>
        <Column>
          <Card fullHeight header={<CardTitle icon="key">Password</CardTitle>}>
            <Paragraph textColor="grey" mb="3">
              {state.organization
                ? 'Your organization’s sign-in is the only one.'
                : !state.password
                  ? 'This account signs in without one.'
                  : state.passwordChangedAt
                    ? `Last changed ${when(state.passwordChangedAt)}.`
                    : 'Changing it signs out every other device.'}
            </Paragraph>
            {!state.organization && (
              <Button
                size="small"
                onClick={() =>
                  // The check comes before the new password is typed.
                  (state.steppedUpUntil ?? 0) > Date.now()
                    ? setDialog({ kind: 'password' })
                    : submit(
                        { intent: 'check-first', for: 'change-password' },
                        { method: 'post' }
                      )
                }
              >
                <Icon name="key" />
                <span>
                  {state.password ? 'Change password' : 'Set a password'}
                </span>
              </Button>
            )}
          </Card>
        </Column>
      </Columns>

      <Card
        mb="5"
        header={
          <CardTitle
            icon="laptop"
            action={
              state.sessions.length > 1 && (
                <Form method="post">
                  <Button
                    type="submit"
                    name="intent"
                    value="sign-out-others"
                    size="small"
                    isLoading={doing === 'sign-out-others'}
                  >
                    <Icon name="right-from-bracket" />
                    <span>Sign out everywhere else</span>
                  </Button>
                </Form>
              )
            }
          >
            Where you're signed in
          </CardTitle>
        }
      >
        <Paragraph textColor="grey" mb="3">
          Sign out of a device you don't recognise.
        </Paragraph>
        {state.sessions.map(session => (
          <Media
            key={session.id}
            display="flex"
            alignItems="center"
            data-testid="session"
          >
            <Media.Left>
              <Icon
                name={session.device.phone ? 'mobile-screen' : 'laptop'}
                textColor="grey"
              />
            </Media.Left>
            <Media.Content>
              <Strong>{session.device.label}</Strong>
              <Paragraph textColor="grey" textSize="7">
                {session.current
                  ? 'This device · now'
                  : `Last seen ${when(session.lastSeenAt)}`}
              </Paragraph>
            </Media.Content>
            <Media.Right>
              {/* This device signs out the way the app does; another one
                  ends its session here. */}
              <Form
                method="post"
                action={session.current ? '/sign-out' : undefined}
              >
                <input type="hidden" name="id" value={session.id} />
                <Button
                  type="submit"
                  name="intent"
                  value="sign-out-device"
                  size="small"
                  color="ghost"
                  textColor="inherit"
                >
                  Sign out
                </Button>
              </Form>
            </Media.Right>
          </Media>
        ))}
      </Card>

      <Card
        mb="5"
        header={<CardTitle icon="clock-rotate-left">Activity</CardTitle>}
      >
        <Paragraph textColor="grey" mb="3">
          The last 30 days.
        </Paragraph>
        {state.activity.length ? (
          <Flex flexDirection="column" gap="3" data-testid="activity">
            {state.activity.map(event => (
              <Flex key={`${event.at}-${event.type}`} gap="2">
                <Icon
                  name="circle"
                  features="fa-2xs"
                  size="small"
                  textColor="primary"
                />
                <div>
                  <Paragraph textWeight="semibold">{event.type}</Paragraph>
                  <Paragraph textColor="grey" textSize="7">
                    {when(event.at)} · {event.device}
                    {event.detail ? ` · ${event.detail}` : ''}
                  </Paragraph>
                </div>
              </Flex>
            ))}
          </Flex>
        ) : (
          <Paragraph>Nothing in the last 30 days.</Paragraph>
        )}
      </Card>

      {dialog?.kind === 'rename' && (
        <FormDialog
          icon="fingerprint"
          title="Rename passkey"
          intro="A name that tells you which device or password manager holds it."
          onClose={close}
          action={
            <Button
              name="intent"
              value="rename-passkey"
              color="primary"
              isLoading={doing === 'rename-passkey'}
            >
              Save
            </Button>
          }
        >
          <input type="hidden" name="id" value={dialog.id} />
          <Input
            label="Name"
            name="name"
            defaultValue={dialog.name}
            maxLength={60}
            required
          />
        </FormDialog>
      )}

      {dialog?.kind === 'remove' && (
        <FormDialog
          icon="trash"
          tone="danger"
          title="Remove this passkey?"
          intro={`“${dialog.name}” will no longer sign you in. You can add it again later.`}
          onClose={close}
          cancel="Keep it"
          action={
            <Button name="intent" value="remove-passkey" color="danger">
              <Icon name="trash" />
              <span>Remove passkey</span>
            </Button>
          }
        >
          <input type="hidden" name="id" value={dialog.id} />
        </FormDialog>
      )}

      {(dialog?.kind === 'password' || confirmed === 'change-password') && (
        <FormDialog
          icon="key"
          title={state.password ? 'Change your password' : 'Set a password'}
          intro="Every other device signed in to your account will be signed out."
          onClose={() => {
            close();
            putAway();
          }}
          action={
            <Button name="intent" value="change-password" color="primary">
              <Icon name="key" />
              <span>Save the new password</span>
            </Button>
          }
        >
          {state.password && <input type="hidden" name="had" value="yes" />}
          <PasswordInput
            label="New password"
            name="password"
            autoComplete="new-password"
            minLength={10}
            required
            message="At least 10 characters."
          />
        </FormDialog>
      )}

      {doing === 'add-passkey' && (
        <Dialog
          icon="fingerprint"
          title="Add a passkey"
          intro="Follow your browser's prompt: your fingerprint, face or screen lock, or a password manager."
          footer={<DialogActions onCancel={cancelAdding} />}
        >
          <Flex flexDirection="column" alignItems="center" gap="3" py="4">
            <IconTile icon="fingerprint" />
            <Paragraph textColor="grey">Waiting for your browser…</Paragraph>
          </Flex>
        </Dialog>
      )}

      {added && (
        <FormDialog
          icon="fingerprint"
          title="Add a passkey"
          intro="It signs you in from now on. Give it a name you'll recognise."
          onClose={putAway}
          cancel={null}
          action={
            <Button name="intent" value="rename-passkey" color="primary">
              Done
            </Button>
          }
        >
          <Callout
            icon="circle-check"
            tone="success"
            title="Passkey added"
            mb="4"
          >
            We emailed you to say so.
          </Callout>
          <input type="hidden" name="id" value={added.id} />
          <Input
            label="Name"
            name="name"
            defaultValue={added.name}
            maxLength={60}
            required
          />
        </FormDialog>
      )}

      {confirmed === 'add-passkey' && doing !== 'add-passkey' && (
        <FormDialog
          icon="fingerprint"
          title="Add a passkey"
          intro="You're confirmed. Continue, then follow your browser's prompt."
          onClose={putAway}
          action={
            <Button name="intent" value="add-passkey" color="primary">
              <span>Continue</span>
              <Icon name="arrow-right" />
            </Button>
          }
        >
          {null}
        </FormDialog>
      )}

      {stepUp && doing !== 'add-passkey' && (
        <StepUpDialog
          methods={stepUp.methods}
          retry={stepUp.retry}
          error={answer && 'error' in answer ? answer.error : undefined}
          checking={
            submitting === 'step-up' ? String(sent?.get('method')) : undefined
          }
          onClose={putAway}
        />
      )}
    </>
  );
}

// A dialog in the security center's look: an icon by the title, a line
// under it, what it asks, and its actions at the foot.
function Dialog({
  icon,
  tone,
  title,
  intro,
  onClose,
  footer,
  children,
}: {
  icon: string;
  tone?: 'danger';
  title: string;
  intro?: string;
  onClose?: () => void;
  footer?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <Modal
      active
      type="card"
      onClose={onClose}
      closeOnEscape={Boolean(onClose)}
      modalCardTitle={
        <Group gap="2" alignItems="center" textSize="5" textWeight="semibold">
          <Icon name={icon} textColor={tone ?? 'primary'} />
          <span>{title}</span>
        </Group>
      }
      modalCardFoot={footer}
    >
      {intro && (
        <Paragraph textColor="grey" mb={children ? '4' : undefined}>
          {intro}
        </Paragraph>
      )}
      {children}
    </Modal>
  );
}

// The foot's buttons, on the right: a way back, and the dialog's action.
function DialogActions({
  cancel,
  onCancel,
  children,
}: {
  cancel?: string | null;
  onCancel?: () => void;
  children?: ReactNode;
}) {
  return (
    <Buttons isRight flexGrow="1">
      {cancel !== null && onCancel && (
        <Button type="button" onClick={onCancel}>
          {cancel ?? 'Cancel'}
        </Button>
      )}
      {children}
    </Buttons>
  );
}

// A dialog whose body is a form, sent by the action at its foot. Sending it
// closes the dialog.
function FormDialog({
  action,
  cancel,
  onClose,
  children,
  ...dialog
}: {
  icon: string;
  tone?: 'danger';
  title: string;
  intro?: string;
  onClose: () => void;
  cancel?: string | null;
  action: ReactElement<{ form?: string; type?: string }>;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <Dialog
      {...dialog}
      onClose={onClose}
      footer={
        <DialogActions cancel={cancel} onCancel={onClose}>
          <Submit form={id}>{action}</Submit>
        </DialogActions>
      }
    >
      <Form method="post" id={id} onSubmit={onClose}>
        {children}
      </Form>
    </Dialog>
  );
}

// The action button, made the submit button of the dialog's form.
function Submit({
  form,
  children,
}: {
  form: string;
  children: ReactElement<{ form?: string; type?: string }>;
}) {
  return cloneElement(children, { form, type: 'submit' });
}

// Confirm it's you: a passkey first, then an app code or the password,
// whichever the account has. Passing makes the change it was opened for.
function StepUpDialog({
  methods,
  retry,
  error,
  checking,
  onClose,
}: {
  methods: { passkey: boolean; code: boolean; password: boolean };
  retry: Fields;
  error?: string;
  // The way being checked, while the check (and the change after it) runs.
  checking?: string;
  onClose: () => void;
}) {
  const id = useId();
  const busy = Boolean(checking);
  // While a check runs, the dialog stays: putting it away wouldn't stop
  // the change. Cancel then ends a passkey prompt, which ends the check.
  const close = busy ? undefined : onClose;
  const cancel = busy
    ? checking === 'passkey'
      ? () => WebAuthnAbortService.cancelCeremony()
      : undefined
    : onClose;
  const carry = (
    <input type="hidden" name="retry" value={JSON.stringify(retry)} />
  );
  const typed = methods.code || methods.password;
  const ways = [
    methods.passkey && 'your passkey',
    methods.code
      ? 'a code from your authenticator app'
      : methods.password && 'your password',
  ].filter(Boolean);
  // An account single sign-on made has its organization's sign-in as the
  // check, which only signing in again renews.
  if (!ways.length)
    return (
      <Dialog
        icon="shield-halved"
        title="Confirm it's you"
        intro="Your organization's sign-in is how this account confirms it's you. Sign in again, then make the change within five minutes."
        onClose={close}
        footer={
          <DialogActions onCancel={close}>
            <Form method="post" action="/sign-out">
              <Button type="submit" color="primary">
                <Icon name="right-from-bracket" />
                <span>Sign out to sign in again</span>
              </Button>
            </Form>
          </DialogActions>
        }
      />
    );
  return (
    <Dialog
      icon="shield-halved"
      title="Confirm it's you"
      intro={`${STEP_UP_FOR[retry.intent] ?? 'This change'} needs a fresh check. Use ${ways.join(', or ')}.`}
      onClose={close}
      footer={
        <DialogActions onCancel={cancel}>
          {typed && (
            <Button
              type="submit"
              form={id}
              name="intent"
              value="step-up"
              isLoading={busy}
            >
              {methods.code
                ? 'Confirm with the code'
                : 'Confirm with your password'}
            </Button>
          )}
        </DialogActions>
      }
    >
      <FormError error={error} />
      {methods.passkey && (
        <Form method="post">
          {carry}
          <input type="hidden" name="method" value="passkey" />
          <Button
            type="submit"
            name="intent"
            value="step-up"
            color="primary"
            isFullwidth
            isLoading={busy}
          >
            <Icon name="fingerprint" />
            <span>Use your passkey</span>
          </Button>
        </Form>
      )}
      {methods.passkey && typed && <OrDivider>Or</OrDivider>}
      {typed && (
        <Form method="post" id={id}>
          {carry}
          <input
            type="hidden"
            name="method"
            value={methods.code ? 'code' : 'password'}
          />
          {methods.code ? (
            <PinInput
              label="Authenticator code"
              name="code"
              length={6}
              required
            />
          ) : (
            <PasswordInput
              label="Your password"
              name="password"
              autoComplete="current-password"
              required
            />
          )}
        </Form>
      )}
    </Dialog>
  );
}
