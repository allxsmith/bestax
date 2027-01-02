import { BarChart } from '@allxsmith/bestax-charts';
import type { Activity } from '../fittings/types.ts';
import { count } from '../format.ts';
import { Panel } from './Panel.tsx';

/** How long today's claims took to arrive. */
export function TookChart({ activity }: { activity: Activity }) {
  const { took } = activity;
  const rows = took.map(({ upToSeconds, claims }, i) => {
    const from = took[i - 1]?.upToSeconds ?? 0;
    return {
      time: !from
        ? `Up to ${upToSeconds} s`
        : Number.isFinite(upToSeconds)
          ? `${from + 1} to ${upToSeconds} s`
          : `Over ${from} s`,
      claims,
      upToSeconds,
    };
  });
  const all = rows.reduce((sum, row) => sum + row.claims, 0);
  let sum = 0;
  const half = rows.find(row => (sum += row.claims) >= all / 2);
  const title =
    all && half && Number.isFinite(half.upToSeconds)
      ? `Half arrive within ${half.upToSeconds} seconds`
      : 'How long claims take';
  return (
    <Panel
      title={title}
      note={`Today’s ${count(all, 'claim')} to arrive, by how long each took`}
    >
      <BarChart
        label="Today’s claims by how long they took"
        description={title}
        orientation="vertical"
        data={rows}
        dataKey="time"
        series={[{ name: 'claims', label: 'Claims', color: 'info' }]}
        grid="none"
        hasXAxis={false}
        showLabels
        height={300}
        barProps={{ barSize: 24, radius: [0, 4, 4, 0] }}
        yAxisProps={{ width: 86, axisLine: false }}
        chartProps={{ margin: { top: 0, right: 40, bottom: 0, left: 0 } }}
      />
    </Panel>
  );
}
