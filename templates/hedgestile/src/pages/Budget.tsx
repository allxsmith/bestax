import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { Rectangle, ReferenceLine, type BarShapeProps } from 'recharts';
import { Button, Icon, Select } from '@allxsmith/bestax-bulma';
import { BarChart } from '@allxsmith/bestax-charts';
import { say } from '../composites/Notice';
import { NumbersDialog } from '../composites/NumbersDialog';
import { PageHead } from '../composites/PageHead';
import { Sheet } from '../composites/Sheet';
import { useTitle } from '../composites/useTitle';
import { useWide } from '../composites/useWide';
import {
  buysOf,
  LIMIT_RANGE,
  limitTotal,
  LINES,
  money,
  monthOf,
  setLimits,
  shortMonth,
  SPENT_MONTHS,
  SPENT_YEAR,
  spentIn,
  usePlan,
  yearSummary,
} from '../plan';

/** Where a limit stands along its bar, and how much of it is left past it. */
const AT = 58;

function LimitBar({ spent, limit }: { spent: number; limit: number }) {
  const part = (amount: number) =>
    limit > 0 ? (amount / limit) * AT : amount > 0 ? 100 : 0;
  return (
    <span className="limit-bar" aria-hidden="true">
      <span
        className="is-within"
        style={{ width: `${part(Math.min(spent, limit))}%` }}
      />
      {spent > limit && (
        <span
          className="is-over"
          style={{
            left: `${AT}%`,
            width: `${Math.min(100 - AT, part(spent - limit))}%`,
          }}
        />
      )}
      <span className="is-limit" style={{ left: `${AT}%` }} />
    </span>
  );
}

const left = (over: number) =>
  over > 0
    ? `${money(over)} over`
    : over < 0
      ? `${money(-over)} left`
      : 'on it';

export function Budget() {
  useTitle('Budget');
  const isWide = useWide();
  const [params, setParams] = useSearchParams();
  const { plan, givens, limits } = usePlan();
  const [isEditing, setIsEditing] = useState(false);
  const asked = Number(params.get('month'));
  const month =
    Number.isInteger(asked) && asked >= 1 && asked <= 12 ? asked - 1 : 11;
  const shown = monthOf(month, limits);
  const limit = limitTotal(limits);
  const year = SPENT_MONTHS.map((name, index) => ({
    name,
    spent: spentIn(index),
  }));
  const top = Math.max(limit, ...year.map(({ spent }) => spent));
  const step = top > 20_000 ? 10_000 : 2_000;
  const ticks = Array.from(
    { length: Math.floor(top / step) + 2 },
    (_, index) => index * step
  );
  return (
    <div className="page">
      <PageHead
        title={shown.headline}
        text={shown.summary}
        action={
          <Select
            aria-label="Month"
            value={String(month + 1)}
            onChange={event =>
              setParams(
                { month: event.target.value },
                { replace: true, preventScrollReset: true }
              )
            }
          >
            {SPENT_MONTHS.map((name, index) => (
              <option key={name} value={index + 1}>
                {name}
              </option>
            ))}
          </Select>
        }
      />
      <div className="halves">
        <Sheet
          isFlush
          title="Each limit"
          action={
            <Button size="small" onClick={() => setIsEditing(true)}>
              <Icon name="pen" size="small" />
              <span>Change limits</span>
            </Button>
          }
        >
          <ul className="limits">
            {shown.rows.map(({ id, name, spent, limit: most, over }) => (
              <li key={id}>
                <span className="limit-name">{name}</span>
                <LimitBar spent={spent} limit={most} />
                <span className="limit-spent">
                  {money(spent)}{' '}
                  <span className={over > 0 ? 'is-bad' : 'is-quiet'}>
                    {left(over)}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </Sheet>
        <Sheet
          title="What $100 a month buys"
          text="Take it off any line here and point it at one thing."
        >
          <ul className="buys">
            {buysOf(plan, givens).map(({ icon, name, gain, text }) => (
              <li key={name}>
                <span className="glyph">
                  <Icon name={icon} />
                </span>
                <div>
                  <p className="is-quiet">{name}</p>
                  <p>
                    <strong>{gain}</strong>
                  </p>
                  <p className="is-quiet">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </Sheet>
      </div>
      <Sheet title={`${SPENT_YEAR}, month by month`} text={yearSummary(limits)}>
        <BarChart
          className="bars"
          label={`What each month of ${SPENT_YEAR} came to`}
          description={yearSummary(limits)}
          data={year}
          dataKey="name"
          series={[{ name: 'spent', label: 'Spent', color: 'var(--bar-1)' }]}
          height={270}
          hasLegend={false}
          valueFormatter={money}
          referenceLines={[
            {
              y: limit,
              color: 'var(--bulma-text-weak)',
              ifOverflow: 'extendDomain',
            },
          ]}
          gridProps={{ strokeDasharray: undefined }}
          barProps={{
            maxBarSize: 30,
            isAnimationActive: false,
            // A month that went over takes the color over has everywhere.
            shape: (bar: BarShapeProps) => (
              <Rectangle
                {...bar}
                radius={[4, 4, 0, 0]}
                fill={
                  Number(bar.value) > limit ? 'var(--bar-2)' : 'var(--bar-1)'
                }
              />
            ),
          }}
          xAxisProps={{
            interval: 0,
            tickMargin: 6,
            tickFormatter: (name: string) =>
              shortMonth(SPENT_MONTHS.indexOf(name)).slice(0, isWide ? 3 : 1),
          }}
          yAxisProps={{
            width: 62,
            domain: [0, ticks.at(-1)!],
            ticks,
          }}
          chartProps={{ margin: { top: 8, right: isWide ? 110 : 0 } }}
        >
          {/* The chart's own line writes its label over the bars, and there's
              room beside them. */}
          {isWide && (
            <ReferenceLine
              y={limit}
              stroke="none"
              label={{
                value: `Limit ${money(limit)}`,
                position: 'right',
                fill: 'var(--bulma-text-strong)',
                fontSize: 14.5,
              }}
            />
          )}
        </BarChart>
      </Sheet>
      <NumbersDialog
        title="Change limits"
        figures={LINES.map(({ id, name }) => ({
          name: id,
          label: name,
          value: limits[id]!,
          unit: 'money',
          ...LIMIT_RANGE,
        }))}
        note="What each line may come to in a month."
        isOpen={isEditing}
        onSave={next => {
          setLimits(next);
          setIsEditing(false);
          say('The limits are saved.');
        }}
        onClose={() => setIsEditing(false)}
      />
    </div>
  );
}
