import React, { forwardRef } from 'react';
import {
  ComposedChart as RechartsComposedChart,
  Line,
  LineChart as RechartsLineChart,
  type AreaProps,
  type LineProps,
} from 'recharts';
import { useSteadyAnimation } from '../internal/animation';
import { bandAreas, useBandRanges } from '../internal/bands';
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
  useCartesianFormat,
  verticalKeys,
} from '../internal/cartesian';
import {
  activePointDot,
  pointDot,
  pointLabels,
  type ChartCurveType,
} from '../internal/lines';
import type {
  CartesianChartProps,
  CartesianChartSeries,
  ChartBand,
  ChartRow,
} from '../types';

export type { ChartCurveType };

/** One series of a line chart: a line through its values. */
export interface LineChartSeries extends CartesianChartSeries {
  /** How this line runs between its points. Defaults to the chart's `curveType`. */
  curveType?: ChartCurveType | undefined;
  /**
   * Draws this line dashed, as an SVG `stroke-dasharray` such as `5 5`: the
   * length of each dash, then of each gap. A dashed line tells a series apart
   * by more than its color, such as a forecast beside the actuals.
   */
  strokeDasharray?: string | undefined;
}

/**
 * Props for the LineChart component. The helper props, the other attributes
 * and the `ref` land on its root `<figure>`.
 *
 * @extraProp {React.Ref<HTMLElement>} [ref] - Ref forwarded to the root `<figure>`.
 */
export interface LineChartProps extends CartesianChartProps {
  /** The series to draw, in order. */
  series: LineChartSeries[];
  /**
   * How every line runs between its points, unless its series names its own.
   * @defaultValue 'monotone'
   */
  curveType?: ChartCurveType | undefined;
  /**
   * Draws a dot on each point. The point under the pointer or keyboard focus
   * is marked with a larger dot either way.
   * @defaultValue true
   */
  hasDots?: boolean;
  /**
   * Draws a line across a gap in the data, a row whose value is missing or
   * `null`, rather than breaking it there.
   * @defaultValue true
   */
  connectNulls?: boolean;
  /**
   * How thick each line is, in pixels.
   * @defaultValue 2
   */
  strokeWidth?: number | undefined;
  /**
   * Shaded ranges around series, such as a forecast's spread or a 50% and a
   * 90% range around a median. Each names its series, its lower and upper
   * keys, and a label.
   */
  bands?: ChartBand[] | undefined;
  /** Props passed to every Recharts `Line`, after the chart's own, such as `dot`. */
  lineProps?: Partial<Omit<LineProps, 'ref'>> | undefined;
  /**
   * Props passed to the Recharts `Area` each band is drawn with, after the
   * chart's own, such as `fillOpacity`.
   */
  bandProps?: Partial<Omit<AreaProps<ChartRow, unknown>, 'ref'>> | undefined;
  /**
   * Props passed to Recharts' `LineChart`, after the chart's own, such as
   * `margin`. A chart with `bands` draws with Recharts' `ComposedChart`
   * instead, which takes the same props, since only it draws areas and
   * lines together.
   */
  chartProps?:
    Partial<React.ComponentProps<typeof RechartsLineChart>> | undefined;
}

/**
 * The `LineChart` component draws values as lines across the categories, one line per series, to show how they change.
 *
 * It wraps Recharts' `LineChart` with Bulma colors, a legend that hides and
 * shows series, a tooltip in a Bulma box, and a data table that screen
 * readers read. The arrow keys move through the categories once the chart has
 * focus.
 *
 * @function
 * @param {LineChartProps} props - Props for the LineChart component.
 * @param {React.Ref<HTMLElement>} ref - Forwarded ref to the root `<figure>`.
 * @returns {JSX.Element} The rendered chart.
 *
 * @example
 * <LineChart
 *   label="Monthly visitors"
 *   data={[{ month: 'Jan', desktop: 1200, mobile: 900 }]}
 *   dataKey="month"
 *   series={[
 *     { name: 'desktop', label: 'Desktop', color: 'primary' },
 *     { name: 'mobile', label: 'Mobile', color: 'info' },
 *   ]}
 *   hasLegend
 * />
 */
export const LineChart = forwardRef<HTMLElement, LineChartProps>(
  (
    {
      data,
      dataKey,
      series,
      curveType = 'monotone',
      hasDots = true,
      connectNulls = true,
      strokeWidth = 2,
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
      bands,
      lineProps,
      bandProps,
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
    const colors = seriesColors(series);
    const bandRanges = useBandRanges();
    // The bands around a series the chart draws.
    const shownBands = (bands ?? []).filter(band =>
      series.some(item => item.name === band.series)
    );
    // Recharts draws an area only in its AreaChart and ComposedChart, so a
    // chart with bands draws with the one that takes lines too. Without any
    // it keeps the LineChart it has always drawn with.
    const RechartsChart = shownBands.length
      ? RechartsComposedChart
      : RechartsLineChart;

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
      lineProps,
      referenceLines,
      bands,
      bandProps,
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
          formatOf,
          shownBands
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
          <RechartsChart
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
                shownBands,
                tooltipProps?.labelFormatter
              ),
              cursor: 'line',
            })}
            {bandAreas({
              series,
              colors,
              bands: shownBands,
              rangeOf: bandRanges,
              hidden,
              curveOf: item => item.curveType ?? curveType,
              axisOf: item => seriesAxisId(item, hasRightYAxis, orientation),
              connectNulls,
              bandProps,
            })}
            {series.map((item, index) => (
              <Line
                key={item.name}
                dataKey={item.name}
                name={seriesLabel(item)}
                type={item.curveType ?? curveType}
                stroke={colors[index]}
                strokeWidth={strokeWidth}
                strokeDasharray={item.strokeDasharray}
                dot={hasDots ? pointDot(colors[index]) : false}
                activeDot={activePointDot(colors[index])}
                connectNulls={connectNulls}
                yAxisId={seriesAxisId(item, hasRightYAxis, orientation)}
                hide={hidden.includes(item.name)}
                {...lineProps}
                {...animation.animate(item.name, lineProps)}
              >
                {showLabels
                  ? pointLabels(
                      item.name,
                      orientation,
                      formatOf(item),
                      categoryAxisId(orientation, xAxisProps, yAxisProps)
                    )
                  : null}
              </Line>
            ))}
            {animation.watch}
            {children}
          </RechartsChart>
        )}
      </ChartFrame>
    );
  }
);
LineChart.displayName = 'LineChart';
