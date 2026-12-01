import {
  Label,
  Tooltip,
  type LabelProps,
  type TooltipContentProps,
  type TooltipProps,
} from 'recharts';
import { useHiddenSeries, type ChartFrameLegend } from './ChartFrame';
import type { ChartTableData } from './ChartTable';
import { ChartTooltip } from './ChartTooltip';
import { colorAt, defaultColor, textColorOn, type ChartColor } from './colors';
import { useChartFormat, usePercentFormat } from './format';
import type { ChartBaseProps, ChartLegendProps } from '../types';

/** One slice of a chart that draws parts of a whole: a name and a value. */
export interface ChartSlice {
  /**
   * What the legend, the tooltip and the data table call it, and the name
   * `hiddenSeries` holds. Each slice's name is its own.
   */
  name: string;
  /** Its value. */
  value: number;
  /** Its color. Without one, it takes the next of Bulma's palette colors. */
  color?: ChartColor | undefined;
}

/** The text a chart of slices writes in its data table and tooltip. */
export interface ChartSliceLabels {
  /**
   * Heads the data table's column of slice names.
   * @defaultValue 'Name'
   */
  name?: string | undefined;
  /**
   * Heads the data table's column of values.
   * @defaultValue 'Value'
   */
  value?: string | undefined;
  /**
   * Heads the data table's column of shares, and names the share in the
   * tooltip.
   * @defaultValue 'Share'
   */
  share?: string | undefined;
}

/**
 * Props of the charts that draw one value per slice: `PieChart`,
 * `FunnelChart` and `RadialBarChart`.
 */
export interface SliceChartProps extends ChartBaseProps, ChartLegendProps {
  /**
   * The slices to draw, in order, each a `name`, a `value` and an optional
   * `color`.
   */
  data: readonly ChartSlice[];
  /**
   * Shows a legend of the slices. Each entry is a toggle button that hides or
   * shows its slice.
   */
  hasLegend?: boolean;
  /**
   * The names of the slices that are hidden, when you hold that state. A
   * hidden slice leaves the drawing and the tooltip, but stays in the data
   * table.
   */
  hiddenSeries?: string[] | undefined;
  /** The names of the slices hidden to begin with, when the chart holds it. */
  defaultHiddenSeries?: string[] | undefined;
  /** Called with the names of the hidden slices when the legend changes them. */
  onHiddenSeriesChange?: ((hiddenSeries: string[]) => void) | undefined;
  /**
   * The data table's column headers and the tooltip's name for a share, for
   * a page in another language. The table lists each slice's name, its value
   * and its share of the total of every slice.
   */
  labels?: ChartSliceLabels | undefined;
  /** Props passed to Recharts' `Tooltip`, after the chart's own. */
  tooltipProps?: Partial<TooltipProps> | undefined;
}

/** A slice as the chart draws it. */
export interface ShownSlice {
  name: string;
  value: number;
  /** Its CSS color, from its place in `data`, so hiding another keeps it. */
  fill: string;
  /** The color of text written on it. */
  textFill: string;
  /** Its share of the total of the slices shown, from 0 to 1. */
  share: number;
}

/** A value as a number to add up: anything else counts as nothing. */
const amount = (value: unknown) => Number(value) || 0;

/** `value` as a share of `total`, or nothing of a total that isn't more than 0. */
const shareOf = (value: unknown, total: number) =>
  total > 0 ? amount(value) / total : 0;

const totalOf = (slices: readonly ChartSlice[]) =>
  slices.reduce((sum, slice) => sum + amount(slice.value), 0);

/**
 * The slices to draw: those not hidden, each with its color, the color of
 * text written on it and its share of the slices shown, which is what the
 * drawing gives it.
 */
export const shownSlices = (
  data: readonly ChartSlice[],
  hidden: string[]
): ShownSlice[] => {
  const shown = data.flatMap((slice, index) =>
    hidden.includes(slice.name) ? [] : [{ slice, index }]
  );
  const total = totalOf(shown.map(({ slice }) => slice));
  return shown.map(({ slice, index }) => ({
    name: slice.name,
    value: slice.value,
    fill: colorAt(slice.color, index),
    textFill: textColorOn(slice.color ?? defaultColor(index)),
    share: shareOf(slice.value, total),
  }));
};

/**
 * The data table of a chart of slices: a row per slice, hidden or not, with
 * its value and its share of the total of every slice.
 */
export const slicesTable = (
  data: readonly ChartSlice[],
  labels: ChartSliceLabels | undefined,
  format: (value: unknown) => string,
  formatPercent: (share: number) => string
): ChartTableData => {
  const total = totalOf(data);
  return {
    columns: [
      labels?.name ?? 'Name',
      labels?.value ?? 'Value',
      labels?.share ?? 'Share',
    ],
    rows: data.map(slice => ({
      header: slice.name,
      cells: [format(slice.value), formatPercent(shareOf(slice.value, total))],
    })),
  };
};

/**
 * The tooltip's content for a chart of slices: the hovered slice's name and
 * value, then its share of the slices shown.
 */
export const slicesTooltip =
  (
    shown: ShownSlice[],
    labels: ChartSliceLabels | undefined,
    format: (value: unknown) => string,
    formatPercent: (share: number) => string
  ) =>
  ({ active, payload }: TooltipContentProps) => {
    // Every Recharts part of this family keeps the slice's name on the item
    // it hands the tooltip.
    const item = payload?.[0]?.payload as { name?: unknown } | undefined;
    const slice = shown.find(each => each.name === item?.name);
    if (!active || !slice) return null;
    return (
      <ChartTooltip
        rows={[
          {
            key: 'value',
            name: slice.name,
            value: format(slice.value),
            color: slice.fill,
          },
          {
            key: 'share',
            name: labels?.share ?? 'Share',
            value: formatPercent(slice.share),
          },
        ]}
      />
    );
  };

/**
 * A Recharts label `content` that writes the text `texts` gives each slice,
 * where Recharts would put its label, in the fill `fills` gives it: the
 * slice's own text color for a label on it, so each stays readable.
 */
export const sliceLabel =
  (texts: readonly string[], fills: readonly string[]) =>
  (props: LabelProps) => {
    // Recharts hands every label in a list its index.
    const index = props.index as number;
    return (
      <Label
        {...props}
        content={undefined}
        value={texts[index]}
        fill={fills[index]}
      />
    );
  };

/** The options `useSlices` reads, all of them a chart of slices' own props. */
type UseSlicesOptions = Pick<
  SliceChartProps,
  | 'data'
  | 'labels'
  | 'valueFormatter'
  | 'unit'
  | 'hasLegend'
  | 'legendPosition'
  | 'hiddenSeries'
  | 'defaultHiddenSeries'
  | 'onHiddenSeriesChange'
  | 'hasTooltip'
  | 'tooltipProps'
>;

/**
 * Everything a chart of slices shares: how it writes values and shares, the
 * slices to draw, the data table, the legend and the tooltip.
 */
export function useSlices({
  data,
  labels,
  valueFormatter,
  unit,
  hasLegend = false,
  legendPosition = 'bottom',
  hiddenSeries,
  defaultHiddenSeries,
  onHiddenSeriesChange,
  hasTooltip = true,
  tooltipProps,
}: UseSlicesOptions) {
  const format = useChartFormat(valueFormatter, unit);
  const formatPercent = usePercentFormat();
  const [hidden, toggle] = useHiddenSeries({
    hiddenSeries,
    defaultHiddenSeries,
    onHiddenSeriesChange,
  });
  const shown = shownSlices(data, hidden);
  const legend: ChartFrameLegend | null = hasLegend
    ? {
        items: data.map((slice, index) => ({
          name: slice.name,
          label: slice.name,
          color: colorAt(slice.color, index),
        })),
        hidden,
        onToggle: toggle,
        position: legendPosition,
      }
    : null;
  const tooltip = hasTooltip ? (
    <Tooltip
      isAnimationActive={false}
      // A pie or a funnel marks no cursor, and a radial bar's would be a
      // grey hairline around the ring: the tooltip names the slice.
      cursor={false}
      content={slicesTooltip(shown, labels, format, formatPercent)}
      {...tooltipProps}
    />
  ) : null;
  return {
    format,
    formatPercent,
    shown,
    /** The rows Recharts draws: the slices shown. */
    entries: shown.map(({ name, value }) => ({ name, value })),
    table: slicesTable(data, labels, format, formatPercent),
    legend,
    tooltip,
  };
}
