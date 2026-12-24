import { useState } from 'react';
import { Icon, SegmentedControl } from '@allxsmith/bestax-bulma';
import { BarChart } from '@allxsmith/bestax-charts';
import { ChartNote, ChartPanel } from '../blocks/chart-panel';
import { BUSY } from '../content';

/** The easiest times to get a rack. */
const QUIET = {
  weekday: 'It’s quietest around 10 AM, at 2 PM and after 9 PM.',
  weekend: 'It’s quietest at 7 AM and from 5 PM.',
};

/** How full the open gym floor usually is, hour by hour, on a weekday or at the weekend. */
export function BusyChart() {
  const [when, setWhen] = useState<keyof typeof BUSY>('weekday');
  return (
    <ChartPanel
      icon="chart-simple"
      title="When it’s quiet"
      note="How full the open gym usually is"
      level="h2"
      actions={
        <SegmentedControl
          aria-label="Days"
          color="primary"
          size="small"
          value={when}
          onChange={value =>
            setWhen(value === 'weekend' ? 'weekend' : 'weekday')
          }
        >
          <SegmentedControl.Segment value="weekday">
            Weekdays
          </SegmentedControl.Segment>
          <SegmentedControl.Segment value="weekend">
            Weekends
          </SegmentedControl.Segment>
        </SegmentedControl>
      }
    >
      <BarChart
        label={`How full the open gym usually is by the hour, ${when === 'weekday' ? 'on weekdays' : 'at the weekend'}`}
        data={BUSY[when]}
        dataKey="hour"
        series={[{ name: 'full', label: 'Full', color: 'primary' }]}
        valueFormatter={value => `${value}%`}
        yAxisProps={{ domain: [0, 100] }}
        height={240}
      />
      <ChartNote>
        <Icon name="circle-info" size="small" /> The average of the last four
        weeks. {QUIET[when]}
      </ChartNote>
    </ChartPanel>
  );
}
