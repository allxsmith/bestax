import React from 'react';
import {
  CartesianGrid,
  ReferenceLine,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
  type TooltipProps,
} from 'recharts';
import {
  BAND_FILL_OPACITY,
  bandBounds,
  bandLabel,
  bandLowerLabel,
  bandsOf,
  bandUpperLabel,
} from './bands';
import { chartTokens, defaultColor, resolveColor } from './colors';
import { ChartTooltip, type ChartTooltipRow } from './ChartTooltip';
import { useChartFormat, type ChartFormat } from './format';
import type { ChartTableData } from './ChartTable';
import type { ChartLegendItem } from './ChartLegend';
import { isValue, readKey } from './keys';
import type {
  CartesianChartProps,
  CartesianChartSeries,
  ChartBand,
  ChartReferenceLine,
  ChartRow,
} from '../types';

/** The style of tick text on every axis. */
export const tickStyle = { fill: chartTokens.text, fontSize: 12 } as const;

/**
 * The colors of `series` as `ChartColor`s, in order, defaults filled in: what
 * a label picks a color readable on, where `seriesColors` gives what's drawn.
 */
export const seriesColorNames = (series: CartesianChartSeries[]) =>
  series.map((item, index) => item.color ?? defaultColor(index));

/** The CSS colors of `series`, in order, defaults filled in. */
export const seriesColors = (series: CartesianChartSeries[]) =>
  seriesColorNames(series).map(resolveColor);

/**
 * The value axis a series or a reference line is drawn against: `right` only
 * while the right axis is drawn, so neither points at an axis that isn't
 * there and vanishes from the drawing.
 */
export const seriesAxisId = (
  item: Pick<CartesianChartSeries, 'yAxisId'>,
  hasRightYAxis: boolean | undefined,
  orientation: 'horizontal' | 'vertical'
) =>
  hasRightYAxis && orientation !== 'vertical' && item.yAxisId === 'right'
    ? 'right'
    : undefined;

/** Writes one series' values: the format of the axis it's drawn against. */
export type SeriesFormat = (item: CartesianChartSeries) => ChartFormat;

/**
 * How a chart drawn against two axes writes its values: `format` on the left
 * axis, `rightFormat` on the right one, from `rightValueFormatter` and
 * `rightUnit` or else the chart's own, and `formatOf` the format a series'
 * values take, its axis'.
 */
export function useCartesianFormat({
  valueFormatter,
  unit,
  rightValueFormatter,
  rightUnit,
  hasRightYAxis,
  orientation,
}: Pick<
  CartesianChartProps,
  | 'valueFormatter'
  | 'unit'
  | 'rightValueFormatter'
  | 'rightUnit'
  | 'hasRightYAxis'
> & { orientation: 'horizontal' | 'vertical' }) {
  const format = useChartFormat(valueFormatter, unit);
  const rightFormat = useChartFormat(
    rightValueFormatter ?? valueFormatter,
    rightUnit ?? unit
  );
  const formatOf: SeriesFormat = item =>
    seriesAxisId(item, hasRightYAxis, orientation) === 'right'
      ? rightFormat
      : format;
  return { format, rightFormat, formatOf };
}

/**
 * The id of the axis a chart's categories run along, which its value labels
 * measure their room against: the x axis, or the y axis on a vertical chart.
 */
export const categoryAxisId = (
  orientation: 'horizontal' | 'vertical',
  xAxisProps: { xAxisId?: string | number } | undefined,
  yAxisProps: { yAxisId?: string | number } | undefined
) =>
  (orientation === 'vertical' ? yAxisProps?.yAxisId : xAxisProps?.xAxisId) ?? 0;

/** What the legend, tooltip and table call a series. */
export const seriesLabel = (item: CartesianChartSeries) =>
  item.label ?? item.name;

/** The legend's entries for `series`. */
export const legendItems = (
  series: CartesianChartSeries[],
  colors: string[]
): ChartLegendItem[] =>
  series.map((item, index) => ({
    name: item.name,
    label: seriesLabel(item),
    color: colors[index],
  }));

/**
 * The data table of a chart drawn from rows: a row per category, a column per
 * series, headed by `categoryLabel`. A series' bands follow it, a column for
 * each bound, and both are written in the format `formatOf` gives the series.
 */
export const rowsTable = (
  data: readonly ChartRow[],
  dataKey: string,
  series: CartesianChartSeries[],
  categoryLabel: string,
  formatOf: SeriesFormat,
  bands: ChartBand[] = []
): ChartTableData => ({
  columns: [
    categoryLabel,
    ...series.flatMap(item => [
      seriesLabel(item),
      ...bandsOf(item, bands).flatMap(band => [
        bandLowerLabel(band),
        bandUpperLabel(band),
      ]),
    ]),
  ],
  rows: data.map(row => ({
    header: String(readKey(row, dataKey) ?? ''),
    cells: series.flatMap(item => {
      const format = formatOf(item);
      return [
        format(readKey(row, item.name)),
        ...bandsOf(item, bands).flatMap(band => [
          format(readKey(row, band.lower)),
          format(readKey(row, band.upper)),
        ]),
      ];
    }),
  })),
});

/**
 * The tooltip's content for a chart drawn from rows: the category, then each
 * shown series' value in the hovered row, read from the row itself, so a
 * stacked, percent or waterfall chart still shows the value the data holds.
 * A series the row holds no value for, `null` or missing, has no line there.
 * A series' bands follow it, each written as its range where the row holds
 * both bounds, and both are written in the format `formatOf` gives the series.
 */
/**
 * The tooltip heading for a hovered category, formatted with `labelFormatter`
 * when one is given, as Recharts calls it.
 */
export const tooltipTitle = (
  props: Pick<TooltipContentProps, 'label' | 'payload'>,
  labelFormatter?: TooltipProps['labelFormatter']
): React.ReactNode => {
  const { label, payload } = props;
  if (labelFormatter && label != null) {
    return labelFormatter(label, payload ?? []);
  }
  return label === undefined ? undefined : String(label);
};

export const rowsTooltip =
  (
    series: CartesianChartSeries[],
    colors: string[],
    hidden: string[],
    formatOf: SeriesFormat,
    bands: ChartBand[] = [],
    labelFormatter?: TooltipProps['labelFormatter']
  ) =>
  (props: TooltipContentProps) => {
    const { active, payload } = props;
    const row = payload?.[0]?.payload as ChartRow | undefined;
    if (!active || !row) return null;
    return (
      <ChartTooltip
        placement={props}
        title={tooltipTitle(props, labelFormatter)}
        rows={series.flatMap((item, index): ChartTooltipRow[] => {
          if (hidden.includes(item.name)) return [];
          const format = formatOf(item);
          const value = readKey(row, item.name);
          return [
            ...(isValue(value)
              ? [
                  {
                    key: item.name,
                    name: seriesLabel(item),
                    value: format(value),
                    color: colors[index],
                  },
                ]
              : []),
            ...bandsOf(item, bands).flatMap((band, place) => {
              const bounds = bandBounds(row, band);
              return bounds
                ? [
                    {
                      // Series names are unique, so this is among rows.
                      key: `${item.name}\u0000band-${place}`,
                      name: bandLabel(band),
                      value: `${format(bounds.low)} – ${format(bounds.high)}`,
                      color: colors[index],
                      fillOpacity: BAND_FILL_OPACITY,
                    },
                  ]
                : [];
            }),
          ];
        })}
      />
    );
  };

/** The options `cartesianParts` draws from. */
export interface CartesianPartsOptions extends Pick<
  CartesianChartProps,
  | 'dataKey'
  | 'gridProps'
  | 'hasXAxis'
  | 'hasYAxis'
  | 'xAxisLabel'
  | 'yAxisLabel'
  | 'xAxisProps'
  | 'yAxisProps'
  | 'hasRightYAxis'
  | 'rightYAxisLabel'
  | 'rightYAxisProps'
  | 'referenceLines'
  | 'hasTooltip'
  | 'tooltipProps'
> {
  orientation: 'horizontal' | 'vertical';
  grid: 'horizontal' | 'vertical' | 'both' | 'none';
  /** Writes the value axis' ticks. */
  formatValueTick: (value: unknown) => string;
  /** Writes the right value axis' ticks. Defaults to `formatValueTick`. */
  formatRightTick?: ((value: unknown) => string) | undefined;
  /** The tooltip's content. */
  tooltipContent: (props: TooltipContentProps) => React.ReactNode;
  /** What marks the hovered category: a band (bars) or a line (lines, areas). */
  cursor: 'band' | 'line';
}

/** The title under an x axis, as Recharts' `XAxis` takes its `label`. */
export const xAxisTitle = (value: string | undefined) =>
  value
    ? {
        value,
        position: 'insideBottom' as const,
        offset: 0,
        fill: chartTokens.text,
        fontSize: 12,
      }
    : undefined;

/**
 * The title beside a y axis, turned to read along it, as Recharts' `YAxis`
 * takes its `label`.
 */
export const yAxisTitle = (
  value: string | undefined,
  side: 'left' | 'right'
) =>
  value
    ? {
        value,
        angle: side === 'left' ? -90 : 90,
        position:
          side === 'left' ? ('insideLeft' as const) : ('insideRight' as const),
        fill: chartTokens.text,
        fontSize: 12,
        style: { textAnchor: 'middle' as const },
      }
    : undefined;

/**
 * Recharts' `ReferenceLine`s for a chart's `referenceLines`, dashed, each in
 * its own color or the reference token, its label written at its
 * `labelPosition` or else inside the top at the line's far end, and each
 * against the value axis its `yAxisId` names while that axis is drawn. A
 * line's `ifOverflow` goes to Recharts as given, which drops a line outside
 * its axis without one.
 */
export const referenceLineElements = (
  referenceLines: ChartReferenceLine[] | undefined,
  orientation: 'horizontal' | 'vertical' = 'horizontal',
  hasRightYAxis = false
) =>
  (referenceLines ?? []).map((line, index) => {
    const color = line.color ? resolveColor(line.color) : chartTokens.reference;
    // A line's x is a category and its y a value, so on a vertical chart,
    // whose categories run down the y axis, the two trade axes.
    const vertical = orientation === 'vertical';
    const across = vertical ? line.x !== undefined : line.x === undefined;
    return (
      <ReferenceLine
        key={index}
        x={vertical ? line.y : line.x}
        y={vertical ? line.x : line.y}
        yAxisId={seriesAxisId(line, hasRightYAxis, orientation)}
        stroke={color}
        strokeDasharray="4 4"
        ifOverflow={line.ifOverflow}
        label={
          line.label
            ? {
                value: line.label,
                fill: color,
                fontSize: 12,
                position:
                  line.labelPosition ??
                  (across ? 'insideTopRight' : 'insideTopLeft'),
              }
            : undefined
        }
      />
    );
  });

/**
 * The grid, the axes, the reference lines and the tooltip of a chart drawn
 * against two axes, styled from the `--bulma-chart-*` variables. The left
 * value axis keeps Recharts' default id, so Recharts elements a caller adds as
 * children find it without naming it; the right one is `right`.
 */
export function cartesianParts({
  dataKey,
  orientation,
  grid,
  gridProps,
  hasXAxis = true,
  hasYAxis = true,
  xAxisLabel,
  yAxisLabel,
  xAxisProps,
  yAxisProps,
  hasRightYAxis = false,
  rightYAxisLabel,
  rightYAxisProps,
  referenceLines,
  hasTooltip = true,
  tooltipProps,
  formatValueTick,
  formatRightTick = formatValueTick,
  tooltipContent,
  cursor,
}: CartesianPartsOptions) {
  const vertical = orientation === 'vertical';
  const axisLine = { stroke: chartTokens.axis };
  const xLabel = xAxisTitle(xAxisLabel);
  return (
    <>
      {grid === 'none' ? null : (
        <CartesianGrid
          stroke={chartTokens.grid}
          strokeDasharray="3 3"
          horizontal={grid === 'horizontal' || grid === 'both'}
          vertical={grid === 'vertical' || grid === 'both'}
          {...gridProps}
        />
      )}
      <XAxis
        {...(vertical
          ? { type: 'number' as const, tickFormatter: formatValueTick }
          : { type: 'category' as const, dataKey })}
        hide={!hasXAxis}
        tick={tickStyle}
        tickLine={false}
        axisLine={vertical ? false : axisLine}
        height={xLabel ? 50 : 30}
        label={xLabel}
        {...xAxisProps}
      />
      <YAxis
        {...(vertical
          ? { type: 'category' as const, dataKey }
          : { type: 'number' as const, tickFormatter: formatValueTick })}
        hide={!hasYAxis}
        tick={tickStyle}
        tickLine={false}
        axisLine={vertical ? axisLine : false}
        width={yAxisLabel ? 80 : 60}
        label={yAxisTitle(yAxisLabel, 'left')}
        {...yAxisProps}
      />
      {hasRightYAxis && !vertical ? (
        <YAxis
          yAxisId="right"
          orientation="right"
          type="number"
          tickFormatter={formatRightTick}
          tick={tickStyle}
          tickLine={false}
          axisLine={false}
          width={rightYAxisLabel ? 80 : 60}
          label={yAxisTitle(rightYAxisLabel, 'right')}
          {...rightYAxisProps}
        />
      ) : null}
      {referenceLineElements(referenceLines, orientation, hasRightYAxis)}
      {hasTooltip ? (
        <Tooltip
          cursor={
            cursor === 'band'
              ? { fill: chartTokens.cursor }
              : { stroke: chartTokens.axis }
          }
          isAnimationActive={false}
          content={tooltipContent}
          {...tooltipProps}
        />
      ) : null}
    </>
  );
}

/** The key events a vertical chart has passed on to Recharts' own keys. */
const passedOn = new WeakSet<Event>();

/**
 * The plot's key handling in a vertical chart, whose categories run down the
 * side: ArrowDown and ArrowRight step to the category below, and ArrowUp and
 * ArrowLeft to the one above, or the other way round when `reversed` turns
 * the categories over. Recharts' own keys read only ArrowLeft and ArrowRight,
 * and in a vertical layout step to the next category on ArrowLeft, so each
 * key is passed on to them as the one that steps the same way. The key
 * pressed and the one passed on both stop at the plot, so neither the figure
 * nor the page hears a key that wasn't pressed. A horizontal chart keeps
 * Recharts' keys as they are.
 */
export const verticalKeys = (
  reversed: boolean
): React.HTMLAttributes<HTMLDivElement> => ({
  onKeyDownCapture: event => {
    const { target, nativeEvent } = event;
    if (passedOn.has(nativeEvent)) return;
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (
      !(target instanceof SVGSVGElement) ||
      !target.classList.contains('recharts-surface')
    ) {
      return;
    }
    const down = event.key === 'ArrowDown' || event.key === 'ArrowRight';
    if (!down && event.key !== 'ArrowUp' && event.key !== 'ArrowLeft') return;
    // The key goes no further, and doesn't scroll the page.
    event.preventDefault();
    event.stopPropagation();
    // Down steps to the next category unless the axis is reversed.
    const next = down !== reversed;
    const passed = new KeyboardEvent('keydown', {
      key: next ? 'ArrowLeft' : 'ArrowRight',
      bubbles: true,
      cancelable: true,
    });
    passedOn.add(passed);
    target.dispatchEvent(passed);
  },
  // Recharts, inside the plot, has read the key passed on by now.
  onKeyDown: event => {
    if (passedOn.has(event.nativeEvent)) event.stopPropagation();
  },
});

/** The header of a rows table's first column: the category axis' title. */
export const categoryLabel = (
  orientation: 'horizontal' | 'vertical',
  dataKey: string,
  xAxisLabel: string | undefined,
  yAxisLabel: string | undefined
) => (orientation === 'vertical' ? yAxisLabel : xAxisLabel) ?? dataKey;
