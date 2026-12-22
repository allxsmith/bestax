import { useId, useState } from 'react';
import { Form, useNavigation } from 'react-router';
import {
  Button,
  Buttons,
  Card,
  Divider,
  EmptyState,
  Flex,
  Group,
  Icon,
  Input,
  Paragraph,
  RadioCard,
  Radios,
  Strong,
  Tag,
} from '@allxsmith/bestax-bulma';
import type { Role } from '../api/auth.ts';
import { demoApi, type OutboxMessage } from '../api/demo.ts';
import { teamApi, type Invitation } from '../api/team.ts';
import { errorMessage } from '../errors.ts';
import { A_ROLE, ROLE_ICONS, ROLE_MAY, ROLE_NAMES, ROLES } from '../roles.ts';
import { useSession } from '../session.ts';
import { AccountDialog, DialogActions } from './AccountDialog.tsx';
import { breakable, Callout, FormError, IconTile } from './AuthLayout.tsx';
import { DemoInbox } from './DemoInbox.tsx';
import { CardTitle } from './PageHeading.tsx';

// Inviting people to the team, for the app's team page: the dialog that
// sends an invitation, the card of the ones still pending, and the part of
// the page's action that makes their changes. The page owns the rest: its
// heading, its members, and where the action's notice shows.

// A day of the year, as the pages say it: "23 December".
const day = (at: number) =>
  new Date(at).toLocaleDateString([], { day: 'numeric', month: 'long' });

const DAY_MS = 1000 * 60 * 60 * 24;

function expiresIn(at: number) {
  const days = Math.ceil((at - Date.now()) / DAY_MS);
  if (days <= 0) return 'Expires today';
  return days === 1 ? 'Expires in a day' : `Expires in ${days} days`;
}

export type InviteResult =
  | { intent: 'invite'; sent: Invitation; inbox: OutboxMessage[] | null }
  | { intent: 'invite'; inviteError: string }
  | { notice: string }
  | { error: string };

// The invitations' part of a team page's action: sends one, sends one
// again, or revokes one, by the form's `intent`, and answers undefined for
// a form that is none of them, which the page's own action then handles.
export async function inviteAction(
  form: FormData
): Promise<InviteResult | undefined> {
  const id = String(form.get('id') ?? '');
  switch (form.get('intent')) {
    case 'invite':
      try {
        const { invitation } = await teamApi.invite(
          String(form.get('email') ?? ''),
          String(form.get('role') ?? '') as Role
        );
        return {
          intent: 'invite',
          sent: invitation,
          // The demo's inbox, which a real backend doesn't have.
          inbox: await demoApi.outbox(invitation.email).catch(() => null),
        };
      } catch (error) {
        return { intent: 'invite', inviteError: errorMessage(error) };
      }
    case 'resend-invitation':
      try {
        const { invitation } = await teamApi.resendInvitation(id);
        return {
          notice: `A new link went to ${invitation.email}. The old one no longer works.`,
        };
      } catch (error) {
        return { error: errorMessage(error) };
      }
    case 'revoke-invitation':
      try {
        const { email } = await teamApi.revokeInvitation(id);
        return {
          notice: `The invitation for ${email} is revoked, and its link no longer works.`,
        };
      } catch (error) {
        return { error: errorMessage(error) };
      }
    default:
      return undefined;
  }
}

// The dialog that invites someone: an email and a role, each role with
// what it may do. `roles` are the ones the account may invite as, from the
// team's `inviteRoles`. `result` is the page's action data: the dialog
// shows its own answers, and after one is sent, the email in the demo
// inbox with its link.
export function InviteDialog({
  team,
  roles,
  result,
  onClose,
}: {
  // The team's name, from the team's state, or null for "the team".
  team: string | null;
  roles: Role[];
  result: unknown;
  onClose: () => void;
}) {
  const formId = useId();
  const session = useSession();
  const navigation = useNavigation();
  const busy =
    navigation.state === 'submitting' &&
    navigation.formData?.get('intent') === 'invite';
  // An answer from before the dialog opened, or before "Invite someone
  // else", isn't this invitation's.
  const [stale, setStale] = useState(result);
  const answer =
    result !== stale &&
    typeof result === 'object' &&
    result !== null &&
    'intent' in result &&
    result.intent === 'invite'
      ? (result as Extract<InviteResult, { intent: 'invite' }>)
      : undefined;
  const offered = ROLES.filter(role => roles.includes(role)).reverse();

  if (answer && 'sent' in answer) {
    const { sent, inbox } = answer;
    return (
      <AccountDialog
        icon="circle-check"
        tone="success"
        title="Invitation sent"
        intro={
          <>
            <Strong>{sent.email}</Strong> can join as {A_ROLE[sent.role]} until{' '}
            {day(sent.expiresAt)}.
          </>
        }
        onClose={onClose}
        footer={
          <DialogActions cancel={null}>
            <Button
              type="button"
              color="ghost"
              onClick={() => setStale(result)}
            >
              <Icon name="user-plus" />
              <span>Invite someone else</span>
            </Button>
            <Button type="button" color="primary" onClick={onClose}>
              Done
            </Button>
          </DialogActions>
        }
      >
        <DemoInbox messages={inbox} limit={1} />
        {inbox?.length && session ? (
          <Callout icon="circle-info" tone="info" mt="4" mb="0">
            You're signed in as {session.user.name}, so the link asks you to
            sign out first. Then you can accept as them.
          </Callout>
        ) : null}
      </AccountDialog>
    );
  }

  const error = answer && 'inviteError' in answer ? answer.inviteError : '';
  return (
    <AccountDialog
      icon="user-plus"
      title={`Invite someone to ${team ?? 'the team'}`}
      intro="They get an email with a link that works once, for 7 days."
      onClose={busy ? undefined : onClose}
      footer={
        <DialogActions onCancel={busy ? undefined : onClose}>
          <Button
            type="submit"
            form={formId}
            name="intent"
            value="invite"
            color="primary"
            isLoading={busy}
          >
            <Icon name="paper-plane" />
            <span>Send invitation</span>
          </Button>
        </DialogActions>
      }
    >
      <FormError error={error || undefined} />
      <Form method="post" id={formId}>
        <Input
          label="Email"
          name="email"
          type="email"
          iconLeftName="envelope"
          autoComplete="off"
          color={error ? 'danger' : undefined}
          required
        />
        <Radios label="Role" name="role" defaultValue="member">
          {offered.map(role => (
            <RadioCard
              key={role}
              value={role}
              hasIndicator
              title={
                <Group gap="2" alignItems="center">
                  <Icon name={ROLE_ICONS[role]} size="small" />
                  <span>{ROLE_NAMES[role]}</span>
                </Group>
              }
              description={ROLE_MAY[role]}
            />
          ))}
        </Radios>
      </Form>
    </AccountDialog>
  );
}

// The button that opens the dialog, for the page's heading.
export function InviteButton({
  onClick,
  size,
}: {
  onClick: () => void;
  size?: 'small';
}) {
  return (
    <Button
      type="button"
      color={size ? undefined : 'primary'}
      size={size}
      onClick={onClick}
    >
      <Icon name="user-plus" />
      <span>Invite someone</span>
    </Button>
  );
}

// The invitations nobody has answered yet, each with Resend and Revoke.
// Both post to the page's own action, which hands them to inviteAction.
// `roles` are the ones the account may invite as, as the dialog's are: only
// an invitation to one of them can be sent again.
export function PendingInvitations({
  invitations,
  roles,
  onInvite,
}: {
  invitations: Invitation[];
  roles: Role[];
  // Opens the invite dialog, from the empty card.
  onInvite?: () => void;
}) {
  const sent = useNavigation().formData;
  const doing = (intent: string, id: string) =>
    sent?.get('intent') === intent && sent.get('id') === id;
  return (
    <Card
      mt="5"
      header={
        <Group gap="2" alignItems="center">
          <CardTitle icon="envelope-open-text">Pending invitations</CardTitle>
          {invitations.length > 0 && <Tag isRounded>{invitations.length}</Tag>}
        </Group>
      }
    >
      <Paragraph textColor="grey" mb="4">
        Each link works once, for 7 days. Resending sends a new link and ends
        the old one.
      </Paragraph>
      {invitations.length === 0 ? (
        <EmptyState
          icon="envelope-open-text"
          title="No pending invitations"
          titleAs="h3"
          description="Invite someone, and they show here until they accept."
        >
          {onInvite && <InviteButton size="small" onClick={onInvite} />}
        </EmptyState>
      ) : (
        <div data-testid="invitations">
          {invitations.map((invitation, index) => (
            <div key={invitation.id}>
              {index > 0 && <Divider my="3" />}
              <Flex alignItems="center" flexWrap="wrap" gap="3">
                {/* The address keeps its icon beside it on a phone, where the
                    role and the buttons drop under them. */}
                <Flex
                  alignItems="center"
                  gap="3"
                  flexGrow="1"
                  style={{ flexBasis: '16rem' }}
                >
                  <IconTile icon="envelope" flexShrink="0" />
                  <Flex
                    flexDirection="column"
                    flexGrow="1"
                    style={{ minWidth: 0 }}
                  >
                    <Strong>{breakable(invitation.email)}</Strong>
                    <Paragraph textColor="grey">
                      Invited by {invitation.invitedBy} ·{' '}
                      {invitation.hasAccount
                        ? 'Has an account now'
                        : expiresIn(invitation.expiresAt)}
                    </Paragraph>
                  </Flex>
                </Flex>
                <Tag isRounded>
                  <Icon name={ROLE_ICONS[invitation.role]} size="small" />
                  <span>{ROLE_NAMES[invitation.role]}</span>
                </Tag>
                <Form method="post">
                  <input type="hidden" name="id" value={invitation.id} />
                  <Buttons>
                    {!invitation.hasAccount &&
                      roles.includes(invitation.role) && (
                        <Button
                          type="submit"
                          name="intent"
                          value="resend-invitation"
                          size="small"
                          color="ghost"
                          aria-label={`Resend the invitation for ${invitation.email}`}
                          isLoading={doing('resend-invitation', invitation.id)}
                        >
                          <Icon name="rotate-right" />
                          <span>Resend</span>
                        </Button>
                      )}
                    <Button
                      type="submit"
                      name="intent"
                      value="revoke-invitation"
                      size="small"
                      color="ghost"
                      textColor="danger"
                      aria-label={`Revoke the invitation for ${invitation.email}`}
                      isLoading={doing('revoke-invitation', invitation.id)}
                    >
                      <Icon name="ban" />
                      <span>Revoke</span>
                    </Button>
                  </Buttons>
                </Form>
              </Flex>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
