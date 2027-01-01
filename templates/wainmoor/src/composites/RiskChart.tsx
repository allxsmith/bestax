import { useNavigate } from 'react-router';
import { BarChart } from '@allxsmith/bestax-charts';
import type { Day } from '../data/day.ts';
import { count, time } from '../data/format.ts';
import { risksIn } from '../data/risk.ts';
import { ListTick } from './ListTick.tsx';
import { mayMissBy } from './links.ts';
import { Panel } from './Panel.tsx';

/**
 * Stops that may miss their hour, by when it ends, a color to each of the
 * latest vans.
 */
export function RiskChart({ day }: { day: Day }) {
  const navigate = useNavigate();
  const { risks, halfHours } = risksIn(day);
  const rows = halfHours.map(end => ({
    by: time(end),
    ...Object.fromEntries(
      risks.map(({ id, closes }) => [
        id,
        closes.filter(one => one === end).length,
      ])
    ),
  }));
  const total = (by: string) =>
    risks.flatMap(({ closes }) => closes).filter(end => time(end) === by)
      .length;
  return (
    <Panel
      title="Stops at risk, by the half hour"
      note={`${count(day.mayMiss, 'stop')}, by when the promised hour ends. Pick a bar or a time to list them.`}
    >
      <BarChart
        gridProps={{ strokeDasharray: '0' }}
        label="Stops that may miss their promised hour, by when it ends"
        type="stacked"
        data={rows}
        dataKey="by"
        series={risks.map(({ id, label, color }) => ({
          name: id,
          label,
          color,
        }))}
        hasLegend
        height={290}
        barProps={{
          barSize: 24,
          className: 'list-bar',
          stroke: 'var(--bulma-scheme-main)',
          onClick: ({ payload }: { payload?: { by?: string } }) => {
            if (payload?.by) void navigate(mayMissBy(payload.by));
          },
        }}
        xAxisProps={{
          interval: 0,
          tick: props => (
            <ListTick
              {...props}
              to={by => (total(by) > 0 ? mayMissBy(by) : null)}
              label={by =>
                `List the ${count(total(by), 'stop')} at risk whose hour ends at ${by}`
              }
            />
          ),
        }}
        yAxisProps={{ width: 28, allowDecimals: false, domain: [0, 4] }}
        chartProps={{ margin: { top: 8, right: 8, bottom: 0, left: 0 } }}
      />
    </Panel>
  );
}
