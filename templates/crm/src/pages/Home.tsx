import { useState } from 'react';
import { Link } from 'react-router';
import {
  Avatar,
  Avatars,
  Block,
  Box,
  Button,
  Column,
  Columns,
  DescriptionList,
  Flex,
  Icon,
  IconButton,
  Paragraph,
  Progress,
  Span,
  Strong,
  Tag,
} from '@allxsmith/bestax-bulma';
import { BarChart } from '@allxsmith/bestax-charts';
import { ActivityFeed } from '../blocks/activity-feed';
import { ChartPanel } from '../blocks/chart-panel';
import { KpiTile } from '../blocks/kpi-tile';
import { SectionBox } from '../blocks/section-box';
import { money, shortMoney } from '../api';
import {
  QUARTER_TARGET,
  STAGES,
  TEAM,
  TODAY,
  type Meeting,
} from '../data/seed';
import { lastSpoke, say } from '../dates';
import { AddTask } from '../composites/AddForms';
import { PageHeader } from '../composites/PageHeader';
import { TaskGroupHeading, TaskList } from '../composites/TaskList';
import {
  isOpen,
  quietFor,
  total,
  useCrm,
  weighted,
} from '../composites/useCrm';
import { useFeed } from '../composites/useFeed';
import { useNarrow } from '../composites/useNarrow';

const compact = {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumSignificantDigits: 3,
} as const;

function Tiles() {
  const { deals, tasks, contact } = useCrm();
  const size = useNarrow() ? 'small' : undefined;
  const open = deals.filter(isOpen);
  const added = open.filter(d => d.created.slice(0, 7) === TODAY.slice(0, 7));
  const signed = total(deals.filter(d => d.stage === 'Signed' && !d.lost));
  const share = Math.round((signed / QUARTER_TARGET) * 100);
  const due = tasks.filter(t => t.owner === 'me' && !t.done && t.due <= TODAY);
  const late = due.filter(t => t.due < TODAY).length;
  const people = due
    .map(t => contact(t.contact))
    .filter(person => person !== undefined)
    // Two tasks about one person show them once.
    .filter((person, k, all) => all.indexOf(person) === k);
  return (
    <Columns isMultiline isMobile mb="4">
      <Column sizeMobile="half" sizeWidescreen="one-quarter">
        <KpiTile
          size={size}
          label="Open pipeline"
          value={total(open)}
          format={compact}
          locale="en-US"
          description={`${shortMoney(total(added))} added this month`}
          icon="table-columns"
          color="link"
        />
      </Column>
      <Column sizeMobile="half" sizeWidescreen="one-quarter">
        <KpiTile
          size={size}
          label="Weighted"
          value={weighted(open)}
          format={compact}
          locale="en-US"
          description="at each stage’s odds"
          icon="scale-balanced"
          color="info"
        />
      </Column>
      <Column sizeMobile="half" sizeWidescreen="one-quarter">
        <KpiTile
          size={size}
          label="Signed"
          value={signed}
          format={compact}
          locale="en-US"
          description={`${share}% of this quarter’s ${shortMoney(QUARTER_TARGET)}`}
          icon="file-signature"
          color="success"
        >
          <Progress
            value={Math.min(share, 100)}
            max={100}
            size="small"
            color="success"
            aria-label="Signed, of this quarter’s target"
            mb="0"
          />
        </KpiTile>
      </Column>
      <Column sizeMobile="half" sizeWidescreen="one-quarter">
        <KpiTile
          size={size}
          label="Follow-ups"
          value={due.length}
          description={late ? `${late} overdue` : 'due today'}
          icon="square-check"
          color="warning"
        >
          {people.length > 0 && (
            <Avatars
              max={4}
              size={size ? 24 : 28}
              role="group"
              aria-label="Who’s waiting"
            >
              {people.map(person => (
                <Avatar
                  key={person.id}
                  name={person.name}
                  color={TEAM[person.owner].color}
                />
              ))}
            </Avatars>
          )}
        </KpiTile>
      </Column>
    </Columns>
  );
}

function YourDay({ onAdd }: { onAdd: () => void }) {
  const { tasks } = useCrm();
  const mine = tasks.filter(t => t.owner === 'me');
  const late = mine.filter(t => t.due < TODAY);
  const today = mine.filter(t => t.due === TODAY);
  return (
    <SectionBox
      icon="list-check"
      title="Your day"
      note="What you owe clients, by when"
      actions={
        <Button size="small" onClick={onAdd}>
          <Icon name="plus" />
          <Span>Add a task</Span>
        </Button>
      }
      flush
      flexGrow="1"
    >
      {late.length > 0 && (
        <>
          <TaskGroupHeading
            title="Overdue"
            count={late.filter(t => !t.done).length}
            late
          />
          <TaskList tasks={late} label="Overdue" />
        </>
      )}
      <TaskGroupHeading
        title="Today"
        count={today.filter(t => !t.done).length}
      />
      {today.length ? (
        <TaskList tasks={today} label="Today" />
      ) : (
        <Paragraph px="5" py="4">
          Nothing due today.
        </Paragraph>
      )}
    </SectionBox>
  );
}

function MeetingRow({ meeting: m }: { meeting: Meeting }) {
  const next = m.state === 'next';
  return (
    <li>
      <Box
        hasShadow={false}
        p="3"
        mb="3"
        bgColor={next ? 'link' : 'scheme-main-bis'}
        backgroundColorShade={next ? 'soft' : undefined}
      >
        <Flex
          justifyContent="space-between"
          alignItems="baseline"
          gap="1"
          mb="1"
        >
          <Strong>
            {m.from} to {m.to}
          </Strong>
          {next && (
            <Tag color="link" isRounded>
              Next
            </Tag>
          )}
          {m.state === 'past' && <Span textSize="7">Done</Span>}
        </Flex>
        <Paragraph>{m.title}</Paragraph>
        <Paragraph textSize="7">
          <Icon name={m.icon} size="small" /> {m.where} · {m.who}
        </Paragraph>
      </Box>
    </li>
  );
}

function PipelineByStage() {
  const { deals } = useCrm();
  const open = deals.filter(isOpen);
  const rows = STAGES.filter(stage => stage !== 'Signed').map(stage => ({
    stage,
    value: total(open.filter(d => d.stage === stage)),
  }));
  // Room past the longest bar for its label.
  const room = Math.max(1, ...rows.map(row => row.value)) * 1.4;
  const month = TODAY.slice(0, 7);
  const figures: [string, string][] = [
    ['Average deal', shortMoney(open.length ? total(open) / open.length : 0)],
    [
      'Closing this month',
      shortMoney(total(open.filter(d => d.close.slice(0, 7) === month))),
    ],
  ];
  return (
    <ChartPanel
      icon="chart-simple"
      title="Open pipeline by stage"
      note={`${open.length} deals, ${shortMoney(total(open))}`}
      actions={<Link to="/app/pipeline">See the board</Link>}
      flexGrow="1"
    >
      <BarChart
        label="Open pipeline by stage"
        data={rows}
        dataKey="stage"
        orientation="vertical"
        series={[{ name: 'value', label: 'Open value', color: 'link' }]}
        valueFormatter={value => shortMoney(value)}
        showLabels
        hasTooltip={false}
        xAxisProps={{ hide: true, domain: [0, room] }}
        yAxisProps={{ width: 84 }}
        height={220}
      />
      <Columns isMobile mt="4" mb="0">
        {figures.map(([label, value]) => (
          <Column key={label}>
            <DescriptionList orientation="vertical">
              <DescriptionList.Item label={label} value={value} />
            </DescriptionList>
          </Column>
        ))}
      </Columns>
    </ChartPanel>
  );
}

/** How many of them the home page names. The contacts page has the rest. */
const QUIET_SHOWN = 4;

function GoingQuiet() {
  const { contacts, companyName } = useCrm();
  const quiet = contacts
    .filter(c => quietFor(c))
    .sort((a, b) => quietFor(b) - quietFor(a));
  const shown = quiet.slice(0, QUIET_SHOWN);
  return (
    <SectionBox
      icon="hourglass-half"
      title="Going quiet"
      note="Nobody has spoken to them in two weeks"
      flush
      flexGrow="1"
    >
      <ul role="list" aria-label="Going quiet">
        {shown.map(c => (
          <li key={c.id} className="ruled-row">
            <Flex alignItems="center" gap="2" px="5" py="3">
              <Avatar name={c.name} size={32} color="warning" aria-hidden />
              <Block mb="0" flexGrow="1" className="shrinks">
                <Link to={`/app/contacts/${c.id}`}>{c.name}</Link>
                <Paragraph textSize="7">
                  {companyName(c.company)} ·{' '}
                  <Span textColor="warning" colorShade="bold">
                    {lastSpoke(c)}
                  </Span>
                </Paragraph>
              </Block>
              <IconButton
                as="a"
                href={`mailto:${c.email}`}
                icon="paper-plane"
                aria-label={`Email ${c.name}`}
                size="small"
              />
            </Flex>
          </li>
        ))}
      </ul>
      {quiet.length > shown.length && (
        <Paragraph px="5" py="4">
          <Link to="/app/contacts?view=quiet">See all {quiet.length}</Link>
        </Paragraph>
      )}
      {!quiet.length && (
        <Paragraph px="5" pb="5">
          You’ve spoken to everyone lately.
        </Paragraph>
      )}
    </SectionBox>
  );
}

export function Home() {
  const { me, tasks, meetings, activities, deals } = useCrm();
  const [adding, setAdding] = useState(false);
  const feed = useFeed();
  const left = tasks.filter(
    t => t.owner === 'me' && !t.done && t.due <= TODAY
  ).length;
  const closing = deals
    .filter(isOpen)
    .sort((a, b) => a.close.localeCompare(b.close))[0];
  return (
    <>
      <PageHeader
        title={`Good morning, ${me.split(' ')[0]}`}
        description={
          <>
            {say(TODAY, { weekday: 'long', month: 'long', day: 'numeric' })}.{' '}
            {left
              ? `${left} ${left === 1 ? 'follow-up is' : 'follow-ups are'} due.`
              : 'You’re all caught up.'}
            {closing && (
              <>
                {' '}
                Next to close is{' '}
                <Link to={`/app/pipeline/${closing.id}`}>
                  {closing.name}
                </Link>, {money(closing.value)}.
              </>
            )}
          </>
        }
        actions={
          <Button as={Link} to="/app/pipeline?add=1" color="primary">
            <Icon name="plus" />
            <Span>Add a deal</Span>
          </Button>
        }
      />
      <Tiles />
      <Columns isMultiline>
        <Column
          sizeWidescreen="three-fifths"
          sizeTablet="full"
          display="flex"
          flexDirection="column"
        >
          <YourDay onAdd={() => setAdding(true)} />
        </Column>
        <Column
          sizeWidescreen="two-fifths"
          sizeTablet="full"
          display="flex"
          flexDirection="column"
        >
          <SectionBox
            icon="calendar-days"
            title="Meetings today"
            note={`${meetings.length} meetings`}
            flexGrow="1"
          >
            <ul role="list" aria-label="Meetings today">
              {meetings.map(m => (
                <MeetingRow key={m.id} meeting={m} />
              ))}
            </ul>
          </SectionBox>
        </Column>
        <Column
          sizeWidescreen="one-third"
          sizeTablet="half"
          display="flex"
          flexDirection="column"
        >
          <PipelineByStage />
        </Column>
        <Column
          sizeWidescreen="one-third"
          sizeTablet="half"
          display="flex"
          flexDirection="column"
        >
          <GoingQuiet />
        </Column>
        <Column
          sizeWidescreen="one-third"
          sizeTablet="full"
          display="flex"
          flexDirection="column"
        >
          <SectionBox
            icon="bolt"
            title="Team activity"
            note="The latest from everyone"
            flexGrow="1"
          >
            <ActivityFeed
              events={feed(
                activities.slice(0, 4).map(a => ({ ...a, detail: undefined })),
                true
              )}
            />
          </SectionBox>
        </Column>
      </Columns>
      <AddTask open={adding} onClose={() => setAdding(false)} />
    </>
  );
}
