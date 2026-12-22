import React, { forwardRef } from 'react';
import {
  Bar,
  BarChart as RechartsBarChart,
  Rectangle,
  XAxis,
  YAxis,
  useYAxisScale,
  type BarProps,
  type BarShapeProps,
  type CartesianGridProps,
  type TooltipContentProps,
  type TooltipProps,
  type XAxisProps,
  type YAxisProps,
} from 'recharts';
import { useSteadyAnimation } from '../internal/animation';
import { ChartFrame, chartSize } from '../internal/ChartFrame';
import { cartesianParts } from '../internal/cartesian';
import { ChartTooltip } from '../internal/ChartTooltip';
import { resolveColor, type ChartColor } from '../internal/colors';
import { useChartFormat, type ChartFormat } from '../internal/format';
import { isValue, readKey } from '../internal/keys';
import { niceTicks } from '../internal/ticks';
import type { ChartTableData } from '../internal/ChartTable';
import type {
  ChartBaseProps,
  ChartReferenceLine,
  ChartRow,
  ChartValueFormatter,
} from '../types';

/** The keys of each row that hold its period, its prices and its volume. */
export interface CandlestickChartDataKey {
  /** The key that holds the row's period, such as a date, along the x axis. */
  x: string;
  /** The key that holds the price the period opened at. */
  open: string;
  /** The key that holds the period's highest price. */
  high: string;
  /** The key that holds the period's lowest price. */
  low: string;
  /** The key that holds the price the period closed at. */
  close: string;
  /**
   * The key that holds the period's volume, such as the shares traded. With
   * one, the chart draws each period's volume as a bar in a pane under the
   * prices, and the data table and the tooltip list it.
   */
  volume?: string | undefined;
}

/** The volume pane's height, as a percentage of the plot's, such as `'25%'`. */
export type CandlestickChartVolumeHeight = `${number}%`;

/** The text the chart writes in the data table and the tooltip itself. */
export interface CandlestickChartLabels {
  /**
   * The heading of the opening prices.
   * @defaultValue 'Open'
   */
  open?: string | undefined;
  /**
   * The heading of the highest prices.
   * @defaultValue 'High'
   */
  high?: string | undefined;
  /**
   * The heading of the lowest prices.
   * @defaultValue 'Low'
   */
  low?: string | undefined;
  /**
   * The heading of the closing prices.
   * @defaultValue 'Close'
   */
  close?: string | undefined;
  /**
   * The heading of the volumes, written when `dataKey.volume` is set.
   * @defaultValue 'Volume'
   */
  volume?: string | undefined;
}

/**
 * Props for the CandlestickChart component. The helper props, the other
 * attributes and the `ref` land on its root `<figure>`.
 *
 * @extraProp {React.Ref<HTMLElement>} [ref] - Ref forwarded to the root `<figure>`.
 */
export interface CandlestickChartProps extends ChartBaseProps {
  /** The rows to draw: one per period, such as a day, in order. */
  data: readonly ChartRow[];
  /**
   * The keys of each row that hold its period (`x`), its prices (`open`,
   * `high`, `low` and `close`) and, when set, its volume. A key with dots or
   * brackets, such as `prices.open`, reads a nested value, as Recharts does,
   * unless a row has that key itself. A price or volume may be a number or a
   * string of one, such as `'101.25'`.
   */
  dataKey: CandlestickChartDataKey;
  /**
   * How each period is drawn. A `candle` is a box from the open to the
   * close, with a line from the low to the high through it: hollow when the
   * period closes at or above its open, and filled when it closes below. An
   * `ohlc` bar is a line from the low to the high, with a tick to its left at
   * the open and one to its right at the close. Either way, the shape shows
   * which way the period went, as well as its color.
   * @defaultValue 'candle'
   */
  type?: 'candle' | 'ohlc' | undefined;
  /**
   * The color of a period that closes at or above its open, and of its
   * volume bar.
   * @defaultValue 'success'
   */
  upColor?: ChartColor | undefined;
  /**
   * The color of a period that closes below its open, and of its volume bar.
   * @defaultValue 'danger'
   */
  downColor?: ChartColor | undefined;
  /**
   * How much of the plot's height the volume pane takes, as a percentage,
   * from `5%` to `80%`. The prices are drawn above it. Ignored without
   * `dataKey.volume`.
   * @defaultValue '25%'
   */
  volumeHeight?: CandlestickChartVolumeHeight | undefined;
  /**
   * Which grid lines to draw.
   * @defaultValue 'horizontal'
   */
  grid?: 'horizontal' | 'vertical' | 'both' | 'none' | undefined;
  /** Props passed to Recharts' `CartesianGrid`, after the chart's own. */
  gridProps?: Partial<CartesianGridProps> | undefined;
  /**
   * Draws the x axis, which writes the periods.
   * @defaultValue true
   */
  hasXAxis?: boolean;
  /**
   * Draws the y axis, which writes the prices.
   * @defaultValue true
   */
  hasYAxis?: boolean;
  /**
   * A title for the x axis. It also heads the periods in the data table,
   * which uses `dataKey.x` without one.
   */
  xAxisLabel?: string | undefined;
  /** A title for the y axis, such as "Price". */
  yAxisLabel?: string | undefined;
  /** Props passed to Recharts' `XAxis`, after the chart's own. */
  xAxisProps?: Partial<XAxisProps> | undefined;
  /**
   * Props passed to Recharts' `YAxis` for the prices, after the chart's own.
   * With a volume pane, the chart sets the axis' `domain` and `ticks` from
   * the prices in every row of `data`, and the price of each reference line
   * whose `ifOverflow` is `extendDomain`, to keep them clear of the pane: about
   * `tickCount` ticks, five unless set. So a `Brush` that shows some of the
   * rows keeps that scale, and a series drawn as `children` that reaches past
   * the prices needs a `domain` and `ticks` of its own here. A `domain`,
   * `ticks` or `scale` other than `linear` here lays the axis out in place of
   * the chart, and the prices can then reach into the pane. A `reversed` axis
   * turns the volume pane over too, to hang from the top.
   */
  yAxisProps?: Partial<YAxisProps> | undefined;
  /**
   * Lines drawn across the chart at given values, such as a price target. `x`
   * is a period of `data`, and `y` a price, each line with an optional
   * `label`, the `labelPosition` it's written at, a `color` and an
   * `ifOverflow`. A line at a price outside the price axis isn't drawn unless
   * its `ifOverflow` says otherwise. Where the chart lays the axis out above
   * a volume pane, only `extendDomain` draws one, by reaching the axis' ticks
   * to it, so no line crosses the pane. A `domain`, `ticks` or `scale` in
   * `yAxisProps` lays the axis out in place of the chart, and the line is
   * then drawn as its `ifOverflow` says. A line at a period runs through the
   * pane, so a label at its bottom is written over the volume bars.
   */
  referenceLines?: ChartReferenceLine[] | undefined;
  /**
   * Writes each price on the y axis, in the tooltip and in the data table.
   * Without one, they're written as `useNumberFormat` writes a number, in the
   * `LocaleProvider`'s locale. `volumeValueFormatter` writes the volumes.
   */
  valueFormatter?: ChartValueFormatter | undefined;
  /**
   * Written after every price, such as ` €`. `volumeUnit` follows the
   * volumes.
   */
  unit?: string | undefined;
  /**
   * Writes each volume in the tooltip and in the data table. Without one,
   * they're written as `useNumberFormat` writes a number, in the
   * `LocaleProvider`'s locale.
   */
  volumeValueFormatter?: ChartValueFormatter | undefined;
  /** Written after every volume, such as ` shares`. */
  volumeUnit?: string | undefined;
  /**
   * The headings the chart writes itself, in the data table and the tooltip,
   * to translate them.
   */
  labels?: CandlestickChartLabels | undefined;
  /** Props passed to Recharts' `Tooltip`, after the chart's own. */
  tooltipProps?: Partial<TooltipProps> | undefined;
  /**
   * Props passed to the Recharts `Bar` that draws the candles or OHLC bars,
   * after the chart's own, such as `maxBarSize` or `strokeWidth`. Its
   * `barSize` and `maxBarSize` size the volume bars too, so they stay as wide
   * as the candles.
   */
  barProps?: Partial<Omit<BarProps, 'ref'>> | undefined;
  /**
   * Props passed to the Recharts `Bar` that draws the volume, after the
   * chart's own, such as `fillOpacity` or `radius`.
   */
  volumeBarProps?: Partial<Omit<BarProps, 'ref'>> | undefined;
  /**
   * Props passed to Recharts' `BarChart`, which draws the chart, after the
   * chart's own, such as `margin` or `barCategoryGap`.
   */
  chartProps?:
    Partial<React.ComponentProps<typeof RechartsBarChart>> | undefined;
}

/** A period's prices, read from its row, and what the drawing needs of them. */
interface Prices {
  open: number | undefined;
  close: number | undefined;
  /**
   * The lowest and the highest of the four, which the line through the
   * period spans, or nothing when none is a number.
   */
  range: [number, number] | undefined;
  /** The period closed at or above its open, or one of the two is missing. */
  up: boolean;
}

/** The key each row's copy keeps its prices under. */
const PRICES_KEY = '__bestaxPrices';
/** The key each row's copy keeps the span of its prices under, for its bar. */
const RANGE_KEY = '__bestaxRange';
/** The key each row's copy keeps its volume under, as a number. */
const VOLUME_KEY = '__bestaxVolume';
/** The id of the hidden axes the volume bars are drawn against. */
const VOLUME_AXIS = 'volume';
/** The space between the prices and the volume pane, as a share of the plot. */
const PANE_GAP = 0.05;

/**
 * A value as a number the drawing can place, or nothing. A price written as
 * a string of digits, as many price feeds send it, counts, as it does for a
 * Recharts bar.
 */
const finite = (value: unknown) => {
  const number =
    typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
  return typeof number === 'number' && Number.isFinite(number)
    ? number
    : undefined;
};

/** A row's prices, read by the keys of `dataKey`. */
const pricesOf = (row: ChartRow, dataKey: CandlestickChartDataKey): Prices => {
  const open = finite(readKey(row, dataKey.open));
  const high = finite(readKey(row, dataKey.high));
  const low = finite(readKey(row, dataKey.low));
  const close = finite(readKey(row, dataKey.close));
  const known = [open, high, low, close].filter(
    (value): value is number => value !== undefined
  );
  return {
    open,
    close,
    range: known.length ? [Math.min(...known), Math.max(...known)] : undefined,
    up: open === undefined || close === undefined || close >= open,
  };
};

/** The volume pane's share of the plot, from `volumeHeight`. */
const paneShare = (volumeHeight: string) => {
  const share = parseFloat(volumeHeight) / 100;
  return Number.isFinite(share) ? Math.min(Math.max(share, 0.05), 0.8) : 0.25;
};

/**
 * Whether a reference line asks for the price axis to reach it: an
 * `extendDomain` line at a price the axis can reach.
 */
const reachesAxis = (line: ChartReferenceLine) =>
  line.ifOverflow === 'extendDomain' && Number.isFinite(line.y);

/**
 * The price axis' domain and ticks above a volume pane taking `share` of the
 * plot: the ticks span the prices and the prices in `reach`, and the domain
 * reaches down past them, so the lowest tick sits above the pane and the gap
 * under it.
 */
const priceAxisAbovePane = (
  prices: Prices[],
  share: number,
  tickCount: number | undefined,
  reach: number[]
) => {
  let lowest = Math.min(...reach);
  let highest = Math.max(...reach);
  for (const { range } of prices) {
    if (range) {
      lowest = Math.min(lowest, range[0]);
      highest = Math.max(highest, range[1]);
    }
  }
  if (lowest > highest) return undefined;
  const ticks = niceTicks(lowest, highest, tickCount);
  const first = ticks[0];
  const last = ticks[ticks.length - 1];
  const below = share + PANE_GAP;
  return {
    domain: [(first - below * last) / (1 - below), last] as [number, number],
    ticks,
  };
};

/**
 * What a period's mark is drawn from: Recharts' bar, the two colors, and the
 * axis the bar is drawn against.
 */
interface PeriodMarkProps {
  bar: BarShapeProps;
  up: string;
  down: string;
  yAxisId: BarProps['yAxisId'];
}

/**
 * Where each of a period's prices sits, in pixels down the chart, on the
 * price axis' own scale, so they land on their ticks whatever Recharts does
 * to the bar, such as a `minPointSize`, and on a reversed axis too.
 */
function usePeriod(bar: BarShapeProps, yAxisId: BarProps['yAxisId']) {
  const scale = useYAxisScale(yAxisId);
  const period: Prices = bar.payload[PRICES_KEY];
  const at = (price: number) => scale?.(price) ?? Number.NaN;
  const [lowest, highest] = period.range as [number, number];
  return {
    ...period,
    at,
    top: at(highest),
    bottom: at(lowest),
    center: bar.x + bar.width / 2,
  };
}

/**
 * A period's candle: a box from the open to the close, hollow when the
 * period went up, and a line from the low to the high. A hollow box's line is
 * drawn in two pieces, above and below it, so it doesn't show through.
 */
function Candle({ bar, up, down, yAxisId }: PeriodMarkProps) {
  const {
    open,
    close,
    up: rose,
    at,
    top,
    bottom,
    center,
  } = usePeriod(bar, yAxisId);
  const color = rose ? up : down;
  if (open === undefined || close === undefined) {
    // With no box to draw, the one of the two it has is a line across, so a
    // period with only a close still shows.
    const known = open ?? close;
    return (
      <g stroke={color} strokeWidth={bar.strokeWidth}>
        <line x1={center} x2={center} y1={top} y2={bottom} />
        {known === undefined ? null : (
          <line
            x1={bar.x}
            x2={bar.x + bar.width}
            y1={at(known)}
            y2={at(known)}
          />
        )}
      </g>
    );
  }
  const high = at(Math.max(open, close));
  const low = at(Math.min(open, close));
  return (
    <g stroke={color} strokeWidth={bar.strokeWidth}>
      <line x1={center} x2={center} y1={top} y2={high} />
      <line x1={center} x2={center} y1={low} y2={bottom} />
      <rect
        x={bar.x}
        y={Math.min(high, low)}
        width={bar.width}
        // A period that closes where it opened is drawn as a line.
        height={Math.max(Math.abs(low - high), 1)}
        fill={rose ? 'none' : color}
      />
    </g>
  );
}

/**
 * A period's OHLC bar: a line from the low to the high, with a tick to its
 * left at the open and one to its right at the close.
 */
function OhlcBar({ bar, up, down, yAxisId }: PeriodMarkProps) {
  const {
    open,
    close,
    up: rose,
    at,
    top,
    bottom,
    center,
  } = usePeriod(bar, yAxisId);
  return (
    <g
      stroke={rose ? up : down}
      strokeWidth={bar.strokeWidth}
      strokeLinecap="square"
    >
      <line x1={center} x2={center} y1={top} y2={bottom} />
      {open === undefined ? null : (
        <line x1={bar.x} x2={center} y1={at(open)} y2={at(open)} />
      )}
      {close === undefined ? null : (
        <line
          x1={center}
          x2={bar.x + bar.width}
          y1={at(close)}
          y2={at(close)}
        />
      )}
    </g>
  );
}

/**
 * The `CandlestickChart` component draws each period's open, high, low and close prices as a candle or an OHLC bar, with an optional pane of volume bars under them.
 *
 * It's built on Recharts' `BarChart`, with Bulma colors for the periods that
 * went up and down, a shape that tells them apart as well, a tooltip in a
 * Bulma box, and a data table that screen readers read. The arrow keys move
 * through the periods once the chart has focus.
 *
 * @function
 * @param {CandlestickChartProps} props - Props for the CandlestickChart component.
 * @param {React.Ref<HTMLElement>} ref - Forwarded ref to the root `<figure>`.
 * @returns {JSX.Element} The rendered chart.
 *
 * @example
 * <CandlestickChart
 *   label="Daily prices"
 *   data={[{ day: 'Mon', open: 20, high: 24, low: 19, close: 23, volume: 1200 }]}
 *   dataKey={{
 *     x: 'day',
 *     open: 'open',
 *     high: 'high',
 *     low: 'low',
 *     close: 'close',
 *     volume: 'volume',
 *   }}
 * />
 */
export const CandlestickChart = forwardRef<HTMLElement, CandlestickChartProps>(
  (
    {
      data,
      dataKey,
      type = 'candle',
      upColor = 'success',
      downColor = 'danger',
      volumeHeight = '25%',
      grid = 'horizontal',
      gridProps,
      hasXAxis,
      hasYAxis,
      xAxisLabel,
      yAxisLabel,
      xAxisProps,
      yAxisProps,
      referenceLines,
      hasTooltip,
      tooltipProps,
      valueFormatter,
      unit,
      volumeValueFormatter,
      volumeUnit,
      labels,
      width,
      height,
      barProps,
      volumeBarProps,
      chartProps,
      label,
      description,
      children,
      ...rest
    },
    ref
  ) => {
    const format = useChartFormat(valueFormatter, unit);
    const formatVolume = useChartFormat(volumeValueFormatter, volumeUnit);
    const up = resolveColor(upColor);
    const down = resolveColor(downColor);
    const volumeKey = dataKey.volume;
    const share = paneShare(volumeHeight);

    // A copy of each row that holds its prices and its volume as numbers,
    // and the span its bar is drawn across.
    const prices = data.map(row => pricesOf(row, dataKey));
    const rows: ChartRow[] = data.map((row, index) => ({
      ...row,
      [PRICES_KEY]: prices[index],
      [RANGE_KEY]: prices[index].range,
      [VOLUME_KEY]: volumeKey ? finite(readKey(row, volumeKey)) : undefined,
    }));

    // Each heading, and how to write its values, in the order the table and
    // the tooltip list them. A number written as a string is written as the
    // number it is, as the axis writes it.
    const field = (key: string, name: string, write: ChartFormat) => ({
      name,
      /** Whether the row holds a value under the key. */
      has: (row: ChartRow) => isValue(readKey(row, key)),
      write: (row: ChartRow) => {
        const value = readKey(row, key);
        return write(finite(value) ?? value);
      },
    });
    const fields = [
      field(dataKey.open, labels?.open ?? 'Open', format),
      field(dataKey.high, labels?.high ?? 'High', format),
      field(dataKey.low, labels?.low ?? 'Low', format),
      field(dataKey.close, labels?.close ?? 'Close', format),
      ...(volumeKey
        ? [field(volumeKey, labels?.volume ?? 'Volume', formatVolume)]
        : []),
    ];

    const table: ChartTableData = {
      columns: [xAxisLabel ?? dataKey.x, ...fields.map(field => field.name)],
      rows: data.map(row => ({
        header: String(readKey(row, dataKey.x) ?? ''),
        cells: fields.map(field => field.write(row)),
      })),
    };

    const tooltipContent = (props: TooltipContentProps) => {
      const { active, payload, label: period } = props;
      const row = payload?.[0]?.payload as ChartRow | undefined;
      if (!active || !row) return null;
      return (
        <ChartTooltip
          placement={props}
          title={period === undefined ? undefined : String(period)}
          // A field the row has no value for has no line, as a series with
          // none has none in the other charts' tooltips. The data table
          // keeps its empty cell.
          rows={fields.flatMap((field, index) =>
            field.has(row)
              ? [
                  {
                    key: String(index),
                    name: field.name,
                    value: field.write(row),
                  },
                ]
              : []
          )}
        />
      );
    };

    const drawCandle = (bar: BarShapeProps) => (
      <Candle bar={bar} up={up} down={down} yAxisId={barProps?.yAxisId} />
    );
    const drawOhlc = (bar: BarShapeProps) => (
      <OhlcBar bar={bar} up={up} down={down} yAxisId={barProps?.yAxisId} />
    );

    const drawVolume = (bar: BarShapeProps) => {
      const period: Prices = bar.payload[PRICES_KEY];
      return <Rectangle {...bar} fill={period.up ? up : down} />;
    };

    // The volume pane: bars against axes of their own, hidden, so they sit
    // in the bottom of the plot under the prices, as wide as a candle rather
    // than beside it. The hidden x axis takes the same props as the shown
    // one, so the two place each period alike, and the volume axis reaches
    // past the largest volume, so its bar fills the pane's height.
    const largestVolume = rows.reduce(
      (largest, row) => Math.max(largest, row[VOLUME_KEY] ?? 0),
      0
    );
    const volumeTop = largestVolume / share || 1;
    // A domain, ticks or scale of the caller's own lays the price axis out
    // instead: the room for the pane is measured along a linear scale.
    const priceLayout =
      volumeKey &&
      yAxisProps?.domain === undefined &&
      yAxisProps?.ticks === undefined &&
      [undefined, 'auto', 'linear'].includes(
        yAxisProps?.scale as string | undefined
      )
        ? priceAxisAbovePane(
            prices,
            share,
            yAxisProps?.tickCount,
            (referenceLines ?? []).flatMap(line =>
              reachesAxis(line) ? [line.y as number] : []
            )
          )
        : undefined;
    // A reference line past the prices' ticks would cross the pane, so it's
    // left out, as Recharts leaves out one past the axis without a pane. One
    // the ticks were laid out to reach stays, even where they round to a
    // hair inside its price.
    const shownReferenceLines = priceLayout
      ? referenceLines?.filter(
          line =>
            line.y === undefined ||
            reachesAxis(line) ||
            (line.y >= priceLayout.ticks[0] &&
              line.y <= priceLayout.ticks[priceLayout.ticks.length - 1])
        )
      : referenceLines;

    const animation = useSteadyAnimation(rows, [
      type,
      volumeHeight,
      width,
      height,
      xAxisProps,
      yAxisProps,
      barProps,
      volumeBarProps,
      chartProps,
      referenceLines,
    ]);

    return (
      <ChartFrame
        ref={ref}
        label={label}
        description={description}
        table={table}
        {...rest}
      >
        {surface => (
          <RechartsBarChart
            data={rows}
            barCategoryGap="20%"
            {...surface}
            {...chartSize(width, height)}
            {...chartProps}
          >
            {cartesianParts({
              dataKey: dataKey.x,
              orientation: 'horizontal',
              grid,
              gridProps,
              hasXAxis,
              hasYAxis,
              xAxisLabel,
              yAxisLabel,
              xAxisProps,
              yAxisProps: {
                // Prices sit far from zero, so the axis spans them alone.
                domain: ['auto', 'auto'],
                ...priceLayout,
                ...yAxisProps,
              },
              referenceLines: shownReferenceLines,
              hasTooltip,
              tooltipProps,
              formatValueTick: format,
              tooltipContent,
              cursor: 'band',
            })}
            {volumeKey ? (
              <>
                <XAxis
                  type="category"
                  dataKey={dataKey.x}
                  {...xAxisProps}
                  xAxisId={VOLUME_AXIS}
                  hide
                />
                <YAxis
                  type="number"
                  yAxisId={VOLUME_AXIS}
                  domain={[0, volumeTop]}
                  reversed={yAxisProps?.reversed}
                  hide
                />
                <Bar
                  dataKey={VOLUME_KEY}
                  xAxisId={VOLUME_AXIS}
                  yAxisId={VOLUME_AXIS}
                  shape={drawVolume}
                  fillOpacity={0.5}
                  legendType="none"
                  barSize={barProps?.barSize}
                  maxBarSize={barProps?.maxBarSize}
                  {...volumeBarProps}
                  {...animation.animate('volume', volumeBarProps)}
                />
              </>
            ) : null}
            <Bar
              dataKey={RANGE_KEY}
              shape={type === 'ohlc' ? drawOhlc : drawCandle}
              strokeWidth={1.5}
              legendType="none"
              {...barProps}
              {...animation.animate('price', barProps)}
            />
            {animation.watch}
            {children}
          </RechartsBarChart>
        )}
      </ChartFrame>
    );
  }
);
CandlestickChart.displayName = 'CandlestickChart';
