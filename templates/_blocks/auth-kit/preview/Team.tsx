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
  errorMessage,
  FormError,
  FormNotice,
  PageHeading,
  teamApi,
  useSession,
  type Role,
} from './blocks/auth-kit';

const ROLES: Role[] = ['owner', 'admin', 'member'];
const ROLE_ICONS: Record<Role, string> = {
  owner: 'crown',
  admin: 'user-gear',
  member: 'user',
};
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

export async function teamLoader() {
  return teamApi.members();
}

export async function teamAction({ request }: ActionFunctionArgs) {
  const form = await request.formData();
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

// The team, as the mock API knows it: every account, with its role. Open
// to owners and admins only (requireRole in App.tsx), so a member sees the
// 403 page here. An owner sets everyone else's role; the API keeps the team
// from losing its last owner.
export function Team() {
  const { members, canChangeRoles } = useLoaderData<typeof teamLoader>();
  const result = useActionData<typeof teamAction>();
  const you = useSession()?.user.id;
  // The row whose role is being saved.
  const sent = useNavigation().formData;
  return (
    <>
      <PageHeading icon="users" title="Team">
        Owners set everyone else's role here, and admins can see it. A member
        who opens this page gets the 403 page instead.
      </PageHeading>
      <FormError
        error={result && 'error' in result ? result.error : undefined}
      />
      <FormNotice
        notice={result && 'notice' in result ? result.notice : undefined}
      />
      <Card
        header={
          <Group gap="2" alignItems="center">
            <Icon name="users" textColor="grey" />
            <span>Members</span>
          </Group>
        }
      >
        {/* On a phone the addresses make the table wider than the card, so
            it scrolls sideways in its own box rather than spill out. */}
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
                        <Group gap="2" alignItems="center">
                          <Paragraph textWeight="semibold">
                            {member.name}
                          </Paragraph>
                          {isYou && <Tag isRounded>You</Tag>}
                        </Group>
                        <Paragraph textColor="grey">{member.email}</Paragraph>
                      </Media.Content>
                    </Media>
                  </Table.Td>
                  <Table.Td isVcentered>
                    {canChangeRoles && !isYou ? (
                      // A role changes on Save, never as the select moves:
                      // arrowing through it with the keyboard changes nothing.
                      <Form method="post">
                        <input type="hidden" name="id" value={member.id} />
                        <Group gap="2" flexWrap="nowrap">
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
                            isLoading={sent?.get('id') === member.id}
                          >
                            Save
                          </Button>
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
    </>
  );
}
