import React, { forwardRef } from 'react';
import {
  Area,
  Bar,
  ComposedChart as RechartsComposedChart,
  Line,
  type AreaProps,
  type BarProps,
  type LineProps,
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
  useCartesianFormat,
  verticalKeys,
} from '../internal/cartesian';
import {
  FittedLabelList,
  barLabelFill,
  type BarLabelFit,
} from '../internal/barLabels';
import { resolveColor } from '../internal/colors';
import {
  activePointDot,
  pointDot,
  pointLabels,
  type ChartCurveType,
} from '../internal/lines';
import type {
  CartesianChartProps,
  CartesianChartSeries,
  ChartRow,
} from '../types';

/** One series of a composed chart, drawn as bars, a line or an area. */
export interface ComposedChartSeries extends CartesianChartSeries {
  /**
   * How the series is drawn: as `bar`s, a `line` or an `area`.
   * @defaultValue 'line'
   */
  type?: 'bar' | 'line' | 'area' | undefined;
  /**
   * How a line or an area's edge runs between its points. Defaults to the
   * chart's `curveType`. Bars ignore it.
   */
  curveType?: ChartCurveType | undefined;
  /**
   * Draws a line or an area's edge dashed, as an SVG `stroke-dasharray` such
   * as `5 5`: the length of each dash, then of each gap. Bars ignore it.
   */
  strokeDasharray?: string | undefined;
  /**
   * Bars, or areas, with the same `stackId` stack one on another. Lines
   * ignore it.
   */
  stackId?: string | undefined;
}

/**
 * Props for the ComposedChart component. The helper props, the other
 * attributes and the `ref` land on its root `<figure>`.
 *
 * @extraProp {React.Ref<HTMLElement>} [ref] - Ref forwarded to the root `<figure>`.
 */
export interface ComposedChartProps extends CartesianChartProps {
  /** The series to draw, in order, each as bars, a line or an area. */
  series: ComposedChartSeries[];
  /**
   * How every line and area's edge runs between its points, unless its
   * series names its own.
   * @defaultValue 'monotone'
   */
  curveType?: ChartCurveType | undefined;
  /**
   * Draws a dot on each point of the lines. The point under the pointer or
   * keyboard focus is marked with a larger dot either way.
   * @defaultValue true
   */
  hasDots?: boolean;
  /**
   * Draws the lines and areas across a gap in the data, a row whose value is
   * missing or `null`, rather than breaking them there.
   * @defaultValue true
   */
  connectNulls?: boolean;
  /**
   * How thick each line and area's edge is, in pixels.
   * @defaultValue 2
   */
  strokeWidth?: number | undefined;
  /**
   * How opaque each area's fill is, from 0 to 1.
   * @defaultValue 0.2
   */
  fillOpacity?: number | undefined;
  /**
   * Writes each value on the chart: beside its bar or point, or inside a
   * stacked bar, whether a series' own `stackId` or one in `barProps` stacks
   * it. A label beside a bar or a point takes the chart's text color,
   * `--bulma-chart-text-color`. One inside a stacked bar takes a color
   * readable on its series' Bulma color in light and dark mode, as Treemap's
   * names do: the color's `-invert`, or black or white on a grey. On a CSS
   * color, or where `barProps` paints the bars with a `fill`, `fillOpacity`
   * or `opacity` of its own, the chart can't tell which text reads, so a
   * label inside the bar takes the chart's text color: check that it reads,
   * and where a `shape` or a stylesheet repaints the bars, which the chart
   * can't see. So a series whose Bulma color is given as a CSS color, such as
   * `var(--bulma-danger)`, draws the same bars with its labels in the chart's
   * text color. A value with no room is left out, so that neighboring labels
   * don't run together on a narrow chart: one wider than the step from its
   * point to the next along the category axis, than its bar's share of the
   * band, or than the stacked bar it's written in. The data table still gives
   * every value, and so does the tooltip where the chart has one.
   */
  showLabels?: boolean;
  /** Props passed to every Recharts `Bar`, after the chart's own, such as `radius`. */
  barProps?: Partial<Omit<BarProps, 'ref'>> | undefined;
  /** Props passed to every Recharts `Line`, after the chart's own, such as `dot`. */
  lineProps?: Partial<Omit<LineProps, 'ref'>> | undefined;
  /** Props passed to every Recharts `Area`, after the chart's own, such as `baseValue`. */
  areaProps?: Partial<Omit<AreaProps<ChartRow, unknown>, 'ref'>> | undefined;
  /** Props passed to Recharts' `ComposedChart`, after the chart's own, such as `barGap`. */
  chartProps?:
    Partial<React.ComponentProps<typeof RechartsComposedChart>> | undefined;
}

/**
 * The `ComposedChart` component draws several series against the same categories, each as bars, a line or an area, such as sales as bars with their trend as a line.
 *
 * It wraps Recharts' `ComposedChart` with Bulma colors, a legend that hides
 * and shows series, a tooltip in a Bulma box, and a data table that screen
 * readers read. The arrow keys move through the categories once the chart has
 * focus.
 *
 * @function
 * @param {ComposedChartProps} props - Props for the ComposedChart component.
 * @param {React.Ref<HTMLElement>} ref - Forwarded ref to the root `<figure>`.
 * @returns {JSX.Element} The rendered chart.
 *
 * @example
 * <ComposedChart
 *   label="Sales and target"
 *   data={[{ month: 'Jan', sales: 1200, target: 1000 }]}
 *   dataKey="month"
 *   series={[
 *     { name: 'sales', label: 'Sales', color: 'primary', type: 'bar' },
 *     { name: 'target', label: 'Target', color: 'danger', type: 'line' },
 *   ]}
 *   hasLegend
 * />
 */
export const ComposedChart = forwardRef<HTMLElement, ComposedChartProps>(
  (
    {
      data,
      dataKey,
      series,
      curveType = 'monotone',
      hasDots = true,
      connectNulls = true,
      strokeWidth = 2,
      fillOpacity = 0.2,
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
      lineProps,
      areaProps,
      chartProps,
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
    const [hidden, toggle] = useHiddenSeries({
      hiddenSeries,
      defaultHiddenSeries,
      onHiddenSeriesChange,
    });
    // Each series' color as given, which its labels are picked to read on,
    // and as drawn.
    const colorNames = seriesColorNames(series);
    const colors = colorNames.map(resolveColor);
    const vertical = orientation === 'vertical';
    // The axis the categories run along, which the labels measure against.
    const axisId = categoryAxisId(orientation, xAxisProps, yAxisProps);
    // The stack a bar series joins, as its Bar is given it: the one barProps
    // names for every bar series, where it names one, or else its own. Any
    // id but `undefined` stacks.
    const barStack = (item: ComposedChartSeries) =>
      barProps && 'stackId' in barProps ? barProps.stackId : item.stackId;
    const stackedBar = (item: ComposedChartSeries) =>
      barStack(item) !== undefined;
    // The shown bar series that stand side by side in a category: one per
    // stack, and one for each bar series in no stack. Lines and areas take
    // no room among the bars.
    const shownBars = series.filter(
      item => item.type === 'bar' && !hidden.includes(item.name)
    );
    const barFit: BarLabelFit = {
      format,
      axisId,
      slots: new Set(
        shownBars.map((item, index) => barStack(item) ?? `\u0000${index}`)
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
      curveType,
      barProps,
      lineProps,
      areaProps,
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
        table={rowsTable(
          data,
          dataKey,
          series,
          categoryLabel(orientation, dataKey, xAxisLabel, yAxisLabel),
          formatOf
        )}
        legend={
          hasLegend
            ? {
                items: legendItems(series, colors),
                hidden,
                onToggle: toggle,
                position: legendPosition,
              }
            : null
        }
        {...rest}
      >
        {surface => (
          <RechartsComposedChart
            data={data}
            layout={orientation}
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
              formatValueTick: format,
              formatRightTick: rightFormat,
              tooltipContent: rowsTooltip(
                series,
                colors,
                hidden,
                formatOf,
                [],
                tooltipProps?.labelFormatter
              ),
              // Recharts draws a ComposedChart's cursor as a line above
              // every mark, bars or not: it draws a band only in a BarChart.
              cursor: 'line',
            })}
            {series.map((item, index) => {
              const color = colors[index];
              // Its values are written as the axis it's drawn against writes them.
              const itemFormat = formatOf(item);
              const shared = {
                dataKey: item.name,
                name: seriesLabel(item),
                yAxisId: seriesAxisId(item, hasRightYAxis, orientation),
                hide: hidden.includes(item.name),
              };
              if (item.type === 'bar') {
                return (
                  <Bar
                    key={item.name}
                    {...shared}
                    fill={color}
                    stackId={item.stackId}
                    {...barProps}
                    {...animation.animate(item.name, barProps)}
                  >
                    {showLabels ? (
                      // A stacked bar's label goes inside its own slice,
                      // since above it would sit on the slice stacked on top,
                      // and so takes a color readable on the slice's.
                      <FittedLabelList
                        dataKey={item.name}
                        position={
                          stackedBar(item)
                            ? 'center'
                            : vertical
                              ? 'right'
                              : 'top'
                        }
                        formatter={itemFormat}
                        fit={{
                          ...barFit,
                          format: itemFormat,
                          inside: stackedBar(item),
                        }}
                        {...tickStyle}
                        fill={barLabelFill(
                          stackedBar(item),
                          colorNames[index],
                          barProps
                        )}
                      />
                    ) : null}
                  </Bar>
                );
              }
              const labels = showLabels
                ? pointLabels(item.name, orientation, itemFormat, axisId)
                : null;
              const stroke = {
                type: item.curveType ?? curveType,
                stroke: color,
                strokeWidth,
                strokeDasharray: item.strokeDasharray,
                activeDot: activePointDot(color),
                connectNulls,
              };
              if (item.type === 'area') {
                return (
                  <Area
                    key={item.name}
                    {...shared}
                    {...stroke}
                    fill={color}
                    fillOpacity={fillOpacity}
                    stackId={item.stackId}
                    dot={false}
                    {...areaProps}
                    {...animation.animate(item.name, areaProps)}
                  >
                    {labels}
                  </Area>
                );
              }
              return (
                <Line
                  key={item.name}
                  {...shared}
                  {...stroke}
                  dot={hasDots ? pointDot(color) : false}
                  {...lineProps}
                  {...animation.animate(item.name, lineProps)}
                >
                  {labels}
                </Line>
              );
            })}
            {animation.watch}
            {children}
          </RechartsComposedChart>
        )}
      </ChartFrame>
    );
  }
);
ComposedChart.displayName = 'ComposedChart';
