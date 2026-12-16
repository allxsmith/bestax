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
import { PageHeading } from './blocks/auth-kit';

// The demo's own accounts, as the mock seeds them.
const PEOPLE = [
  ['Avery Okonjo', 'avery.okonjo@example.com', 'owner', 'crown'],
  ['Mateo Ferreira', 'mateo.ferreira@example.com', 'admin', 'user-gear'],
  ['Rosa Lindqvist', 'rosa.lindqvist@example.com', 'member', 'user'],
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
      <Card
        header={
          <Group gap="2" alignItems="center">
            <Icon name="users" textColor="grey" />
            <span>The demo's accounts</span>
          </Group>
        }
      >
        <Table isFullwidth>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Name</Table.Th>
              <Table.Th>Role</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {PEOPLE.map(([name, email, role, icon]) => (
              <Table.Tr key={email}>
                <Table.Td>
                  <Media>
                    <Media.Left>
                      <Avatar
                        name={name}
                        size="32x32"
                        color="light"
                        aria-hidden
                      />
                    </Media.Left>
                    <Media.Content>
                      <Paragraph textWeight="semibold">{name}</Paragraph>
                      <Paragraph textColor="grey">{email}</Paragraph>
                    </Media.Content>
                  </Media>
                </Table.Td>
                <Table.Td>
                  <Tag isRounded>
                    <Icon name={icon} size="small" />
                    <span>{role}</span>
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
