import { BarChart } from '@allxsmith/bestax-charts';
import { useNow } from '../clock.ts';
import type { Activity, Level } from '../fittings/types.ts';
import { clock, day, daysBetween, longDay } from '../format.ts';
import { COIN } from '../site.ts';
import { Panel } from './Panel.tsx';
import { TABLET, useIsUnder } from './useIsUnder.ts';

const TIMES = ['never ran out', 'ran out once', 'ran out twice'];

/** What was given out each day, against what there is to give. */
export function DaysChart({
  level,
  activity,
}: {
  level: Level;
  activity: Activity;
}) {
  const now = useNow();
  const isPhone = useIsUnder(TABLET);
  const { days } = activity;
  const out = days.filter(one => one.ranOutAt);
  const latest = out.at(-1);
  const title = `The tank ${TIMES[out.length] ?? `ran out ${out.length} times`} in four weeks`;
  const gone =
    latest?.ranOutAt &&
    (daysBetween(latest.day, now) === 0
      ? ` Today’s was gone by ${clock(latest.ranOutAt)}.`
      : ` On ${longDay(latest.day)} it was gone by ${clock(latest.ranOutAt)}.`);
  const every = isPhone ? 9 : 5;
  return (
    <Panel title={title} note={`Test ETH given out each day.${gone ?? ''}`}>
      <BarChart
        label={`${COIN} given out each day`}
        description={title}
        type="stacked"
        data={days.map((one, i) => ({
          day: day(one.day),
          [one.ranOutAt ? 'out' : i === days.length - 1 ? 'today' : 'given']:
            one.given,
        }))}
        dataKey="day"
        series={[
          { name: 'given', label: 'Given out', color: 'info' },
          { name: 'out', label: 'Ran out', color: 'var(--copper)' },
          { name: 'today', label: 'Today so far', color: 'var(--water-faint)' },
        ].filter(({ name }) => name !== 'today' || !days.at(-1)?.ranOutAt)}
        gridProps={{ strokeDasharray: '0' }}
        hasLegend
        height={300}
        referenceLines={[
          {
            y: level.allowance,
            label: 'The day’s limit',
            labelPosition: 'insideBottomLeft',
            color: 'var(--bulma-text-weak)',
          },
        ]}
        barProps={{ radius: [3, 3, 0, 0], maxBarSize: 24 }}
        xAxisProps={{
          ticks: days
            .filter((_, i) => i % every === 0)
            .map(one => day(one.day)),
          interval: 0,
          axisLine: false,
        }}
        yAxisProps={{
          domain: [0, level.allowance],
          ticks: [0, 1, 2, 3, 4].map(i => (level.allowance / 4) * i),
          width: 36,
          axisLine: false,
        }}
        chartProps={{
          barCategoryGap: '22%',
          margin: { top: 24, right: isPhone ? 20 : 8, bottom: 0, left: 0 },
        }}
      />
    </Panel>
  );
}
