import type React from 'react';
import type { BulmaClassesProps } from '@allxsmith/bestax-bulma';
import type {
  CartesianGridProps,
  TooltipProps,
  XAxisProps,
  YAxisProps,
} from 'recharts';
import type { ChartColor } from './internal/colors';
import type { ChartValueFormatter } from './internal/format';

export type { ChartColor, ChartValueFormatter };

/**
 * One row of a chart's `data`: an object whose keys the chart's `dataKey` and
 * series name.
 */
// An interface type is assignable to an index signature of `any`, not of
// `unknown`, so this is what lets a caller pass rows typed by an interface of
// their own.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type ChartRow = Record<string, any>;

/** A chart's width or height: pixels, or a percentage of its container. */
export type ChartSize = number | `${number}%`;

/**
 * Props every chart takes. The helper props, the other attributes and the
 * `ref` land on the chart's root `<figure>`.
 */
export interface ChartBaseProps
  extends Omit<React.HTMLAttributes<HTMLElement>, 'color'>, BulmaClassesProps {
  /** Additional CSS classes to apply. */
  className?: string | undefined;
  /**
   * What the chart shows, such as "Monthly sales". It names the chart for
   * assistive tech, and captions its data table. Shown above the chart with
   * `showLabel`.
   */
  label: string;
  /**
   * A sentence or two on what the chart says, such as the trend it shows. A
   * screen reader reads it with the chart's name. Not shown on screen.
   */
  description?: string | undefined;
  /** Shows `label` above the chart as its caption. */
  showLabel?: boolean;
  /**
   * Shows the chart's data table below it. The table is always there for
   * screen readers, which read the numbers from it; this puts it on screen as
   * well, in Bulma's `table-container`, which scrolls a table wider than the
   * chart sideways inside itself. In a flex layout, such as a Bulma `Column`,
   * the flex item around the chart needs `min-width: 0` for that, or it grows
   * to the table's width.
   */
  showTable?: boolean;
  /**
   * Shows a tooltip with the values under the pointer, or under the keyboard
   * focus as the arrow keys move through the chart. One too wide for a narrow
   * chart wraps its lines to stay inside it, unless `tooltipProps` gives it
   * its own `content`, or takes its place out of the chart's hands with a
   * `portal`, an `allowEscapeViewBox` whose `x` is `true`, or a `position`
   * with a number for `x`. The tooltip has no such cap on its height: one
   * taller than the plot, such as many long lines wrapped in a short, narrow
   * chart, runs past the plot's bottom, over the axis and what follows the
   * chart. So such a chart wants a `height` whose plot, what's left of it
   * once the axes are drawn, holds the tooltip.
   * @defaultValue true
   */
  hasTooltip?: boolean;
  /**
   * Writes each value on the axes, in the tooltip, on the labels and in the
   * data table. Without one, values are written as `useNumberFormat` writes
   * a number, in the `LocaleProvider`'s locale.
   */
  valueFormatter?: ChartValueFormatter | undefined;
  /** Written after every value, such as `%` or ` kg`. */
  unit?: string | undefined;
  /**
   * The chart's width, in pixels or as a percentage of its container. A
   * percentage makes the chart follow its container's size as the browser
   * measures it. Recharts draws in the browser either way: a server render
   * holds the figure, its caption, legend and data table, and the drawing
   * appears once the page hydrates.
   * @defaultValue '100%'
   */
  width?: ChartSize | undefined;
  /**
   * The chart's height, in pixels or as a percentage of its container, which
   * then needs a height of its own.
   * @defaultValue 300
   */
  height?: ChartSize | undefined;
  /**
   * More Recharts elements to draw inside the chart, such as a `Brush`, a
   * `ReferenceArea`, or `<defs>` for a pattern a color names with
   * `url(#id)`.
   */
  children?: React.ReactNode;
}

/** Props of a chart whose legend lists its series. */
export interface ChartLegendProps {
  /**
   * Shows a legend. Each entry is a toggle button that hides or shows its
   * series.
   */
  hasLegend?: boolean;
  /**
   * Where the legend sits.
   * @defaultValue 'bottom'
   */
  legendPosition?: 'top' | 'bottom' | undefined;
  /** The names of the series that are hidden, when you hold that state. */
  hiddenSeries?: string[] | undefined;
  /** The names of the series hidden to begin with, when the chart holds it. */
  defaultHiddenSeries?: string[] | undefined;
  /** Called with the names of the hidden series when the legend changes them. */
  onHiddenSeriesChange?: ((hiddenSeries: string[]) => void) | undefined;
}

/** One measure a chart draws: a key of every row of its `data`. */
export interface ChartSeries {
  /**
   * The key of `data` that holds this series' values, and the name
   * `hiddenSeries` holds. No two series share one. A key with dots or
   * brackets reads a nested value, as Recharts does: `scores.ana` reads
   * `row.scores.ana`, unless a row has a `scores.ana` key of its own.
   */
  name: string;
  /** What the legend, the tooltip and the data table call it. Defaults to `name`. */
  label?: string | undefined;
  /** Its color. Without one, it takes the next of Bulma's palette colors. */
  color?: ChartColor | undefined;
}

/** A series of a chart drawn against two axes. */
export interface CartesianChartSeries extends ChartSeries {
  /**
   * Which value axis it's drawn against. `right` needs `hasRightYAxis`;
   * without it, and in a vertical chart, the series is drawn against the
   * left axis.
   * @defaultValue 'left'
   */
  yAxisId?: 'left' | 'right' | undefined;
}

/**
 * A shaded range around a series, between two keys of `data`, such as a
 * forecast's spread or a confidence interval. It's drawn in its series'
 * color, faint, with a thin edge along each bound, and it hides and shows
 * with its series. The data table gives each bound a column after its
 * series', and the tooltip writes the range for the category under the
 * pointer or the keyboard focus.
 */
export interface ChartBand {
  /**
   * The `name` of the series it surrounds. A series can have several bands,
   * such as a 50% and a 90% range. A band whose series isn't drawn isn't
   * either.
   */
  series: string;
  /**
   * The key of `data` that holds the band's lower bound, read as a series'
   * `name` is. Where a row has no value for either bound, the band has a
   * gap, drawn across or broken as the chart's `connectNulls` says.
   */
  lower: string;
  /** The key of `data` that holds the band's upper bound. */
  upper: string;
  /**
   * What the tooltip calls the band, such as `90% range`. Defaults to its
   * two bounds' labels with a dash between them.
   */
  label?: string | undefined;
  /** What the data table heads the column of lower bounds. Defaults to `lower`. */
  lowerLabel?: string | undefined;
  /** What the data table heads the column of upper bounds. Defaults to `upper`. */
  upperLabel?: string | undefined;
}

/** A line drawn across a chart at one value, such as a target. */
export interface ChartReferenceLine {
  /**
   * Where it crosses the category axis, as a category of `data`. On a chart
   * whose x axis holds numbers, such as a scatter chart, it's a number there.
   */
  x?: string | number | undefined;
  /** Where it crosses the value axis. */
  y?: number | undefined;
  /** Text written beside the line. */
  label?: string | undefined;
  /**
   * Where `label` is written, as one of the positions Recharts names inside
   * the line's own box. On a line across the chart, `insideTopLeft`,
   * `insideTop` and `insideTopRight` hang it under the line at its start,
   * middle or end, and the `insideBottom` ones stand it on the line there. On
   * a line up the chart, `insideTopLeft`, `insideLeft` and `insideBottomLeft`
   * write it to the line's right at its top, middle or bottom, and the
   * `Right` ones to its left. The rest, `insideLeft` and `insideRight` across
   * and `insideTop` and `insideBottom` up, write it over the line. Near the
   * plot's edge, a label can reach past it. Without one, it's
   * `insideTopRight` on a line across the chart and `insideTopLeft` on a line
   * up it.
   */
  labelPosition?:
    | 'insideTop'
    | 'insideBottom'
    | 'insideLeft'
    | 'insideRight'
    | 'insideTopLeft'
    | 'insideTopRight'
    | 'insideBottomLeft'
    | 'insideBottomRight'
    | undefined;
  /** Its color. */
  color?: ChartColor | undefined;
  /**
   * Which value axis its `y` is read on. `right` reads it on the right axis,
   * on a chart with `hasRightYAxis` that runs horizontally. Where the chart
   * draws no right axis, `y` is read on its one value axis: the left one, or
   * the bottom one in a vertical chart.
   * @defaultValue 'left'
   */
  yAxisId?: 'left' | 'right' | undefined;
  /**
   * What happens to a line outside its axis' range, which by default spans
   * the data, such as a target above every value. Such a line is dropped
   * unless this is set: `extendDomain` stretches a value axis to reach it,
   * and `visible` draws it where it falls, past the edge of the plot.
   * `hidden` clips the line to the plot, so a line wholly outside it is
   * dropped, as with `discard`. A category that isn't in `data` has no place
   * on its axis, so a line there is dropped whatever this says. Passed to
   * Recharts' `ReferenceLine`.
   * @defaultValue 'discard'
   */
  ifOverflow?: 'discard' | 'extendDomain' | 'visible' | 'hidden' | undefined;
}

/** Props of the charts that draw `data` rows against two axes. */
export interface CartesianChartProps extends ChartBaseProps, ChartLegendProps {
  /** The rows to draw: one per category, with a key per series. */
  data: readonly ChartRow[];
  /**
   * The key of `data` that holds each row's category, such as `month`. A key
   * with dots or brackets, such as `period.month`, reads a nested value, as
   * Recharts does, unless a row has that key itself.
   */
  dataKey: string;
  /** The series to draw, in order. */
  series: CartesianChartSeries[];
  /**
   * Which way the chart runs. `vertical` puts the categories down the side
   * and the values across.
   * @defaultValue 'horizontal'
   */
  orientation?: 'horizontal' | 'vertical' | undefined;
  /**
   * Which grid lines to draw.
   * @defaultValue 'horizontal'
   */
  grid?: 'horizontal' | 'vertical' | 'both' | 'none' | undefined;
  /** Props passed to Recharts' `CartesianGrid`, after the chart's own. */
  gridProps?: Partial<CartesianGridProps> | undefined;
  /**
   * Draws the x axis.
   * @defaultValue true
   */
  hasXAxis?: boolean;
  /**
   * Draws the y axis.
   * @defaultValue true
   */
  hasYAxis?: boolean;
  /** A title for the x axis. */
  xAxisLabel?: string | undefined;
  /** A title for the y axis. */
  yAxisLabel?: string | undefined;
  /** Props passed to Recharts' `XAxis`, after the chart's own. */
  xAxisProps?: Partial<XAxisProps> | undefined;
  /** Props passed to Recharts' `YAxis`, after the chart's own. */
  yAxisProps?: Partial<YAxisProps> | undefined;
  /**
   * Draws a second value axis on the right, for the series and the reference
   * lines whose `yAxisId` is `right`. Ignored with `orientation="vertical"`.
   */
  hasRightYAxis?: boolean;
  /** A title for the right y axis. */
  rightYAxisLabel?: string | undefined;
  /** Props passed to Recharts' `YAxis` for the right axis, after the chart's own. */
  rightYAxisProps?: Partial<YAxisProps> | undefined;
  /**
   * Writes each value on the axes, in the tooltip, on the labels and in the
   * data table. Without one, values are written as `useNumberFormat` writes
   * a number, in the `LocaleProvider`'s locale. `rightValueFormatter` takes
   * its place for the right axis' values, when set.
   */
  valueFormatter?: ChartValueFormatter | undefined;
  /**
   * Written after every value, such as `%` or ` kg`. `rightUnit` takes its
   * place for the right axis' values, when set.
   */
  unit?: string | undefined;
  /**
   * Writes the values of the right axis and of the series whose `yAxisId` is
   * `right`, in the tooltip, on the labels and in the data table, such as a
   * share beside counts on the left. Defaults to `valueFormatter`. It
   * applies only while the right axis is drawn. A `tickFormatter` in
   * `rightYAxisProps` still writes that axis' ticks, and a `percent` chart's
   * ticks are shares either way.
   */
  rightValueFormatter?: ChartValueFormatter | undefined;
  /**
   * Written after every value of the right axis and of the series whose
   * `yAxisId` is `right`, such as `%`. Defaults to `unit`, so an empty
   * string writes none there while the left's values have one.
   */
  rightUnit?: string | undefined;
  /**
   * Lines drawn across the chart at given values, such as a target: each at
   * a `y` value or an `x` category, with an optional `label`, the
   * `labelPosition` it's written at, a `color`, the `yAxisId` its `y` is
   * read on, and an `ifOverflow`, which draws a line outside its axis' range.
   */
  referenceLines?: ChartReferenceLine[] | undefined;
  /**
   * Writes each value on the chart beside its mark. A value with no room is
   * left out, so that neighboring labels don't run together on a narrow
   * chart: one wider than the step from its point to the next along the
   * category axis. The data table still gives every value, and so does the
   * tooltip where the chart has one.
   */
  showLabels?: boolean;
  /**
   * Props passed to Recharts' `Tooltip`, after the chart's own.
   * `labelFormatter` formats the tooltip heading in `AreaChart`, `BarChart`,
   * `ComposedChart`, `LineChart` and `RadarChart`. `formatter` is not read by
   * the built-in tooltip content; use `valueFormatter` to format values, or
   * `tooltipProps.content` to render a custom tooltip.
   */
  tooltipProps?: Partial<TooltipProps> | undefined;
}
