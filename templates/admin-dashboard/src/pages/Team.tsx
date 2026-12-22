import { useState } from 'react';
import {
  Form,
  useActionData,
  useLoaderData,
  useNavigation,
  useRevalidator,
  type ActionFunctionArgs,
} from 'react-router';
import {
  Avatar,
  Block,
  Box,
  Button,
  Cell,
  CopyButton,
  Flex,
  Grid,
  Icon,
  IconButton,
  Input,
  Notification,
  Paragraph,
  Select,
  Span,
  Strong,
  Table,
  Tag,
} from '@allxsmith/bestax-bulma';
import { SectionBox } from '../blocks/section-box';
import { DemoInbox, demoApi, errorMessage } from '../blocks/auth-kit';
import { adminApi, ago, type TeamRole } from '../api';
import { PageHeader } from '../composites/PageHeader';

export async function teamLoader() {
  return adminApi.team();
}

export async function teamAction({ request }: ActionFunctionArgs) {
  const form = await request.formData();
  try {
    const { member } = await adminApi.invite(
      String(form.get('email') ?? ''),
      String(form.get('role')) as TeamRole
    );
    // The mock "sends" the invite to the auth kit's demo outbox, so the page
    // shows it; with a real backend there's no outbox, and this is null.
    return { invited: member.email, inbox: await demoApi.outbox(member.email) };
  } catch (error) {
    return { error: errorMessage(error) };
  }
}

const ROLES: {
  role: Exclude<TeamRole, 'Owner'>;
  icon: string;
  color: 'link' | 'info' | 'success' | 'warning';
  text: string;
}[] = [
  {
    role: 'Admin',
    icon: 'user-shield',
    color: 'link',
    text: 'Everything but deleting the workspace.',
  },
  {
    role: 'Support',
    icon: 'headset',
    color: 'info',
    text: 'Customers and their notes, no billing.',
  },
  {
    role: 'Billing',
    icon: 'file-invoice-dollar',
    color: 'success',
    text: 'Plans, invoices and refunds.',
  },
  {
    role: 'Viewer',
    icon: 'eye',
    color: 'warning',
    text: 'Reads every page, changes nothing.',
  },
];

export function Team() {
  const { team } = useLoaderData<typeof teamLoader>();
  const result = useActionData<typeof teamAction>();
  const busy = useNavigation().state === 'submitting';
  const { revalidate } = useRevalidator();
  // What went wrong with the last change to a member, if it did.
  const [problem, setProblem] = useState<string | null>(null);
  const change = async (request: () => Promise<unknown>) => {
    try {
      await request();
      setProblem(null);
    } catch (error) {
      setProblem(errorMessage(error));
    }
    revalidate();
  };
  const waiting = team.filter(m => m.lastSeen === null).length;

  return (
    <>
      <PageHeader
        title="Team"
        description="The people who can sign in to the admin, and what each may do."
      />
      <SectionBox
        icon="user-plus"
        title="Invite someone"
        note="They get a link that works for seven days"
        actions={
          <CopyButton
            value="https://admin.mossgate.example/invite/7f3a"
            labels={{ copy: 'Copy invite link', copied: 'Link copied' }}
            size="small"
            color="text"
          />
        }
        mb="4"
      >
        {result && 'error' in result && (
          <Notification color="danger" isLight role="alert">
            {result.error}
          </Notification>
        )}
        {result && 'invited' in result && (
          <Notification color="success" isLight role="status">
            Invite sent to {result.invited}.
          </Notification>
        )}
        {result && 'inbox' in result && (
          <DemoInbox messages={result.inbox} limit={1} />
        )}
        {/* A new form once an invite goes out, so the address is cleared. */}
        <Form
          method="post"
          key={result && 'invited' in result ? result.invited : 'invite'}
        >
          <Flex flexWrap="wrap" gap="2" alignItems="flex-start">
            <Block mb="0" flexGrow="1">
              <Input
                name="email"
                type="email"
                aria-label="Email"
                placeholder="name@example.com"
                iconLeftName="envelope"
                required
              />
            </Block>
            <Select name="role" aria-label="Role" defaultValue="Support">
              {ROLES.map(r => (
                <option key={r.role}>{r.role}</option>
              ))}
            </Select>
            <Button type="submit" color="primary" isLoading={busy}>
              <Icon name="paper-plane" />
              <Span>Send invite</Span>
            </Button>
          </Flex>
        </Form>
      </SectionBox>

      <SectionBox
        icon="users"
        title="Members"
        note={`${team.length - waiting} people${waiting ? `, ${waiting} invite waiting` : ''}`}
        flush
        mb="4"
      >
        {problem && (
          <Notification color="danger" isLight role="alert" mx="5" mb="3">
            {problem}
          </Notification>
        )}
        <Table isFullwidth isResponsive aria-label="Members" mb="0">
          <Table.Thead>
            <Table.Tr>
              <Table.Th pl="5">Member</Table.Th>
              <Table.Th>Role</Table.Th>
              <Table.Th displayMobile="none">Last seen</Table.Th>
              {/* The header's name is visually hidden, and a hidden name is
                  placed against the nearest positioned box, so the cell is
                  one: otherwise it lands outside the table's scroll box and
                  widens the page. */}
              <Table.Th pr="4" relative>
                <Span visibility="sr-only">Actions</Span>
              </Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {team.map(m => (
              <Table.Tr key={m.email}>
                <Table.Td pl="5">
                  <Flex alignItems="center" gap="3">
                    <Avatar
                      name={m.name}
                      size={40}
                      color={m.lastSeen === null ? undefined : 'link'}
                      aria-hidden
                    />
                    <Block mb="0">
                      <Strong>{m.name}</Strong>
                      <Paragraph textSize="7" textColor="grey">
                        {m.email}
                      </Paragraph>
                    </Block>
                  </Flex>
                </Table.Td>
                <Table.Td>
                  {m.role === 'Owner' ? (
                    <Tag color="primary">
                      <Icon name="crown" size="small" />
                      <span>Owner</span>
                    </Tag>
                  ) : (
                    <Select
                      size="small"
                      aria-label={`${m.name}'s role`}
                      value={m.role}
                      onChange={event => {
                        const role = event.target.value as TeamRole;
                        void change(() => adminApi.setRole(m.email, role));
                      }}
                    >
                      {ROLES.map(r => (
                        <option key={r.role}>{r.role}</option>
                      ))}
                    </Select>
                  )}
                </Table.Td>
                <Table.Td displayMobile="none">
                  {m.lastSeen === null ? (
                    <Tag
                      isRounded
                      backgroundColor="warning"
                      backgroundColorShade="soft"
                    >
                      <Icon
                        name="clock"
                        size="small"
                        textColor="warning"
                        colorShade="bold"
                      />
                      <Span textColor="warning" colorShade="bold">
                        Invite sent
                      </Span>
                    </Tag>
                  ) : (
                    <Span textColor="grey">
                      {m.lastSeen === 0 ? 'Now' : ago(m.lastSeen)}
                    </Span>
                  )}
                </Table.Td>
                <Table.Td pr="4" textAlign="right">
                  {m.role !== 'Owner' && (
                    <IconButton
                      icon="user-minus"
                      aria-label={`Remove ${m.name}`}
                      size="small"
                      color="text"
                      onClick={() =>
                        void change(() => adminApi.removeMember(m.email))
                      }
                    />
                  )}
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </SectionBox>

      <SectionBox
        icon="shield-halved"
        title="Roles"
        note="What each role may do"
      >
        <Grid
          isFixed
          fixedCols={1}
          fixedColsTablet={2}
          fixedColsFullhd={4}
          gap={3}
        >
          {ROLES.map(r => (
            <Cell key={r.role}>
              <Box hasShadow={false} bgColor="scheme-main-ter" p="4" mb="0">
                <Icon
                  name={r.icon}
                  size="medium"
                  bgColor={r.color}
                  backgroundColorShade="soft"
                  textColor={r.color}
                  colorShade="bold"
                  radius="normal"
                  mb="2"
                />
                <Paragraph textWeight="semibold">{r.role}</Paragraph>
                <Paragraph textSize="7" textColor="grey">
                  {r.text}
                </Paragraph>
              </Box>
            </Cell>
          ))}
        </Grid>
      </SectionBox>
    </>
  );
}
