import { useState } from 'react';
import { Link as RouterLink, useParams } from 'react-router';
import {
  Button,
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
import { BarChart, LineChart } from '@allxsmith/bestax-charts';
import { useBoard } from '../board.tsx';
import { MovePanel } from '../composites/MovePanel.tsx';
import { Panel } from '../composites/Panel.tsx';
import { Plate } from '../composites/Plate.tsx';
import { StopTable } from '../composites/StopTable.tsx';
import { useTitle } from '../composites/useTitle.ts';
import { useWidth } from '../composites/useWidth.ts';
import { rangeOf } from '../data/charge.ts';
import {
  DRIVERS_DAY_ENDS,
  isLate,
  LATE,
  NOW,
  roundIn,
  type Round,
  type Stop,
} from '../data/day.ts';
import { clock, signed, time } from '../data/format.ts';
import { VANS } from '../data/vans.ts';
import { NotFound } from './NotFound.tsx';

const DAY_STARTS = clock(8);
/** Every so many minutes of the driver's day, or up to a finish after it. */
const every = (minutes: number, finish: number) =>
  Array.from(
    {
      length:
        Math.ceil((Math.max(DRIVERS_DAY_ENDS, finish) - DAY_STARTS) / minutes) +
        1,
    },
    (_, index) => DAY_STARTS + index * minutes
  );

/** Stops planned and reached by each ten minutes, and the ones still expected. */
function RoundChart({ round }: { round: Round }) {
  const { stops, plannedFinish, finish } = round;
  const by = (at: number, key: 'plan' | 'at') =>
    stops.filter(stop => stop[key] <= at).length;
  const latest = Math.max(plannedFinish, finish);
  const until = (end: number) => Math.ceil(end / 10) * 10;
  return (
    <Panel
      title="The round against its plan"
      note="Stops reached through the day. The space between the lines is how late it runs."
    >
      <LineChart
        gridProps={{ strokeDasharray: '0' }}
        label="Stops reached through the day, against the plan"
        data={every(10, latest).map(at => ({
          time: time(at),
          plan: at > until(plannedFinish) ? null : by(at, 'plan'),
          reached: at > NOW ? null : by(at, 'at'),
          expected: at < NOW || at > until(finish) ? null : by(at, 'at'),
        }))}
        dataKey="time"
        series={[
          { name: 'plan', label: 'Plan', color: 'var(--quiet)' },
          { name: 'reached', label: 'Reached', color: 'danger' },
          {
            name: 'expected',
            label: 'Forecast',
            color: 'danger',
            strokeDasharray: '5 4',
          },
        ]}
        curveType="stepAfter"
        connectNulls={false}
        hasDots={false}
        hasLegend
        height={340}
        referenceLines={[
          { x: time(NOW), label: `Now, ${time(NOW)}`, color: 'var(--strong)' },
        ]}
        xAxisProps={{
          ticks: every(120, DRIVERS_DAY_ENDS).map(time),
          interval: 'preserveStartEnd',
        }}
        yAxisProps={{ width: 32, allowDecimals: false }}
        chartProps={{ margin: { top: 8, right: 20, bottom: 0, left: 0 } }}
      />
    </Panel>
  );
}

/** What the minutes went on, each step starting where the last one ended. */
function DelayChart({ round: { van, now } }: { round: Round }) {
  // Two delays of one name are two steps, so each says when it began.
  const isTwice = (why: string) =>
    van.delays.filter(delay => delay.from < NOW && delay.why === why).length >
    1;
  const steps = van.delays
    .filter(delay => delay.from < NOW)
    .map(({ why, from, minutes }) => ({
      why: isTwice(why) ? `${why}, ${time(from)}` : why,
      minutes,
      color: minutes > 0 ? 'danger' : 'info',
    }));
  const title =
    now > 0
      ? `Where the ${now} minutes went`
      : now < 0
        ? `How it got ${-now} minutes ahead`
        : 'How it kept to its plan';
  return (
    <Panel title={title} note="Lost and won back since the van was loaded.">
      <BarChart
        gridProps={{ strokeDasharray: '0' }}
        label={title}
        type="waterfall"
        orientation="vertical"
        data={[
          ...steps,
          {
            why: now < 0 ? 'Ahead now' : 'Behind now',
            minutes: now,
            standalone: true,
            color: 'var(--strong)',
          },
        ]}
        dataKey="why"
        series={[{ name: 'minutes', label: 'Minutes' }]}
        labels={{ total: 'Behind plan' }}
        valueFormatter={signed}
        grid="vertical"
        showLabels
        height={374}
        barProps={{ barSize: 22, radius: 3 }}
        xAxisProps={{ allowDecimals: false }}
        yAxisProps={{ width: 112, axisLine: false, interval: 0 }}
        chartProps={{ margin: { top: 0, right: 40, bottom: 0, left: 0 } }}
      />
    </Panel>
  );
}

const LISTS: { name: string; none: string; has: (stop: Stop) => boolean }[] = [
  {
    name: 'To come',
    none: 'This van has been to every stop.',
    has: stop => !stop.isDone,
  },
  {
    name: 'May miss',
    none: 'Every stop to come is expected in its promised hour.',
    has: stop => !stop.isDone && isLate(stop),
  },
  {
    name: 'Made',
    none: 'This van has made no stop yet.',
    has: stop => stop.isDone && !stop.failed,
  },
  {
    name: 'Failed',
    none: 'No stop has failed on this round today.',
    has: stop => stop.failed !== undefined,
  },
];

function Stops({ round: { van, stops } }: { round: Round }) {
  const isPhone = useWidth() === 'phone';
  const [name, setName] = useState(LISTS[0].name);
  const list = LISTS.find(one => one.name === name) ?? LISTS[0];
  return (
    <Panel
      title="Stops"
      actions={
        <SegmentedControl
          aria-label="Which stops"
          size={isPhone ? 'small' : undefined}
          color="primary"
          value={name}
          onChange={setName}
        >
          {LISTS.map(one => (
            <SegmentedControl.Segment key={one.name} value={one.name}>
              {one.name}
            </SegmentedControl.Segment>
          ))}
        </SegmentedControl>
      }
    >
      <StopTable
        stops={stops.filter(list.has).map(stop => ({ ...stop, van }))}
        caption={`${van.round}: ${name.toLowerCase()}`}
        empty={
          <EmptyState
            icon={<Icon name="circle-check" />}
            title={list.none}
            titleAs="h3"
          />
        }
      />
    </Panel>
  );
}

/** One van's round: how late it is, why, and every stop. */
export function VanPage() {
  const { van: address = '' } = useParams();
  const { day, move } = useBoard();
  const round = roundIn(day, address.toUpperCase());
  useTitle(round ? `${round.van.id} ${round.van.round}` : 'Page not found');
  if (!round) return <NotFound />;

  const { van, stops, reached, now, end } = round;
  const at = VANS.findIndex(({ id }) => id === van.id);
  const before = VANS[(at + VANS.length - 1) % VANS.length];
  const after = VANS[(at + 1) % VANS.length];
  const range = rangeOf(round);
  const hasMove =
    move && [move.giver, move.taker].some(one => one.van.id === van.id);
  const facts: [string, string, boolean?][] = [
    ['Stops reached', `${reached} of ${stops.length}`],
    [
      now < 0 ? 'Ahead of plan now' : 'Behind plan now',
      `${Math.abs(now)} min`,
      now >= LATE,
    ],
    ['Last stop', time(round.finish), end >= LATE],
    ['Planned last stop', time(round.plannedFinish)],
    ['Driver’s day ends', time(DRIVERS_DAY_ENDS)],
    [range.name, `${range.left}%, needs ${range.needed}%`],
  ];
  return (
    <>
      <Flex justifyContent="space-between" alignItems="center" mb="4">
        <Link as={RouterLink} to="/" className="back">
          <Icon name="arrow-left" />
          Board
        </Link>
        <Flex gap="1">
          <IconButton
            as={RouterLink}
            to={`/vans/${before.id.toLowerCase()}`}
            icon={<Icon name="chevron-left" />}
            aria-label={`Van before, ${before.id} ${before.round}`}
          />
          <IconButton
            as={RouterLink}
            to={`/vans/${after.id.toLowerCase()}`}
            icon={<Icon name="chevron-right" />}
            aria-label={`Next van, ${after.id} ${after.round}`}
          />
        </Flex>
      </Flex>
      <Flex
        as="header"
        className="page-head"
        justifyContent="space-between"
        alignItems="flex-end"
        flexWrap="wrap"
        gap="4"
        mb="5"
      >
        <div>
          <Flex alignItems="center" gap="2" mb="3">
            <Plate id={van.id} isLarge />
            <Title as="h1" size="1" mb="0">
              {van.round}
            </Title>
          </Flex>
          <Paragraph className="is-quiet lead">
            {van.driver}, {van.yard}, {van.power.toLowerCase()} van
          </Paragraph>
        </div>
        {hasMove && (
          <Button as="a" href="#move">
            <Icon name="right-left" />
            <span>See the move</span>
          </Button>
        )}
      </Flex>
      <DescriptionList className="facts" mb="5">
        {facts.map(([label, value, isBad]) => (
          <DescriptionList.Item key={label} label={label}>
            <DescriptionList.Value className={isBad ? 'is-late' : 'is-strong'}>
              {value}
            </DescriptionList.Value>
          </DescriptionList.Item>
        ))}
      </DescriptionList>
      <Columns className="pair">
        <Column sizeDesktop={7}>
          <RoundChart round={round} />
        </Column>
        <Column sizeDesktop={5}>
          <DelayChart round={round} />
        </Column>
      </Columns>
      <Stops key={van.id} round={round} />
      {hasMove && (
        <div id="move" className="move-place">
          <MovePanel move={move} />
        </div>
      )}
    </>
  );
}
