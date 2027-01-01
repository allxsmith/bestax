import { useMemo } from 'react';
import { ComposedChart } from '@allxsmith/bestax-charts';
import { buildingAxis } from '../data/axis.ts';
import { ROOMS } from '../data/clinicians.ts';
import { momentsOf, NOW, type Day } from '../data/day.ts';
import { count, time } from '../data/format.ts';
import { Panel } from './Panel.tsx';
import { useIsPhone } from './useIsPhone.ts';
import { Veil } from './Veil.tsx';

/**
 * Everyone in the building through the day: in the rooms above the line, and
 * in the waiting room below it.
 */
export function BuildingChart({ day }: { day: Day }) {
  const isPhone = useIsPhone();
  const moments = useMemo(() => momentsOf(day), [day]);
  const most = Math.max(
    ...moments.filter(({ at }) => at >= NOW).map(({ waiting }) => waiting)
  );
  return (
    <Panel
      title="Who is in the building"
      note={`People in the rooms rise above the line, and people in the waiting room hang below it. From now on it’s what to expect if everyone comes, drawn fainter: at most ${count(most, 'person', 'people')} in the waiting room at once.`}
    >
      <ComposedChart
        label="People in the building through the day"
        description={`Known up to ${time(NOW)}, and expected from then on. Each step is the most at once in five minutes.`}
        data={moments.map(({ time: at, seen, ready, waiting }) => ({
          time: at,
          seen,
          ready,
          // Below the line, and written without the sign.
          waiting: -waiting,
        }))}
        dataKey="time"
        series={[
          {
            name: 'seen',
            label: 'With a clinician',
            color: 'primary',
            type: 'area',
            stackId: 'rooms',
          },
          {
            name: 'ready',
            label: 'In a room, waiting',
            color: 'var(--ready)',
            type: 'area',
            stackId: 'rooms',
          },
          {
            name: 'waiting',
            label: 'In the waiting room',
            color: 'warning',
            type: 'area',
            stackId: 'waiting',
          },
        ]}
        curveType="stepAfter"
        strokeWidth={0}
        fillOpacity={1}
        valueFormatter={value => String(Math.abs(value))}
        gridProps={{ strokeDasharray: '0' }}
        hasLegend
        height={isPhone ? 380 : 620}
        referenceLines={[
          { y: 0, color: 'var(--strong)' },
          {
            y: ROOMS,
            label: `All ${ROOMS} rooms`,
            labelPosition: 'insideBottomLeft',
            color: 'var(--quiet)',
          },
          {
            x: time(NOW),
            label: `Now, ${time(NOW)}`,
            color: 'var(--strong)',
          },
        ]}
        xAxisProps={{
          ticks: moments
            .filter(({ at }) => at % (isPhone ? 120 : 60) === 0)
            .map(({ time: at }) => at),
          interval: 0,
        }}
        yAxisProps={{ ...buildingAxis(day), width: 28 }}
        chartProps={{ margin: { top: 24, right: 8, bottom: 0, left: 0 } }}
      >
        <Veil from={time(NOW)} position="middle" />
      </ComposedChart>
    </Panel>
  );
}
