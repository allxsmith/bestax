import { useEffect, useRef, useState } from 'react';
import { useLoaderData, useRevalidator } from 'react-router';
import { BarChart } from '@allxsmith/bestax-charts';
import {
  Avatar,
  Avatars,
  Badge,
  Block,
  Button,
  Buttons,
  Control,
  DataTable,
  Dialog,
  Field,
  Flex,
  Group,
  Icon,
  Input,
  Numberinput,
  Paragraph,
  Popover,
  Progress,
  Select,
  Span,
  Switch,
  Tag,
  Title,
  Toast,
} from '@allxsmith/bestax-bulma';
import { ChartNote, ChartPanel } from '../../blocks/chart-panel';
import { knownAs } from '../../account/plans.ts';
import { ACTIVITY, TEAM } from '../../app/data.ts';
import {
  errorMessage,
  teamApi,
  useSession,
  type Invitation,
  type Role,
  type User,
} from '../../blocks/auth-kit';
import { PLANS } from '../../site/content.ts';
import { useVisitState } from '../../visit.tsx';
import { MenuPopover } from '../../composites/MenuPopover.tsx';
import { Panel, Row } from '../../composites/app/Page.tsx';
import { SettingsShell } from '../../composites/app/SettingsShell.tsx';
import { useKeepFocus } from '../../composites/useKeepFocus.ts';
import { useSettings } from '../../settings.tsx';

const ROLES: Role[] = ['owner', 'admin', 'member'];
const ROLE_NAMES: Record<Role, string> = {
  owner: 'Owner',
  admin: 'Admin',
  member: 'Member',
};
const A_ROLE: Record<Role, string> = {
  owner: 'an owner',
  admin: 'an admin',
  member: 'a member',
};

/** What a seat costs a month, as the pricing page says it. */
const SEAT = PLANS.find(plan => plan.name === 'Team')?.price ?? 0;

/** The day an invitation went, such as "Dec 18". */
const DAY = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
});

/** Who is on the team and their roles, from the auth kit's team API. */
export const teamLoader = () => teamApi.members();

const initialsOf = (name: string) =>
  name
    .split(' ')
    .map(word => word[0])
    .join('');

/**
 * The team: who is in the workspace and what each may do, who has been
 * asked to join, how many seats are paid for, and the rules everyone in it
 * works under.
 */
export function SettingsTeam() {
  const { settings, set } = useSettings();
  const { members, canChangeRoles, inviteRoles, invitations } =
    useLoaderData<typeof teamLoader>();
  const { revalidate } = useRevalidator();
  const you = useSession()?.user.id;
  const people = members.map(member => {
    const did = ACTIVITY[knownAs(member) ?? ''];
    return {
      ...member,
      active: member.id === you ? 'Now' : (did?.active ?? 'Today'),
      messages: did?.messages ?? 0,
    };
  });
  const [paidSeats, setSeats] = useVisitState('team-seats', TEAM.seats);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<Role>('member');
  const [sending, setSending] = useState(false);
  const [leaving, setLeaving] = useState<User>();
  const [note, setNote] = useState<string>();
  // The workspace's rule, apart from each person's own choice in General.
  const [improve, setImprove] = useVisitState('team-improve', false);
  const [projectsShared, setProjectsShared] = useVisitState(
    'team-projects-shared',
    true
  );

  // An address that has an account by now is counted among the people.
  const held = invitations.filter(each => !each.hasAccount).length;
  const used = people.length + held;
  // A new account joins the team, and takes a seat of its own.
  const seats = Math.max(paidSeats, used);
  const valid = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email);
  const invite = async () => {
    if (used >= seats || sending) return;
    // Enter gets here with the button resting.
    if (!valid) {
      setNote('Enter a whole email address, like name@example.com');
      return;
    }
    setSending(true);
    try {
      const { invitation } = await teamApi.invite(email, role);
      setEmail('');
      setSending(false);
      // The button rests until there's another address, so the field takes it.
      document.getElementById('invite-email')?.focus();
      await revalidate();
      setNote(
        `Invitation sent to ${invitation.email}. The demo's inbox has it.`
      );
    } catch (error) {
      setNote(errorMessage(error));
      setSending(false);
      await revalidate();
    }
  };
  // Where focus goes once the team comes back without the row that had it.
  const keepFocus = useKeepFocus();
  const nextRef = useRef<string[]>(undefined);
  useEffect(() => {
    if (nextRef.current) keepFocus(...nextRef.current);
    nextRef.current = undefined;
    // Only a new answer from the API takes a row away.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [members, invitations]);
  const resend = async (invitation: Invitation) => {
    try {
      await teamApi.resendInvitation(invitation.id);
      await revalidate();
      setNote(
        `A new link went to ${invitation.email}. The old one no longer works.`
      );
    } catch (error) {
      setNote(errorMessage(error));
      await revalidate();
    }
  };
  const revoke = async (gone: Invitation) => {
    const at = invitations.indexOf(gone);
    const near = invitations[at + 1] ?? invitations[at - 1];
    try {
      await teamApi.revokeInvitation(gone.id);
      nextRef.current = [
        ...(near ? [`[data-revoke="${CSS.escape(near.id)}"]`] : []),
        '#invite-email',
      ];
    } catch (error) {
      setNote(errorMessage(error));
    }
    await revalidate();
  };
  const remove = async (person: User) => {
    // The table can be sorted, so what is next comes from the page.
    const order = [
      ...document.querySelectorAll<HTMLElement>('[data-role-menu]'),
    ].map(menu => menu.dataset.roleMenu ?? '');
    const at = order.indexOf(person.id);
    const near = [...order.slice(at + 1), ...order.slice(0, at).reverse()];
    try {
      await teamApi.removeMember(person.id);
      nextRef.current = [
        ...near.map(id => `[data-role-menu="${CSS.escape(id)}"]`),
        '#invite-email',
      ];
      await revalidate();
      setNote(`${person.name} was removed`);
    } catch (error) {
      setNote(errorMessage(error));
      await revalidate();
    }
  };
  const change = async (person: User, next: Role) => {
    if (person.role === next) return;
    try {
      await teamApi.setRole(person.id, next);
      await revalidate();
      setNote(`${person.name} is now ${A_ROLE[next]}`);
    } catch (error) {
      setNote(errorMessage(error));
      await revalidate();
    }
  };

  return (
    <SettingsShell>
      <Panel icon="users" title={TEAM.name}>
        <Flex alignItems="center" gap="4" flexWrap="wrap" mb="4">
          {/* Side by side, so no initials are covered. */}
          <Avatars spaced spacing="sm">
            {people.map(person => (
              <Avatar
                key={person.id}
                initials={initialsOf(person.name)}
                alt={person.name}
                size="32x32"
              />
            ))}
          </Avatars>
          <Block mb="0" style={{ flex: '1 1 12rem' }}>
            <Paragraph textWeight="semibold" mb="1">
              {people.length} of {seats} seats in use
              {held > 0 && `, ${held} held for an invitation`}
            </Paragraph>
            <Progress
              size="small"
              color="primary"
              value={used}
              max={seats}
              aria-label={`${used} of ${seats} seats taken`}
            />
          </Block>
        </Flex>
        <Row
          label="Seats"
          help={`Each seat is $${SEAT} a month. You can't go below what is in use.`}
        >
          <Numberinput
            aria-label="Seats"
            size="small"
            min={used}
            max={50}
            value={seats}
            // Whole seats only, and never fewer than are in use.
            onChange={value => setSeats(Math.max(used, Math.floor(value)))}
          />
        </Row>
      </Panel>

      <Panel
        icon="id-badge"
        title="People"
        actions={
          <Popover
            position="bottom-right"
            ariaLabel="What each role can do"
            trigger={
              <Button size="small">
                <Icon name="circle-question" size="small" />
                <span>Roles</span>
              </Button>
            }
          >
            <Popover.Header>What each role can do</Popover.Header>
            <Popover.Body>
              <Paragraph textSize="7">
                <Span textWeight="semibold">Owner</Span> pays, sets everyone
                else's role and removes people.
              </Paragraph>
              <Paragraph textSize="7">
                <Span textWeight="semibold">Admin</Span> invites people and sets
                the rules.
              </Paragraph>
              <Paragraph textSize="7" mb="0">
                <Span textWeight="semibold">Member</Span> chats, and shares
                projects with the team.
              </Paragraph>
            </Popover.Body>
          </Popover>
        }
      >
        <DataTable
          caption="People in the workspace"
          data={people}
          getRowId={row => row.id}
          isFullwidth
          isHoverable
          isResponsive
          columns={[
            {
              id: 'name',
              header: 'Name',
              sortable: true,
              isRowHeader: true,
              cell: row => (
                <Flex alignItems="center" gap="3">
                  <Badge
                    dot
                    color="success"
                    overlap="circle"
                    invisible={row.active !== 'Now'}
                  >
                    <Avatar
                      initials={initialsOf(row.name)}
                      alt=""
                      size="32x32"
                    />
                  </Badge>
                  <Block mb="0">
                    <Paragraph textWeight="medium" mb="0">
                      {row.name}
                      {row.id === you && ' (you)'}
                    </Paragraph>
                    <Paragraph textSize="7" textColor="grey" mb="0">
                      {row.email}
                    </Paragraph>
                  </Block>
                </Flex>
              ),
            },
            {
              id: 'role',
              header: 'Role',
              sortable: true,
              cell: row =>
                // An owner sets everyone's role but their own, and removes
                // anyone but themselves. An admin sees the roles.
                row.id === you || !canChangeRoles ? (
                  <Tag
                    color={row.role === 'owner' ? 'primary' : undefined}
                    isLight
                    isRounded
                  >
                    {ROLE_NAMES[row.role]}
                  </Tag>
                ) : (
                  <MenuPopover
                    label={`Role of ${row.name}`}
                    trigger={
                      <Button
                        size="small"
                        aria-label={`${row.name}: ${ROLE_NAMES[row.role]}`}
                        data-role-menu={row.id}
                      >
                        <span>{ROLE_NAMES[row.role]}</span>
                        <Icon name="chevron-down" size="small" />
                      </Button>
                    }
                    choices={[
                      ...ROLES.map(each => ({
                        label: ROLE_NAMES[each],
                        picked: row.role === each,
                        onPick: () => void change(row, each),
                      })),
                      {
                        label: 'Remove from the team',
                        isApart: true,
                        onPick: () => setLeaving(row),
                      },
                    ]}
                  />
                ),
            },
            { id: 'active', header: 'Last active' },
            {
              id: 'messages',
              header: 'Messages',
              align: 'right',
              sortable: true,
              sortDescFirst: true,
            },
          ]}
        />
      </Panel>

      <ChartPanel
        icon="chart-bar"
        title="Messages per person"
        note="December 2026, up to today."
        hasShadow={false}
        className="is-outlined"
      >
        <BarChart
          label="Messages each person in the workspace sent in December 2026"
          data={people.map(person => ({
            name: person.name.split(' ')[0],
            messages: person.messages,
          }))}
          dataKey="name"
          series={[{ name: 'messages', label: 'Messages', color: 'primary' }]}
          orientation="vertical"
          height={220}
        />
        <ChartNote>Figures are made up for the demo.</ChartNote>
      </ChartPanel>

      <Panel icon="envelope" title="Invitations">
        {invitations.length === 0 && (
          <Paragraph textColor="grey">
            No one is waiting on an invitation.
          </Paragraph>
        )}
        {invitations.map(each => (
          <Group key={each.id} justifyContent="space-between" mb="3">
            <Block mb="0" style={{ minWidth: 0 }}>
              <Paragraph
                textWeight="medium"
                mb="0"
                style={{ overflowWrap: 'anywhere' }}
              >
                {each.email}
              </Paragraph>
              <Paragraph textSize="7" textColor="grey" mb="0">
                Invited as {A_ROLE[each.role]},{' '}
                {each.hasAccount
                  ? 'and has an account now'
                  : DAY.format(each.sentAt)}
              </Paragraph>
            </Block>
            <Buttons mb="0">
              {!each.hasAccount && inviteRoles.includes(each.role) && (
                <Button
                  size="small"
                  aria-label={`Resend the invitation to ${each.email}`}
                  onClick={() => void resend(each)}
                >
                  Resend
                </Button>
              )}
              <Button
                size="small"
                color="danger"
                isOutlined
                data-revoke={each.id}
                aria-label={`Revoke the invitation to ${each.email}`}
                onClick={() => void revoke(each)}
              >
                Revoke
              </Button>
            </Buttons>
          </Group>
        ))}
        <Title as="h4" textSize="6" mt="4" mb="2">
          Invite someone
        </Title>
        <Field grouped="multiline">
          <Control isExpanded>
            <Input
              type="email"
              id="invite-email"
              aria-label="Their email"
              placeholder="name@halyard.example"
              value={email}
              onChange={event => setEmail(event.target.value)}
              onKeyDown={event => event.key === 'Enter' && void invite()}
            />
          </Control>
          <Control>
            <Select
              aria-label="Their role"
              value={role}
              onChange={event => setRole(event.target.value as Role)}
            >
              <option value="member">Member</option>
              <option value="admin">Admin</option>
            </Select>
          </Control>
          <Control>
            <Button
              color="primary"
              isDisabled={!valid || used >= seats}
              isLoading={sending}
              onClick={() => void invite()}
            >
              Send invitation
            </Button>
          </Control>
        </Field>
        {used >= seats && (
          <Paragraph textSize="7" textColor="grey" mb="0">
            Every seat is taken. Add a seat above to invite someone.
          </Paragraph>
        )}
      </Panel>

      <Panel icon="scale-balanced" title="Workspace rules">
        <Row
          label="Share chats outside the team"
          help="Let members make a link anyone can open."
        >
          <Switch
            color="primary"
            aria-label="Share chats outside the team"
            checked={settings.shareOutside}
            onChange={event => set({ shareOutside: event.target.checked })}
          />
        </Row>
        <Row
          label="Projects are shared by default"
          help="A new project is open to everyone in the workspace."
        >
          <Switch
            color="primary"
            aria-label="Projects are shared by default"
            checked={projectsShared}
            onChange={event => setProjectsShared(event.target.checked)}
          />
        </Row>
        <Row
          label="Use chats to improve Skimstone"
          help="Off for every workspace, and only an owner can turn it on."
        >
          <Switch
            color="primary"
            aria-label="Use chats to improve Skimstone"
            disabled={!canChangeRoles}
            checked={improve}
            onChange={event => setImprove(event.target.checked)}
          />
        </Row>
      </Panel>

      <Dialog
        isOpen={leaving !== undefined}
        type="danger"
        title={`Remove ${leaving?.name ?? ''}?`}
        message="Their account is deleted and they're signed out everywhere. Invitations they sent stop working."
        confirmText="Remove"
        onCancel={() => setLeaving(undefined)}
        onConfirm={() => {
          if (leaving) void remove(leaving);
          setLeaving(undefined);
        }}
      />
      {note && (
        <Toast
          message={note}
          position="bottom-center"
          duration={3000}
          onClose={() => setNote(undefined)}
        />
      )}
    </SettingsShell>
  );
}
