import { LineChart } from '@allxsmith/bestax-charts';
import { defineWidget } from '../blocks/widget-board';
import { MUTE, RED } from '../composites/chart';
import { monthOf, sumOf, usedOn, type Month } from '../data/energy';
import { useHouse } from '../data/house';
import { dollars, monthName, useWords } from '../data/words';

export const thisMonth = defineWidget({
  id: 'this-month',
  name: 'This month',
  about: 'What it has cost, beside last month.',
  icon: 'chart-line',
  sizes: ['wide', 'small'],
  component: function ThisMonth({ size }) {
    const { days, now } = useHouse();
    const { price } = useWords();
    const month = monthOf(
      days,
      new Date(now.getFullYear(), now.getMonth(), 1),
      now
    );
    const cost = sumOf(month.days, usedOn) * price;
    const more = cost - sumOf(month.before, usedOn) * price;
    const running = (list: Month['days'], at: number) =>
      at < list.length
        ? sumOf(list.slice(0, at + 1), usedOn) * price
        : undefined;
    const last = month.whole[0] ? monthName(month.whole[0].date) : 'last month';
    return (
      <div className="month-tile">
        <div>
          <p className="big-figure figure">{dollars(cost)}</p>
          <p className="quiet">
            {Math.round(more) === 0
              ? `The same as ${last}`
              : `${dollars(Math.abs(more))} ${more > 0 ? 'over' : 'under'} ${last}`}
          </p>
        </div>
        {size === 'wide' && (
          <LineChart
            label={`What this month and ${last} had come to by each day`}
            data={Array.from({ length: 31 }, (_, at) => ({
              day: at + 1,
              now: running(month.days, at),
              before: running(month.whole, at),
            }))}
            dataKey="day"
            series={[
              {
                name: 'before',
                label: last,
                color: MUTE,
                strokeDasharray: '4 4',
              },
              { name: 'now', label: 'This month', color: RED },
            ]}
            hasDots={false}
            curveType="linear"
            valueFormatter={value => dollars(value)}
            grid="none"
            hasXAxis={false}
            hasYAxis={false}
            height={100}
            chartProps={{ margin: { top: 6, right: 6, bottom: 4, left: 4 } }}
          />
        )}
      </div>
    );
  },
});
