import { LineChart } from '@allxsmith/bestax-charts';

/** How far off each sight was, with the goal drawn across. */
export function SightsChart({ off }: { off: number[] }) {
  const data = off.map((miles, i) => ({ sight: `${i + 1}`, miles }));
  // The goal stays in sight, however close the sights are.
  const top = Math.max(8, Math.ceil(Math.max(0, ...off) / 4) * 4);
  return (
    <LineChart
      label="How many miles off each sight was"
      data={data}
      dataKey="sight"
      series={[{ name: 'miles', label: 'Miles off', color: 'primary' }]}
      hasDots
      height={200}
      yAxisProps={{ domain: [0, top], allowDecimals: false }}
      valueFormatter={value => `${value} mi`}
      referenceLines={[
        {
          y: 5,
          label: 'Goal: under 5',
          labelPosition: 'insideBottomLeft',
        },
      ]}
    />
  );
}
