import { useMemo } from 'react';
import { Span } from '@allxsmith/bestax-bulma';
import {
  BarGauge,
  GaugeBody,
  StatBody,
  TimeSeries,
  firingIn,
  seriesData,
  type TimeSeriesLine,
} from '../blocks/dashboard-panels';
import { DashLine, DashPanel, DashRow } from '../blocks/dashboard-shell';
import {
  averageOrder,
  change,
  channelRows,
  conversionOf,
  emailMark,
  failing,
  formatMoney,
  orderRows,
  salesOf,
  shoppersNow,
  signed,
  type Sales,
} from '../data/kpis.ts';
import { rowProps, type RowId } from '../rows.ts';
import { useKpis } from '../useKpis.tsx';

const LINES: TimeSeriesLine[] = [
  { name: 'now', label: 'This range', color: 'primary', type: 'area' },
  {
    name: 'before',
    label: 'A day before',
    color: 'info',
    strokeDasharray: '5 5',
  },
];

const BEFORE = 'on the day before';
const one = (value: number) => Math.round(value * 10) / 10;

export function Today({ id }: { id: RowId }) {
  const { shown, rules, moments, at, today, yesterday, byChannel, day } =
    useKpis();
  const { currency } = shown;
  const rows = useMemo(() => orderRows(shown, moments), [shown, moments]);
  const paces = useMemo(() => {
    // Every third moment is enough for a tile's trend.
    const { times } = moments;
    return times
      .filter((_, k) => (times.length - 1 - k) % 3 === 0)
      .map(salesOf(shown));
  }, [shown, moments]);
  const trend = (figure: (sales: Sales) => number) => paces.map(figure);
  const channels = channelRows(byChannel);
  const { shoppers, withCart } = shoppersNow(paces[paces.length - 1]);
  const state = rules.find(rule => rule.id === 'checkout-failing')?.state;
  const paid = 100 - failing(at);
  const average = averageOrder(today) - averageOrder(yesterday);
  // Before a day's first order there's nothing to compare, nor an average.
  const comparable = today.orders > 0 && yesterday.orders > 0;
  const before = (figure: (sales: Sales) => number) =>
    yesterday.orders === 0
      ? { note: 'none the day before' }
      : {
          delta: signed(change(figure(today), figure(yesterday)), '%'),
          note: BEFORE,
        };
  return (
    <DashRow
      {...rowProps(id)}
      title={day}
      firing={firingIn(rules, id)}
      summary={
        <>
          <Span>{Math.round(today.orders).toLocaleString('en-US')} orders</Span>
          <Span>{formatMoney(today.revenue, currency)}</Span>
        </>
      }
    >
      <DashLine id="today-figures" tiles>
        <DashPanel id="orders" title="Orders" compact>
          <StatBody
            value={Math.round(today.orders).toLocaleString('en-US')}
            {...before(sales => sales.orders)}
            trend={trend(sales => sales.orders)}
            trendLabel="Orders over the range"
          />
        </DashPanel>
        <DashPanel id="revenue" title="Revenue" compact>
          <StatBody
            value={formatMoney(today.revenue, currency)}
            {...before(sales => sales.revenue)}
            trend={trend(sales => sales.revenue)}
            trendLabel="Revenue over the range"
          />
        </DashPanel>
        <DashPanel id="conversion" title="Conversion" compact>
          <StatBody
            value={one(conversionOf(today)).toFixed(1)}
            unit="%"
            delta={
              comparable
                ? signed(
                    one(conversionOf(today) - conversionOf(yesterday)),
                    '\u00a0pts'
                  )
                : undefined
            }
            note={comparable ? 'of visits' : 'nothing to compare yet'}
            trend={trend(conversionOf)}
            trendLabel="Conversion over the range"
          />
        </DashPanel>
        <DashPanel id="average" title="Average order" compact>
          <StatBody
            value={
              today.orders === 0
                ? '–'
                : formatMoney(averageOrder(today), currency, { exact: true })
            }
            delta={
              comparable
                ? `${average < 0 ? '−' : '+'}${formatMoney(Math.abs(average), currency, { exact: true })}`
                : undefined
            }
            note={comparable ? BEFORE : 'nothing to compare yet'}
            trend={trend(averageOrder)}
            trendLabel="Average order over the range"
          />
        </DashPanel>
        <DashPanel
          id="payments"
          title="Cards"
          compact
          status={state === 'firing' || state === 'pending' ? state : undefined}
        >
          <GaugeBody
            value={paid}
            display={`${one(paid)}%`}
            label="Card payments that go through"
            thresholds={{ warning: 99, danger: 97, below: true }}
            note="paid, across the shop"
          />
        </DashPanel>
        <DashPanel id="shoppers" title="Shoppers" compact>
          <StatBody
            value={shoppers.toLocaleString('en-US')}
            note={`${withCart.toLocaleString('en-US')} with something in their cart`}
            trend={trend(sales => sales.visits)}
            trendLabel="Visits over the range"
          />
        </DashPanel>
      </DashLine>
      <DashLine id="today-line" sizes={[66, 34]}>
        <DashPanel
          id="orders-hour"
          title="Orders an hour, and a day before"
          hasLegend
          data={seriesData(rows, LINES)}
        >
          <TimeSeries
            label="Orders an hour, and a day before"
            data={rows}
            series={LINES}
            marks={emailMark(moments)}
          />
        </DashPanel>
        <DashPanel
          id="channels"
          title="Revenue by channel"
          info="The day so far."
          data={{
            columns: [
              { key: 'channel', label: 'Channel' },
              { key: 'revenue', label: `Revenue (${currency.id})` },
              { key: 'share', label: 'Of revenue (%)' },
            ],
            rows: channels.map(row => ({
              ...row,
              revenue: Math.round(row.revenue),
            })),
          }}
        >
          <BarGauge
            color="primary"
            rows={channels.map(({ channel, revenue, share }) => ({
              label: channel,
              value: revenue,
              max: Math.max(1, channels[0].revenue),
              display: formatMoney(revenue, currency),
              note: `${share}% of revenue`,
            }))}
          />
        </DashPanel>
      </DashLine>
    </DashRow>
  );
}
