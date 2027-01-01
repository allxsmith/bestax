import {
  Rectangle,
  ReferenceArea,
  ReferenceLine,
  type BarShapeProps,
} from 'recharts';
import { BarChart } from '@allxsmith/bestax-charts';
import {
  HALF_HOURS,
  NOW,
  PEAK,
  clock,
  dateOnly,
  priceAt,
  shortDay,
  weekdayOnly,
  type CircuitGroup,
} from '../data/building';
import { powerOf } from '../data/figures';
import { measured, wholeDay } from '../data/meter';
import { perKwh, tenths, whole } from '../data/write';
import { useIsPhone } from './hooks';
import { COLORS, NAMES, type Source } from './sources';

/** A bar: what it's named, and its power, the spare below zero. */
interface Bar {
  name: string;
  tick: string;
  isPlanned: boolean;
  sun: number;
  battery: number;
  grid: number;
  stored: number;
  sold: number;
}

/** The name a half hour goes by in the tooltip and the chart's table. */
const slotName = (day: number, half: number) =>
  `${clock(half)} to ${clock(half + 1)}${day === 0 && half >= NOW ? ', planned' : ''}`;

const seriesOf = (hasSpare: boolean) =>
  (
    [
      'sun',
      'battery',
      'grid',
      ...(hasSpare ? (['stored', 'sold'] as const) : []),
    ] satisfies Source[]
  ).map(source => ({
    name: source,
    label: NAMES[source],
    color: COLORS[source],
  }));

/** Its distance from zero: power to spare is drawn below the line, not negative. */
const size = (value: number) => tenths(Math.abs(value));

/** What's still to come is drawn faint. */
const barShape = (props: BarShapeProps) => (
  <Rectangle
    {...props}
    fillOpacity={(props.payload as Bar | undefined)?.isPlanned ? 0.42 : 1}
  />
);

const shared = {
  dataKey: 'name',
  type: 'stacked',
  hasLegend: true,
  legendPosition: 'top',
  valueFormatter: size,
  unit: ' kWh',
  className: 'is-pickable',
  barProps: {
    shape: barShape,
    stroke: 'var(--bulma-scheme-main)',
    strokeWidth: 0.5,
  },
} as const;

const zero = (
  <ReferenceLine y={0} stroke="var(--bulma-text-strong)" strokeWidth={1.25} />
);

/** A day, half hour by half hour. Pressing a bar picks its half hour. */
export function DayBars({
  day,
  group,
  picked,
  onPick,
}: {
  day: number;
  group: CircuitGroup;
  /** Null on a day with nothing measured to pick. */
  picked: number | null;
  onPick: (half: number) => void;
}) {
  const isPhone = useIsPhone();
  const isWhole = group.id === 'all';
  const rows = wholeDay(day).map((slot): Bar => {
    const { sun, battery, grid } = powerOf([slot], group.circuits);
    return {
      name: slotName(day, slot.half),
      tick: clock(slot.half),
      isPlanned: day === 0 && slot.half >= NOW,
      sun,
      battery,
      grid,
      stored: isWhole ? -slot.stored : 0,
      sold: isWhole ? -slot.sold : 0,
    };
  });
  const measuredHalves = day === 0 ? NOW : HALF_HOURS;
  const above = {
    position: 'insideTop',
    dy: -22,
    fill: 'var(--bulma-text-weak)',
    fontSize: 12,
  } as const;
  const every = isPhone ? 12 : 6;
  return (
    <BarChart
      {...shared}
      label={`Power in each half hour of ${shortDay(day)}`}
      description={
        isWhole
          ? 'What the building used, by where it came from, over what the roof made to spare.'
          : `What the ${group.name.toLowerCase()} used, by where it came from.`
      }
      data={rows}
      series={seriesOf(isWhole)}
      height={isPhone ? 340 : 460}
      xAxisProps={{
        ticks: rows
          .filter((_, half) => half % every === 0)
          .map(row => row.name),
        interval: 0,
        tickFormatter: (name: string) => name.slice(0, 5),
        tickMargin: 8,
      }}
      yAxisProps={{
        tickFormatter: (value: number) => whole(Math.abs(value)),
        allowDecimals: false,
        width: 32,
      }}
      chartProps={{
        stackOffset: 'sign',
        barCategoryGap: isPhone ? 1 : 3,
        margin: { top: 26, right: 0, bottom: 0, left: 0 },
        onClick: ({ activeLabel }) => {
          const half = rows.findIndex(row => row.name === activeLabel);
          if (half >= 0 && half < measuredHalves) onPick(half);
        },
      }}
    >
      <ReferenceArea
        x1={slotName(day, PEAK.from)}
        x2={slotName(day, PEAK.to - 1)}
        fill={COLORS.grid}
        fillOpacity={0.09}
        label={{
          ...above,
          value: isPhone
            ? perKwh(priceAt(PEAK.from))
            : `Peak hours, ${perKwh(priceAt(PEAK.from))} a kWh`,
        }}
      />
      {picked === null ? null : (
        <ReferenceArea
          x1={slotName(day, picked)}
          x2={slotName(day, picked)}
          fill="var(--bulma-text-strong)"
          fillOpacity={0.12}
        />
      )}
      {day === 0 && !isPhone ? (
        <ReferenceArea
          x1={slotName(day, PEAK.to)}
          x2={slotName(day, HALF_HOURS - 1)}
          fill="transparent"
          label={{ ...above, value: 'Still to come' }}
        />
      ) : null}
      {zero}
    </BarChart>
  );
}

/** The last days, a bar each. Pressing a bar opens its day. */
export function RangeBars({
  days,
  group,
  onOpen,
}: {
  days: number;
  group: CircuitGroup;
  onOpen: (day: number) => void;
}) {
  const isPhone = useIsPhone();
  const isWhole = group.id === 'all';
  const isWeek = days === 7;
  const list = Array.from({ length: days }, (_, index) => index + 1 - days);
  const rows = list.map((day): Bar => {
    const slots = measured(day);
    const { sun, battery, grid } = powerOf(slots, group.circuits);
    const spare = (of: 'stored' | 'sold') =>
      isWhole ? -slots.reduce((total, slot) => total + slot[of], 0) : 0;
    return {
      name: day === 0 ? 'Today, to 16:30' : shortDay(day),
      tick: isWeek
        ? isPhone
          ? weekdayOnly(day)
          : shortDay(day)
        : dateOnly(day),
      isPlanned: false,
      sun,
      battery,
      grid,
      stored: spare('stored'),
      sold: spare('sold'),
    };
  });
  const every = isWeek ? 1 : isPhone ? 7 : 3;
  // The scale ends on the first round step past the bars, which the chart's
  // own scale, the same above the line as below it, can overshoot by half.
  const most = Math.max(...rows.map(row => row.sun + row.battery + row.grid));
  const least = Math.min(...rows.map(row => row.stored + row.sold));
  const step =
    [5, 10, 25, 50, 100, 250, 500].find(by => most / by <= 4) ?? 1000;
  const ticks: number[] = [];
  for (let at = Math.floor(least / step); at <= Math.ceil(most / step); at += 1)
    ticks.push(at * step);
  return (
    <BarChart
      {...shared}
      label={`Power in each of the last ${days} days`}
      description={
        isWhole
          ? 'What the building used, by where it came from, over what the roof made to spare.'
          : `What the ${group.name.toLowerCase()} used, by where it came from.`
      }
      data={rows}
      series={seriesOf(isWhole)}
      height={isPhone ? 340 : 460}
      xAxisProps={{
        ticks: rows
          .filter((_, index) => index % every === 0)
          .map(row => row.name),
        interval: 0,
        tickFormatter: (name: string) =>
          rows.find(row => row.name === name)?.tick ?? '',
        tickMargin: 8,
      }}
      yAxisProps={{
        tickFormatter: (value: number) => whole(Math.abs(value)),
        ticks,
        domain: [ticks[0]!, ticks.at(-1)!],
        width: 40,
      }}
      chartProps={{
        stackOffset: 'sign',
        barCategoryGap: '22%',
        margin: { top: 12, right: 12, bottom: 0, left: 0 },
        onClick: ({ activeLabel }) => {
          const day = list[rows.findIndex(row => row.name === activeLabel)];
          if (day !== undefined) onOpen(day);
        },
      }}
    >
      {zero}
    </BarChart>
  );
}
