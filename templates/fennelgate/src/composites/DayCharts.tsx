import { BarChart, ComposedChart, LineChart } from '@allxsmith/bestax-charts';
import { axisTo } from '../data/axis.ts';
import { NOW, OPENS } from '../data/day.ts';
import {
  HALF_HOURS,
  HOURS,
  OVERBOOKED_FROM,
  ROOM_DAYS,
} from '../data/figures.ts';
import { sum, time } from '../data/format.ts';
import { Panel } from './Panel.tsx';
import { useIsPhone } from './useIsPhone.ts';

const SOLID = { strokeDasharray: '0' };

/** Today's wait, over the range of the same weekday before. */
export function WaitChart() {
  const isPhone = useIsPhone();
  return (
    <Panel
      title="Today’s wait against a usual Tuesday"
      note="Average minutes from check-in to a room, by the half hour booked. The shaded range is the lowest to the highest of the last 8 Tuesdays."
    >
      <LineChart
        label="Average minutes in the waiting room, today and on a usual Tuesday"
        data={HALF_HOURS.map(half => ({ ...half }))}
        dataKey="time"
        series={[
          { name: 'today', label: 'Today', color: 'warning' },
          {
            name: 'usual',
            label: 'Usual',
            color: 'var(--quiet)',
            strokeDasharray: '5 4',
          },
        ]}
        bands={[
          {
            series: 'usual',
            lower: 'low',
            upper: 'high',
            label: 'Last 8 Tuesdays',
            lowerLabel: 'Lowest',
            upperLabel: 'Highest',
          },
        ]}
        bandProps={{ fill: 'var(--ready)', fillOpacity: 0.28, stroke: 'none' }}
        lineProps={{ connectNulls: false }}
        curveType="linear"
        gridProps={SOLID}
        hasLegend
        height={300}
        xAxisProps={{
          ticks: HALF_HOURS.map(half => half.time)
            .filter(at => at.endsWith(':00'))
            .filter((_, index) => !isPhone || index % 2 === 0),
          interval: 0,
        }}
        yAxisProps={{
          ...axisTo(
            HALF_HOURS.flatMap(({ low, usual, high, today }) => [
              low,
              usual,
              high,
              today ?? 0,
            ]),
            5
          ),
          width: 28,
        }}
        chartProps={{ margin: { top: 8, right: 20, bottom: 0, left: 0 } }}
      />
    </Panel>
  );
}

/** What each hour has booked, against what the clinicians in it can see. */
export function StaffChart() {
  const isPhone = useIsPhone();
  return (
    <Panel
      title="Visits booked against staff"
      note={
        OVERBOOKED_FROM
          ? `From ${OVERBOOKED_FROM} on, each hour has more visits booked than the staff on can see.`
          : 'By the hour, with what the staff on can see.'
      }
    >
      <ComposedChart
        label="Visits booked and visits the staff can see, by the hour"
        data={HOURS.map(hour => ({ ...hour }))}
        dataKey="time"
        series={[
          {
            name: 'booked',
            label: 'Booked',
            color: 'var(--ready)',
            type: 'bar',
          },
          {
            name: 'able',
            label: 'Staff can see',
            color: 'var(--strong)',
            type: 'line',
          },
        ]}
        curveType="linear"
        gridProps={SOLID}
        hasLegend
        height={300}
        barProps={{ barSize: isPhone ? 18 : 24, radius: [4, 4, 0, 0] }}
        xAxisProps={{
          interval: 0,
          tickFormatter: (value: string) =>
            isPhone ? String(parseInt(value, 10)) : value,
        }}
        yAxisProps={{
          ...axisTo(
            HOURS.flatMap(({ booked, able }) => [booked, able]),
            4
          ),
          width: 28,
        }}
        chartProps={{ margin: { top: 8, right: 8, bottom: 0, left: 0 } }}
      />
    </Panel>
  );
}

const PARTS = [
  { name: 'seen', label: 'With a clinician', color: 'primary' },
  { name: 'ready', label: 'Waiting in the room', color: 'var(--ready)' },
  { name: 'cleaning', label: 'Being cleaned', color: 'var(--cleaning)' },
  { name: 'empty', label: 'Empty', color: 'var(--empty)' },
] as const;

/** How each room's time went, as shares of the day so far. */
export function RoomsChart() {
  const open = NOW - OPENS;
  const share = (minutes: number) => Math.round((minutes / open) * 100);
  const empty = share(
    sum(ROOM_DAYS.map(room => room.empty)) / ROOM_DAYS.length
  );
  return (
    <Panel
      title="How each room spent the day"
      note={`Share of the time since ${time(OPENS)}. Rooms stood empty for ${empty}% of it, so rooms are seldom the holdup.`}
    >
      <BarChart
        label="How each room spent the day, in percent"
        type="stacked"
        orientation="vertical"
        data={ROOM_DAYS.map(({ room, seen, ready, cleaning }) => ({
          room: `Room ${room}`,
          seen: share(seen),
          ready: share(ready),
          cleaning: share(cleaning),
          // What the others leave, so the four come to a hundred.
          empty: 100 - share(seen) - share(ready) - share(cleaning),
        }))}
        dataKey="room"
        series={PARTS.map(part => ({ ...part }))}
        unit="%"
        grid="none"
        hasLegend
        height={340}
        barProps={{ barSize: 20, stroke: 'var(--bulma-scheme-main)' }}
        xAxisProps={{ domain: [0, 100], ticks: [0, 25, 50, 75, 100] }}
        yAxisProps={{ width: 64, axisLine: false, interval: 0 }}
        chartProps={{ margin: { top: 0, right: 20, bottom: 0, left: 0 } }}
      />
    </Panel>
  );
}
