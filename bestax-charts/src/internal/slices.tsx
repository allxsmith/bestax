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
import {
  colorAt,
  defaultColor,
  readableTextOn,
  type ChartColor,
} from './colors';
import { useChartFormat, usePercentFormat } from './format';
import type { ChartBaseProps, ChartLegendProps } from '../types';

/** One slice of a chart that draws parts of a whole: a name and a value. */
export interface ChartSlice {
  /**
   * What the legend, the tooltip and the data table call it, and the name
   * `hiddenSeries` holds. Give each slice a name no other has: the chart
   * tells its slices apart by name, so two of one name share a legend entry
   * and a tooltip.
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
   * tooltip. Defaults to "Share" on a `PieChart`, "Of first stage" on a
   * `FunnelChart` and "Of maximum" on a `RadialBarChart`, after what each
   * one's share is a share of.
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
   * and its share: of the whole on a `PieChart`, of the first stage on a
   * `FunnelChart`, and of `max` on a `RadialBarChart`.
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
  /** Its share, from 0 to 1, of what `ShareBase` names. */
  share: number;
}

/**
 * What a slice's share is a share of: the whole, as a pie divides it (the
 * slices shown, in the drawing and the tooltip, and every slice in the
 * table); the first stage, as a funnel converts it; or a fixed maximum, as a
 * radial bar fills toward it.
 */
export type ShareBase = 'total' | 'first' | { max: number };

/** A value as a number to add up: anything else counts as nothing. */
const amount = (value: unknown) => Number(value) || 0;

/** `value` as a share of `total`, or nothing of a total that isn't more than 0. */
const shareOf = (value: unknown, total: number) =>
  total > 0 ? amount(value) / total : 0;

const totalOf = (slices: readonly ChartSlice[]) =>
  slices.reduce((sum, slice) => sum + amount(slice.value), 0);

/**
 * The amount `base` measures shares against, among `slices`: their total,
 * the first stage of `data`, or the maximum.
 */
const baseAmount = (
  base: ShareBase,
  slices: readonly ChartSlice[],
  data: readonly ChartSlice[]
) =>
  base === 'total'
    ? totalOf(slices)
    : base === 'first'
      ? amount(data[0]?.value)
      : base.max;

/**
 * The slices to draw: those not hidden, each with its color, the color of
 * text written on it and its share. A share of the whole is of the slices
 * shown, which is what the drawing gives it.
 */
export const shownSlices = (
  data: readonly ChartSlice[],
  hidden: string[],
  base: ShareBase = 'total'
): ShownSlice[] => {
  const shown = data.flatMap((slice, index) =>
    hidden.includes(slice.name) ? [] : [{ slice, index }]
  );
  const total = baseAmount(
    base,
    shown.map(({ slice }) => slice),
    data
  );
  return shown.map(({ slice, index }) => ({
    name: slice.name,
    value: slice.value,
    fill: colorAt(slice.color, index),
    textFill: readableTextOn(slice.color ?? defaultColor(index)),
    share: shareOf(slice.value, total),
  }));
};

/**
 * The data table of a chart of slices: a row per slice, hidden or not, with
 * its value and its share, a share of the whole being of every slice.
 */
export const slicesTable = (
  data: readonly ChartSlice[],
  labels: ChartSliceLabels | undefined,
  format: (value: unknown) => string,
  formatPercent: (share: number) => string,
  base: ShareBase,
  shareLabel: string
): ChartTableData => {
  const total = baseAmount(base, data, data);
  return {
    columns: [
      labels?.name ?? 'Name',
      labels?.value ?? 'Value',
      labels?.share ?? shareLabel,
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
    formatPercent: (share: number) => string,
    shareLabel = 'Share'
  ) =>
  (props: TooltipContentProps) => {
    const { active, payload } = props;
    // Every Recharts part of this family keeps the slice's name on the item
    // it hands the tooltip.
    const item = payload?.[0]?.payload as { name?: unknown } | undefined;
    const slice = shown.find(each => each.name === item?.name);
    if (!active || !slice) return null;
    return (
      <ChartTooltip
        placement={props}
        rows={[
          {
            key: 'value',
            name: slice.name,
            value: format(slice.value),
            color: slice.fill,
          },
          {
            key: 'share',
            name: labels?.share ?? shareLabel,
            value: formatPercent(slice.share),
          },
        ]}
      />
    );
  };

/** Characters narrower than a digit: spaces, stops, commas and the like. */
const NARROW = /[\s.,:;'’|!()[\]{}ijlIf-]/;

/** Characters as wide as an em or nearly: `%`, wide letters, dashes. */
const WIDE = /[%@MWmw−–—]/;

/**
 * About how wide a label's text runs at `fontSize` pixels, for the room a
 * chart keeps for labels beside its marks. A chart lays itself out before
 * anything is drawn, so this can't measure: each character counts for a
 * little more than it takes in the common sans-serif fonts, so the room is
 * enough. A stop or a space counts for 0.4em, a digit or a lowercase letter
 * for 0.65em, a capital for 0.8em, a letter past ASCII, such as `É` or `ж`,
 * for 0.9em, and `%`, a wide letter or a dash, or a character from CJK on,
 * for a full em.
 */
export function labelWidth(text: string, fontSize: number): number {
  let ems = 0;
  for (const char of text) {
    const code = char.codePointAt(0) as number;
    if (NARROW.test(char)) ems += 0.4;
    else if (WIDE.test(char) || code >= 0x2e80) ems += 1;
    else if (code > 0x7f) ems += 0.9;
    else if (/[A-Z]/.test(char)) ems += 0.8;
    else ems += 0.65;
  }
  return ems * fontSize;
}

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

/**
 * The options `useSlices` reads: a chart of slices' own props, and what its
 * shares are a share of, with the header that says so.
 */
type UseSlicesOptions = {
  shareBase?: ShareBase;
  shareLabel?: string;
} & Pick<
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
  shareBase = 'total',
  shareLabel = 'Share',
}: UseSlicesOptions) {
  const format = useChartFormat(valueFormatter, unit);
  const formatPercent = usePercentFormat();
  const [hidden, toggle] = useHiddenSeries({
    hiddenSeries,
    defaultHiddenSeries,
    onHiddenSeriesChange,
  });
  const shown = shownSlices(data, hidden, shareBase);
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
      content={slicesTooltip(shown, labels, format, formatPercent, shareLabel)}
      {...tooltipProps}
    />
  ) : null;
  return {
    format,
    formatPercent,
    shown,
    /** The rows Recharts draws: the slices shown. */
    entries: shown.map(({ name, value }) => ({ name, value })),
    table: slicesTable(
      data,
      labels,
      format,
      formatPercent,
      shareBase,
      shareLabel
    ),
    legend,
    tooltip,
  };
}
