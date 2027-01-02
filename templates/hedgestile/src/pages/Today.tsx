import { Title } from '@allxsmith/bestax-bulma';
import { AreaChart } from '@allxsmith/bestax-charts';
import { Meters } from '../composites/Meters';
import { MonthFlow } from '../composites/MonthFlow';
import { Sheet } from '../composites/Sheet';
import { useTitle } from '../composites/useTitle';
import { useWide } from '../composites/useWide';
import {
  DEBTS,
  inWords,
  money,
  OWNED,
  shortMoney,
  shortMonth,
  TODAY,
  TOTALS,
  WORTH,
  WORTH_FROM,
} from '../plan';

const HISTORY = WORTH.map((worth, month) => ({
  month: `${shortMonth(month)} ${WORTH_FROM + Math.floor(month / 12)}`,
  worth,
}));
const moved = (amount: number) =>
  `${amount < 0 ? 'Down' : 'Up'} ${money(Math.abs(amount))}`;

export function Today() {
  useTitle('Today');
  const isWide = useWide();
  const years = (WORTH.length - 1) / 12;
  const all = TOTALS.worth - WORTH[0]!;
  const last = TOTALS.worth - WORTH.at(-13)!;
  const top = Math.ceil(Math.max(...WORTH) / 5e4) * 5e4;
  return (
    <div className="page">
      <div className="halves">
        <Sheet className="worth">
          <h1>
            <span>Net worth, {TODAY}</span>{' '}
            <strong>{money(TOTALS.worth)}</strong>
          </h1>
          <p className="is-quiet">
            {moved(all)} in {inWords(years)} years, {money(last)} of it in the
            last one.
          </p>
          <AreaChart
            label="Net worth, month by month"
            data={HISTORY}
            dataKey="month"
            series={[
              { name: 'worth', label: 'Net worth', color: 'var(--bar-1)' },
            ]}
            height={isWide ? 490 : 250}
            hasDots={false}
            hasGradient={false}
            fillOpacity={0.12}
            curveType="linear"
            valueFormatter={money}
            areaProps={{ isAnimationActive: false }}
            gridProps={{ strokeDasharray: undefined }}
            xAxisProps={{
              interval: 0,
              tickMargin: 8,
              ticks: HISTORY.filter(
                (_, month) => month % (isWide ? 6 : 12) === 0
              ).map(({ month }) => month),
              padding: { right: 28 },
            }}
            yAxisProps={{
              domain: [0, top],
              ticks: Array.from({ length: top / 5e4 + 1 }, (_, i) => i * 5e4),
              tickFormatter: shortMoney,
              width: 56,
            }}
          />
        </Sheet>
        <Sheet>
          <div className="owns">
            <Title as="h2">What you own</Title>
            <strong>{money(TOTALS.owned)}</strong>
          </div>
          <Meters rows={OWNED} most={OWNED[0].amount} color="var(--bar-1)" />
          <div className="owns">
            <Title as="h2">What you owe</Title>
            <strong>{money(TOTALS.owed)}</strong>
          </div>
          <Meters
            rows={[...DEBTS]
              .sort((a, b) => b.owed - a.owed)
              .map(({ name, owed }) => ({ name, amount: owed }))}
            most={OWNED[0].amount}
            color="var(--bar-2)"
          />
          <p className="is-quiet">
            All {inWords(OWNED.length + DEBTS.length)} bars share one scale.
          </p>
        </Sheet>
      </div>
      <MonthFlow />
    </div>
  );
}
