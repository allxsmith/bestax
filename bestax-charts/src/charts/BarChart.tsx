import React, { forwardRef } from 'react';
import {
  Bar,
  BarChart as RechartsBarChart,
  Cell,
  type TooltipContentProps,
  type BarProps,
} from 'recharts';
import { ChartFrame, chartSize, useHiddenSeries } from '../internal/ChartFrame';
import {
  cartesianParts,
  categoryAxisId,
  categoryLabel,
  legendItems,
  rowsTable,
  rowsTooltip,
  seriesAxisId,
  seriesColors,
  seriesLabel,
  tickStyle,
  useCartesianFormat,
  verticalKeys,
} from '../internal/cartesian';
import { FittedLabelList, type BarLabelFit } from '../internal/barLabels';
import { ChartTooltip } from '../internal/ChartTooltip';
import { resolveColor, type ChartColor } from '../internal/colors';
import { usePercentFormat } from '../internal/format';
import { isValue, readKey } from '../internal/keys';
import type {
  CartesianChartProps,
  CartesianChartSeries,
  ChartRow,
} from '../types';

/** One series of bars. */
export interface BarChartSeries extends CartesianChartSeries {
  /**
   * Bars with the same `stackId` stack into one bar per category, so a
   * default chart can stack some series and not others. With `stacked` and
   * `percent`, a series without one stacks with the rest.
   */
  stackId?: string | undefined;
}

/** The text a BarChart writes in its data table and tooltip. */
export interface BarChartLabels {
  /**
   * Heads a waterfall's running total, in the data table's last column and
   * in the tooltip.
   * @defaultValue 'Total'
   */
  total?: string | undefined;
}

/**
 * Props for the BarChart component. The helper props, the other attributes
 * and the `ref` land on its root `<figure>`.
 *
 * @extraProp {React.Ref<HTMLElement>} [ref] - Ref forwarded to the root `<figure>`.
 */
export interface BarChartProps extends CartesianChartProps {
  /** The series to draw, in order. */
  series: BarChartSeries[];
  /**
   * How the series share a category. `default` draws them side by side,
   * `stacked` one on another, and `percent` stacked to the same height, each
   * bar a share of its category's total. `waterfall` draws the first series
   * as steps, each bar starting where the last ended; a row with
   * `standalone: true` starts from zero instead, for a total, and a row's own
   * `color` key colors its bar and its swatch in the tooltip.
   * @defaultValue 'default'
   */
  type?: 'default' | 'stacked' | 'percent' | 'waterfall' | undefined;
  /** Props passed to every Recharts `Bar`, after the chart's own, such as `radius`. */
  barProps?: Partial<Omit<BarProps, 'ref'>> | undefined;
  /**
   * Writes each bar's value on the chart: beside the bar, or inside it when
   * the bar is stacked, by `type` or by a `stackId`, a stack of one included.
   * A value with no room is left out, so that neighboring labels don't run
   * together on a narrow chart: one wider than its bar's share of the
   * category axis, or than the bar it's written in. The data table still
   * gives every value, and so does the tooltip where the chart has one.
   */
  showLabels?: boolean;
  /**
   * The data table's and tooltip's words for a waterfall's running total, for
   * a page in another language.
   */
  labels?: BarChartLabels | undefined;
  /** Props passed to Recharts' `BarChart`, after the chart's own, such as `barGap`. */
  chartProps?:
    Partial<React.ComponentProps<typeof RechartsBarChart>> | undefined;
}

/** The key a waterfall chart stores each bar's span under. */
const WATERFALL_KEY = '__bestaxWaterfall';

/** Each row with its bar's span added: from the running total, or from zero. */
const waterfallRows = (data: readonly ChartRow[], name: string): ChartRow[] => {
  let total = 0;
  return data.map(row => {
    const value = Number(readKey(row, name)) || 0;
    const start = row.standalone ? 0 : total;
    total = start + value;
    return { ...row, [WATERFALL_KEY]: [start, total] };
  });
};

/**
 * The `BarChart` component draws values as bars, one group per category, side by side, stacked, as shares of a whole or as a waterfall.
 *
 * It wraps Recharts' `BarChart` with Bulma colors, a legend that hides and
 * shows series, a tooltip in a Bulma box, and a data table that screen
 * readers read. The arrow keys move through the categories once the chart has
 * focus.
 *
 * @function
 * @param {BarChartProps} props - Props for the BarChart component.
 * @param {React.Ref<HTMLElement>} ref - Forwarded ref to the root `<figure>`.
 * @returns {JSX.Element} The rendered chart.
 *
 * @example
 * <BarChart
 *   label="Monthly sales"
 *   data={[{ month: 'Jan', online: 120, retail: 90 }]}
 *   dataKey="month"
 *   series={[
 *     { name: 'online', label: 'Online', color: 'primary' },
 *     { name: 'retail', label: 'Retail', color: 'info' },
 *   ]}
 *   hasLegend
 * />
 */
export const BarChart = forwardRef<HTMLElement, BarChartProps>(
  (
    {
      data,
      dataKey,
      series,
      type = 'default',
      orientation = 'horizontal',
      grid = 'horizontal',
      gridProps,
      hasXAxis,
      hasYAxis,
      xAxisLabel,
      yAxisLabel,
      xAxisProps,
      yAxisProps,
      hasRightYAxis,
      rightYAxisLabel,
      rightYAxisProps,
      rightValueFormatter,
      rightUnit,
      referenceLines,
      showLabels = false,
      hasTooltip,
      tooltipProps,
      hasLegend = false,
      legendPosition = 'bottom',
      hiddenSeries,
      defaultHiddenSeries,
      onHiddenSeriesChange,
      valueFormatter,
      unit,
      width,
      height,
      barProps,
      chartProps,
      labels,
      label,
      description,
      children,
      ...rest
    },
    ref
  ) => {
    const { format, rightFormat, formatOf } = useCartesianFormat({
      valueFormatter,
      unit,
      rightValueFormatter,
      rightUnit,
      hasRightYAxis,
      orientation,
    });
    const formatPercent = usePercentFormat();
    const [hidden, toggle] = useHiddenSeries({
      hiddenSeries,
      defaultHiddenSeries,
      onHiddenSeriesChange,
    });
    const colors = seriesColors(series);
    const waterfall = type === 'waterfall';
    const drawn = waterfall ? series.slice(0, 1) : series;
    const rows: readonly ChartRow[] =
      waterfall && drawn[0] ? waterfallRows(data, drawn[0].name) : data;
    const vertical = orientation === 'vertical';
    const labelPosition = vertical ? 'right' : 'top';
    const totalLabel = labels?.total ?? 'Total';
    // A waterfall's steps, and its running total, are written as the axis
    // its one series is drawn against writes them.
    const stepFormat = drawn[0] ? formatOf(drawn[0]) : format;
    // A waterfall's bars reach a running total the steps alone don't give,
    // so the table and the tooltip write it beside each step.
    const runningTotal = (row: ChartRow | undefined) =>
      stepFormat((row?.[WATERFALL_KEY] as [number, number] | undefined)?.[1]);
    // A waterfall step's color: its row's own `color`, or the series'. Its
    // bar and its tooltip swatch both take it.
    const stepColor = (row: ChartRow) =>
      row.color ? resolveColor(row.color as ChartColor) : colors[0];
    const table = rowsTable(
      data,
      dataKey,
      drawn,
      categoryLabel(orientation, dataKey, xAxisLabel, yAxisLabel),
      formatOf
    );
    const tooltipContent =
      waterfall && drawn[0]
        ? (props: TooltipContentProps) => {
            const { active, payload, label: category } = props;
            const row = payload?.[0]?.payload as ChartRow | undefined;
            if (!active || !row) return null;
            const step = drawn[0];
            const value = readKey(row, step.name);
            return (
              <ChartTooltip
                placement={props}
                title={String(category)}
                // A hidden step draws no bar, so Recharts hands the tooltip no
                // row for it and it shows nothing. A step with no value has no
                // line, while the running total keeps its own.
                rows={[
                  ...(isValue(value)
                    ? [
                        {
                          key: step.name,
                          name: seriesLabel(step),
                          value: stepFormat(value),
                          color: stepColor(row),
                        },
                      ]
                    : []),
                  { key: 'total', name: totalLabel, value: runningTotal(row) },
                ]}
              />
            );
          }
        : rowsTooltip(drawn, colors, hidden, formatOf);
    const stackId = (item: BarChartSeries) =>
      type === 'stacked' || type === 'percent'
        ? (item.stackId ?? 'stack')
        : item.stackId;
    // The stack a series' bars join, as the Bar below is given it: the one
    // barProps names for every series, where it names one, or else by `type`
    // or the series' own `stackId`. A waterfall's steps stack on nothing.
    const stackOf = (item: BarChartSeries) => {
      if (waterfall) return undefined;
      return barProps && 'stackId' in barProps
        ? barProps.stackId
        : stackId(item);
    };
    // Any id stacks, `0` and `''` included.
    const stacked = (item: BarChartSeries) => stackOf(item) !== undefined;
    // The shown series that stand side by side in a category: one per stack,
    // and one for each series in no stack. Each series' labels are measured
    // in the format they're written in, its axis'.
    const shown = drawn.filter(item => !hidden.includes(item.name));
    const labelFit: BarLabelFit = {
      format,
      axisId: categoryAxisId(orientation, xAxisProps, yAxisProps),
      slots: new Set(
        shown.map((item, index) => stackOf(item) ?? `\u0000${index}`)
      ).size,
      vertical,
      inside: false,
      barGap: chartProps?.barGap,
      barCategoryGap: chartProps?.barCategoryGap,
      barSize: barProps?.barSize ?? chartProps?.barSize,
    };

    return (
      <ChartFrame
        ref={ref}
        plotProps={
          orientation === 'vertical'
            ? verticalKeys(yAxisProps?.reversed ?? false)
            : undefined
        }
        label={label}
        description={description}
        table={
          waterfall && drawn[0]
            ? {
                columns: [...table.columns, totalLabel],
                rows: table.rows.map((row, index) => ({
                  ...row,
                  cells: [...row.cells, runningTotal(rows[index])],
                })),
              }
            : table
        }
        legend={
          hasLegend
            ? {
                items: legendItems(drawn, colors),
                hidden,
                onToggle: toggle,
                position: legendPosition,
              }
            : null
        }
        {...rest}
      >
        {surface => (
          <RechartsBarChart
            data={rows}
            layout={vertical ? 'vertical' : 'horizontal'}
            stackOffset={type === 'percent' ? 'expand' : undefined}
            {...surface}
            {...chartSize(width, height)}
            {...chartProps}
          >
            {cartesianParts({
              dataKey,
              orientation,
              grid,
              gridProps,
              hasXAxis,
              hasYAxis,
              xAxisLabel,
              yAxisLabel,
              xAxisProps,
              yAxisProps,
              hasRightYAxis,
              rightYAxisLabel,
              rightYAxisProps,
              referenceLines,
              hasTooltip,
              tooltipProps,
              formatValueTick: value =>
                type === 'percent'
                  ? formatPercent(Number(value))
                  : format(value),
              formatRightTick: value =>
                type === 'percent'
                  ? formatPercent(Number(value))
                  : rightFormat(value),
              tooltipContent,
              cursor: 'band',
            })}
            {drawn.map((item, index) => (
              <Bar
                key={item.name}
                dataKey={waterfall ? WATERFALL_KEY : item.name}
                name={seriesLabel(item)}
                fill={colors[index]}
                stackId={stackId(item)}
                yAxisId={seriesAxisId(item, hasRightYAxis, orientation)}
                hide={hidden.includes(item.name)}
                {...barProps}
              >
                {waterfall
                  ? rows.map((row, rowIndex) => (
                      <Cell key={rowIndex} fill={stepColor(row)} />
                    ))
                  : null}
                {showLabels ? (
                  // A stacked bar's label goes inside its own slice, since
                  // above it would sit on the slice stacked on top.
                  <FittedLabelList
                    dataKey={item.name}
                    position={stacked(item) ? 'center' : labelPosition}
                    formatter={formatOf(item)}
                    fit={{
                      ...labelFit,
                      format: formatOf(item),
                      inside: stacked(item),
                    }}
                    {...tickStyle}
                  />
                ) : null}
              </Bar>
            ))}
            {children}
          </RechartsBarChart>
        )}
      </ChartFrame>
    );
  }
);
BarChart.displayName = 'BarChart';
