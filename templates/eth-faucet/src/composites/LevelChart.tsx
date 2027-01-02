import { ReferenceDot } from 'recharts';
import { ComposedChart } from '@allxsmith/bestax-charts';
import { useNow } from '../clock.ts';
import type { Activity, Level } from '../fittings/types.ts';
import { clock, number } from '../format.ts';
import { COIN, DROP } from '../site.ts';
import { Panel } from './Panel.tsx';
import { TABLET, useIsUnder } from './useIsUnder.ts';

/** Minutes between the chart's points. */
const STEP = 20;

const two = (value: number) => String(value).padStart(2, '0');
const label = (minutes: number) =>
  `${two(Math.floor(minutes / 60))}:${two(minutes % 60)}`;

/** What is left in the tank through the day, beside what usually is. */
export function LevelChart({
  level,
  activity,
}: {
  level: Level;
  activity: Activity;
}) {
  const now = useNow();
  const isPhone = useIsUnder(TABLET);
  const minutes = now.getUTCHours() * 60 + now.getUTCMinutes();
  const last = Math.floor(minutes / STEP) * STEP;
  const used = (key: 'given' | 'usual', until: number) =>
    activity.hours.reduce(
      (sum, hour) =>
        sum + hour[key] * Math.min(1, Math.max(0, until / 60 - hour.hour)),
      0
    );
  const rows = Array.from({ length: (24 * 60) / STEP + 1 }, (_, i) => {
    const at = i * STEP;
    return {
      at: label(at),
      usual: Math.round((level.allowance - used('usual', at)) * 10) / 10,
      // Given by the hour, so the line steps down as each one ends.
      today:
        at > last
          ? undefined
          : at === last
            ? level.left
            : level.allowance - used('given', Math.floor(at / 60) * 60),
    };
  });
  const usual = level.allowance - used('usual', minutes);
  const apart = level.left - usual;
  const title =
    level.left < DROP
      ? `Empty by ${clock(now)}, when ${number(Math.round(usual))} are usually left`
      : `${number(level.left)} left at ${clock(now)}, ${
          Math.abs(apart) < 3
            ? 'about as usual for the hour'
            : `${apart < 0 ? 'less' : 'more'} than usual for the hour`
        }`;
  return (
    <Panel title={title} note={`Test ETH in today’s tank, by the hour, UTC`}>
      <ComposedChart
        label={`${COIN} left in today’s tank`}
        description={`${title}. The dashed line is the average of the last seven days.`}
        data={rows}
        dataKey="at"
        series={[
          {
            name: 'today',
            label: 'Today',
            color: 'info',
            type: 'area',
            curveType: 'stepAfter',
          },
          {
            name: 'usual',
            label: 'Average of the last 7 days',
            color: 'var(--copper)',
            strokeDasharray: '6 5',
          },
        ]}
        hasDots={false}
        connectNulls={false}
        strokeWidth={2.5}
        gridProps={{ strokeDasharray: '0' }}
        hasLegend
        height={300}
        xAxisProps={{
          ticks: Array.from({ length: isPhone ? 4 : 7 }, (_, i) =>
            label(i * (isPhone ? 480 : 240))
          ),
          interval: 0,
          axisLine: false,
        }}
        yAxisProps={{
          domain: [0, level.allowance],
          ticks: [0, 1, 2, 3, 4].map(i => (level.allowance / 4) * i),
          width: 36,
          axisLine: false,
        }}
        chartProps={{ margin: { top: 8, right: 20, bottom: 0, left: 0 } }}
      >
        <ReferenceDot
          x={label(last)}
          y={level.left}
          r={6}
          fill="var(--bulma-info)"
          stroke="var(--bulma-scheme-main)"
          strokeWidth={2}
        />
      </ComposedChart>
    </Panel>
  );
}
