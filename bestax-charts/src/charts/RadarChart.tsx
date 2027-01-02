import React, { forwardRef } from 'react';
import {
  LabelList,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart as RechartsRadarChart,
  Tooltip,
  type PolarAngleAxisProps,
  type PolarGridProps,
  type PolarRadiusAxisProps,
  type RadarProps,
  type TooltipProps,
} from 'recharts';
import { useSteadyAnimation } from '../internal/animation';
import { ChartFrame, chartSize, useHiddenSeries } from '../internal/ChartFrame';
import {
  legendItems,
  rowsTable,
  rowsTooltip,
  seriesColors,
  seriesLabel,
  tickStyle,
} from '../internal/cartesian';
import { chartTokens } from '../internal/colors';
import { useChartFormat } from '../internal/format';
import type {
  ChartBaseProps,
  ChartLegendProps,
  ChartRow,
  ChartSeries,
} from '../types';

/** One series of a radar chart: a shape drawn through its value at each category. */
export interface RadarChartSeries extends ChartSeries {
  /**
   * How opaque its fill is, from 0 to 1, in place of the chart's
   * `fillOpacity`.
   */
  fillOpacity?: number | undefined;
  /**
   * Dashes its outline, as an SVG `stroke-dasharray` such as `'4 4'`.
   * Dashing some series tells them apart by more than color. The legend
   * shows only the color, so say which series is dashed in its `label` or
   * the chart's `description`.
   */
  strokeDasharray?: string | undefined;
}

/**
 * Props for the RadarChart component. The helper props, the other attributes
 * and the `ref` land on its root `<figure>`.
 *
 * @extraProp {React.Ref<HTMLElement>} [ref] - Ref forwarded to the root `<figure>`.
 */
export interface RadarChartProps extends ChartBaseProps, ChartLegendProps {
  /** The rows to draw: one per category around the chart, with a key per series. */
  data: readonly ChartRow[];
  /**
   * The key of `data` that holds each row's category, such as `skill`,
   * written around the chart. A key with dots or brackets, such as
   * `skill.name`, reads a nested value, as Recharts does, unless a row has
   * that key itself.
   */
  dataKey: string;
  /** The series to draw, in order. */
  series: RadarChartSeries[];
  /**
   * The grid's shape: rings with a corner at each category (`polygon`),
   * round rings (`circle`), or none.
   */
  grid?: 'polygon' | 'circle' | 'none' | undefined;
  /** Writes the categories around the chart. */
  hasAngleAxis?: boolean;
  /** Draws the value scale, up from the center to the first category. */
  hasRadiusAxis?: boolean;
  /** Draws a dot at each value. */
  hasDots?: boolean;
  /**
   * How opaque each series' fill is, from 0 for an outline alone to 1. A
   * series' own `fillOpacity` wins.
   */
  fillOpacity?: number | undefined;
  /** Writes each value on the chart beside its point. */
  showLabels?: boolean;
  /**
   * What the categories are, such as "Skill". It heads the data table's first
   * column, which uses `dataKey` without one. The chart draws no title for
   * it.
   */
  angleAxisLabel?: string | undefined;
  /** Props passed to Recharts' `PolarGrid`, after the chart's own. */
  gridProps?: Partial<PolarGridProps> | undefined;
  /** Props passed to Recharts' `PolarAngleAxis`, after the chart's own. */
  angleAxisProps?: Partial<PolarAngleAxisProps> | undefined;
  /**
   * Props passed to Recharts' `PolarRadiusAxis`, after the chart's own, such
   * as `domain`.
   */
  radiusAxisProps?: Partial<PolarRadiusAxisProps> | undefined;
  /** Props passed to every Recharts `Radar`, after the chart's own. */
  radarProps?: Partial<RadarProps> | undefined;
  /**
   * Props passed to Recharts' `RadarChart`, after the chart's own, such as
   * `outerRadius`.
   */
  chartProps?:
    Partial<React.ComponentProps<typeof RechartsRadarChart>> | undefined;
  /** Props passed to Recharts' `Tooltip`, after the chart's own. */
  tooltipProps?: Partial<TooltipProps> | undefined;
}

/**
 * The `RadarChart` component draws each series as a shape through its values on spokes, one spoke per category, to compare a few measures at a glance.
 *
 * It wraps Recharts' `RadarChart` with Bulma colors, a legend that hides and
 * shows series, a tooltip in a Bulma box, and a data table that screen
 * readers read. The arrow keys move around the categories once the chart has
 * focus.
 *
 * @function
 * @param {RadarChartProps} props - Props for the RadarChart component.
 * @param {React.Ref<HTMLElement>} ref - Forwarded ref to the root `<figure>`.
 * @returns {JSX.Element} The rendered chart.
 *
 * @example
 * <RadarChart
 *   label="Player skills"
 *   data={[
 *     { skill: 'Speed', ana: 80, ben: 60 },
 *     { skill: 'Power', ana: 50, ben: 90 },
 *     { skill: 'Range', ana: 70, ben: 40 },
 *   ]}
 *   dataKey="skill"
 *   series={[
 *     { name: 'ana', label: 'Ana', color: 'primary' },
 *     { name: 'ben', label: 'Ben', color: 'info' },
 *   ]}
 *   hasLegend
 * />
 */
export const RadarChart = forwardRef<HTMLElement, RadarChartProps>(
  (
    {
      data,
      dataKey,
      series,
      grid = 'polygon',
      gridProps,
      hasAngleAxis = true,
      hasRadiusAxis = false,
      hasDots = false,
      fillOpacity = 0.25,
      showLabels = false,
      angleAxisLabel,
      angleAxisProps,
      radiusAxisProps,
      hasTooltip = true,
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
      radarProps,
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
    const axisLine = { stroke: chartTokens.axis };

    const animation = useSteadyAnimation(data, [
      dataKey,
      series,
      hidden,
      width,
      height,
      angleAxisProps,
      radiusAxisProps,
      radarProps,
      chartProps,
    ]);

    return (
      <ChartFrame
        ref={ref}
        label={label}
        description={description}
        table={rowsTable(
          data,
          dataKey,
          series,
          angleAxisLabel ?? dataKey,
          () => format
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
          <RechartsRadarChart
            data={data}
            {...surface}
            {...chartSize(width, height)}
            {...chartProps}
          >
            {grid === 'none' ? null : (
              <PolarGrid
                gridType={grid}
                stroke={chartTokens.grid}
                {...gridProps}
              />
            )}
            {/* Recharts' polar axes don't read `hide`, so a hidden axis is
                drawn with no ticks and no line. It stays in the chart, where
                its settings, such as a domain, still count. */}
            <PolarAngleAxis
              dataKey={dataKey}
              tick={hasAngleAxis ? tickStyle : false}
              tickLine={false}
              axisLine={hasAngleAxis ? axisLine : false}
              axisLineType={grid === 'circle' ? 'circle' : 'polygon'}
              {...angleAxisProps}
            />
            <PolarRadiusAxis
              angle={90}
              tick={hasRadiusAxis ? tickStyle : false}
              tickLine={false}
              axisLine={hasRadiusAxis ? axisLine : false}
              tickFormatter={format}
              {...radiusAxisProps}
            />
            {hasTooltip ? (
              <Tooltip
                cursor={{ stroke: chartTokens.axis }}
                isAnimationActive={false}
                content={rowsTooltip(
                  series,
                  colors,
                  hidden,
                  () => format,
                  [],
                  tooltipProps?.labelFormatter
                )}
                {...tooltipProps}
              />
            ) : null}
            {series.map((item, index) => (
              <Radar
                key={item.name}
                dataKey={item.name}
                name={seriesLabel(item)}
                stroke={colors[index]}
                strokeWidth={2}
                strokeDasharray={item.strokeDasharray}
                fill={colors[index]}
                fillOpacity={item.fillOpacity ?? fillOpacity}
                dot={hasDots}
                activeDot={{ stroke: chartTokens.stroke }}
                hide={hidden.includes(item.name)}
                {...radarProps}
                {...animation.animate(item.name, radarProps)}
              >
                {showLabels ? (
                  <LabelList
                    dataKey={item.name}
                    formatter={format}
                    {...tickStyle}
                  />
                ) : null}
              </Radar>
            ))}
            {animation.watch}
            {children}
          </RechartsRadarChart>
        )}
      </ChartFrame>
    );
  }
);
RadarChart.displayName = 'RadarChart';
