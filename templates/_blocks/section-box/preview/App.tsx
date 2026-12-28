import {
  Button,
  Column,
  Columns,
  Container,
  Paragraph,
  Section,
  Table,
} from '@allxsmith/bestax-bulma';
import { PaleTag } from './blocks/pale-tones';
import { SectionBox } from './blocks/section-box';

// The block on its own: a padded box, a flush one round a table, and a tinted
// one with no heading.
export default function App() {
  return (
    <Section>
      <Container>
        <Columns>
          <Column size="two-thirds">
            <SectionBox
              icon="clock-rotate-left"
              title="Recent orders"
              note="The last five, newest first"
              actions={
                <Button size="small" color="text">
                  View all
                </Button>
              }
              flush
              mb="5"
            >
              <Table isFullwidth aria-label="Recent orders">
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th pl="5">Order</Table.Th>
                    <Table.Th>Status</Table.Th>
                    <Table.Th pr="5" textAlign="right">
                      Total
                    </Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {[
                    ['A-1042', 'Paid', '$84.00'],
                    ['A-1041', 'Paid', '$12.50'],
                    ['A-1040', 'Refunded', '$40.00'],
                  ].map(([id, status, total]) => (
                    <Table.Tr key={id}>
                      <Table.Td pl="5">{id}</Table.Td>
                      <Table.Td>
                        <PaleTag
                          color={status === 'Paid' ? 'success' : undefined}
                        >
                          {status}
                        </PaleTag>
                      </Table.Td>
                      <Table.Td pr="5" textAlign="right">
                        {total}
                      </Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            </SectionBox>
          </Column>
          <Column>
            <SectionBox icon="circle-info" title="About this box" mb="5">
              <Paragraph>
                A heading with an icon, a title and a note, and content under
                it.
              </Paragraph>
            </SectionBox>
            <SectionBox
              icon="triangle-exclamation"
              title="A tinted box"
              bgColor="warning"
              backgroundColorShade="soft"
              hasShadow={false}
            >
              <Paragraph>Box props pass through.</Paragraph>
            </SectionBox>
          </Column>
        </Columns>
      </Container>
    </Section>
  );
}
