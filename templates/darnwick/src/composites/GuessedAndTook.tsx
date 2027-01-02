import { ReferenceLine } from 'recharts';
import { ScatterChart } from '@allxsmith/bestax-charts';
import type { PastFix } from '../data/tracker';
import { useIsPhone } from './hooks';

const STEP = 5;

/** Each finished fix: the hours it was guessed to take, and the hours it took. */
export function GuessedAndTook({ fixes }: { fixes: PastFix[] }) {
  const isPhone = useIsPhone();
  const points = fixes.map((fix, place) => ({
    name: `Fix ${place + 1}, ${fix.severity.toLowerCase()}`,
    guess: fix.guess,
    took: fix.took,
  }));
  const most =
    Math.ceil(
      Math.max(...points.flatMap(({ guess, took }) => [guess, took])) / STEP
    ) * STEP;
  const ticks = Array.from({ length: most / STEP + 1 }, (_, k) => k * STEP);
  return (
    <ScatterChart
      label="Hours guessed, against hours it took"
      description="Above the dashed line, a fix took longer than its guess."
      dataKey={{ x: 'guess', y: 'took' }}
      nameKey="name"
      series={[
        {
          name: 'over',
          label: 'Took longer',
          color: 'var(--darnwick-late)',
          shape: 'square',
          data: points.filter(({ guess, took }) => took > guess),
        },
        {
          name: 'under',
          label: 'On the guess or under',
          color: 'var(--darnwick-thread)',
          data: points.filter(({ guess, took }) => took <= guess),
        },
      ]}
      grid="horizontal"
      xAxisLabel="Hours guessed"
      yAxisLabel="Hours it took"
      xUnit="h"
      unit="h"
      height={isPhone ? 320 : 624}
      xAxisProps={{ domain: [0, most], ticks, padding: { left: 0, right: 0 } }}
      yAxisProps={{ domain: [0, most], ticks, padding: { top: 0, bottom: 0 } }}
    >
      <ReferenceLine
        segment={[
          { x: 0, y: 0 },
          { x: most, y: most },
        ]}
        stroke="var(--bulma-text-weak)"
        strokeWidth={1.6}
        strokeDasharray="6 4"
        label={{
          value: 'As guessed',
          position: 'insideTopRight',
          // Under the line, and on a phone, where that lands on the dots, over it.
          ...(isPhone ? { dx: -26, dy: 0 } : { dy: 96 }),
          fill: 'var(--bulma-text-weak)',
          fontSize: 14,
        }}
      />
    </ScatterChart>
  );
}
