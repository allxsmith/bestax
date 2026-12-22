import { useState } from 'react';
import {
  Column,
  Columns,
  Container,
  Paragraph,
  Section,
} from '@allxsmith/bestax-bulma';
import { DocList } from './blocks/doc-list';

const file = (words: string) =>
  `data:text/plain,${encodeURIComponent(`${words}\n`)}`;

// The block on its own, as an invented allotment society's papers.
export default function App() {
  const [made, setMade] = useState(false);
  return (
    <Section>
      <Container>
        <Columns>
          <Column>
            <DocList
              heading="Minutes"
              documents={[
                {
                  name: 'General meeting, December',
                  meta: 'PDF · 3 pages',
                  kind: 'pdf',
                  href: file('Minutes, December'),
                  status: { label: 'Draft', color: 'warning' },
                },
                {
                  name: 'General meeting, November',
                  meta: 'PDF · 2 pages',
                  kind: 'pdf',
                  href: file('Minutes, November'),
                  status: { label: 'Approved', color: 'success' },
                },
                {
                  name: 'Rules for sheds, water and bonfires, with the notes from the autumn walk',
                  meta: 'Document · Updated this fall',
                  kind: 'doc',
                  href: file('Rules'),
                },
              ]}
            />
          </Column>
          <Column>
            <DocList
              heading="Money and forms"
              surface="bordered"
              documents={[
                {
                  name: 'Budget for the year',
                  meta: 'Spreadsheet',
                  kind: 'sheet',
                  onOpen: () => setMade(true),
                },
                {
                  name: 'Ask for a plot',
                  meta: 'Online form',
                  kind: 'link',
                  href: '#ask',
                },
              ]}
            />
            <Paragraph mt="4" role="status">
              {made && 'The budget was made.'}
            </Paragraph>
            <DocList
              label="Maps"
              surface="bare"
              documents={[
                { name: 'Plot map', kind: 'pdf', href: file('Plot map') },
                {
                  name: 'Annual_General_Meeting_Minutes_2026-12-01_final_for_the_committee.pdf',
                  kind: 'pdf',
                  href: file('Annual minutes'),
                  status: {
                    label: 'Awaiting committee approval',
                    color: 'warning',
                  },
                },
              ]}
            />
          </Column>
        </Columns>
      </Container>
    </Section>
  );
}
