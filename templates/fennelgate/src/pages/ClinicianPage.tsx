import { useState } from 'react';
import { Link as RouterLink, useParams } from 'react-router';
import {
  Column,
  Columns,
  DescriptionList,
  EmptyState,
  Flex,
  Icon,
  IconButton,
  Link,
  Paragraph,
  SegmentedControl,
  Title,
} from '@allxsmith/bestax-bulma';
import { BarChart } from '@allxsmith/bestax-charts';
import { useClinic } from '../clinic.tsx';
import { LaterNotice } from '../composites/LaterNotice.tsx';
import { pageOf } from '../composites/links.ts';
import { Panel } from '../composites/Panel.tsx';
import { FAR_BEHIND } from '../composites/Turns.tsx';
import { useIsPhone } from '../composites/useIsPhone.ts';
import { useTitle } from '../composites/useTitle.ts';
import { Veil } from '../composites/Veil.tsx';
import {
  rowsOf,
  stageOfRow,
  VisitTable,
  type VisitRow,
} from '../composites/VisitTable.tsx';
import { visitsAxis } from '../data/axis.ts';
import { CLINICIANS, SLOT } from '../data/clinicians.ts';
import { NOW, stageOf, turnOf, waitOf, type Turn } from '../data/day.ts';
import { time } from '../data/format.ts';
import { lengthsOf } from '../data/history.ts';
import { NotFound } from './NotFound.tsx';

/** Every visit from check-in to its end, stacked as the minutes went. */
function VisitsChart({ turn: { clinician, visits } }: { turn: Turn }) {
  const isPhone = useIsPhone();
  const { them } = clinician.words;
  const inOrder = [...visits].sort((one, two) => one.booked - two.booked);
  const expected = inOrder.find(visit => visit.starts > NOW);
  return (
    <Panel
      title="Each visit, minute by minute"
      note="From check-in to the end of the visit, by the time it was booked for. Fainter bars are expected."
    >
      <BarChart
        label="Minutes of each visit, by the time it was booked for"
        description={`Visits that started by ${time(NOW)} are as they were, and the rest as expected.`}
        type="stacked"
        data={inOrder.map(visit => ({
          booked: time(visit.booked),
          waiting: waitOf(visit),
          ready: visit.starts - visit.roomed,
          seen: visit.ends - visit.starts,
        }))}
        dataKey="booked"
        series={[
          { name: 'waiting', label: 'In the waiting room', color: 'warning' },
          { name: 'ready', label: 'In a room, waiting', color: 'var(--ready)' },
          { name: 'seen', label: `With ${them}`, color: 'primary' },
        ]}
        gridProps={{ strokeDasharray: '0' }}
        hasLegend
        height={390}
        barProps={{
          barSize: isPhone ? 9 : 24,
          stroke: 'var(--bulma-scheme-main)',
        }}
        xAxisProps={{ interval: isPhone ? 5 : 1 }}
        yAxisProps={{
          ...visitsAxis(visits),
          width: 34,
        }}
        chartProps={{ margin: { top: 8, right: 4, bottom: 0, left: 0 } }}
      >
        {expected && <Veil from={time(expected.booked)} />}
      </BarChart>
    </Panel>
  );
}

/** How long this clinician's visits take, against how long they're booked for. */
function LengthsChart({ turn: { clinician } }: { turn: Turn }) {
  const { their, them } = clinician.words;
  const { bins, total, over, middle } = lengthsOf(clinician);
  return (
    <Panel
      title={
        middle > SLOT
          ? `${their} visits outrun their ${SLOT} minutes`
          : `${their} visits mostly fit their ${SLOT} minutes`
      }
      note={`${over} of ${their.toLowerCase()} last ${total} visits took ${SLOT} minutes or more. The middle one took ${middle}.`}
    >
      <BarChart
        label={`Visits by how many minutes they took with ${them}`}
        type="stacked"
        data={bins.map(({ from, name, visits }) => ({
          from: name,
          under: from < SLOT ? visits : null,
          over: from >= SLOT ? visits : null,
        }))}
        dataKey="from"
        series={[
          {
            name: 'under',
            label: `Under ${SLOT} minutes`,
            color: 'var(--ready)',
          },
          {
            name: 'over',
            label: `${SLOT} minutes or more`,
            color: 'primary',
          },
        ]}
        gridProps={{ strokeDasharray: '0' }}
        hasLegend
        height={340}
        xAxisLabel={`Minutes with ${them}, from`}
        yAxisProps={{ width: 34 }}
        barProps={{ radius: [4, 4, 0, 0] }}
        chartProps={{
          barCategoryGap: 2,
          margin: { top: 8, right: 4, bottom: 6, left: 0 },
        }}
      />
    </Panel>
  );
}

const isStarted = ({ visit }: VisitRow) => !!visit && visit.starts <= NOW;

const LISTS: {
  name: string;
  none: (their: string) => string;
  has: (row: VisitRow) => boolean;
}[] = [
  {
    name: 'Still to see',
    none: their => `${their} last visit today has started.`,
    has: row => !!row.visit && !isStarted(row),
  },
  {
    name: 'Started',
    none: their => `None of ${their.toLowerCase()} visits has started yet.`,
    has: isStarted,
  },
  {
    name: 'Did not come',
    none: their =>
      `Nobody has missed one of ${their.toLowerCase()} visits today.`,
    has: row => stageOfRow(row) === 'no-show',
  },
];

function Visits({ turn }: { turn: Turn }) {
  const isPhone = useIsPhone();
  const [name, setName] = useState(LISTS[0].name);
  const { their } = turn.clinician.words;
  const rows = rowsOf(turn);
  const list = LISTS.find(one => one.name === name) ?? LISTS[0];
  return (
    <Panel
      title="Visits"
      actions={
        <SegmentedControl
          aria-label="Which visits"
          color="primary"
          size={isPhone ? 'small' : undefined}
          value={name}
          onChange={setName}
        >
          {LISTS.map(one => (
            <SegmentedControl.Segment key={one.name} value={one.name}>
              {one.name} {rows.filter(one.has).length}
            </SegmentedControl.Segment>
          ))}
        </SegmentedControl>
      }
    >
      <VisitTable
        rows={rows.filter(list.has)}
        caption={`${their} visits: ${name.toLowerCase()}`}
        empty={
          <EmptyState
            icon={<Icon name="circle-check" />}
            title={list.none(their)}
            titleAs="h3"
          />
        }
      />
    </Panel>
  );
}

/** One clinician's day: how late it runs, where the minutes went, and who's left. */
export function ClinicianPage() {
  const { id = '' } = useParams();
  const { day, later } = useClinic();
  const turn = turnOf(day, id);
  useTitle(turn?.clinician.short ?? 'Page not found');
  if (!turn) return <NotFound />;

  const { clinician, visits, noShows, behind, lastEnds } = turn;
  const { name, role, from, to, away, words } = clinician;
  const at = CLINICIANS.indexOf(clinician);
  const before = CLINICIANS[(at + CLINICIANS.length - 1) % CLINICIANS.length];
  const after = CLINICIANS[(at + 1) % CLINICIANS.length];
  const has = (...stages: string[]) =>
    visits.filter(visit => stages.includes(stageOf(visit))).length;
  const facts: [string, string | number, boolean?][] = [
    ['Behind now', `${behind} min`, behind >= FAR_BEHIND],
    ['Done', `${has('done')} of ${visits.length + noShows.length}`],
    ['In a room now', has('in-room', 'seen-now')],
    ['In the waiting room', has('waiting')],
    ['Still to come', has('to-come')],
    ['Did not come', noShows.length],
  ];
  return (
    <>
      <Flex justifyContent="space-between" alignItems="center" mb="4">
        <Link as={RouterLink} to="/" className="back">
          <Icon name="arrow-left" />
          Today
        </Link>
        <Flex gap="1">
          <IconButton
            as={RouterLink}
            to={pageOf(before)}
            isRounded
            icon={<Icon name="chevron-left" />}
            aria-label={`Clinician before, ${before.short}`}
          />
          <IconButton
            as={RouterLink}
            to={pageOf(after)}
            isRounded
            icon={<Icon name="chevron-right" />}
            aria-label={`Next clinician, ${after.short}`}
          />
        </Flex>
      </Flex>
      <header>
        <Title as="h1" textSize="1" mb="2">
          {name}
        </Title>
        <Paragraph className="is-quiet lead" mb="5">
          {role}, here {time(from)} to {time(to)}.{' '}
          {away &&
            `${words.they} was called away from ${time(away[0])} to ${time(away[1])}. `}
          {words.their} last visit should end at {time(lastEnds)}.
        </Paragraph>
      </header>
      {later?.clinician === clinician && (
        <div className="later-place">
          <LaterNotice later={later} />
        </div>
      )}
      <DescriptionList className="facts" mb="5">
        {facts.map(([label, value, isBad]) => (
          <DescriptionList.Item key={label} label={label}>
            <DescriptionList.Value className={isBad ? 'is-late' : undefined}>
              {value}
            </DescriptionList.Value>
          </DescriptionList.Item>
        ))}
      </DescriptionList>
      <VisitsChart turn={turn} />
      <Columns className="pair">
        <Column sizeDesktop={5}>
          <LengthsChart turn={turn} />
        </Column>
        <Column sizeDesktop={7}>
          <Visits key={clinician.id} turn={turn} />
        </Column>
      </Columns>
    </>
  );
}
