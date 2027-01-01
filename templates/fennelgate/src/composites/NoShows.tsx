import { useState } from 'react';
import { useNavigate } from 'react-router';
import { SegmentedControl } from '@allxsmith/bestax-bulma';
import { BarChart } from '@allxsmith/bestax-charts';
import { sum, whole } from '../data/format.ts';
import { byAhead, PERIODS, type Ahead, type Period } from '../data/history.ts';
import { ListTick } from './ListTick.tsx';
import { noShowsOf } from './links.ts';
import { Panel } from './Panel.tsx';

/** Up to yesterday: the further ahead a visit is booked, the more miss it. */
export function NoShows() {
  const navigate = useNavigate();
  const [period, setPeriod] = useState<Period>('8w');
  const rows = byAhead(period);
  const booked = sum(rows.map(row => row.booked));
  const missed = sum(rows.map(row => row.missed));
  const missedOf = (ahead: string) =>
    rows.find(row => row.ahead === ahead)?.missed ?? 0;
  return (
    <Panel
      title="No-shows by how far ahead they booked"
      note={`${whole(missed)} of ${whole(booked)} visits up to yesterday, ${((missed / booked) * 100).toFixed(1)}%. Pick a bar or a name to list them.`}
      actions={
        <SegmentedControl
          aria-label="Period"
          color="primary"
          value={period}
          onChange={next => {
            const picked = PERIODS.find(({ id }) => id === next);
            if (picked) setPeriod(picked.id);
          }}
        >
          {PERIODS.map(({ id, label }) => (
            <SegmentedControl.Segment key={id} value={id}>
              {label}
            </SegmentedControl.Segment>
          ))}
        </SegmentedControl>
      }
    >
      <BarChart
        label="Share of visits nobody came for, by how far ahead they were booked"
        orientation="vertical"
        data={rows.map(row => ({
          ahead: row.ahead,
          share: Math.round((row.missed / row.booked) * 100),
        }))}
        dataKey="ahead"
        series={[{ name: 'share', label: 'Did not come', color: 'primary' }]}
        unit="%"
        grid="none"
        hasXAxis={false}
        showLabels
        height={300}
        barProps={{
          barSize: 22,
          radius: [0, 5, 5, 0],
          className: 'list-bar',
          onClick: ({ payload }: { payload?: { ahead?: Ahead } }) => {
            if (payload?.ahead) void navigate(noShowsOf(payload.ahead, period));
          },
        }}
        yAxisProps={{
          width: 116,
          axisLine: false,
          interval: 0,
          tick: props => (
            <ListTick
              {...props}
              to={ahead =>
                missedOf(ahead) > 0 ? noShowsOf(ahead as Ahead, period) : null
              }
              label={ahead =>
                `List the no-shows booked ahead by: ${ahead.toLowerCase()}`
              }
            />
          ),
        }}
        chartProps={{ margin: { top: 0, right: 44, bottom: 0, left: 0 } }}
      />
    </Panel>
  );
}
