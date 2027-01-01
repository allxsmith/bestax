import { useMemo, useState } from 'react';
import { Link as RouterLink } from 'react-router';
import { useXAxisScale, useYAxisScale, ZIndexLayer } from 'recharts';
import {
  Flex,
  Link,
  SegmentedControl,
  Switch,
  Table,
  Tbody,
  Td,
  Th,
  Thead,
  Tr,
} from '@allxsmith/bestax-bulma';
import { Heatmap } from '@allxsmith/bestax-charts';
import { AS_PLANNED, LATE, NOW, SUGGESTED, type Round } from '../data/day.ts';
import { clock, signed, time } from '../data/format.ts';
import { YARDS } from '../data/vans.ts';
import { Panel } from './Panel.tsx';
import { Plate } from './Plate.tsx';
import { useWidth } from './useWidth.ts';

const DAY_STARTS = clock(8);
/**
 * The half hours up to the latest finish, moved or not. One that no van is
 * still out for half of has no column, and the finish beside it says the rest.
 */
const HALF_HOURS = Math.round(
  (Math.max(
    ...[AS_PLANNED, SUGGESTED?.day]
      .flatMap(day => day?.rounds ?? [])
      .map(({ finish }) => finish)
  ) -
    DAY_STARTS) /
    30
);
/** A row of the grid, which the rows of figures beside it line up with. */
const ROW = 30;

/** The scale's ends, in minutes behind plan: further out takes the same color. */
const SCALE: [number, number, number] = [-20, 0, 45];

const ALL_YARDS = 'All yards';

interface Column {
  from: number;
  to: number;
  name: string;
}

const columnsOf = (step: number): Column[] =>
  Array.from({ length: Math.ceil((HALF_HOURS * 30) / step) }, (_, index) => {
    const from = DAY_STARTS + index * step;
    return { from, to: from + step, name: time(from) };
  });

const isNow = ({ from, to }: Column) => from <= NOW && NOW < to;

/**
 * How far behind the van is at the end of a column, or now in the one that
 * is under way. Nothing once its round is over.
 */
const minutesIn = (round: Round, column: Column) =>
  column.from >= round.finish
    ? undefined
    : round.behind(isNow(column) ? NOW : column.to);

/**
 * What the heatmap has no option for, drawn in it by its own scales: a veil
 * over the hours still to come, the minutes in each cell above the veil, and
 * the line at the time it is, which falls inside a cell.
 */
function OverTheCells({
  columns,
  rounds,
  hasMinutes,
}: {
  columns: Column[];
  rounds: readonly Round[];
  hasMinutes: boolean;
}) {
  const across = useXAxisScale();
  const down = useYAxisScale();
  const current = columns.find(isNow);
  if (!across || !down || !current) return null;
  const left = (column: Column) =>
    across(column.name, { position: 'start' }) ?? 0;
  const right = (column: Column) =>
    across(column.name, { position: 'end' }) ?? 0;
  const middle = (name: string) => down(name, { position: 'middle' }) ?? 0;
  const end = right(columns[columns.length - 1]);
  const line =
    left(current) +
    ((right(current) - left(current)) * (NOW - current.from)) /
      (current.to - current.from);
  const height = rounds.length * ROW;
  return (
    <ZIndexLayer zIndex={400}>
      <g pointerEvents="none">
        <rect
          className="board-veil"
          x={right(current)}
          y={0}
          width={end - right(current)}
          height={height}
        />
        {hasMinutes &&
          rounds.map(round =>
            columns.map(column => {
              const minutes = minutesIn(round, column);
              return minutes === undefined ? null : (
                <text
                  key={`${round.van.id} ${column.name}`}
                  className="board-minutes"
                  x={(left(column) + right(column)) / 2}
                  y={middle(round.van.id)}
                  textAnchor="middle"
                  dominantBaseline="central"
                >
                  {signed(minutes)}
                </text>
              );
            })
          )}
        {/* With the minutes written, the line stops short of them. */}
        {hasMinutes ? (
          <path
            className="board-now"
            d={`M${line} 0V5M${line} ${height - 5}V${height}`}
          />
        ) : (
          <path className="board-now" d={`M${line} 0V${height}`} />
        )}
      </g>
    </ZIndexLayer>
  );
}

const Key = () => (
  <Flex
    justifyContent="space-between"
    alignItems="center"
    flexWrap="wrap"
    className="board-key is-quiet"
    aria-hidden="true"
  >
    <Flex alignItems="center" gap="1">
      20 min ahead
      <span className="board-scale" />
      45 min behind
    </Flex>
    <Flex alignItems="center" gap="2">
      <Flex alignItems="center" gap="1">
        <span className="board-now-key" />
        Now, {time(NOW)}
      </Flex>
      <span>Fainter cells are the forecast</span>
    </Flex>
  </Flex>
);

/**
 * How late each van runs through its day, a row to a van. The rows of a table
 * hold the vans and their figures, and one cell as tall as all of them holds
 * the heatmap, whose rows are as high as the table's.
 */
export function MinutesBoard({ rounds: all }: { rounds: readonly Round[] }) {
  const width = useWidth();
  const [yard, setYard] = useState<string>(ALL_YARDS);
  const [isAsked, setIsAsked] = useState(false);
  const isWide = width === 'wide';
  const hasMinutes = isAsked && width !== 'phone';
  const columns = useMemo(() => columnsOf(isWide ? 30 : 60), [isWide]);
  const rounds = useMemo(
    () => all.filter(({ van }) => yard === ALL_YARDS || van.yard === yard),
    [all, yard]
  );
  const cells = useMemo(
    () =>
      rounds.flatMap(round =>
        columns.map(column => ({
          van: round.van.id,
          time: column.name,
          minutes: minutesIn(round, column),
        }))
      ),
    [rounds, columns]
  );
  return (
    <Panel
      title="Minutes behind plan"
      note="Latest finish first. Pick a van to see its round."
      actions={
        <Flex alignItems="center" flexWrap="wrap" gap="2">
          {width !== 'phone' && (
            <Switch
              role="switch"
              color="primary"
              isRounded
              checked={isAsked}
              onChange={event => setIsAsked(event.target.checked)}
            >
              Show minutes
            </Switch>
          )}
          <SegmentedControl
            aria-label="Yard"
            color="primary"
            value={yard}
            onChange={setYard}
          >
            {[ALL_YARDS, ...YARDS].map(name => (
              <SegmentedControl.Segment key={name} value={name}>
                {name}
              </SegmentedControl.Segment>
            ))}
          </SegmentedControl>
        </Flex>
      }
    >
      <Table isFullwidth className="board">
        <caption className="is-sr-only">
          Every van, how late it runs through the day, and how it will finish
        </caption>
        <Thead>
          <Tr>
            <Th scope="col">{isWide ? 'Van and round' : 'Van'}</Th>
            <Th scope="col" className="board-hours">
              <span className="is-sr-only">Minutes behind through the day</span>
              <span className="board-ticks" aria-hidden="true">
                {columns.map((column, index) => (
                  <span key={column.name}>
                    {isWide ? index % 2 === 0 && column.name : column.from / 60}
                  </span>
                ))}
              </span>
            </Th>
            {isWide && (
              <Th scope="col" isAligned="right">
                Now
              </Th>
            )}
            <Th scope="col" isAligned="right">
              {isWide ? 'At finish' : 'End'}
            </Th>
            {isWide && (
              <Th scope="col" isAligned="right">
                Last stop
              </Th>
            )}
            {isWide && (
              <Th scope="col" isAligned="right">
                May miss
              </Th>
            )}
          </Tr>
        </Thead>
        <Tbody>
          {rounds.map((round, index) => {
            const { van, now, end, finish, mayMiss } = round;
            return (
              <Tr key={van.id}>
                <Th scope="row">
                  <Link as={RouterLink} to={`/vans/${van.id.toLowerCase()}`}>
                    <Plate id={van.id} />
                    <span className={isWide ? undefined : 'is-sr-only'}>
                      {van.round}
                    </span>
                  </Link>
                </Th>
                {index === 0 && (
                  <Td rowSpan={rounds.length} className="board-hours">
                    <Heatmap
                      label="Minutes behind plan, by van and time of day"
                      description={`Up to ${time(NOW)} as it was, and from then on as it's expected.`}
                      data={cells}
                      dataKey={{ x: 'time', y: 'van', value: 'minutes' }}
                      xCategories={columns.map(column => column.name)}
                      yCategories={rounds.map(({ van: { id } }) => id)}
                      colorScale="diverging"
                      domain={SCALE}
                      lowColor="info"
                      highColor="danger"
                      xAxisLabel="Time"
                      yAxisLabel="Van"
                      valueLabel="Minutes behind"
                      labels={{ empty: 'Round over' }}
                      valueFormatter={signed}
                      hasXAxis={false}
                      hasYAxis={false}
                      hasLegend={false}
                      height={rounds.length * ROW}
                      chartProps={{
                        margin: { top: 0, right: 0, bottom: 0, left: 0 },
                      }}
                    >
                      <OverTheCells
                        columns={columns}
                        rounds={rounds}
                        hasMinutes={hasMinutes}
                      />
                    </Heatmap>
                  </Td>
                )}
                {isWide && (
                  <Td isAligned="right" className="is-quiet">
                    {signed(now)}
                  </Td>
                )}
                <Td
                  isAligned="right"
                  className={end >= LATE ? 'is-late' : 'is-strong'}
                >
                  {signed(end)}
                </Td>
                {isWide && <Td isAligned="right">{time(finish)}</Td>}
                {isWide && (
                  <Td
                    isAligned="right"
                    className={mayMiss > 0 ? 'is-late' : 'is-quiet'}
                  >
                    {mayMiss}
                  </Td>
                )}
              </Tr>
            );
          })}
        </Tbody>
      </Table>
      <Key />
    </Panel>
  );
}
