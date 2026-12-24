import {
  Block,
  Box,
  Button,
  Column,
  Columns,
  Content,
  Icon,
  Paragraph,
  Title,
} from '@allxsmith/bestax-bulma';
import { DocList } from '../blocks/doc-list';
import { EventList } from '../blocks/event-list';
import { saveFile } from '../blocks/file-save';
import { Band } from '../blocks/marketing-kit';
import { saveEvents } from '../composites/calendar';
import { PageHead } from '../composites/PageHead';
import {
  AGENDA,
  BUDGET,
  dollars,
  MINUTES,
  NEXT_MEETING,
  PTA,
} from '../content';

/** A record the page writes out itself, as a text file. */
const saveRecord = (title: string, lines: string[]) =>
  saveFile(
    `pta-${title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/-$/, '')}.txt`,
    `${PTA.name}\n${title}\n\n${lines.join('\n')}\n`,
    'text/plain'
  );

const budgetLines = BUDGET.map(
  ({ label, amount }) => `${label}: ${dollars(amount)}`
);

const REPORTS = [
  {
    name: 'Budget, 2026 to 2027',
    meta: 'Approved Sep 15',
    lines: budgetLines,
  },
  {
    name: 'Treasurer’s report, November',
    meta: 'From the December meeting',
    lines: [
      'Raised so far this year: $8,100',
      'Fall Kite Day: $6,120',
      'Fall book fair: $1,980',
    ],
  },
  {
    name: 'Bylaws and standing rules',
    meta: 'Updated 2025',
    lines: [
      '1. Any family, caregiver or staff member may join.',
      '2. Members vote on the budget each September.',
      '3. The board is elected in May, for one year.',
      '4. Twelve members make a quorum.',
    ],
  },
];

export function Meetings() {
  return (
    <>
      <PageHead
        title="Meetings and minutes"
        text="We meet on the second Tuesday of the month at 6:30 PM, in the library and online. Minutes go up once members approve them."
      />
      <Band aria-label="Meetings">
        <Columns isDesktop gap="6">
          <Column sizeDesktop="5">
            <Box>
              <Title as="h2" textSize="4" mb="2">
                Next meeting
              </Title>
              <EventList
                label="Next meeting"
                layout="lines"
                level="h3"
                items={[NEXT_MEETING]}
              />
              <Title as="h3" textSize="5" mt="4" mb="3">
                Agenda
              </Title>
              <Content>
                <ol>
                  {AGENDA.map(item => (
                    <li key={item}>{item}</li>
                  ))}
                </ol>
              </Content>
              <Button
                color="primary"
                onClick={() => saveEvents('pta-meeting.ics', [NEXT_MEETING])}
              >
                <Icon name="calendar-plus" />
                <span>Add to calendar</span>
              </Button>
              <Paragraph textSize="7" mt="3">
                Members get the online link by email that morning.
              </Paragraph>
            </Box>
          </Column>
          <Column>
            <Block id="minutes" mb="6">
              <DocList
                heading="Minutes"
                documents={MINUTES.map(({ date, name, draft, lines }) => ({
                  name: `${name}, ${date}`,
                  kind: 'doc',
                  status: draft
                    ? { label: 'Draft', color: 'warning' }
                    : { label: 'Approved', color: 'success' },
                  onOpen: () =>
                    saveRecord(`${name}, ${date}`, [
                      draft
                        ? 'Draft, until members approve it.'
                        : 'Approved by the members.',
                      '',
                      ...lines,
                    ]),
                }))}
              />
            </Block>
            <Block id="reports">
              <DocList
                heading="Budget and reports"
                documents={REPORTS.map(({ name, meta, lines }) => ({
                  name,
                  meta: `${meta}. A text file`,
                  kind: 'doc',
                  onOpen: () => saveRecord(name, lines),
                }))}
              />
            </Block>
          </Column>
        </Columns>
      </Band>
    </>
  );
}
