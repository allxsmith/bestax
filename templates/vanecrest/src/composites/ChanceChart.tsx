// A market's chance over time. It isn't the price-history block's chart,
// whose axis fits the prices and whose change is a share of the first one: a
// chance is read against 0 to 100, moves in steps, changes in points, and has
// a line for each answer when there are several.
import { useMemo } from 'react';
import { SegmentedControl } from '@allxsmith/bestax-bulma';
import { LineChart } from '@allxsmith/bestax-charts';
import { useLive } from '../blocks/live-data';
import { history, rangesOf, type RangeId } from '../data/engine.ts';
import { isGroup, type Market } from '../data/markets.ts';
import { OUTCOME_COLORS } from './marks.tsx';

/** The axis's top: 100 for a yes or no, or the next 20 over the highest line. */
const topOf = (market: Market, rows: Record<string, unknown>[]) =>
  isGroup(market)
    ? Math.ceil(
        (Math.max(
          ...rows.flatMap(row =>
            market.outcomes.map(({ id }) => Number(row[id]))
          )
        ) +
          1) /
          20
      ) * 20
    : 100;

export function ChanceChart({
  market,
  range,
  height = 280,
}: {
  market: Market;
  range: RangeId;
  height?: number;
}) {
  const { tick } = useLive();
  const rows = useMemo(
    () => history(market, range, tick),
    [market, range, tick]
  );
  const top = topOf(market, rows);
  const over = market.result;
  return (
    <LineChart
      label={
        isGroup(market)
          ? `${market.title} The chance of each answer over time`
          : `${market.title} The chance of Yes over time`
      }
      data={rows}
      dataKey="time"
      series={market.outcomes.map(({ id, name }, at) => ({
        name: id,
        label: name,
        color: over
          ? over.yes === id
            ? 'success'
            : 'danger'
          : OUTCOME_COLORS[at],
      }))}
      curveType="stepAfter"
      hasDots={false}
      height={height}
      grid="horizontal"
      valueFormatter={value => `${value}%`}
      // The day, without its hour: the tooltip has the rest.
      xAxisProps={{
        tickFormatter: time =>
          range === '1D'
            ? String(time).replace(/^.*?, /, '')
            : String(time).replace(/,.*/, ''),
        minTickGap: 48,
      }}
      yAxisProps={{
        orientation: 'right',
        domain: [0, top],
        ticks: [0, 1, 2, 3, 4].map(k => (top * k) / 4),
        width: 48,
      }}
      referenceLines={
        over && [
          {
            x: rows[rows.length - 1].time,
            label: `Resolved ${over.yes ? 'Yes' : 'No'}`,
            labelPosition: over.yes ? 'insideBottomRight' : 'insideTopRight',
            color: over.yes ? 'success' : 'danger',
          },
        ]
      }
    />
  );
}

/** The ranges a market is old enough for. */
export function RangePicker({
  market,
  value,
  onChange,
}: {
  market: Market;
  value: RangeId;
  onChange: (range: RangeId) => void;
}) {
  return (
    <SegmentedControl
      aria-label="Range"
      size="small"
      value={value}
      onChange={id => onChange(id as RangeId)}
    >
      {rangesOf(market).map(id => (
        <SegmentedControl.Segment key={id} value={id}>
          {id}
        </SegmentedControl.Segment>
      ))}
    </SegmentedControl>
  );
}

/** The range a market opens on: a month, or all of it if it's younger. */
export const firstRange = (market: Market): RangeId =>
  rangesOf(market).includes('1M') ? '1M' : 'All';
