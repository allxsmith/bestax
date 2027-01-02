import { BarChart } from '@allxsmith/bestax-charts';
import { defineWidget } from '../blocks/widget-board';
import { barLabel } from '../composites/barLabel';
import { AXIS, RED } from '../composites/chart';
import { useHouse } from '../data/house';
import { shortWeekday } from '../data/words';
import { addDays, isSameDay, midnightOf } from '../stat/time';
import { useDay } from './useDay';

export const heatHours = defineWidget({
  id: 'heat-hours',
  name: 'Hours the heat ran',
  about: 'Each of the last seven days.',
  icon: 'fire',
  sizes: ['wide', 'large'],
  component: function HeatHours({ size }) {
    const { house, now } = useHouse();
    const readings = useDay(house.rooms[0].id, 6);
    const rows = Array.from({ length: 7 }, (_, at) => {
      const date = addDays(midnightOf(now), at - 6);
      const hours =
        readings.filter(one => one.doing && isSameDay(one.at, date)).length / 6;
      const isToday = at === 6;
      return {
        day: isToday ? 'Today' : shortWeekday(date),
        hours,
        [isToday ? 'today' : 'past']: hours,
      };
    });
    return (
      <BarChart
        className="has-names"
        label="Hours the heat ran on each of the last seven days"
        data={rows}
        dataKey="day"
        series={[
          {
            name: 'past',
            label: 'Hours',
            color: `color-mix(in oklab, ${RED} 60%, var(--bulma-scheme-main))`,
            stackId: 'day',
          },
          { name: 'today', label: 'Hours so far', color: RED, stackId: 'day' },
        ]}
        valueFormatter={value => value.toFixed(1)}
        grid="none"
        height={size === 'large' ? 300 : 118}
        hasYAxis={false}
        xAxisProps={{ ...AXIS, interval: 0, tickMargin: 4, height: 22 }}
        barProps={{
          radius: [3, 3, 0, 0],
          maxBarSize: 28,
          label: barLabel(rows, row => row.hours.toFixed(1)),
        }}
        chartProps={{ margin: { top: 22, right: 0, bottom: 0, left: 0 } }}
      />
    );
  },
});
