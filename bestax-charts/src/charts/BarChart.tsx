import React, { forwardRef } from 'react';
import {
  Bar,
  BarChart as RechartsBarChart,
  Cell,
  type TooltipContentProps,
  type BarProps,
} from 'recharts';
import { useSteadyAnimation } from '../internal/animation';
import { ChartFrame, chartSize, useHiddenSeries } from '../internal/ChartFrame';
import {
  cartesianParts,
  categoryAxisId,
  categoryLabel,
  legendItems,
  rowsTable,
  rowsTooltip,
  seriesAxisId,
  seriesColorNames,
  seriesLabel,
  tickStyle,
  tooltipTitle,
  useCartesianFormat,
  verticalKeys,
} from '../internal/cartesian';
import {
  FittedLabelList,
  barLabelFill,
  type BarLabelFit,
} from '../internal/barLabels';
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
   * `percent`, a series without one stacks with the rest. A diverging chart
   * draws every series in its one bar, whatever its `stackId`.
   */
  stackId?: string | undefined;
  /**
   * Which value axis it's drawn against. `right` needs `hasRightYAxis`;
   * without it, in a vertical chart and in a diverging one, the series is
   * drawn against the left axis and its values written in the left's format.
   * @defaultValue 'left'
   */
  yAxisId?: 'left' | 'right' | undefined;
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
   *
   * `diverging` draws each category as one bar across zero, such as survey
   * answers from disagree to agree. Give the series in scale order, each
   * value a size: a series' place in the scale sets its side, not the sign
   * of its values. The first half run below zero, or left of it with
   * `orientation="vertical"`, and the second half above it, or right, each
   * side stacked out from zero starting with the series nearest the middle.
   * With an odd number of series, the middle one straddles zero, half on each
   * side. The value axis writes a value's distance from zero, though it still
   * runs negative on the first half's side, so a reference line there takes a
   * negative `y`. The legend, the tooltip, the data table and the labels keep
   * the series' order and the data's own values. A series keeps its side
   * while the legend hides another, and the rest close up toward zero.
   * `diverging-percent` draws the same with each bar a share of its
   * category's total, so every bar spans 100%, while the tooltip, the table
   * and the labels still give the data's own values, as `percent` does.
   * @defaultValue 'default'
   */
  type?:
    | 'default'
    | 'stacked'
    | 'percent'
    | 'waterfall'
    | 'diverging'
    | 'diverging-percent'
    | undefined;
  /** Props passed to every Recharts `Bar`, after the chart's own, such as `radius`. */
  barProps?: Partial<Omit<BarProps, 'ref'>> | undefined;
  /**
   * Draws a second value axis on the right, for the series and the reference
   * lines whose `yAxisId` is `right`. Ignored with `orientation="vertical"`,
   * and on a diverging chart, whose series all run out from the one zero.
   */
  hasRightYAxis?: boolean;
  /**
   * Writes each bar's value on the chart: beside the bar, or inside it when
   * the bar is stacked, by `type` or by a `stackId`, a stack of one included.
   * A label beside a bar takes the chart's text color,
   * `--bulma-chart-text-color`. One inside a bar takes a color readable on
   * its series' Bulma color in light and dark mode, as Treemap's names do:
   * the color's `-invert`, or black or white on a grey. On a CSS color, or
   * where `barProps` paints the bars with a `fill`, `fillOpacity` or
   * `opacity` of its own, the chart can't tell which text reads, so a label
   * inside the bar takes the chart's text color: check that it reads, and
   * where a `shape` or a stylesheet repaints the bars, which the chart can't
   * see. So a series whose Bulma color is given as a CSS color, such as
   * `var(--bulma-danger)`, draws the same bars with its labels in the chart's
   * text color.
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

/** The key a diverging chart stores the span of the series at `index` under. */
const divergingKey = (index: number) => `__bestaxDiverging${index}`;

/** The stack every series of a diverging chart joins, so they share a bar. */
const DIVERGING_STACK = '__bestaxDiverging';

/**
 * Each row with every series' span across zero added, from the zero side
 * out, under `divergingKey`: the first half of the series below zero, the
 * one nearest the middle against it, the second half above it the same way,
 * and an odd middle series across it, half on each side. A value is drawn by
 * its size, one that isn't a finite number takes no room, as a missing one
 * doesn't, and nor does a hidden series, so the rest close up toward zero. With `percent`, each span is a share of the row's shown total.
 * Recharts draws a span of two numbers where it lies, even in a stack, so
 * the bars share one place in the category without stacking on each other.
 */
const divergingRows = (
  data: readonly ChartRow[],
  series: readonly BarChartSeries[],
  hidden: readonly string[],
  percent: boolean
): ChartRow[] => {
  const count = series.length;
  const half = Math.floor(count / 2);
  return data.map(row => {
    const sizes = series.map(item => {
      const size = Math.abs(Number(readKey(row, item.name)));
      return hidden.includes(item.name) || !Number.isFinite(size) ? 0 : size;
    });
    const total = sizes.reduce((sum, size) => sum + size, 0);
    const unit = percent ? (total ? 1 / total : 0) : 1;
    // The middle series, with an odd count, reaches half its size each way.
    const middle = count % 2 ? sizes[half] / 2 : 0;
    const spans: ChartRow = {};
    if (count % 2) spans[divergingKey(half)] = [-middle * unit, middle * unit];
    let below = -middle;
    for (let index = half - 1; index >= 0; index -= 1) {
      spans[divergingKey(index)] = [
        below * unit,
        (below - sizes[index]) * unit,
      ];
      below -= sizes[index];
    }
    let above = middle;
    for (let index = count - half; index < count; index += 1) {
      spans[divergingKey(index)] = [
        above * unit,
        (above + sizes[index]) * unit,
      ];
      above += sizes[index];
    }
    return { ...row, ...spans };
  });
};

/**
 * The `BarChart` component draws values as bars, one group per category, side by side, stacked, as shares of a whole, as a waterfall or diverging from zero.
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
    const diverging = type === 'diverging' || type === 'diverging-percent';
    const percent = type === 'percent' || type === 'diverging-percent';
    // A diverging chart's series all run out from one zero, on one axis.
    const rightAxis = hasRightYAxis && !diverging;
    const { format, rightFormat, formatOf } = useCartesianFormat({
      valueFormatter,
      unit,
      rightValueFormatter,
      rightUnit,
      hasRightYAxis: rightAxis,
      orientation,
    });
    const formatPercent = usePercentFormat();
    const [hidden, toggle] = useHiddenSeries({
      hiddenSeries,
      defaultHiddenSeries,
      onHiddenSeriesChange,
    });
    // Each series' color as given, which its labels are picked to read on,
    // and as drawn.
    const colorNames = seriesColorNames(series);
    const colors = colorNames.map(resolveColor);
    const waterfall = type === 'waterfall';
    const drawn = waterfall ? series.slice(0, 1) : series;
    const rows: readonly ChartRow[] =
      waterfall && drawn[0]
        ? waterfallRows(data, drawn[0].name)
        : diverging
          ? divergingRows(data, drawn, hidden, percent)
          : data;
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
            const { active, payload } = props;
            const row = payload?.[0]?.payload as ChartRow | undefined;
            if (!active || !row) return null;
            const step = drawn[0];
            const value = readKey(row, step.name);
            return (
              <ChartTooltip
                placement={props}
                title={tooltipTitle(props, tooltipProps?.labelFormatter)}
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
        : rowsTooltip(
            drawn,
            colors,
            hidden,
            formatOf,
            [],
            tooltipProps?.labelFormatter
          );
    const stackId = (item: BarChartSeries) => {
      if (diverging) return DIVERGING_STACK;
      return type === 'stacked' || type === 'percent'
        ? (item.stackId ?? 'stack')
        : item.stackId;
    };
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

    const animation = useSteadyAnimation(data, [
      dataKey,
      series,
      hidden,
      orientation,
      width,
      height,
      hasXAxis,
      hasYAxis,
      xAxisProps,
      yAxisProps,
      hasRightYAxis,
      rightYAxisProps,
      chartProps,
      type,
      barProps,
      referenceLines,
    ]);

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
              hasRightYAxis: rightAxis,
              rightYAxisLabel,
              rightYAxisProps,
              referenceLines,
              hasTooltip,
              tooltipProps,
              formatValueTick: value => {
                // A diverging chart's axis reads a distance from zero.
                const tick = diverging ? Math.abs(Number(value)) : value;
                return percent ? formatPercent(Number(tick)) : format(tick);
              },
              formatRightTick: value =>
                percent ? formatPercent(Number(value)) : rightFormat(value),
              tooltipContent,
              cursor: 'band',
            })}
            {drawn.map((item, index) => (
              <Bar
                key={item.name}
                dataKey={
                  waterfall
                    ? WATERFALL_KEY
                    : diverging
                      ? divergingKey(index)
                      : item.name
                }
                name={seriesLabel(item)}
                fill={colors[index]}
                stackId={stackId(item)}
                yAxisId={seriesAxisId(item, rightAxis, orientation)}
                hide={hidden.includes(item.name)}
                {...barProps}
                {...animation.animate(item.name, barProps)}
              >
                {waterfall
                  ? rows.map((row, rowIndex) => (
                      <Cell key={rowIndex} fill={stepColor(row)} />
                    ))
                  : null}
                {showLabels ? (
                  // A stacked bar's label goes inside its own slice, since
                  // above it would sit on the slice stacked on top, and so
                  // takes a color readable on the slice's.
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
                    fill={barLabelFill(
                      stacked(item),
                      colorNames[index],
                      barProps
                    )}
                  />
                ) : null}
              </Bar>
            ))}
            {animation.watch}
            {children}
          </RechartsBarChart>
        )}
      </ChartFrame>
    );
  }
);
BarChart.displayName = 'BarChart';
