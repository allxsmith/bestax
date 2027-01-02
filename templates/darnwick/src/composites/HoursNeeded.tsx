import {
  ReferenceLine,
  useXAxisScale,
  useYAxisScale,
  type DotItemDotProps,
  type LabelProps,
} from 'recharts';
import { ComposedChart } from '@allxsmith/bestax-charts';
import { md } from '../blocks/skelderby-world';
import { dayOf, shortest, type Job } from '../data/plan';
import { useIsPhone } from './hooks';

/** The working days it shows: eight weeks, or further for a later deadline. */
const DAYS = 40;
const THREAD = 'var(--darnwick-thread)';
const LATE = 'var(--darnwick-late)';

interface Row {
  /** The day, whose end the sums are for. */
  on: string;
  needed: number;
  there: number;
  /** The fixes due that day. */
  ids: string;
  isShort: boolean;
  [key: string]: string | number | boolean;
}

/** The sums at the end of each working day, the first being this morning's. */
function rowsOf(jobs: Job[], hours: number): Row[] {
  // As far as the day the team is shortest by, which the page's heading names.
  // In steps of twenty days, so four ticks divide it.
  const gap = shortest(jobs, hours);
  const last = gap && gap.short > 0.01 ? gap.job.due : 0;
  const days = Math.max(DAYS, Math.ceil(last / 20) * 20);
  return Array.from({ length: days + 1 }, (_, day) => {
    const due = jobs.filter(job => Math.max(0, job.due) <= day);
    const needed = due.reduce((all, job) => all + job.fix.hours, 0);
    const there = Math.round((hours / 5) * day * 10) / 10;
    return {
      on: day === 0 ? 'This morning' : md(dayOf(day - 1)),
      needed,
      there,
      ids: due
        .filter(job => Math.max(0, job.due) === day)
        .map(job => job.fix.id)
        .join(', '),
      isShort: needed > there + 0.01,
    };
  });
}

/** What's short, shaded between the steps and the line. */
function Shortfall({ rows }: { rows: Row[] }) {
  const x = useXAxisScale();
  const y = useYAxisScale();
  if (!x || !y) return null;
  const perDay = rows[1]!.there;
  const shapes = rows.slice(0, -1).flatMap((row, day) => {
    const from = x(row.on);
    const to = x(rows[day + 1]!.on);
    if (from === undefined || to === undefined || !row.isShort) return [];
    // The day the line catches the step up, if it's this one.
    const part = Math.min(1, (row.needed - row.there) / perDay);
    const end = from + (to - from) * part;
    return [
      `M${from} ${y(row.there)}V${y(row.needed)}H${end}V${y(row.there + perDay * part)}Z`,
    ];
  });
  return <path d={shapes.join('')} fill={LATE} opacity=".24" />;
}

/**
 * The hours of fixes due by each date, as steps, against the hours the team
 * will have had by then.
 */
export function HoursNeeded({ jobs, hours }: { jobs: Job[]; hours: number }) {
  const isPhone = useIsPhone();
  const rows = rowsOf(jobs, hours);
  const isDue = (index: unknown) => Boolean(rows[Number(index)]?.ids);

  const dot = (props: DotItemDotProps) => {
    const row = rows[props.index];
    if (props.dataKey !== 'needed' || !isDue(props.index))
      return <g key={props.key} />;
    return (
      <circle
        key={props.key}
        cx={props.cx}
        cy={props.cy}
        r="6"
        fill={row?.isShort ? LATE : THREAD}
        stroke="var(--bulma-scheme-main)"
        strokeWidth="2.5"
      />
    );
  };
  const label = (props: LabelProps) => {
    const index = Number(props.index);
    const row = rows[index];
    if (!row || !isDue(index) || Number(props.value) !== row.needed)
      return <g />;
    return (
      <text
        className="strip-name"
        x={Number(props.x)}
        y={Number(props.y) - 13}
        fontSize="14"
        fontWeight="700"
        textAnchor={index > (rows.length - 1) * 0.85 ? 'end' : 'middle'}
      >
        {row.ids}
      </text>
    );
  };

  return (
    <ComposedChart
      label="Hours due against hours there"
      description="By the end of each working day: the hours of fixes due by then, and the hours the team will have had. Where more is due than there is, something runs late."
      data={rows}
      dataKey="on"
      series={[
        {
          name: 'needed',
          label: 'Hours of fixes due by then',
          color: THREAD,
          curveType: 'stepAfter',
        },
        {
          name: 'there',
          label: 'Hours the team has by then',
          color: 'var(--bulma-text-weak)',
          curveType: 'linear',
          strokeDasharray: '7 5',
        },
      ]}
      unit="h"
      strokeWidth={3}
      height={isPhone ? 300 : 380}
      yAxisProps={{ width: 44 }}
      lineProps={{ dot, label }}
      xAxisProps={{
        scale: 'point',
        ticks: [0, 1, 2, 3, 4].map(
          part => rows[(part * (rows.length - 1)) / 4]!.on
        ),
        interval: 0,
        tickFormatter: (on: string) => (on === rows[0]!.on ? md(dayOf(0)) : on),
      }}
      chartProps={{ margin: { top: 30, right: 20, bottom: 0, left: 0 } }}
    >
      <Shortfall rows={rows} />
      <ReferenceLine y={0} stroke="var(--bulma-border)" />
    </ComposedChart>
  );
}
