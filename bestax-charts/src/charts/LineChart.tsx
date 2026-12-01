import React, { forwardRef } from 'react';
import { Line, LineChart as RechartsLineChart, type LineProps } from 'recharts';
import { ChartFrame, chartSize, useHiddenSeries } from '../internal/ChartFrame';
import {
  cartesianParts,
  categoryLabel,
  legendItems,
  rowsTable,
  rowsTooltip,
  seriesAxisId,
  seriesColors,
  seriesLabel,
} from '../internal/cartesian';
import { useChartFormat } from '../internal/format';
import {
  activePointDot,
  pointDot,
  pointLabels,
  type ChartCurveType,
} from '../internal/lines';
import type { CartesianChartProps, CartesianChartSeries } from '../types';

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
  /** Props passed to every Recharts `Line`, after the chart's own, such as `dot`. */
  lineProps?: Partial<Omit<LineProps, 'ref'>> | undefined;
  /** Props passed to Recharts' `LineChart`, after the chart's own, such as `margin`. */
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
      lineProps,
      chartProps,
      label,
      description,
      children,
      ...rest
    },
    ref
  ) => {
    const format = useChartFormat(valueFormatter, unit);
    const [hidden, toggle] = useHiddenSeries({
      hiddenSeries,
      defaultHiddenSeries,
      onHiddenSeriesChange,
    });
    const colors = seriesColors(series);

    return (
      <ChartFrame
        ref={ref}
        label={label}
        description={description}
        table={rowsTable(
          data,
          dataKey,
          series,
          categoryLabel(orientation, dataKey, xAxisLabel, yAxisLabel),
          format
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
          <RechartsLineChart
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
              tooltipContent: rowsTooltip(series, colors, hidden, format),
              cursor: 'line',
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
              >
                {showLabels
                  ? pointLabels(item.name, orientation, format)
                  : null}
              </Line>
            ))}
            {children}
          </RechartsLineChart>
        )}
      </ChartFrame>
    );
  }
);
LineChart.displayName = 'LineChart';
