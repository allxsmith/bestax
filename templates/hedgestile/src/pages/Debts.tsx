import { useRef, useState } from 'react';
import { Link } from 'react-router';
import { Button, Icon, Table } from '@allxsmith/bestax-bulma';
import { ComposedChart } from '@allxsmith/bestax-charts';
import { Dial } from '../composites/Dial';
import { say } from '../composites/Notice';
import { PageHead } from '../composites/PageHead';
import { Sheet, Sums } from '../composites/Sheet';
import { useKeptFocus } from '../composites/useKeptFocus';
import { useTitle } from '../composites/useTitle';
import { useWide } from '../composites/useWide';
import {
  DEBTS,
  FIRST_GIVENS,
  give,
  money,
  over,
  payOff,
  percent,
  RANGES,
  several,
  shortMoney,
  START_YEAR,
  TOTALS,
  usePlan,
  when,
} from '../plan';

const COLORS = {
  student: 'var(--bar-1)',
  car: 'var(--bar-4)',
  card: 'var(--bar-2)',
};
/** The lines across the chart, three or four of them over what's owed. */
const STEP = [1e3, 2e3, 5e3, 1e4, 2e4, 5e4, 1e5, 2e5].find(
  step => TOTALS.owed / step <= 4
)!;
const LINES_ACROSS = Array.from(
  { length: Math.ceil(TOTALS.owed / STEP) + 1 },
  (_, index) => index * STEP
);
/** What the slider opens at, before anything is put in. */
const FIRST_EXTRA = 150;
const monthly = (amount: number) => `${money(amount)} a month`;
/** The longest-lived at the foot of the pile. */
const PILED = [...DEBTS].reverse();

export function Debts() {
  useTitle('Debts');
  const isWide = useWide();
  const { plan, givens } = usePlan();
  const isInUse = givens.dearestFirst;
  const [extra, setExtra] = useState(isInUse ? givens.extra : FIRST_EXTRA);
  const asWas = payOff(FIRST_GIVENS);
  const now = payOff(givens);
  const tried = payOff({ dearestFirst: true, extra });
  /** The dashed line: the other way, or how it was once that's in use. */
  const beside = isInUse ? asWas : tried;
  const besideName = isInUse ? 'How it was' : 'The other way';
  const months = Math.max(now.clear, beside.clear);
  const years = Math.ceil(months / 12);
  const rows = Array.from({ length: years * 12 + 1 }, (_, month) => ({
    // The start of a month, so the first is today and none is its end.
    month: when(month + 1),
    ...Object.fromEntries(
      DEBTS.map(({ id }, at) => [id, now.rows[month]?.[at] ?? 0])
    ),
    beside:
      month > beside.clear
        ? undefined
        : beside.rows[month]!.reduce((sum, each) => sum + each, 0),
  }));
  const more = Math.max(0, over(plan, { extra }));
  const isMoved = extra !== givens.extra;
  // Either button can go once it's pressed, and the focus with it: the one
  // that's left takes it.
  const waysRef = useRef<HTMLDivElement>(null);
  useKeptFocus(`${isInUse} ${isInUse && isMoved}`, () =>
    waysRef.current?.querySelector('button')
  );
  const use = () => {
    give({ dearestFirst: true, extra });
    say(
      extra
        ? `The dearest goes first now, with ${monthly(extra)} on top.`
        : 'The dearest goes first now.'
    );
  };
  return (
    <div className="page">
      <PageHead
        title={`Clear by ${when(now.clear)}.`}
        text={`${money(TOTALS.owed)} left, ${money(TOTALS.debts + givens.extra)} a month going on it, and ${money(now.interest)} of interest still to come.`}
      />
      <div className="halves">
        <Sheet
          title="How it goes down"
          action={
            <ul className="key">
              {PILED.map(({ id, name }) => (
                <li key={id}>
                  <span
                    className="key-box"
                    style={{ background: COLORS[id] }}
                  />
                  {name}
                </li>
              ))}
              <li>
                <span className="key-dashes" />
                {besideName}
              </li>
            </ul>
          }
        >
          <ComposedChart
            label="What’s owed, month by month"
            description={`The debts are clear by ${when(now.clear)}. ${besideName}: clear by ${when(beside.clear)}.`}
            data={rows}
            dataKey="month"
            height={isWide ? 370 : 300}
            hasLegend={false}
            hasDots={false}
            fillOpacity={0.85}
            valueFormatter={money}
            series={[
              ...PILED.map(({ id, name }) => ({
                name: id,
                label: name,
                color: COLORS[id],
                type: 'area' as const,
                stackId: 'owed',
                curveType: 'linear' as const,
              })),
              {
                name: 'beside',
                label: besideName,
                color: 'var(--bulma-text-strong)',
                strokeDasharray: '6 4',
                curveType: 'linear',
              },
            ]}
            areaProps={{
              stroke: 'var(--bulma-scheme-main)',
              strokeWidth: 2,
              isAnimationActive: false,
            }}
            lineProps={{ isAnimationActive: false }}
            gridProps={{ strokeDasharray: undefined }}
            xAxisProps={{
              interval: 0,
              tickMargin: 8,
              ticks: Array.from({ length: years + 1 }, (_, year) => year)
                .filter(year => isWide || years < 5 || year % 2 === 0)
                .map(year => `Jan ${START_YEAR + year}`),
              tickFormatter: (month: string) => month.slice(4),
              padding: { right: 18 },
            }}
            yAxisProps={{
              domain: [0, LINES_ACROSS.at(-1)!],
              ticks: LINES_ACROSS,
              tickFormatter: shortMoney,
              width: 50,
            }}
          />
        </Sheet>
        <Sheet
          title={isInUse ? 'The way you’re using' : 'The other way'}
          text="Pay the dearest first, and when one’s gone, move its payment to the next."
        >
          <Dial
            name="And put in extra"
            value={extra}
            range={RANGES.extra}
            say={monthly}
            isChanged={isMoved}
            onChange={setExtra}
          />
          <Sums
            isBig
            rows={[
              { name: 'Clear by', value: when(tried.clear) },
              {
                name: 'Sooner by',
                value: several(asWas.clear - tried.clear, 'month'),
              },
              {
                name: 'Interest you don’t pay',
                value: money(asWas.interest - tried.interest),
              },
            ]}
          />
          {more > 0 && (
            <p className="more is-quiet">
              That’s {money(more)} a month more than you have left over today.{' '}
              <Link to="/budget">Find it in the budget</Link>
            </p>
          )}
          <div className="ways" ref={waysRef}>
            {(!isInUse || isMoved) && (
              <Button color="primary" isFullwidth onClick={use}>
                Use this way
              </Button>
            )}
            {isInUse && (
              <Button
                isFullwidth
                onClick={() => {
                  give({
                    dearestFirst: FIRST_GIVENS.dearestFirst,
                    extra: FIRST_GIVENS.extra,
                  });
                  say('Each debt keeps its own payment again.');
                }}
              >
                <Icon name="rotate-left" />
                <span>Go back to how it was</span>
              </Button>
            )}
          </div>
        </Sheet>
      </div>
      <Sheet isFlush>
        <Table isFullwidth className="figures-table debts-table">
          <thead>
            <tr>
              <th scope="col">Debt</th>
              <th scope="col">Left</th>
              <th scope="col" className="is-extra">
                Rate
              </th>
              <th scope="col" className="is-extra">
                A month
              </th>
              <th scope="col">Gone by</th>
              <th scope="col">{besideName}</th>
            </tr>
          </thead>
          <tbody>
            {DEBTS.map(({ id, name, owed, rate, pays }, at) => (
              <tr key={id}>
                <th scope="row">{name}</th>
                <td>{money(owed)}</td>
                <td className="is-extra">{percent(rate * 100)}</td>
                <td className="is-extra">{money(pays)}</td>
                <td>{when(now.gone[at]!)}</td>
                <td>
                  <strong>{when(beside.gone[at]!)}</strong>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Sheet>
    </div>
  );
}
