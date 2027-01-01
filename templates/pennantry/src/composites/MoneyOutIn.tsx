import { ComposedChart } from '@allxsmith/bestax-charts';
import type { Point } from '../data/figures';
import { money, shortMoney } from '../data/write';
import { useIsPhone } from './hooks';
import { MADE, SPENT } from './money';

/** What went out and what came in, a week or a day at a time. */
export function MoneyOutIn({
  points,
  isWeekly,
}: {
  points: Point[];
  isWeekly: boolean;
}) {
  const isPhone = useIsPhone();
  const every = isWeekly ? (isPhone ? 4 : 2) : 7;
  // Marks at round sums, where the chart's own are a quarter of the way each.
  const most = Math.max(
    ...points.map(({ spend, brought }) => Math.max(spend, brought))
  );
  const step =
    [100, 250, 500, 1000, 2000, 2500].find(by => most / by <= 4) ?? 5000;
  const marks = Array.from(
    { length: Math.ceil(most / step) + 1 },
    (_, at) => at * step
  );
  return (
    <ComposedChart
      label={`Money out and money in, ${isWeekly ? 'week by week' : 'day by day'}`}
      data={points}
      dataKey="when"
      series={[
        { name: 'spend', label: 'Spent', type: 'bar', color: SPENT },
        { name: 'brought', label: 'Brought in', type: 'line', color: MADE },
      ]}
      hasLegend
      legendPosition="top"
      curveType="linear"
      hasDots={isWeekly}
      valueFormatter={money}
      height={330}
      barProps={{ radius: [3, 3, 0, 0] }}
      xAxisProps={{
        ticks: points
          .filter((_, index) => index % every === 0)
          .map(point => point.when),
        interval: 0,
        tickFormatter: (when: string) => when.split(' to ')[0]!,
        tickMargin: 8,
      }}
      yAxisProps={{
        domain: [0, marks.at(-1)!],
        ticks: marks,
        interval: 0,
        tickFormatter: shortMoney,
        width: 52,
      }}
      chartProps={{
        barCategoryGap: '28%',
        margin: { top: 10, right: 16, bottom: 0, left: 0 },
      }}
    />
  );
}
