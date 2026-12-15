import { Card, Table, Tag } from '@allxsmith/bestax-bulma';
import { PageHeading } from './PageHeading.tsx';

// The demo's own accounts, as the mock seeds them.
const PEOPLE = [
  ['Avery Okonjo', 'avery.okonjo@example.com', 'owner'],
  ['Rosa Lindqvist', 'rosa.lindqvist@example.com', 'member'],
] as const;

// Open to owners and admins only (requireRole in App.tsx), so a member
// sees the 403 page here.
export function Team() {
  return (
    <>
      <PageHeading icon="users" title="Team">
        Owners and admins invite people and set their roles here. A member who
        opens this page gets the 403 page instead.
      </PageHeading>
      <Card header="The demo's accounts">
        <Table isFullwidth>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Name</Table.Th>
              <Table.Th visibilityMobile="hidden">Email</Table.Th>
              <Table.Th>Role</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {PEOPLE.map(([name, email, role]) => (
              <Table.Tr key={email}>
                <Table.Td>{name}</Table.Td>
                <Table.Td visibilityMobile="hidden">{email}</Table.Td>
                <Table.Td>
                  <Tag>{role}</Tag>
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </Card>
    </>
  );
}
