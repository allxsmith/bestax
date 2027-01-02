import { Heatmap } from '@allxsmith/bestax-charts';
import { defineWidget } from '../blocks/widget-board';
import { AXIS, RED } from '../composites/chart';
import { lastDays } from '../data/energy';
import { useHouse } from '../data/house';
import { shortWeekday, useWords } from '../data/words';
import { isSameDay } from '../stat/time';

export const everyHour = defineWidget({
  id: 'every-hour',
  name: 'Every hour',
  about: 'This week. A stronger red took more.',
  icon: 'table-cells',
  sizes: ['wide', 'large'],
  component: function EveryHour({ size }) {
    const { days, now } = useHouse();
    const { hour } = useWords();
    const week = lastDays(days, now, 7);
    const names = Array.from({ length: 24 }, (_, at) => hour(at * 60));
    return (
      <Heatmap
        label="kWh in each hour of the last seven days"
        data={week.flatMap(({ date, heat, cool }) =>
          names
            .filter((_, at) => !isSameDay(date, now) || at <= now.getHours())
            .map((name, at) => ({
              day: shortWeekday(date),
              hour: name,
              kwh: heat[at] + cool[at],
            }))
        )}
        dataKey={{ x: 'hour', y: 'day', value: 'kwh' }}
        xCategories={names}
        yCategories={week.map(({ date }) => shortWeekday(date))}
        valueLabel="Used"
        labels={{ empty: 'Still to come' }}
        highColor={RED}
        lowColor={`color-mix(in oklab, ${RED} 8%, var(--bulma-scheme-main))`}
        valueFormatter={value => value.toFixed(1)}
        unit=" kWh"
        hasLegend={false}
        height={size === 'large' ? 300 : 126}
        xAxisProps={{
          ...AXIS,
          ticks: names.filter((_, at) => at % 6 === 0),
          interval: 0,
          tickMargin: 4,
          height: 20,
        }}
        yAxisProps={{ ...AXIS, interval: 0, width: 36, tickMargin: 4 }}
        chartProps={{ margin: { top: 0, right: 0, bottom: 0, left: 0 } }}
      />
    );
  },
});
