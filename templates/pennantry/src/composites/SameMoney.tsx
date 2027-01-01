import { ReferenceLine } from 'recharts';
import { ScatterChart } from '@allxsmith/bestax-charts';
import type { Point } from '../data/figures';
import { money, shortMoney } from '../data/write';
import { useIsPhone } from './hooks';
import { Keys } from './money';

const RECENT = 'var(--bulma-text-strong)';
const BEFORE = 'var(--pennantry-before)';

/** Marks from zero to the first round step past `most`. */
const marksTo = (most: number, step: number) =>
  Array.from({ length: Math.ceil(most / step) + 1 }, (_, at) => at * step);

/** Each week's spend against what it brought in, with the line where they're equal. */
export function SameMoney({
  recent,
  before,
  onPick,
}: {
  recent: Point[];
  before: Point[];
  onPick: (week: number) => void;
}) {
  const isPhone = useIsPhone();
  const weeks = [...recent, ...before];
  const mostSpent = Math.max(...weeks.map(({ spend }) => spend)) * 1.1;
  const mostBrought =
    Math.max(...weeks.map(({ spend, brought }) => Math.max(spend, brought))) *
    1.08;
  const across = marksTo(
    mostSpent,
    mostSpent > 1300 ? 500 : mostSpent > 700 ? 250 : 100
  );
  const up = marksTo(mostBrought, mostBrought > 3200 ? 1000 : 500);
  const end = Math.min(across.at(-1)!, up.at(-1)!);
  return (
    <>
      <Keys
        items={[
          { name: 'Last four weeks', color: RECENT, shape: 'dot' },
          ...(before.length
            ? [{ name: 'Before that', color: BEFORE, shape: 'dot' as const }]
            : []),
        ]}
      />
      <ScatterChart
        label="What each week’s money brought in"
        description="On the dashed line, a week brought in what it cost. Above it, the week paid for itself."
        dataKey={{ x: 'spend', y: 'brought' }}
        nameKey="when"
        series={[
          {
            name: 'before',
            label: 'Before that',
            data: before,
            color: BEFORE,
          },
          {
            name: 'recent',
            label: 'Last four weeks',
            data: recent,
            color: RECENT,
          },
        ]}
        labels={{ name: 'Week', series: 'When' }}
        xAxisLabel="Spent in the week"
        yAxisLabel="Brought in"
        valueFormatter={money}
        xValueFormatter={money}
        className="is-pickable-point"
        height={isPhone ? 280 : 340}
        xAxisProps={{
          domain: [0, across.at(-1)!],
          ticks: across,
          interval: 0,
          tickMargin: 8,
        }}
        yAxisProps={{
          domain: [0, up.at(-1)!],
          ticks: up,
          interval: 0,
          tickFormatter: shortMoney,
          width: 64,
        }}
        scatterProps={{
          onClick: ({ payload }) => {
            const { week } = payload as Point;
            onPick(week);
          },
        }}
        chartProps={{ margin: { top: 12, right: 28, bottom: 18, left: 0 } }}
      >
        <ReferenceLine
          segment={[
            { x: 0, y: 0 },
            { x: end, y: end },
          ]}
          stroke="var(--bulma-text-weak)"
          strokeWidth={1.5}
          strokeDasharray="6 4"
        />
      </ScatterChart>
    </>
  );
}
