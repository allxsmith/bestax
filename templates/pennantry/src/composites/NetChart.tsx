import { ReferenceLine } from 'recharts';
import { AreaChart } from '@allxsmith/bestax-charts';
import type { Point } from '../data/figures';
import { money, shortMoney } from '../data/write';
import { LOST, MADE } from './money';

/**
 * What a campaign made above the line and lost below it, a point a week or a
 * day. Pressing a point picks its week.
 */
export function NetChart({
  label,
  points,
  domain,
  height,
  ticks,
  picked,
  onPick,
}: {
  label: string;
  points: Point[];
  domain: [number, number];
  height: number;
  /** The axes' marks, in dollars and by a point's name. Without them the chart has no axes. */
  ticks?: { net: number[]; when: string[] };
  picked?: string | undefined;
  onPick: (week: number) => void;
}) {
  return (
    <AreaChart
      label={label}
      type="split"
      splitColors={[MADE, LOST]}
      data={points}
      dataKey="when"
      series={[{ name: 'net', label: 'Made or lost' }]}
      curveType="linear"
      connectNulls={false}
      fillOpacity={0.24}
      areaProps={{ baseValue: 0 }}
      grid={ticks ? 'horizontal' : 'none'}
      hasXAxis={Boolean(ticks)}
      hasYAxis={Boolean(ticks)}
      valueFormatter={money}
      height={height}
      className="is-pickable"
      xAxisProps={{
        ticks: ticks?.when,
        interval: 0,
        tickFormatter: (when: string) => when.split(' to ')[0]!,
        tickMargin: 8,
      }}
      yAxisProps={{
        domain,
        ticks: ticks?.net,
        interval: 0,
        tickFormatter: shortMoney,
        width: 52,
      }}
      chartProps={{
        margin: ticks
          ? { top: 12, right: 28, bottom: 0, left: 0 }
          : { top: 4, right: 4, bottom: 4, left: 4 },
        onClick: ({ activeLabel }) => {
          const point = points.find(({ when }) => when === activeLabel);
          if (point) onPick(point.week);
        },
      }}
    >
      {picked ? (
        <ReferenceLine
          x={picked}
          stroke="var(--bulma-text-strong)"
          strokeOpacity={0.12}
          strokeWidth={14}
        />
      ) : null}
      <ReferenceLine y={0} stroke="var(--bulma-text-weak)" />
    </AreaChart>
  );
}
