import React, { forwardRef } from 'react';
import {
  Area,
  AreaChart as RechartsAreaChart,
  Dot,
  usePlotArea,
  useXAxisScale,
  useYAxisScale,
  type AreaProps,
  type TooltipContentProps,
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
import { resolveColor, type ChartColor } from '../internal/colors';
import { usePercentFormat } from '../internal/format';
import { readKey } from '../internal/keys';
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
  ChartBand,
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
   * How thick each series' edge is, in pixels. A band's edges take
   * `bandProps`.
   * @defaultValue 2
   */
  strokeWidth?: number | undefined;
  /**
   * How opaque each series' fill is, from 0 to 1. With `hasGradient`, it's
   * the opacity the fade starts from. A band's fill takes `bandProps`.
   * @defaultValue 0.2
   */
  fillOpacity?: number | undefined;
  /**
   * Fades each series' fill from `fillOpacity` at its top to nothing at its
   * bottom, or from its right to its left when the chart runs vertically, so
   * an area of positive values is strongest along its edge and fades toward
   * the axis. Without it, the fill is one flat color. A `split` chart always
   * fills flat, in its two colors, and so does every band.
   * @defaultValue true
   */
  hasGradient?: boolean;
  /**
   * Shaded ranges around series, such as a forecast's spread or a 50% and a
   * 90% range around a median. Each names its series, its lower and upper
   * keys, and a label. A band is drawn at the values its keys hold, so a
   * stacked series, drawn on top of the ones below it, takes none, however
   * it's stacked: by `type`, its own `stackId`, or one in `areaProps`.
   */
  bands?: ChartBand[] | undefined;
  /**
   * Props passed to every series' Recharts `Area`, after the chart's own, such
   * as `baseValue`. A band's `Area` takes `bandProps`.
   */
  areaProps?: Partial<Omit<AreaProps<ChartRow, unknown>, 'ref'>> | undefined;
  /**
   * Props passed to the Recharts `Area` each band is drawn with, after the
   * chart's own, such as `fillOpacity`.
   */
  bandProps?: Partial<Omit<AreaProps<ChartRow, unknown>, 'ref'>> | undefined;
  /** Props passed to Recharts' `AreaChart`, after the chart's own, such as `margin`. */
  chartProps?:
    Partial<React.ComponentProps<typeof RechartsAreaChart>> | undefined;
}

interface SplitGradientProps {
  /** The gradient's id, which the split series' fill and stroke name. */
  id: string;
  /** Whether the chart runs vertically, its values across. */
  vertical: boolean;
  /** The color above zero. */
  above: string;
  /** The color below zero. */
  below: string;
  /** The value axis the split series is drawn against. */
  yAxisId: 'right' | undefined;
}

/**
 * A split chart's two colors, meeting at zero. Drawn inside the Recharts
 * chart so it can read the value axis' scale: the gradient lies over the plot
 * area in its own pixels, and its stop sits where the axis puts zero. A
 * gradient sized to the area's own box would put the stop off zero whenever
 * the box and the data's range differ, as they do for a curve that overshoots
 * its points, and would paint nothing on a flat line.
 */
function SplitGradient({
  id,
  vertical,
  above,
  below,
  yAxisId,
}: SplitGradientProps) {
  const plot = usePlotArea();
  const xScale = useXAxisScale();
  const yScale = useYAxisScale(yAxisId);
  const zero = (vertical ? xScale : yScale)?.(0);
  if (!plot || zero === undefined) return null;
  // Larger values lie up the chart, or to the right of a vertical one, so the
  // gradient runs from that end, and its stop is zero's distance from it.
  const span = vertical
    ? { x1: plot.x + plot.width, y1: 0, x2: plot.x, y2: 0 }
    : { x1: 0, y1: plot.y, x2: 0, y2: plot.y + plot.height };
  const length = vertical ? plot.width : plot.height;
  const fromStart = vertical ? plot.x + plot.width - zero : zero - plot.y;
  const offset = Math.min(1, Math.max(0, fromStart / length));
  return (
    <defs>
      <linearGradient id={id} gradientUnits="userSpaceOnUse" {...span}>
        <stop offset={offset} stopColor={above} />
        <stop offset={offset} stopColor={below} />
      </linearGradient>
    </defs>
  );
}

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
      fill={Number(readKey(payload, name)) < 0 ? below : above}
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
      areaProps,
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
    const formatPercent = usePercentFormat();
    const defsId = useDefsId('area');
    const bandRanges = useBandRanges();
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
    // A split series draws its fill and edge in the two colors.
    const colors = split ? drawn.map(() => splitFill) : seriesColors(series);
    const gradient = hasGradient && !split;
    const stackId = (item: AreaChartSeries) =>
      type === 'stacked' || type === 'percent'
        ? (item.stackId ?? 'stack')
        : item.stackId;
    // A series is stacked by the chart's type, its own `stackId`, or one
    // `areaProps` gives every series' Area, which it spreads last.
    const isStacked = (item: AreaChartSeries) =>
      stackId(item) !== undefined || areaProps?.stackId !== undefined;
    // The bands around a series drawn at its own values: one the chart draws,
    // and doesn't stack.
    const shownBands = (bands ?? []).filter(band =>
      drawn.some(item => item.name === band.series && !isStacked(item))
    );
    // Each gradient spans its area's own box: down it, or from right to left
    // when the chart runs vertically, so the larger values come first.
    const direction = vertical
      ? { x1: 1, y1: 0, x2: 0, y2: 0 }
      : { x1: 0, y1: 0, x2: 0, y2: 1 };

    // The series a split chart draws, if it has one. Without one, its
    // children can still draw marks to hover.
    const splitSeries = split ? drawn[0] : undefined;

    // A split tooltip colors its swatch by the sign of the series' value.
    // Without a series there's no value to sign, so the chart takes the
    // tooltip the other types draw, which with no series is the category alone.
    const tooltipContent = splitSeries
      ? (props: TooltipContentProps) => {
          const row = props.payload?.[0]?.payload as ChartRow | undefined;
          // Recharts asks for the tooltip with no row while nothing is hovered.
          const sign =
            row && Number(readKey(row, splitSeries.name)) < 0 ? below : above;
          return rowsTooltip(
            drawn,
            [sign],
            hidden,
            formatOf,
            shownBands,
            tooltipProps?.labelFormatter
          )(props);
        }
      : rowsTooltip(
          drawn,
          colors,
          hidden,
          formatOf,
          shownBands,
          tooltipProps?.labelFormatter
        );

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
      curveType,
      areaProps,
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
          drawn,
          categoryLabel(orientation, dataKey, xAxisLabel, yAxisLabel),
          formatOf,
          shownBands
        )}
        legend={
          hasLegend
            ? {
                // The swatch is an svg of its own, outside the plot the split
                // gradient lies over, so it's drawn in two plain halves.
                items: split
                  ? legendItems(drawn, [above]).map(item => ({
                      ...item,
                      split: [above, below] as [string, string],
                    }))
                  : legendItems(drawn, colors),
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
            {gradient ? (
              <defs>
                {drawn.map((item, index) => (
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
                ))}
              </defs>
            ) : null}
            {splitSeries ? (
              <SplitGradient
                id={`${defsId}-split`}
                vertical={vertical}
                above={above}
                below={below}
                yAxisId={seriesAxisId(splitSeries, hasRightYAxis, orientation)}
              />
            ) : null}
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
              cursor: 'line',
            })}
            {bandAreas({
              series: drawn,
              colors,
              bands: shownBands,
              rangeOf: bandRanges,
              hidden,
              curveOf: item => item.curveType ?? curveType,
              axisOf: item => seriesAxisId(item, hasRightYAxis, orientation),
              connectNulls,
              bandProps,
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
                  {...animation.animate(item.name, areaProps)}
                >
                  {showLabels
                    ? pointLabels(
                        item.name,
                        orientation,
                        formatOf(item),
                        categoryAxisId(orientation, xAxisProps, yAxisProps)
                      )
                    : null}
                </Area>
              );
            })}
            {animation.watch}
            {children}
          </RechartsAreaChart>
        )}
      </ChartFrame>
    );
  }
);
AreaChart.displayName = 'AreaChart';
