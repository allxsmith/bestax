import React, { forwardRef } from 'react';
import { useNumberFormat } from '@allxsmith/bestax-bulma';
import {
  CartesianGrid,
  Scatter,
  ScatterChart as RechartsScatterChart,
  Symbols,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
  type CartesianGridProps,
  type ScatterProps,
  type ScatterShapeProps,
  type TooltipContentProps,
  type TooltipProps,
  type XAxisProps,
  type YAxisProps,
  type ZAxisProps,
} from 'recharts';
import { ChartFrame, chartSize, useHiddenSeries } from '../internal/ChartFrame';
import {
  legendItems,
  referenceLineElements,
  seriesColors,
  seriesLabel,
  tickStyle,
  xAxisTitle,
  yAxisTitle,
} from '../internal/cartesian';
import { chartTokens } from '../internal/colors';
import { useChartFormat, type ChartFormat } from '../internal/format';
import { isValue, readKey } from '../internal/keys';
import { ChartTooltip, type ChartTooltipRow } from '../internal/ChartTooltip';
import type { ChartTableData } from '../internal/ChartTable';
import type {
  ChartBaseProps,
  ChartLegendProps,
  ChartReferenceLine,
  ChartRow,
  ChartSeries,
  ChartValueFormatter,
} from '../types';

/** The shapes a group of points can take. */
export type ScatterChartShape =
  'circle' | 'cross' | 'diamond' | 'square' | 'star' | 'triangle' | 'wye';

/** One group of points, with points of its own. */
export interface ScatterChartSeries extends ChartSeries {
  /**
   * A name for the group, unique among the series. `hiddenSeries` holds it,
   * and the legend, the tooltip and the data table show it when the group
   * has no `label`.
   */
  name: string;
  /**
   * The group's points: one object each, with the keys `dataKey` names for
   * its x and y values, and its size when `dataKey.z` is set. A point with a
   * value its axis can't place, such as `null`, or `'n/a'` on a number axis,
   * isn't drawn or counted in the axes' ranges, and the arrow keys pass it
   * by. The data table still lists it.
   */
  data: readonly ChartRow[];
  /**
   * The shape of the group's points. The legend draws it too, and so does the
   * tooltip's series row, which a point `nameKey` names gets when there's more
   * than one group. Giving the groups different shapes tells them apart by
   * more than color, for readers who can't tell the colors apart.
   * @defaultValue 'circle'
   */
  shape?: ScatterChartShape | undefined;
}

/** The keys of each point that hold its values. */
export interface ScatterChartDataKey {
  /** The key that holds the point's x value. */
  x: string;
  /** The key that holds the point's y value. */
  y: string;
  /**
   * The key that holds a value the point's size shows, which makes the chart
   * a bubble chart.
   */
  z?: string | undefined;
}

/** The text the chart writes in the data table and the tooltip itself. */
export interface ScatterChartLabels {
  /**
   * The heading of the data table's first column, which names each point.
   * @defaultValue 'Name'
   */
  name?: string | undefined;
  /**
   * The heading of the column, and the tooltip line, that says which series
   * a point is in, written when there's more than one series.
   * @defaultValue 'Series'
   */
  series?: string | undefined;
}

/**
 * Props for the ScatterChart component. The helper props, the other
 * attributes and the `ref` land on its root `<figure>`.
 *
 * @extraProp {React.Ref<HTMLElement>} [ref] - Ref forwarded to the root `<figure>`.
 */
export interface ScatterChartProps extends ChartBaseProps, ChartLegendProps {
  /** The groups of points to draw, in order, each with points of its own. */
  series: ScatterChartSeries[];
  /**
   * The keys of each point that hold its values: `x` and `y` place it, and
   * `z`, when set, sizes it. A key with dots or brackets, such as
   * `measurements.height`, reads a nested value, as Recharts does, unless a
   * point has that key itself.
   */
  dataKey: ScatterChartDataKey;
  /**
   * A key of each point that names it, such as `country`. The name heads the
   * point's row in the data table and titles its tooltip. Without one, a
   * point is called by its series and its place in it, such as "Group A 3".
   * A key with dots or brackets, such as `place.country`, reads a nested
   * value, as the keys of `dataKey` do.
   */
  nameKey?: string | undefined;
  /**
   * The area of the smallest and the largest point, in square pixels, when
   * `dataKey.z` sizes them. Ignored without `dataKey.z`, when every point
   * takes Recharts' default size.
   */
  pointSizeRange?: [number, number] | undefined;
  /** Which grid lines to draw. */
  grid?: 'horizontal' | 'vertical' | 'both' | 'none' | undefined;
  /** Draws the x axis. */
  hasXAxis?: boolean;
  /** Draws the y axis. */
  hasYAxis?: boolean;
  /**
   * A title for the x axis. It also heads the x values in the data table and
   * the tooltip, which use `dataKey.x` without one.
   */
  xAxisLabel?: string | undefined;
  /**
   * A title for the y axis. It also heads the y values in the data table and
   * the tooltip, which use `dataKey.y` without one.
   */
  yAxisLabel?: string | undefined;
  /**
   * What the point sizes show, such as "Population". It heads the z values
   * in the data table and the tooltip, which use `dataKey.z` without one. The
   * chart draws no axis for it.
   */
  zAxisLabel?: string | undefined;
  /** Props passed to Recharts' `CartesianGrid`, after the chart's own. */
  gridProps?: Partial<CartesianGridProps> | undefined;
  /** Props passed to Recharts' `XAxis`, after the chart's own, such as `domain`. */
  xAxisProps?: Partial<XAxisProps> | undefined;
  /** Props passed to Recharts' `YAxis`, after the chart's own, such as `domain`. */
  yAxisProps?: Partial<YAxisProps> | undefined;
  /**
   * Props passed to Recharts' `ZAxis`, which sizes the points by `dataKey.z`,
   * after the chart's own.
   */
  zAxisProps?: Partial<ZAxisProps> | undefined;
  /**
   * Lines drawn across the chart at given values, such as an average. `x` is
   * a number on the x axis here, and `y` a number on the y axis, each line
   * with an optional `label`, the `labelPosition` it's written at, a `color`
   * and an `ifOverflow`, which draws a line outside its axis' range.
   */
  referenceLines?: ChartReferenceLine[] | undefined;
  /**
   * Writes each y value on the y axis, in the tooltip and in the data table.
   * Without one, they're written as `useNumberFormat` writes a number, in the
   * `LocaleProvider`'s locale. `xValueFormatter` and `zValueFormatter` write
   * the x and z values.
   */
  valueFormatter?: ChartValueFormatter | undefined;
  /**
   * Written after every y value, such as ` kg`. `xUnit` and `zUnit` follow the
   * x and z values.
   */
  unit?: string | undefined;
  /**
   * Writes each x value on the x axis, in the tooltip and in the data table.
   * Without one, they're written as `useNumberFormat` writes a number, in the
   * `LocaleProvider`'s locale.
   */
  xValueFormatter?: ChartValueFormatter | undefined;
  /** Written after every x value, such as ` cm`. */
  xUnit?: string | undefined;
  /**
   * Writes each z value, the one that sizes the points, in the tooltip and in
   * the data table. Without one, they're written as `useNumberFormat` writes
   * a number, in the `LocaleProvider`'s locale.
   */
  zValueFormatter?: ChartValueFormatter | undefined;
  /** Written after every z value, such as ` people`. */
  zUnit?: string | undefined;
  /**
   * The headings the chart writes itself, in the data table and the tooltip,
   * to translate them.
   */
  labels?: ScatterChartLabels | undefined;
  /** Props passed to Recharts' `Tooltip`, after the chart's own. */
  tooltipProps?: Partial<TooltipProps> | undefined;
  /**
   * Props passed to the Recharts `Scatter` that draws every point, after the
   * chart's own, such as `fillOpacity` for points that overlap.
   */
  scatterProps?: Partial<Omit<ScatterProps, 'ref'>> | undefined;
  /** Props passed to Recharts' `ScatterChart`, after the chart's own, such as `margin`. */
  chartProps?:
    Partial<React.ComponentProps<typeof RechartsScatterChart>> | undefined;
}

/** The key each point's copy keeps its series' index under. */
const SERIES_KEY = '__bestaxSeries';
/** The key each point's copy keeps its place in its series under. */
const POSITION_KEY = '__bestaxPosition';

/**
 * Whether Recharts places a point on an axis that reads `key`: on a number
 * axis a number or a string of one, as Recharts reads it, and on a category
 * axis a string, a date or a number. A missing value, `null` or none, is
 * placed on neither.
 */
const placedOn =
  (key: NonNullable<XAxisProps['dataKey']>, type: 'number' | 'category') =>
  (point: ChartRow) => {
    const value =
      typeof key === 'function' ? key(point) : readKey(point, String(key));
    if (value == null) return false;
    return type === 'number'
      ? Number.isFinite(Number(value))
      : typeof value === 'string' ||
          value instanceof Date ||
          (typeof value === 'number' && !Number.isNaN(value));
  };

/**
 * The `ScatterChart` component draws points by two values, x across and y up, in groups, with an optional third value as each point's size for a bubble chart.
 *
 * It wraps Recharts' `ScatterChart` with Bulma colors, a shape per group, a
 * legend that hides and shows groups, a tooltip in a Bulma box, and a data
 * table that screen readers read. The arrow keys move through the points
 * once the chart has focus.
 *
 * @function
 * @param {ScatterChartProps} props - Props for the ScatterChart component.
 * @param {React.Ref<HTMLElement>} ref - Forwarded ref to the root `<figure>`.
 * @returns {JSX.Element} The rendered chart.
 *
 * @example
 * <ScatterChart
 *   label="Height and weight"
 *   dataKey={{ x: 'height', y: 'weight' }}
 *   series={[
 *     { name: 'a', label: 'Group A', data: [{ height: 170, weight: 65 }] },
 *     { name: 'b', label: 'Group B', data: [{ height: 182, weight: 80 }] },
 *   ]}
 *   hasLegend
 * />
 */
export const ScatterChart = forwardRef<HTMLElement, ScatterChartProps>(
  (
    {
      series,
      dataKey,
      nameKey,
      pointSizeRange = [64, 576],
      grid = 'both',
      gridProps,
      hasXAxis = true,
      hasYAxis = true,
      xAxisLabel,
      yAxisLabel,
      zAxisLabel,
      xAxisProps,
      zAxisProps,
      yAxisProps,
      referenceLines,
      hasTooltip = true,
      tooltipProps,
      hasLegend = false,
      legendPosition = 'bottom',
      hiddenSeries,
      defaultHiddenSeries,
      onHiddenSeriesChange,
      valueFormatter,
      unit,
      xValueFormatter,
      xUnit,
      zValueFormatter,
      zUnit,
      labels,
      width,
      height,
      scatterProps,
      chartProps,
      label,
      description,
      children,
      ...rest
    },
    ref
  ) => {
    const format = useChartFormat(valueFormatter, unit);
    const formatX = useChartFormat(xValueFormatter, xUnit);
    const formatZ = useChartFormat(zValueFormatter, zUnit);
    const formatNumber = useNumberFormat();
    const [hidden, toggle] = useHiddenSeries({
      hiddenSeries,
      defaultHiddenSeries,
      onHiddenSeriesChange,
    });
    const colors = seriesColors(series);
    const shapes = series.map(item => item.shape ?? 'circle');
    const xHeader = xAxisLabel ?? dataKey.x;
    const yHeader = yAxisLabel ?? dataKey.y;
    // The sizes, when a key holds them: that key and what to head them with.
    const z = dataKey.z
      ? { key: dataKey.z, header: zAxisLabel ?? dataKey.z }
      : null;
    const seriesHeader = labels?.series ?? 'Series';
    const hasSeriesColumn = series.length > 1;

    // A copy of each point that knows its series and its place in it, so the
    // table and the tooltip can say whose it is.
    const points: ChartRow[][] = series.map((item, seriesIndex) =>
      item.data.map((point, position) => ({
        ...point,
        [SERIES_KEY]: seriesIndex,
        [POSITION_KEY]: position,
      }))
    );
    const ownName = (point: ChartRow): string | undefined => {
      const name = nameKey === undefined ? undefined : readKey(point, nameKey);
      return name == null ? undefined : String(name);
    };
    const pointName = (point: ChartRow) =>
      ownName(point) ??
      `${seriesLabel(series[point[SERIES_KEY]])} ${formatNumber(
        point[POSITION_KEY] + 1
      )}`;

    const table: ChartTableData = {
      columns: [
        labels?.name ?? 'Name',
        xHeader,
        yHeader,
        ...(z ? [z.header] : []),
        ...(hasSeriesColumn ? [seriesHeader] : []),
      ],
      rows: points.flat().map(point => ({
        header: pointName(point),
        cells: [
          formatX(readKey(point, dataKey.x)),
          format(readKey(point, dataKey.y)),
          ...(z ? [formatZ(readKey(point, z.key))] : []),
          ...(hasSeriesColumn ? [seriesLabel(series[point[SERIES_KEY]])] : []),
        ],
      })),
    };

    const tooltipContent = (props: TooltipContentProps) => {
      const { active, payload } = props;
      const point = payload?.[0]?.payload as ChartRow | undefined;
      const seriesIndex: number | undefined = point?.[SERIES_KEY];
      if (!active || !point || seriesIndex === undefined) return null;
      const item = series[seriesIndex];
      const name = ownName(point);
      // A value the point has none for, such as the size of a bubble drawn
      // at the smallest, has no line.
      const valueRow = (
        key: string,
        heading: string,
        value: unknown,
        write: ChartFormat
      ): ChartTooltipRow[] =>
        isValue(value) ? [{ key, name: heading, value: write(value) }] : [];
      const rows: ChartTooltipRow[] = [
        ...(name !== undefined && hasSeriesColumn
          ? [
              {
                key: 'series',
                name: seriesHeader,
                value: seriesLabel(item),
                color: colors[seriesIndex],
                shape: shapes[seriesIndex],
              },
            ]
          : []),
        ...valueRow('x', xHeader, readKey(point, dataKey.x), formatX),
        ...valueRow('y', yHeader, readKey(point, dataKey.y), format),
        ...(z ? valueRow('z', z.header, readKey(point, z.key), formatZ) : []),
      ];
      return (
        <ChartTooltip placement={props} title={pointName(point)} rows={rows} />
      );
    };

    // One Scatter draws every shown point, in series order, each in its
    // series' color and shape. Recharts' arrow keys step through one Scatter's
    // points only, and after a pointer leaves a point they go on reading the
    // Scatter it left, so a Scatter per series would keep the keys from the
    // other series. And a Scatter with no points reads the chart's data
    // instead, so an empty series' would draw every other series' points.
    //
    // Only the points Recharts draws go to it: those it places on both axes.
    // Its arrow keys step through the chart's data but stop at the count of x
    // values it can place, so a point with no x ended them early, short of
    // the points after it, and one with no y was a stop with nothing drawn.
    // The data table still lists every point.
    // Each axis reads the key its props give it, and the y axis, the one the
    // values run along, reads a key scatterProps gives first, as Recharts
    // does. An `auto` type is a category axis across and a number axis up,
    // as Recharts makes it in a scatter chart.
    const onX = placedOn(
      xAxisProps?.dataKey ?? dataKey.x,
      xAxisProps?.type === 'category' || xAxisProps?.type === 'auto'
        ? 'category'
        : 'number'
    );
    const onY = placedOn(
      scatterProps?.dataKey ?? yAxisProps?.dataKey ?? dataKey.y,
      yAxisProps?.type === 'category' ? 'category' : 'number'
    );
    const drawn = (point: ChartRow) => onX(point) && onY(point);
    const shownPoints = points
      .filter((_, index) => !hidden.includes(series[index].name))
      .flat()
      .filter(drawn);
    const drawPoint = (point: ScatterShapeProps) => {
      const seriesIndex: number = point.payload[SERIES_KEY];
      return (
        <Symbols
          {...point}
          type={shapes[seriesIndex]}
          fill={colors[seriesIndex]}
        />
      );
    };
    const axisLine = { stroke: chartTokens.axis };

    // A point on the last tick is drawn on the plot's edge, which clips it,
    // so the axes leave room for half of the largest point. Recharts sizes a
    // point by its area, and every shape it draws at an area A reaches less
    // than the square root of A from its centre (a star, the farthest, about
    // 0.95 of it), so that root is room enough for any shape. A z axis range
    // passed through zAxisProps is the one the points are drawn with.
    const range = (z && zAxisProps?.range) || pointSizeRange;
    const edge = Math.ceil(Math.sqrt(z ? Math.max(...range) : 64));

    return (
      <ChartFrame
        ref={ref}
        label={label}
        description={description}
        table={table}
        legend={
          hasLegend
            ? {
                items: legendItems(series, colors).map((entry, index) => ({
                  ...entry,
                  shape: shapes[index],
                })),
                hidden,
                onToggle: toggle,
                position: legendPosition,
              }
            : null
        }
        {...rest}
      >
        {surface => (
          <RechartsScatterChart
            data={shownPoints}
            {...surface}
            {...chartSize(width, height)}
            {...chartProps}
          >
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
              type="number"
              dataKey={dataKey.x}
              padding={{ left: edge, right: edge }}
              hide={!hasXAxis}
              tick={tickStyle}
              tickLine={false}
              axisLine={axisLine}
              tickFormatter={formatX}
              height={xAxisLabel ? 50 : 30}
              label={xAxisTitle(xAxisLabel, xAxisProps?.orientation)}
              {...xAxisProps}
            />
            <YAxis
              type="number"
              dataKey={dataKey.y}
              padding={{ top: edge, bottom: edge }}
              hide={!hasYAxis}
              tick={tickStyle}
              tickLine={false}
              axisLine={axisLine}
              tickFormatter={format}
              width={yAxisLabel ? 80 : 60}
              label={yAxisTitle(yAxisLabel, 'left')}
              {...yAxisProps}
            />
            {z ? (
              <ZAxis
                type="number"
                dataKey={z.key}
                range={pointSizeRange}
                {...zAxisProps}
              />
            ) : null}
            {referenceLineElements(referenceLines)}
            {hasTooltip ? (
              <Tooltip
                cursor={{ stroke: chartTokens.axis, strokeDasharray: '3 3' }}
                isAnimationActive={false}
                content={tooltipContent}
                {...tooltipProps}
              />
            ) : null}
            <Scatter shape={drawPoint} legendType="none" {...scatterProps} />
            {children}
          </RechartsScatterChart>
        )}
      </ChartFrame>
    );
  }
);
ScatterChart.displayName = 'ScatterChart';
