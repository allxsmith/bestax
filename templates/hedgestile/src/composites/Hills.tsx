// The thousand runs as a line of hills, with a stile for each goal.
import { useLayoutEffect, useRef, useState } from 'react';
import { Line, usePlotArea, useXAxisScale, ZIndexLayer } from 'recharts';
import { ComposedChart } from '@allxsmith/bestax-charts';
import {
  roundMoney,
  shortMoney,
  type Goal,
  type Result,
  type Walked,
} from '../plan';
import { useWide } from './useWide';

/** The farthest hill first, since the nearer ones are drawn over it. */
const RIDGES = [
  { name: 'one', label: '1 run in 4', color: 'var(--hill-1)' },
  { name: 'half', label: 'Half the runs', color: 'var(--hill-2)' },
  { name: 'three', label: '3 in 4', color: 'var(--hill-3)' },
  { name: 'nine', label: '9 in 10', color: 'var(--hill-4)' },
];

interface Stile {
  /** Its place along the axis, and how far along that is, from 0 to 1. */
  at: string;
  part: number;
  text: string;
}
interface Placed extends Stile {
  left: number;
  width: number;
  row: number;
}

const STILE_ROW = 31;
const STILE_HEIGHT = 27;
/** About how wide a stile's words are: near enough to keep two apart. */
const widthOf = (text: string, size: number) => text.length * size * 0.52 + 24;

/** Each sign over its year, in the first row with room for it. */
function arrange(
  stiles: readonly Stile[],
  across: number,
  size: number
): Placed[] {
  const ends: number[] = [];
  return [...stiles]
    .sort((one, other) => one.part - other.part)
    .map(stile => {
      const width = widthOf(stile.text, size);
      const left = Math.max(
        3,
        Math.min(across - width - 3, stile.part * across - width / 2)
      );
      const free = ends.findIndex(end => left > end + 6);
      const row = free < 0 ? ends.length : free;
      ends[row] = left + width;
      return { ...stile, left, width, row };
    });
}

/** The signs over the hills, and the post each stands on. */
function Stiles({
  stiles,
  rows,
  size,
}: {
  stiles: readonly Placed[];
  rows: number;
  size: number;
}) {
  const plot = usePlotArea();
  const scale = useXAxisScale();
  if (!plot || !scale) return null;
  return (
    <ZIndexLayer zIndex={350}>
      <g className="stiles" aria-hidden="true">
        {stiles.map(({ text, at, left, width, row }) => {
          const top = plot.y - (rows - row) * STILE_ROW;
          return (
            <g key={text}>
              <path
                d={`M${scale(at)} ${top + STILE_HEIGHT}V${plot.y + plot.height}`}
                className="stile-post"
              />
              <rect
                x={plot.x + left}
                y={top}
                width={width}
                height={STILE_HEIGHT}
                rx={8}
                className="stile-sign"
              />
              <text
                x={plot.x + left + width / 2}
                y={top + STILE_HEIGHT / 2}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={size}
                className="stile-text"
              >
                {text}
              </text>
            </g>
          );
        })}
      </g>
    </ZIndexLayer>
  );
}

/** How wide an element is, before it's first painted and as it changes. */
function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const place = ref.current!;
    const measure = () => setWidth(place.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(place);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

export function Hills({
  result,
  goals,
  walked,
  planned,
  label,
  description,
  height,
  isInCard = false,
}: {
  result: Result;
  goals: readonly Pick<Goal, 'year' | 'short'>[];
  /** The run being walked, drawn over the hills. */
  walked?: { run: Walked; label: string };
  /** The plan's own hills, whose middle is drawn dotted. */
  planned?: Result;
  label: string;
  description: string;
  height: number;
  /** Where the names are short and the ages fewer. */
  isInCard?: boolean;
}) {
  const [ref, across] = useWidth();
  const isWide = useWide();
  // Below a desktop's width the whole window has no more room than a card.
  const hasRoom = useWide(1200);
  const isTight = isInCard || !hasRoom;
  const nameOf = (year: number, age: number) => `${year}, age ${age}`;
  const rows = result.years.map(({ year, age, ...pots }, index) => ({
    ...pots,
    when: nameOf(year, age),
    walked: walked?.run.pots[index],
    planned: planned?.years[index]?.half,
  }));
  const most = Math.max(...result.years.map(({ one }) => one));
  // The top is a round figure with some sky over it, and the lines across are
  // as few as read well.
  const top = Math.ceil(most / 5e5) * 5e5 + 2e5;
  const step = [5e5, 1e6, 2e6, 5e6, 1e7, 2e7].find(each => top / each < 6)!;
  const every = isWide ? (isTight ? 10 : 5) : 15;
  const first = result.years[0]!.year;
  const last = result.years.at(-1)!.year;
  const ticks = result.years
    .filter(
      ({ year }) =>
        year % every === 0 &&
        // A name at either end keeps clear of the edge.
        year - first > (isTight ? 4 : 1) &&
        last - year > (isTight ? 4 : 1)
    )
    .map(({ year, age }) => nameOf(year, age));
  const stiles = goals.flatMap(({ year, short }) => {
    const on = result.years.find(each => each.year === year);
    return on
      ? [
          {
            at: nameOf(on.year, on.age),
            part: (on.year - first) / (last - first),
            text: isWide && !isTight ? `${short}, ${on.year}` : short,
          },
        ]
      : [];
  });
  const size = isWide ? 15 : 13.5;
  const placed = arrange(stiles, across, size);
  const signRows = Math.max(1, ...placed.map(({ row }) => row + 1));

  return (
    <div ref={ref}>
      <ComposedChart
        className="hills"
        label={label}
        description={description}
        data={rows}
        dataKey="when"
        height={height}
        series={[
          ...RIDGES.map(ridge => ({ ...ridge, type: 'area' as const })),
          ...(planned
            ? [
                {
                  name: 'planned',
                  label: 'Half the runs, in the plan',
                  color: 'var(--bulma-text-strong)',
                  strokeDasharray: '1 6',
                },
              ]
            : []),
          ...(walked
            ? [
                {
                  name: 'walked',
                  label: walked.label,
                  color: 'var(--stile)',
                  curveType: 'linear' as const,
                },
              ]
            : []),
        ]}
        hasDots={false}
        strokeWidth={walked ? 3.5 : 2.5}
        fillOpacity={1}
        areaProps={{ stroke: 'none', isAnimationActive: false }}
        lineProps={{
          isAnimationActive: false,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
        }}
        gridProps={{
          strokeDasharray: undefined,
          stroke: 'var(--bulma-text-strong)',
          strokeOpacity: 0.1,
          syncWithTicks: true,
        }}
        valueFormatter={roundMoney}
        xAxisProps={{
          ticks,
          interval: 0,
          axisLine: false,
          tickMargin: 8,
          height: 34,
          tickFormatter: (name: string) => (isWide ? name : name.slice(0, 4)),
          tick: { fill: 'var(--bulma-text-weak)', fontSize: 14 },
        }}
        yAxisProps={{
          domain: [0, top],
          allowDataOverflow: true,
          ticks: Array.from(
            { length: Math.ceil(top / step) - 1 },
            (_, index) => (index + 1) * step
          ).filter(tick => tick < top * 0.94),
          tickFormatter: shortMoney,
          mirror: true,
          orientation: isTight ? 'right' : 'left',
          tick: { fill: 'var(--bulma-text-strong)', fontSize: 14, dy: -9 },
        }}
        chartProps={{
          margin: {
            top: signRows * STILE_ROW + 4,
            right: 0,
            bottom: 0,
            left: 0,
          },
        }}
      >
        {walked && (
          // The walk's pale edge, so it reads over every hill.
          <Line
            dataKey="walked"
            type="linear"
            stroke="var(--bulma-scheme-main)"
            strokeWidth={7}
            strokeLinejoin="round"
            dot={false}
            activeDot={false}
            isAnimationActive={false}
            tooltipType="none"
            zIndex={399}
          />
        )}
        <Stiles stiles={placed} rows={signRows} size={size} />
      </ComposedChart>
    </div>
  );
}

/** What the colors mean. The chart's tooltip and table say it again. */
export function HillsKey({
  walked,
  hasPlanned = false,
}: {
  walked?: string;
  hasPlanned?: boolean;
}) {
  return (
    <div className="key">
      <span className="key-lead">How many runs have at least this much:</span>
      {RIDGES.map(({ name, label, color }) => (
        <span key={name}>
          <span className="key-box" style={{ background: color }} />
          {label}
        </span>
      ))}
      {walked && (
        <span>
          <span className="key-walk" />
          {walked}
        </span>
      )}
      {hasPlanned && (
        <span>
          <span className="key-dots" />
          Half the runs, in the plan you have now
        </span>
      )}
    </div>
  );
}
