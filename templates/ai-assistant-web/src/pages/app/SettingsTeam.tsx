import { useState } from 'react';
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
import { PEOPLE, TEAM, type Person, type Role } from '../../app/data.ts';
import { MenuPopover } from '../../composites/MenuPopover.tsx';
import { Panel, Row } from '../../composites/app/Page.tsx';
import { SettingsShell } from '../../composites/app/SettingsShell.tsx';
import { useSettings } from '../../settings.tsx';

/** The roles a person can be given; an owner's stays theirs. */
const ROLES: Role[] = ['Admin', 'Member'];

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
  const [people, setPeople] = useState(PEOPLE);
  const [invites, setInvites] = useState([
    { email: 'petra@halyard.example', role: 'Member' as Role, sent: 'Dec 18' },
  ]);
  const [seats, setSeats] = useState(TEAM.seats);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<Role>('Member');
  const [leaving, setLeaving] = useState<Person>();
  const [note, setNote] = useState<string>();
  const [projectsShared, setProjectsShared] = useState(true);

  const used = people.length + invites.length;
  const valid = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email);
  const invite = () => {
    if (!valid || used >= seats) return;
    // One seat a person: nobody already here or already asked is asked again.
    const to = email.trim().toLowerCase();
    if (people.some(person => person.email.toLowerCase() === to)) {
      setNote(`${to} is already on the team`);
      return;
    }
    if (invites.some(sent => sent.email.toLowerCase() === to)) {
      setNote(`${to} already has an invitation`);
      return;
    }
    setInvites(list => [...list, { email: to, role, sent: 'Today' }]);
    setNote(`Invitation sent to ${to} (demo: no email goes out)`);
    setEmail('');
  };
  const change = (person: Person, next: Role) => {
    setPeople(list =>
      list.map(other =>
        other.id === person.id ? { ...other, role: next } : other
      )
    );
    setNote(
      `${person.name} is now ${next === 'Admin' ? 'an admin' : 'a member'}`
    );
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
              {invites.length > 0 &&
                `, ${invites.length} held for an invitation`}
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
          help="Each seat is $18 a month. You can't go below what is in use."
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
                <Span textWeight="semibold">Owner</Span> pays, and can close the
                workspace.
              </Paragraph>
              <Paragraph textSize="7">
                <Span textWeight="semibold">Admin</Span> invites and removes
                people and sets the rules.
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
                row.role === 'Owner' ? (
                  <Tag color="primary" isLight isRounded>
                    Owner
                  </Tag>
                ) : (
                  <MenuPopover
                    label={`Role of ${row.name}`}
                    trigger={
                      <Button
                        size="small"
                        aria-label={`${row.name}: ${row.role}`}
                      >
                        <span>{row.role}</span>
                        <Icon name="chevron-down" size="small" />
                      </Button>
                    }
                    choices={[
                      ...ROLES.map(each => ({
                        label: each,
                        picked: row.role === each,
                        onPick: () => change(row, each),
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
        {invites.length === 0 && (
          <Paragraph textColor="grey">
            No one is waiting on an invitation.
          </Paragraph>
        )}
        {invites.map(each => (
          <Group key={each.email} justifyContent="space-between" mb="3">
            <Block mb="0" style={{ minWidth: 0 }}>
              <Paragraph
                textWeight="medium"
                mb="0"
                style={{ overflowWrap: 'anywhere' }}
              >
                {each.email}
              </Paragraph>
              <Paragraph textSize="7" textColor="grey" mb="0">
                Invited as {each.role === 'Admin' ? 'an admin' : 'a member'},{' '}
                {each.sent}
              </Paragraph>
            </Block>
            <Buttons mb="0">
              <Button
                size="small"
                onClick={() =>
                  setNote(`Invitation sent again to ${each.email} (demo)`)
                }
              >
                Resend
              </Button>
              <Button
                size="small"
                color="danger"
                isOutlined
                onClick={() =>
                  setInvites(list => list.filter(other => other !== each))
                }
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
              aria-label="Their email"
              placeholder="name@halyard.example"
              value={email}
              onChange={event => setEmail(event.target.value)}
              onKeyDown={event => event.key === 'Enter' && invite()}
            />
          </Control>
          <Control>
            <Select
              aria-label="Their role"
              value={role}
              onChange={event => setRole(event.target.value as Role)}
            >
              <option value="Member">Member</option>
              <option value="Admin">Admin</option>
            </Select>
          </Control>
          <Control>
            <Button
              color="primary"
              isDisabled={!valid || used >= seats}
              onClick={invite}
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
            checked={settings.improve}
            onChange={event => set({ improve: event.target.checked })}
          />
        </Row>
      </Panel>

      <Dialog
        isOpen={leaving !== undefined}
        type="danger"
        title={`Remove ${leaving?.name ?? ''}?`}
        message="They lose the workspace's projects straight away. Their own chats stay theirs."
        confirmText="Remove"
        onCancel={() => setLeaving(undefined)}
        onConfirm={() => {
          setPeople(list => list.filter(other => other !== leaving));
          setNote(`${leaving?.name} was removed`);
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
