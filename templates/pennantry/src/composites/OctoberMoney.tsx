import { ReferenceLine } from 'recharts';
import { LineChart } from '@allxsmith/bestax-charts';
import { Title } from '@allxsmith/bestax-bulma';
import { LEDGER } from '../data/ledger';
import { totalOf } from '../data/figures';
import { BUDGET, DAYS_LEFT, OCTOBER } from '../data/season';
import { money, shortMoney } from '../data/write';
import { useIsPhone } from './hooks';
import { Keys } from './money';

const INK = 'var(--bulma-text-strong)';
/** The days of October that are over. */
const OVER = 18;

const nameOf = (day: number) =>
  day ? `End of October ${day}` : 'Start of October';

/** October's spend against its budget: what's gone, and what's placed to go. */
export function OctoberMoney({ placed }: { placed: number }) {
  const isPhone = useIsPhone();
  const spent = Array.from(
    { length: OVER + 1 },
    (_, day) =>
      totalOf(
        LEDGER.filter(
          entry => entry.day >= OCTOBER && entry.day < OCTOBER + day
        )
      ).spend
  );
  const sofar = spent[OVER]!;
  const rows = Array.from({ length: OVER + DAYS_LEFT + 1 }, (_, day) => ({
    when: nameOf(day),
    spent: spent[day] ?? null,
    planned: day < OVER ? null : sofar + (placed * (day - OVER)) / DAYS_LEFT,
  }));
  return (
    <>
      <div className="part-head">
        <Title as="h2" textSize="5" mb="0">
          October’s money
        </Title>
        <Keys
          items={[
            { name: 'Spent', color: INK, shape: 'line' },
            { name: 'Still to spend', color: INK, shape: 'dash' },
          ]}
        />
      </div>
      <LineChart
        label="October’s money"
        description={`${money(sofar)} of ${money(BUDGET)} spent by October ${OVER}, and ${money(placed)} placed for the rest of the month.`}
        data={rows}
        dataKey="when"
        series={[
          { name: 'spent', label: 'Spent', color: INK },
          {
            name: 'planned',
            label: 'Spent by then, as planned',
            color: INK,
            strokeDasharray: '5 4',
          },
        ]}
        curveType="linear"
        connectNulls={false}
        hasDots={false}
        valueFormatter={money}
        height={isPhone ? 220 : 270}
        xAxisProps={{
          ticks: [1, 8, 15, 22, 31].map(nameOf),
          interval: 0,
          tickFormatter: (when: string) => when.replace(/.* October/, 'Oct'),
          tickMargin: 8,
        }}
        yAxisProps={{
          domain: [0, 36_000],
          ticks: [0, 12_000, 24_000, 36_000],
          tickFormatter: shortMoney,
          width: 48,
        }}
        chartProps={{ margin: { top: 8, right: 20, bottom: 0, left: 0 } }}
        referenceLines={[
          {
            y: BUDGET,
            label: `Budget, ${money(BUDGET)}`,
            labelPosition: 'insideTopLeft',
            color: 'var(--bulma-text-weak)',
          },
        ]}
      >
        <ReferenceLine
          x={nameOf(OVER)}
          stroke={INK}
          label={{
            value: 'Today',
            position: 'insideBottomRight',
            fill: INK,
            fontSize: 13,
          }}
        />
      </LineChart>
    </>
  );
}
