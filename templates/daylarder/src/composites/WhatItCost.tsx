import type { LabelProps } from 'recharts';
import { Paragraph } from '@allxsmith/bestax-bulma';
import { BarChart } from '@allxsmith/bestax-charts';
import { PEAK, SELL_PRICE, clock, priceAt } from '../data/building';
import type { Tally } from '../data/figures';
import { dollars, perKwh } from '../data/write';
import { COLORS } from './sources';

/**
 * A step's dollars, right of its bar whichever way the bar runs. The chart's
 * own labels go left of a step down, where the first of them meet the names.
 */
const costLabel =
  (rows: { dollars: number }[]) =>
  ({ x, y, width, height, index }: LabelProps) => {
    const row = rows[Number(index)];
    if (!row) return <g />;
    const [from, across] = [Number(x), Number(width)];
    return (
      <text
        x={Math.max(from, from + across) + 6}
        y={Number(y) + Number(height) / 2}
        dominantBaseline="central"
        fill="var(--bulma-text-strong)"
        fontSize={13}
      >
        {dollars(row.dollars)}
      </text>
    );
  };

/** From what the power would have cost to what was paid, a step at a time. */
export function WhatItCost({
  tally,
  isWhole,
}: {
  tally: Tally;
  isWhole: boolean;
}) {
  const net = tally.paid - (isWhole ? tally.earned : 0);
  const rows = [
    {
      step: 'All bought',
      dollars: tally.full,
      color: 'var(--bulma-text-weak)',
    },
    { step: 'Roof', dollars: -tally.sunSaved, color: COLORS.sun },
    { step: 'Battery', dollars: -tally.batterySaved, color: COLORS.battery },
    ...(isWhole
      ? [{ step: 'Sold', dollars: -tally.earned, color: COLORS.sold }]
      : []),
    {
      step: !isWhole ? 'Its share' : net < 0 ? 'We earn' : 'We pay',
      dollars: net,
      color: COLORS.grid,
      standalone: true,
    },
  ];
  return (
    <>
      <BarChart
        label="What the power cost"
        type="waterfall"
        orientation="vertical"
        grid="none"
        data={rows}
        dataKey="step"
        series={[{ name: 'dollars', label: 'Cost' }]}
        labels={{ total: 'Comes to' }}
        valueFormatter={dollars}
        height={290}
        hasXAxis={false}
        yAxisProps={{ width: 78, axisLine: false }}
        barProps={{ barSize: 22, radius: 3, label: costLabel(rows) }}
        chartProps={{ margin: { top: 0, right: 64, bottom: 0, left: 0 } }}
      />
      <Paragraph className="is-quiet sheet-rest" textSize="7">
        Power costs {perKwh(priceAt(0))} a kWh, and {perKwh(priceAt(PEAK.from))}{' '}
        from {clock(PEAK.from)} to {clock(PEAK.to)}. What we sell pays{' '}
        {perKwh(SELL_PRICE)}.
      </Paragraph>
    </>
  );
}
