/**
 * What a degree costs: a whole month at this month's weather, at each target
 * near the one the house has averaged. It's the Energy page's alone, it looks
 * back, and it offers no change to the target. This file is all of it. To do
 * without, delete it and the lines that import it.
 */
import { BarChart } from '@allxsmith/bestax-charts';
import { barLabel } from '../composites/barLabel';
import { AXIS, RED } from '../composites/chart';
import { Sheet } from '../composites/Page';
import { asked, meanOf, type Month, type Rule } from '../data/energy';
import { dollars, monthName, useWords } from '../data/words';

/** Targets shown either side of the house's own. */
const SIDE = 5;

export function DegreeCost({ month, rule }: { month: Month; rule: Rule }) {
  const { degrees, turn, unit, price } = useWords();
  const { days, first } = month;
  const length = new Date(
    first.getFullYear(),
    first.getMonth() + 1,
    0
  ).getDate();
  const outside = meanOf(days, day => day.outside);
  const mine = meanOf(days, day => day.target);
  const rows = Array.from({ length: SIDE * 2 + 1 }, (_, at) => {
    const by = SIDE - at;
    const target = turn(mine, by);
    const dollarsOf = length * asked(rule, target, outside) * price;
    return {
      target: degrees(target),
      cost: dollarsOf,
      // The house's own stands out from the rest by its color.
      [by ? 'other' : 'mine']: dollarsOf,
    };
  });
  const perDegree =
    length * rule.perDegree * price * (unit === 'c' ? 9 / 5 : 1);
  return (
    <Sheet
      title="What a degree costs"
      lead={`A whole month at ${degrees(outside)} outside, which is what ${monthName(first)} ${month.isNow ? 'has averaged' : 'averaged'}. One degree is about ${dollars(perDegree, true)} a month.`}
    >
      <BarChart
        label="What a whole month would cost at each target"
        description={`From ${rows[rows.length - 1].target} to ${rows[0].target}. The house averaged ${degrees(mine)}, which comes to ${dollars(rows[SIDE].cost)}.`}
        orientation="vertical"
        data={rows}
        dataKey="target"
        series={[
          { name: 'mine', label: 'Your average', color: RED, stackId: 'cost' },
          {
            name: 'other',
            label: 'At another target',
            color: `color-mix(in oklab, ${RED} 38%, var(--bulma-scheme-main))`,
            stackId: 'cost',
          },
        ]}
        valueFormatter={value => dollars(value)}
        grid="none"
        height={385}
        hasXAxis={false}
        yAxisProps={{ ...AXIS, width: 44, interval: 0, tickMargin: 4 }}
        barProps={{
          barSize: 22,
          radius: [0, 3, 3, 0],
          label: barLabel(rows, row => dollars(row.cost), 'end'),
        }}
        chartProps={{ margin: { top: 0, right: 56, bottom: 0, left: 0 } }}
      />
      <p className="sheet-foot">
        <strong>
          You {month.isNow ? 'are' : 'were'} at {degrees(mine)} on average,
        </strong>{' '}
        <span className="soft">counting nights. The solid bar is you.</span>
      </p>
    </Sheet>
  );
}
