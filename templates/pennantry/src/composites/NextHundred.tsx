import { ReferenceLine, type LabelProps } from 'recharts';
import { BarChart } from '@allxsmith/bestax-charts';
import { RUNNING, nextHundred, type Plan } from '../data/figures';
import { money } from '../data/write';
import { LOST, MADE } from './money';

/**
 * A bar's amount, right of the bar and of the $100 line, which would run
 * through it on a bar that stops just short.
 */
const amountLabel =
  (rows: { back: number }[]) =>
  ({ x, y, width, height, index }: LabelProps) => {
    const row = rows[Number(index)];
    const across = Number(width);
    if (!row || !(across > 0)) return <g />;
    return (
      <text
        x={Number(x) + Math.max(across, (across * 100) / row.back) + 8}
        y={Number(y) + Number(height) / 2}
        dominantBaseline="central"
        fill="var(--bulma-text-strong)"
        fontSize={13}
      >
        {money(row.back)}
      </text>
    );
  };

/** What $100 more should bring back from each running campaign. */
export function NextHundred({ plan }: { plan: Plan }) {
  const rows = RUNNING.map(campaign => {
    const back = nextHundred(campaign, plan[campaign.id]!);
    return {
      name: campaign.name,
      back,
      pays: back >= 100 ? back : null,
      short: back < 100 ? back : null,
    };
  }).sort((a, b) => b.back - a.back);
  return (
    <BarChart
      label="What the next $100 brings back"
      description="The line marks $100, where a campaign pays for itself."
      type="stacked"
      orientation="vertical"
      grid="none"
      data={rows}
      dataKey="name"
      series={[
        { name: 'pays', label: 'Pays for itself', color: MADE },
        { name: 'short', label: 'Falls short', color: LOST },
      ]}
      valueFormatter={money}
      height={340}
      hasXAxis={false}
      xAxisProps={{ domain: [0, 480] }}
      yAxisProps={{ width: 124, axisLine: false }}
      barProps={{ barSize: 20, radius: 3, label: amountLabel(rows) }}
      chartProps={{ margin: { top: 26, right: 48, bottom: 0, left: 0 } }}
    >
      <ReferenceLine
        x={100}
        stroke="var(--bulma-text-strong)"
        strokeWidth={1.5}
        strokeDasharray="6 4"
        label={{
          value: 'Pays for itself, $100',
          position: 'top',
          dx: 24,
          fill: 'var(--bulma-text-weak)',
          fontSize: 12.5,
        }}
      />
    </BarChart>
  );
}
