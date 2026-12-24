// Who can sign in to the admin, on the auth kit's accounts: their roles, the
// invitations nobody has answered, and what each role may do here.
import { useRef, useState } from 'react';
import {
  Form,
  useActionData,
  useLoaderData,
  useNavigation,
  type ActionFunctionArgs,
} from 'react-router';
import {
  Avatar,
  Block,
  Box,
  Button,
  Cell,
  Flex,
  Grid,
  Group,
  Icon,
  Notification,
  Paragraph,
  Select,
  Span,
  Strong,
  Table,
  Tag,
} from '@allxsmith/bestax-bulma';
import {
  A_ROLE,
  breakable,
  errorMessage,
  inviteAction,
  InviteButton,
  InviteDialog,
  PendingInvitations,
  removeAction,
  RemoveButton,
  RemoveDialog,
  ROLE_ICONS,
  ROLE_NAMES,
  ROLES,
  teamApi,
  useSession,
  type Role,
} from '../blocks/auth-kit';
import { SectionBox } from '../blocks/section-box';
import { PageHeader } from '../composites/PageHeader';

export const teamLoader = () => teamApi.members();

export async function teamAction({ request }: ActionFunctionArgs) {
  const form = await request.formData();
  const invited = await inviteAction(form);
  if (invited) return invited;
  const removal = await removeAction(form);
  if (removal)
    return 'removed' in removal
      ? { notice: `${removal.removed.name} is off the team.` }
      : removal;
  try {
    const { member } = await teamApi.setRole(
      String(form.get('id') ?? ''),
      String(form.get('role') ?? '') as Role
    );
    return { notice: `${member.name} is now ${A_ROLE[member.role]}.` };
  } catch (error) {
    return { error: errorMessage(error) };
  }
}

/** What each role may do in this admin. */
const MAY: Record<Role, { color: 'link' | 'info' | 'success'; text: string }> =
  {
    owner: {
      color: 'link',
      text: 'Everything, roles and removals too.',
    },
    admin: {
      color: 'info',
      text: 'Everything, and invites people.',
    },
    member: {
      color: 'success',
      text: 'The dashboard and the customers.',
    },
  };

export function Team() {
  const { team, members, canChangeRoles, inviteRoles, invitations } =
    useLoaderData<typeof teamLoader>();
  const result = useActionData<typeof teamAction>();
  const you = useSession()?.user.id;
  // The change being sent, for the button that sent it.
  const sent = useNavigation().formData;
  const [inviting, setInviting] = useState(false);
  const invite = () => setInviting(true);
  const [removingId, setRemovingId] = useState<string>();
  const removing = members.find(member => member.id === removingId);
  // Where focus goes once a removed member's row is gone.
  const membersRef = useRef<HTMLSpanElement>(null);
  const notice = result && 'notice' in result ? result.notice : undefined;
  const problem =
    result && 'error' in result
      ? result.error
      : // The dialog shows this one while it's open.
        result && 'removeError' in result && !removing
        ? result.removeError
        : undefined;

  return (
    <>
      <PageHeader
        title="Team"
        description="The people who can sign in to the admin, and what each may do."
        actions={<InviteButton onClick={invite} />}
      />
      {problem && (
        <Notification color="danger" isLight role="alert">
          {problem}
        </Notification>
      )}
      {notice && (
        <Notification color="success" isLight role="status">
          {notice}
        </Notification>
      )}
      <SectionBox
        icon="users"
        title={
          <span ref={membersRef} tabIndex={-1}>
            Members
          </span>
        }
        note={members.length === 1 ? '1 person' : `${members.length} people`}
        flush
      >
        <Table
          isFullwidth
          isResponsive
          aria-label="Members"
          data-testid="members"
          mb="0"
        >
          <Table.Thead>
            <Table.Tr>
              <Table.Th pl="5">Member</Table.Th>
              <Table.Th>Role</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {members.map(member => {
              const isYou = member.id === you;
              return (
                <Table.Tr key={member.id}>
                  <Table.Td pl="5" isVcentered>
                    <Flex alignItems="center" gap="3">
                      <Avatar
                        name={member.name}
                        size={40}
                        color="link"
                        visibilityMobile="hidden"
                        aria-hidden
                      />
                      <Block mb="0">
                        <Group gap="2" rowGap="0" alignItems="center">
                          <Strong>{member.name}</Strong>
                          {isYou && <Tag isRounded>You</Tag>}
                        </Group>
                        <Paragraph
                          textSize="7"
                          textColor="grey"
                          style={{ overflowWrap: 'anywhere' }}
                        >
                          {breakable(member.email)}
                        </Paragraph>
                      </Block>
                    </Flex>
                  </Table.Td>
                  <Table.Td isVcentered>
                    {canChangeRoles && !isYou ? (
                      // A role changes on Save, never as the select moves:
                      // arrowing through it with the keyboard changes nothing.
                      <Form method="post">
                        <input type="hidden" name="id" value={member.id} />
                        <Group gap="2">
                          <Select
                            key={member.role}
                            name="role"
                            size="small"
                            aria-label={`${member.name}'s role`}
                            defaultValue={member.role}
                          >
                            {ROLES.map(role => (
                              <option key={role} value={role}>
                                {ROLE_NAMES[role]}
                              </option>
                            ))}
                          </Select>
                          <Button
                            type="submit"
                            size="small"
                            aria-label={`Save ${member.name}'s role`}
                            isLoading={
                              sent?.get('id') === member.id && sent.has('role')
                            }
                          >
                            Save
                          </Button>
                          <RemoveButton
                            member={member}
                            onClick={() => setRemovingId(member.id)}
                          />
                        </Group>
                      </Form>
                    ) : (
                      <Tag
                        color={member.role === 'owner' ? 'primary' : undefined}
                      >
                        <Icon name={ROLE_ICONS[member.role]} size="small" />
                        <Span>{ROLE_NAMES[member.role]}</Span>
                      </Tag>
                    )}
                  </Table.Td>
                </Table.Tr>
              );
            })}
          </Table.Tbody>
        </Table>
      </SectionBox>
      <PendingInvitations
        invitations={invitations}
        roles={inviteRoles}
        onInvite={invite}
      />
      <SectionBox
        icon="shield-halved"
        title="Roles"
        note="What each role may do"
        mt="5"
      >
        <Grid isFixed fixedCols={1} fixedColsTablet={3} gap={3}>
          {ROLES.map(role => (
            <Cell key={role}>
              <Box hasShadow={false} bgColor="scheme-main-ter" p="4" mb="0">
                <Icon
                  name={ROLE_ICONS[role]}
                  size="medium"
                  bgColor={MAY[role].color}
                  backgroundColorShade="soft"
                  textColor={MAY[role].color}
                  colorShade="bold"
                  radius="normal"
                  mb="2"
                />
                <Paragraph textWeight="semibold">{ROLE_NAMES[role]}</Paragraph>
                <Paragraph textSize="7" textColor="grey">
                  {MAY[role].text}
                </Paragraph>
              </Box>
            </Cell>
          ))}
        </Grid>
      </SectionBox>
      {removing && (
        <RemoveDialog
          key={removing.id}
          member={removing}
          result={result}
          focusAfter={membersRef}
          onClose={() => setRemovingId(undefined)}
        />
      )}
      {inviting && (
        <InviteDialog
          team={team.name}
          roles={inviteRoles}
          result={result}
          onClose={() => setInviting(false)}
        />
      )}
    </>
  );
}
