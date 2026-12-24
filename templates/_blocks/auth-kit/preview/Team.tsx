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
  Button,
  Card,
  Group,
  Icon,
  Media,
  Paragraph,
  Select,
  Table,
  Tag,
} from '@allxsmith/bestax-bulma';
import {
  A_ROLE,
  breakable,
  errorMessage,
  FormError,
  FormNotice,
  inviteAction,
  InviteButton,
  InviteDialog,
  PageHeading,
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
} from './blocks/auth-kit';

export async function teamLoader() {
  return teamApi.members();
}

export async function teamAction({ request }: ActionFunctionArgs) {
  const form = await request.formData();
  // An invitation sent, sent again or revoked is the kit's to handle.
  const invited = await inviteAction(form);
  if (invited) return invited;
  // So is taking someone off the team.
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

// The team, as the mock API knows it: every account, with its role, and
// the invitations nobody has answered yet. Open to owners and admins only
// (requireRole in App.tsx), so a member sees the 403 page here. Both invite
// people; an owner sets everyone else's role or removes them, and the API
// keeps the team from losing its last owner.
export function Team() {
  const { team, members, canChangeRoles, inviteRoles, invitations } =
    useLoaderData<typeof teamLoader>();
  const [inviting, setInviting] = useState(false);
  const invite = () => setInviting(true);
  // Whom the owner is asked about removing, while they're still on the team.
  const [removingId, setRemovingId] = useState<string>();
  const removing = members.find(member => member.id === removingId);
  const membersRef = useRef<HTMLSpanElement>(null);
  const result = useActionData<typeof teamAction>();
  const you = useSession()?.user.id;
  // The row whose role is being saved.
  const sent = useNavigation().formData;
  return (
    <>
      <PageHeading
        icon="users"
        title="Team"
        action={<InviteButton onClick={invite} />}
      >
        Owners and admins invite people; owners set roles and remove people. A
        member gets the 403 page here.
      </PageHeading>
      <FormError
        error={
          result && 'error' in result
            ? result.error
            : // Someone else removed them first, so the dialog is gone too.
              result && 'removeError' in result && !removing
              ? result.removeError
              : undefined
        }
      />
      <FormNotice
        notice={result && 'notice' in result ? result.notice : undefined}
      />
      <Card
        header={
          <Group gap="2" alignItems="center">
            <Icon name="users" textColor="grey" />
            <span ref={membersRef} tabIndex={-1}>
              Members
            </span>
          </Group>
        }
      >
        {/* A long address breaks, so the roles stay in view on a phone. A row
            that still can't fit scrolls sideways in the table's own box. */}
        <Table
          isFullwidth
          isResponsive
          aria-label="Team members"
          data-testid="team"
        >
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Name</Table.Th>
              <Table.Th>Role</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {members.map(member => {
              const role = member.role;
              const isYou = member.id === you;
              return (
                <Table.Tr key={member.id}>
                  <Table.Td isVcentered>
                    <Media>
                      <Media.Left visibilityMobile="hidden">
                        <Avatar
                          name={member.name}
                          size="32x32"
                          color="light"
                          aria-hidden
                        />
                      </Media.Left>
                      <Media.Content>
                        <Group gap="2" rowGap="0" alignItems="center">
                          <Paragraph textWeight="semibold">
                            {member.name}
                          </Paragraph>
                          {isYou && <Tag isRounded>You</Tag>}
                        </Group>
                        <Paragraph
                          textColor="grey"
                          style={{ overflowWrap: 'anywhere' }}
                        >
                          {breakable(member.email)}
                        </Paragraph>
                      </Media.Content>
                    </Media>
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
                            iconLeftName={ROLE_ICONS[member.role]}
                            defaultValue={member.role}
                          >
                            {ROLES.map(each => (
                              <option key={each} value={each}>
                                {ROLE_NAMES[each]}
                              </option>
                            ))}
                          </Select>
                          <Button
                            type="submit"
                            size="small"
                            aria-label={`Save ${member.name}'s role`}
                            isLoading={
                              sent?.get('id') === member.id &&
                              sent.get('intent') !== 'remove-member'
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
                      <Tag isRounded>
                        <Icon name={ROLE_ICONS[role]} size="small" />
                        <span>{ROLE_NAMES[role]}</span>
                      </Tag>
                    )}
                  </Table.Td>
                </Table.Tr>
              );
            })}
          </Table.Tbody>
        </Table>
      </Card>
      <PendingInvitations
        invitations={invitations}
        roles={inviteRoles}
        onInvite={invite}
      />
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
