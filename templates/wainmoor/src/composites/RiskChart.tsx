import { useNavigate } from 'react-router';
import { BarChart } from '@allxsmith/bestax-charts';
import { AS_PLANNED, isLate, type Day } from '../data/day.ts';
import { clock, count, sum, time } from '../data/format.ts';
import { ListTick } from './ListTick.tsx';
import { mayMissBy } from './links.ts';
import { Panel } from './Panel.tsx';

/** The half hours the promises still to keep run out at. */
const HALF_HOURS = Array.from({ length: 7 }, (_, index) =>
  clock(14, 30 + index * 30)
);

// The vans at risk as the day was planned, so each keeps its color once stops
// have moved.
const VANS = AS_PLANNED.rounds
  .filter(round => round.mayMiss > 0)
  .map(({ van }, index) => ({ ...van, color: `var(--risk-${index + 1})` }));

/** Stops that may miss their hour, by when it ends, a color to a van. */
export function RiskChart({ day }: { day: Day }) {
  const navigate = useNavigate();
  const rounds = VANS.map(van => ({
    ...van,
    stops: (
      day.rounds.find(round => round.van.id === van.id)?.stops ?? []
    ).filter(stop => !stop.isDone && isLate(stop)),
  }));
  const rows = HALF_HOURS.map(closes => ({
    by: time(closes),
    ...Object.fromEntries(
      rounds.map(({ id, stops }) => [
        id,
        stops.filter(stop => stop.closes === closes).length,
      ])
    ),
  }));
  const total = (by: string) => {
    const row: Record<string, string | number> =
      rows.find(one => one.by === by) ?? {};
    return sum(rounds.map(({ id }) => Number(row[id] ?? 0)));
  };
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
        series={rounds.map(({ id, round, stops, color }) => ({
          name: id,
          label: `${id} ${round}, ${stops.length}`,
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
