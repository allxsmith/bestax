import { useLoaderData } from 'react-router';
import {
  Avatar,
  Card,
  Group,
  Icon,
  Media,
  Paragraph,
  Table,
  Tag,
} from '@allxsmith/bestax-bulma';
import { demoApi, PageHeading } from '../blocks/auth-kit';
import { roleOf } from '../content';

const ROLE_ICONS: Record<string, string> = {
  owner: 'crown',
  admin: 'user-gear',
  member: 'user',
};

/** The demo's accounts, from the mock API, as the landing page lists them. */
export async function teamLoader() {
  return { people: (await demoApi.accounts().catch(() => null)) ?? [] };
}

/**
 * Open to owners and admins only (requireRole in App.tsx), so a member
 * sees the 403 page here.
 */
export function Team() {
  const { people } = useLoaderData<typeof teamLoader>();
  return (
    <>
      <PageHeading icon="users" title="Team">
        Owners and admins invite people and set their roles here. A member who
        opens this page gets the 403 page instead.
      </PageHeading>
      <Card
        header={
          <Group gap="2" alignItems="center">
            <Icon name="users" textColor="grey" />
            <span>The demo's accounts</span>
          </Group>
        }
      >
        <Table isFullwidth isResponsive aria-label="The demo's accounts">
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Name</Table.Th>
              <Table.Th>Role</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {people.map(person => (
              <Table.Tr key={person.email}>
                <Table.Td>
                  <Media>
                    <Media.Left>
                      <Avatar
                        name={person.name}
                        size="32x32"
                        color="light"
                        aria-hidden
                      />
                    </Media.Left>
                    <Media.Content>
                      <Paragraph textWeight="semibold">{person.name}</Paragraph>
                      <Paragraph textColor="grey">{person.email}</Paragraph>
                    </Media.Content>
                  </Media>
                </Table.Td>
                <Table.Td>
                  <Tag isRounded>
                    <Icon
                      name={ROLE_ICONS[person.role] ?? 'user'}
                      size="small"
                    />
                    <span>{roleOf(person.role).label}</span>
                  </Tag>
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </Card>
    </>
  );
}
