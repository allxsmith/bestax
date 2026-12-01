import React, { forwardRef } from 'react';
import {
  Area,
  AreaChart as RechartsAreaChart,
  Dot,
  type AreaProps,
  type TooltipContentProps,
} from 'recharts';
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
import { resolveColor, type ChartColor } from '../internal/colors';
import { useChartFormat, usePercentFormat } from '../internal/format';
import {
  activePointDot,
  pointDot,
  pointLabels,
  useDefsId,
  type ChartCurveType,
} from '../internal/lines';
import type {
  CartesianChartProps,
  CartesianChartSeries,
  ChartRow,
} from '../types';

/** One series of an area chart: a line through its values, filled down to the axis. */
export interface AreaChartSeries extends CartesianChartSeries {
  /** How this area's edge runs between its points. Defaults to the chart's `curveType`. */
  curveType?: ChartCurveType | undefined;
  /**
   * Draws this area's edge dashed, as an SVG `stroke-dasharray` such as
   * `5 5`: the length of each dash, then of each gap.
   */
  strokeDasharray?: string | undefined;
  /**
   * Areas with the same `stackId` stack one on another, so a default chart
   * can stack some series and not others. With `stacked` and `percent`, a
   * series without one stacks with the rest.
   */
  stackId?: string | undefined;
}

/**
 * Props for the AreaChart component. The helper props, the other attributes
 * and the `ref` land on its root `<figure>`.
 *
 * @extraProp {React.Ref<HTMLElement>} [ref] - Ref forwarded to the root `<figure>`.
 */
export interface AreaChartProps extends CartesianChartProps {
  /** The series to draw, in order. */
  series: AreaChartSeries[];
  /**
   * How the series share the chart. `default` draws each area from the axis,
   * one over another, `stacked` one on another, and `percent` stacked to the
   * same height, each a share of its category's total. `split` draws the
   * first series alone, in one color above zero and another below it, from
   * `splitColors`.
   * @defaultValue 'default'
   */
  type?: 'default' | 'stacked' | 'percent' | 'split' | undefined;
  /**
   * The colors a `split` chart draws its series in: above zero, then below
   * it. The series' own `color` isn't used.
   * @defaultValue ['success', 'danger']
   */
  splitColors?: [ChartColor, ChartColor] | undefined;
  /**
   * How every area's edge runs between its points, unless its series names
   * its own.
   * @defaultValue 'monotone'
   */
  curveType?: ChartCurveType | undefined;
  /**
   * Draws a dot on each point. The point under the pointer or keyboard focus
   * is marked with a dot either way.
   */
  hasDots?: boolean;
  /**
   * Draws an area across a gap in the data, a row whose value is missing or
   * `null`, rather than breaking it there.
   * @defaultValue true
   */
  connectNulls?: boolean;
  /**
   * How thick each area's edge is, in pixels.
   * @defaultValue 2
   */
  strokeWidth?: number | undefined;
  /**
   * How opaque each area's fill is, from 0 to 1. With `hasGradient`, it's
   * the opacity the fade starts from.
   * @defaultValue 0.2
   */
  fillOpacity?: number | undefined;
  /**
   * Fades each area's fill from `fillOpacity` at its top to nothing at its
   * bottom, or from its right to its left when the chart runs vertically, so
   * an area of positive values is strongest along its edge and fades toward
   * the axis. Without it, the fill is one flat color. A `split` chart always
   * fills flat, in its two colors.
   * @defaultValue true
   */
  hasGradient?: boolean;
  /** Props passed to every Recharts `Area`, after the chart's own, such as `baseValue`. */
  areaProps?: Partial<Omit<AreaProps<ChartRow, unknown>, 'ref'>> | undefined;
  /** Props passed to Recharts' `AreaChart`, after the chart's own, such as `margin`. */
  chartProps?:
    Partial<React.ComponentProps<typeof RechartsAreaChart>> | undefined;
}

/**
 * Where a split chart's colors meet: zero's place down the span of `values`,
 * from 0 at the top (the largest) to 1 at the bottom (the smallest).
 */
const zeroOffset = (values: number[]) => {
  const max = Math.max(...values);
  const min = Math.min(...values);
  if (max <= 0) return 0;
  if (min >= 0) return 1;
  return max / (max - min);
};

/** The numbers `name` holds in `data`, gaps and text left out. */
const numbersOf = (data: readonly ChartRow[], name: string) =>
  data.flatMap(row =>
    typeof row[name] === 'number' && Number.isFinite(row[name])
      ? [row[name] as number]
      : []
  );

/**
 * A point's dot in `above` or `below`, by the sign of its row's value, for a
 * split chart's dots and active dot.
 */
const signedDot =
  (
    name: string,
    above: string,
    below: string,
    dot: ReturnType<typeof pointDot>,
    className?: string
  ) =>
  ({
    cx,
    cy,
    payload,
  }: {
    cx?: number | undefined;
    cy?: number | undefined;
    payload?: ChartRow;
  }) => (
    <Dot
      className={className}
      cx={cx}
      cy={cy}
      {...dot}
      fill={Number(payload?.[name]) < 0 ? below : above}
    />
  );

/**
 * The `AreaChart` component draws values as filled areas across the categories, one over another, stacked, as shares of a whole or split in two colors at zero.
 *
 * It wraps Recharts' `AreaChart` with Bulma colors, a legend that hides and
 * shows series, a tooltip in a Bulma box, and a data table that screen
 * readers read. The arrow keys move through the categories once the chart has
 * focus.
 *
 * @function
 * @param {AreaChartProps} props - Props for the AreaChart component.
 * @param {React.Ref<HTMLElement>} ref - Forwarded ref to the root `<figure>`.
 * @returns {JSX.Element} The rendered chart.
 *
 * @example
 * <AreaChart
 *   label="Monthly visitors"
 *   data={[{ month: 'Jan', desktop: 1200, mobile: 900 }]}
 *   dataKey="month"
 *   series={[
 *     { name: 'desktop', label: 'Desktop', color: 'primary' },
 *     { name: 'mobile', label: 'Mobile', color: 'info' },
 *   ]}
 *   type="stacked"
 *   hasLegend
 * />
 */
export const AreaChart = forwardRef<HTMLElement, AreaChartProps>(
  (
    {
      data,
      dataKey,
      series,
      type = 'default',
      splitColors = ['success', 'danger'],
      curveType = 'monotone',
      hasDots = false,
      connectNulls = true,
      strokeWidth = 2,
      fillOpacity = 0.2,
      hasGradient = true,
      orientation = 'horizontal',
      grid = 'horizontal',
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
      areaProps,
      chartProps,
      label,
      description,
      children,
      ...rest
    },
    ref
  ) => {
    const format = useChartFormat(valueFormatter, unit);
    const formatPercent = usePercentFormat();
    const defsId = useDefsId('area');
    const [hidden, toggle] = useHiddenSeries({
      hiddenSeries,
      defaultHiddenSeries,
      onHiddenSeriesChange,
    });
    const vertical = orientation === 'vertical';
    const split = type === 'split';
    const drawn = split ? series.slice(0, 1) : series;
    const above = resolveColor(splitColors[0]);
    const below = resolveColor(splitColors[1]);
    const splitFill = `url(#${defsId}-split)`;
    // A split series draws in its two colors, so its legend swatch takes the
    // same gradient.
    const colors = split ? drawn.map(() => splitFill) : seriesColors(series);
    const gradient = hasGradient && !split;
    const stackId = (item: AreaChartSeries) =>
      type === 'stacked' || type === 'percent'
        ? (item.stackId ?? 'stack')
        : item.stackId;
    // Each gradient spans its area's own box: down it, or from right to left
    // when the chart runs vertically, so the larger values come first.
    const direction = vertical
      ? { x1: 1, y1: 0, x2: 0, y2: 0 }
      : { x1: 0, y1: 0, x2: 0, y2: 1 };
    const splitOffset = drawn[0]
      ? zeroOffset(numbersOf(data, drawn[0].name))
      : 1;

    const tooltipContent = split
      ? (props: TooltipContentProps) => {
          const row = props.payload?.[0]?.payload as ChartRow | undefined;
          const sign = Number(row?.[drawn[0].name]) < 0 ? below : above;
          return rowsTooltip(drawn, [sign], hidden, format)(props);
        }
      : rowsTooltip(drawn, colors, hidden, format);

    return (
      <ChartFrame
        ref={ref}
        label={label}
        description={description}
        table={rowsTable(
          data,
          dataKey,
          drawn,
          categoryLabel(orientation, dataKey, xAxisLabel, yAxisLabel),
          format
        )}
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
          <RechartsAreaChart
            data={data}
            layout={orientation}
            stackOffset={type === 'percent' ? 'expand' : undefined}
            {...surface}
            {...chartSize(width, height)}
            {...chartProps}
          >
            {split || gradient ? (
              <defs>
                {split ? (
                  <linearGradient id={`${defsId}-split`} {...direction}>
                    <stop offset={splitOffset} stopColor={above} />
                    <stop offset={splitOffset} stopColor={below} />
                  </linearGradient>
                ) : null}
                {gradient
                  ? drawn.map((item, index) => (
                      <linearGradient
                        key={item.name}
                        id={`${defsId}-${index}`}
                        {...direction}
                      >
                        <stop
                          offset={0}
                          stopColor={colors[index]}
                          stopOpacity={fillOpacity}
                        />
                        <stop
                          offset={1}
                          stopColor={colors[index]}
                          stopOpacity={0}
                        />
                      </linearGradient>
                    ))
                  : null}
              </defs>
            ) : null}
            {cartesianParts({
              dataKey,
              orientation,
              grid,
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
              tooltipContent,
              cursor: 'line',
            })}
            {drawn.map((item, index) => {
              const color = colors[index];
              return (
                <Area
                  key={item.name}
                  dataKey={item.name}
                  name={seriesLabel(item)}
                  type={item.curveType ?? curveType}
                  stroke={color}
                  strokeWidth={strokeWidth}
                  strokeDasharray={item.strokeDasharray}
                  fill={gradient ? `url(#${defsId}-${index})` : color}
                  fillOpacity={gradient ? 1 : fillOpacity}
                  stackId={stackId(item)}
                  dot={
                    !hasDots
                      ? false
                      : split
                        ? signedDot(
                            item.name,
                            above,
                            below,
                            pointDot(above),
                            'recharts-area-dot'
                          )
                        : pointDot(color)
                  }
                  activeDot={
                    split
                      ? signedDot(
                          item.name,
                          above,
                          below,
                          activePointDot(above)
                        )
                      : activePointDot(color)
                  }
                  connectNulls={connectNulls}
                  yAxisId={seriesAxisId(item, hasRightYAxis, orientation)}
                  hide={hidden.includes(item.name)}
                  {...areaProps}
                >
                  {showLabels
                    ? pointLabels(item.name, orientation, format)
                    : null}
                </Area>
              );
            })}
            {children}
          </RechartsAreaChart>
        )}
      </ChartFrame>
    );
  }
);
AreaChart.displayName = 'AreaChart';
