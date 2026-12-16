import { useState, type ReactNode } from 'react';
import {
  Form,
  Link,
  useActionData,
  useLoaderData,
  useNavigation,
  useResolvedPath,
  type ActionFunctionArgs,
} from 'react-router';
import {
  startAuthentication,
  startRegistration,
} from '@simplewebauthn/browser';
import {
  Button,
  Buttons,
  Card,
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
  OrDivider,
} from '../components/AuthLayout.tsx';
import { PageHeading } from '../components/PageHeading.tsx';
import { errorMessage } from '../errors.ts';

// The security center: how the account signs in, where it's signed in, and
// what happened lately. A change that adds or takes away a way in asks the
// visitor to confirm it's them first (step-up), then goes ahead.

export async function securityLoader() {
  return accountApi.security();
}

type Fields = Record<string, string>;

async function perform(fields: Fields) {
  switch (fields.intent) {
    case 'add-passkey': {
      const { options } = await accountApi.addPasskeyOptions();
      const response = await startRegistration({ optionsJSON: options });
      const { passkey } = await accountApi.addPasskey(response);
      return { added: passkey };
    }
    case 'rename-passkey':
      await accountApi.renamePasskey(fields.id, fields.name);
      return { notice: 'Passkey renamed.' };
    case 'remove-passkey':
      await accountApi.removePasskey(fields.id);
      return { notice: 'Passkey removed.' };
    case 'change-password':
      await accountApi.changePassword(fields.password);
      return {
        notice: 'Password changed. Every other device is signed out.',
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

export async function securityAction({ request }: ActionFunctionArgs) {
  const form = Object.fromEntries(await request.formData()) as Fields;
  // A step-up carries the change it was asked for, and makes it once the
  // check passes.
  const fields =
    form.intent === 'step-up' ? (JSON.parse(form.retry) as Fields) : form;
  try {
    if (form.intent === 'step-up') await stepUp(form);
    return { intent: fields.intent, ...(await perform(fields)) };
  } catch (error) {
    if (error instanceof ApiError && error.code === 'step_up') {
      const { methods } = await accountApi.stepUpOptions();
      return { intent: fields.intent, stepUp: { methods, retry: fields } };
    }
    return {
      intent: fields.intent,
      error: errorMessage(error),
      ...(form.intent === 'step-up'
        ? {
            stepUp: {
              methods: (await accountApi.stepUpOptions()).methods,
              retry: fields,
            },
          }
        : {}),
    };
  }
}

function when(at: number) {
  const date = new Date(at);
  const today = new Date();
  return date.toDateString() === today.toDateString()
    ? `Today, ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
    : date.toLocaleDateString([], { day: 'numeric', month: 'short' });
}

// A card's title, with its icon, and an action on the right.
function CardHeader({
  icon,
  title,
  action,
}: {
  icon: string;
  title: string;
  action?: ReactNode;
}) {
  return (
    <Flex
      justifyContent="space-between"
      alignItems="center"
      gap="3"
      flexGrow="1"
      flexWrap="wrap"
    >
      <Group gap="2" alignItems="center">
        <Icon name={icon} textColor="grey" />
        <span>{title}</span>
      </Group>
      {action}
    </Flex>
  );
}

export function SecurityCenter() {
  const state = useLoaderData<typeof securityLoader>();
  // The two-factor page beside this one, wherever the app puts the account
  // pages.
  const twoFactorPath = useResolvedPath('../two-factor', {
    relative: 'path',
  }).pathname;
  const result = useActionData<typeof securityAction>();
  const navigation = useNavigation();
  const busy = navigation.state === 'submitting';
  const submitting = busy ? navigation.formData?.get('intent') : undefined;
  // Which dialog is open, and for which passkey.
  const [dialog, setDialog] = useState<
    | { kind: 'rename' | 'remove'; id: string; name: string }
    | { kind: 'password' }
    | null
  >(null);
  // The added passkey's dialog shows until it's put away.
  const [dismissed, setDismissed] = useState<string | null>(null);
  const added = result && 'added' in result ? result.added : undefined;

  const error = result && 'error' in result && !('stepUp' in result);

  return (
    <>
      <PageHeading icon="shield-halved" title="Security">
        How you sign in, where you're signed in, and what happened lately.
      </PageHeading>
      <FormError
        error={error ? (result as { error: string }).error : undefined}
      />
      <FormNotice
        notice={result && 'notice' in result ? result.notice : undefined}
      />

      <Card
        mb="5"
        header={
          <CardHeader
            icon="fingerprint"
            title="Passkeys"
            action={
              <Form method="post">
                <Button
                  type="submit"
                  name="intent"
                  value="add-passkey"
                  color="primary"
                  size="small"
                  isLoading={submitting === 'add-passkey'}
                >
                  <Icon name="plus" />
                  <span>Add a passkey</span>
                </Button>
              </Form>
            }
          />
        }
      >
        {state.passkeys.length ? (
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
                  <Table.Td>
                    <Group gap="2" alignItems="center" flexWrap="wrap">
                      <Strong>{passkey.name}</Strong>
                      <Tag isRounded>
                        {passkey.synced ? 'Synced' : 'This device'}
                      </Tag>
                    </Group>
                  </Table.Td>
                  <Table.Td visibilityMobile="hidden">
                    {when(passkey.createdAt)}
                  </Table.Td>
                  <Table.Td visibilityMobile="hidden">
                    {passkey.lastUsedAt ? when(passkey.lastUsedAt) : 'Never'}
                  </Table.Td>
                  <Table.Td textAlign="right">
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
          <Paragraph textColor="grey">
            No passkeys yet. Add one to sign in with your fingerprint, face or
            screen lock.
          </Paragraph>
        )}
      </Card>

      <Card
        mb="5"
        header={
          <CardHeader
            icon="mobile-screen"
            title="Two-factor"
            action={
              <Button as={Link} to={twoFactorPath} size="small">
                <span>Manage</span>
                <Icon name="arrow-right" />
              </Button>
            }
          />
        }
      >
        <Group gap="2" alignItems="center">
          <Icon
            name={state.twoFactor ? 'circle-check' : 'circle-minus'}
            textColor={state.twoFactor ? 'success' : 'grey'}
          />
          <span>
            {state.twoFactor
              ? 'On, with an authenticator app'
              : 'Off: a password or an emailed link signs in on its own'}
          </span>
        </Group>
      </Card>

      <Card
        mb="5"
        header={
          <CardHeader
            icon="key"
            title="Password"
            action={
              <Button
                size="small"
                onClick={() => setDialog({ kind: 'password' })}
              >
                <Icon name="key" />
                <span>
                  {state.password ? 'Change password' : 'Set a password'}
                </span>
              </Button>
            }
          />
        }
      >
        <Paragraph textColor="grey">
          {state.password
            ? 'Changing it signs out every other device.'
            : 'This account signs in without one.'}
        </Paragraph>
      </Card>

      <Card
        mb="5"
        header={
          <CardHeader
            icon="laptop"
            title="Where you're signed in"
            action={
              state.sessions.length > 1 && (
                <Form method="post">
                  <Button
                    type="submit"
                    name="intent"
                    value="sign-out-others"
                    size="small"
                    isLoading={submitting === 'sign-out-others'}
                  >
                    <Icon name="right-from-bracket" />
                    <span>Sign out everywhere else</span>
                  </Button>
                </Form>
              )
            }
          />
        }
      >
        {state.sessions.map(session => (
          <Media key={session.id} data-testid="session">
            <Media.Left>
              <Icon
                name={session.device.phone ? 'mobile-screen' : 'laptop'}
                textColor="grey"
              />
            </Media.Left>
            <Media.Content>
              <Group gap="2" alignItems="center">
                <Strong>{session.device.label}</Strong>
                {session.current && (
                  <Tag color="success" isRounded>
                    This device
                  </Tag>
                )}
              </Group>
              <Paragraph textColor="grey" textSize="7">
                {session.current
                  ? 'Now'
                  : `Last seen ${when(session.lastSeenAt)}`}
                {' · '}
                Signed in {when(session.createdAt)}
              </Paragraph>
            </Media.Content>
            {!session.current && (
              <Media.Right>
                <Form method="post">
                  <input type="hidden" name="id" value={session.id} />
                  <Button
                    type="submit"
                    name="intent"
                    value="sign-out-device"
                    size="small"
                    color="ghost"
                  >
                    Sign out
                  </Button>
                </Form>
              </Media.Right>
            )}
          </Media>
        ))}
      </Card>

      <Card
        mb="5"
        header={<CardHeader icon="clock-rotate-left" title="Activity" />}
      >
        {state.activity.length ? (
          state.activity.map(event => (
            <Media key={`${event.at}-${event.type}`}>
              <Media.Left>
                <Icon name="circle" size="small" textColor="primary" />
              </Media.Left>
              <Media.Content>
                <Strong>{event.type}</Strong>
                <Paragraph textColor="grey" textSize="7">
                  {when(event.at)} · {event.device}
                  {event.detail ? ` · ${event.detail}` : ''}
                </Paragraph>
              </Media.Content>
            </Media>
          ))
        ) : (
          <Paragraph textColor="grey">Nothing in the last 30 days.</Paragraph>
        )}
        <Paragraph textColor="grey" textSize="7" mt="3">
          The last 30 days.
        </Paragraph>
      </Card>

      {dialog?.kind === 'rename' && (
        <Dialog
          icon="fingerprint"
          title="Rename passkey"
          intro="A name that tells you which device or password manager holds it."
          onClose={() => setDialog(null)}
        >
          <Form method="post">
            <input type="hidden" name="id" value={dialog.id} />
            <Input
              label="Name"
              name="name"
              defaultValue={dialog.name}
              required
            />
            <DialogButtons onCancel={() => setDialog(null)}>
              <Button
                type="submit"
                name="intent"
                value="rename-passkey"
                color="primary"
                isLoading={submitting === 'rename-passkey'}
              >
                Save
              </Button>
            </DialogButtons>
          </Form>
        </Dialog>
      )}

      {dialog?.kind === 'remove' && (
        <Dialog
          icon="trash"
          tone="danger"
          title="Remove this passkey?"
          intro={`“${dialog.name}” will no longer sign you in. You can add it again later.`}
          onClose={() => setDialog(null)}
        >
          <Form method="post" onSubmit={() => setDialog(null)}>
            <input type="hidden" name="id" value={dialog.id} />
            <DialogButtons cancel="Keep it" onCancel={() => setDialog(null)}>
              <Button
                type="submit"
                name="intent"
                value="remove-passkey"
                color="danger"
                isLoading={submitting === 'remove-passkey'}
              >
                <Icon name="trash" />
                <span>Remove passkey</span>
              </Button>
            </DialogButtons>
          </Form>
        </Dialog>
      )}

      {dialog?.kind === 'password' && (
        <Dialog
          icon="key"
          title={state.password ? 'Change your password' : 'Set a password'}
          intro="Every other device signed in to your account will be signed out."
          onClose={() => setDialog(null)}
        >
          <Form method="post" onSubmit={() => setDialog(null)}>
            <PasswordInput
              label="New password"
              name="password"
              autoComplete="new-password"
              minLength={10}
              required
              message="At least 10 characters."
            />
            <DialogButtons onCancel={() => setDialog(null)}>
              <Button
                type="submit"
                name="intent"
                value="change-password"
                color="primary"
                isLoading={submitting === 'change-password'}
              >
                <Icon name="key" />
                <span>Save the new password</span>
              </Button>
            </DialogButtons>
          </Form>
        </Dialog>
      )}

      {submitting === 'add-passkey' && (
        <Dialog
          icon="fingerprint"
          title="Add a passkey"
          intro="Follow your browser's prompt: your fingerprint, face or screen lock, or a password manager."
        >
          <Flex flexDirection="column" alignItems="center" gap="3" py="5">
            <Icon
              name="fingerprint"
              size="large"
              features="fa-2x"
              textColor="primary"
            />
            <Paragraph textColor="grey">Waiting for your browser…</Paragraph>
          </Flex>
        </Dialog>
      )}

      {added && dismissed !== added.id && (
        <Dialog
          icon="fingerprint"
          title="Add a passkey"
          intro="It signs you in from now on. Give it a name you'll recognise."
          onClose={() => setDismissed(added.id)}
        >
          <Callout
            icon="circle-check"
            tone="success"
            title="Passkey added"
            mb="4"
          >
            We emailed you to say so.
          </Callout>
          <Form method="post">
            <input type="hidden" name="id" value={added.id} />
            <Input
              label="Name"
              name="name"
              defaultValue={added.name}
              required
            />
            <DialogButtons>
              <Button
                type="submit"
                name="intent"
                value="rename-passkey"
                color="primary"
              >
                Done
              </Button>
            </DialogButtons>
          </Form>
        </Dialog>
      )}

      {result && 'stepUp' in result && result.stepUp && (
        <StepUpDialog
          key={JSON.stringify(result)}
          methods={result.stepUp.methods}
          retry={result.stepUp.retry}
          error={'error' in result ? result.error : undefined}
          busy={submitting === 'step-up'}
        />
      )}
    </>
  );
}

// A dialog in the security center's look: an icon by the title, a line
// under it, and its form.
function Dialog({
  icon,
  tone,
  title,
  intro,
  onClose,
  children,
}: {
  icon: string;
  tone?: 'danger';
  title: string;
  intro?: string;
  onClose?: () => void;
  children: ReactNode;
}) {
  return (
    <Modal
      active
      type="card"
      onClose={onClose}
      closeOnEscape={Boolean(onClose)}
      modalCardTitle={
        <Group gap="2" alignItems="center">
          <Icon name={icon} textColor={tone ?? 'primary'} />
          <span>{title}</span>
        </Group>
      }
    >
      {intro && (
        <Paragraph textColor="grey" mb="4">
          {intro}
        </Paragraph>
      )}
      {children}
    </Modal>
  );
}

function DialogButtons({
  cancel = 'Cancel',
  onCancel,
  children,
}: {
  cancel?: string;
  onCancel?: () => void;
  children: ReactNode;
}) {
  return (
    <Buttons mt="5" display="flex" justifyContent="flex-end">
      {onCancel && (
        <Button type="button" color="ghost" onClick={onCancel}>
          {cancel}
        </Button>
      )}
      {children}
    </Buttons>
  );
}

// Confirm it's you: a passkey first, then an app code or the password,
// whichever the account has. Passing makes the change it was opened for.
function StepUpDialog({
  methods,
  retry,
  error,
  busy,
}: {
  methods: { passkey: boolean; code: boolean; password: boolean };
  retry: Fields;
  error?: string;
  busy: boolean;
}) {
  const [open, setOpen] = useState(true);
  if (!open) return null;
  const close = () => setOpen(false);
  const carry = (
    <input type="hidden" name="retry" value={JSON.stringify(retry)} />
  );
  return (
    <Dialog
      icon="shield-halved"
      title="Confirm it's you"
      intro="This change needs a fresh check."
      onClose={close}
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
      {methods.passkey && (methods.code || methods.password) && (
        <OrDivider>Or</OrDivider>
      )}
      {(methods.code || methods.password) && (
        <Form method="post">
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
          <DialogButtons onCancel={close}>
            <Button
              type="submit"
              name="intent"
              value="step-up"
              isLoading={busy}
            >
              {methods.code
                ? 'Confirm with the code'
                : 'Confirm with your password'}
            </Button>
          </DialogButtons>
        </Form>
      )}
    </Dialog>
  );
}
