import {
  Label,
  useXAxisDomain,
  useXAxisScale,
  useYAxisDomain,
  useYAxisScale,
  type LabelProps,
} from 'recharts';
import type { ChartFormat } from './format';
import { LABEL_FONT_SIZE, LABEL_PADDING, fitsInRect, textWidth } from './tree';

/** What a bar's value label needs to know to tell whether it fits. */
export interface BarLabelFit {
  /** Writes the value, as the label would. */
  format: ChartFormat;
  /** The id of the axis the categories run along. */
  axisId: string | number;
  /**
   * Whether that axis is a number axis, through its props' `type`, which has
   * no categories to measure a label against.
   */
  numberAxis?: boolean;
  /**
   * How many bars stand side by side in a category, each with a label of its
   * own: one for a waterfall, and one per stack or unstacked series otherwise.
   */
  slots: number;
  /** Whether the categories run down the side, the bars across. */
  vertical: boolean;
  /** Whether the label is written inside its bar, as a stacked bar's is. */
  inside: boolean;
  /** The chart's `barGap`, as Recharts takes it. */
  barGap?: number | string | undefined;
  /** The chart's `barCategoryGap`, as Recharts takes it. */
  barCategoryGap?: number | string | undefined;
  /** The bars' `barSize`, when the chart or `barProps` sets one. */
  barSize?: number | string | undefined;
}

/**
 * A size Recharts reads as pixels, or as a percentage of `total`: never more
 * than `total`, and `fallback` for anything it can't read.
 */
const sizeIn = (
  value: number | string | undefined,
  total: number,
  fallback: number
) => {
  const read =
    typeof value === 'string' && value.trim().endsWith('%')
      ? (total * parseFloat(value)) / 100
      : Number(value ?? fallback);
  return Number.isNaN(read) ? fallback : Math.min(read, total);
};

/**
 * The gap Recharts leaves between the side-by-side bars of a category `band`
 * wide: `barGap` (4 pixels by default), or none where the bars' gaps would
 * leave them no room. Bars of a set `barSize` share the whole band; others
 * share what's left of it once `barCategoryGap` (10% by default) is kept at
 * each edge.
 */
export const barGapIn = (fit: BarLabelFit, band: number) => {
  const gap = sizeIn(fit.barGap, band, 4);
  const gaps = (fit.slots - 1) * gap;
  const room =
    fit.barSize === undefined
      ? band - 2 * sizeIn(fit.barCategoryGap ?? '10%', band, 0)
      : band - fit.slots * sizeIn(fit.barSize, band, 0);
  return gaps >= room ? 0 : gap;
};

/**
 * Whether a bar's value label, written as `text`, fits: inside its bar for a
 * stacked bar, and otherwise between the labels of the bars beside it, so
 * that neighbors don't run together. `band` is the size of a category along
 * the category axis.
 */
export const barLabelFits = (
  fit: BarLabelFit,
  text: string,
  box: { width: number; height: number },
  band: number
) => {
  const width = Math.abs(box.width);
  const height = Math.abs(box.height);
  if (fit.inside) return fitsInRect(text, width, height);
  // One bar to a category: the next label is a whole band away. More than
  // one: the next bar is a bar and a gap away in the same category, or the
  // space the category leaves at its edges away in the next, if that's less.
  const thickness = fit.vertical ? height : width;
  const gap = barGapIn(fit, band);
  const edges = band - fit.slots * thickness - (fit.slots - 1) * gap;
  const room =
    fit.slots > 1 ? thickness + Math.max(0, Math.min(gap, edges)) : band;
  // A label beside a vertical chart's bar sits between the bars above and
  // below it, so its height must fit; above a bar, its width must. Two
  // neighbors that fit leave at least the padding between them.
  const size = fit.vertical ? LABEL_FONT_SIZE : textWidth(text);
  return size + LABEL_PADDING <= room;
};

/** A bar's box, as Recharts hands it to the bar's label. */
const barBox = (viewBox: LabelProps['viewBox']) =>
  viewBox && 'height' in viewBox
    ? { width: Number(viewBox.width), height: Number(viewBox.height) }
    : null;

/**
 * The size of a category along the category axis `axisId`, from the axis'
 * own scale and the categories it draws, which a Brush can make fewer than
 * the rows: a bar chart's band, or the step between a line's points.
 * Nothing for a number axis, or a single point, which have no category size.
 */
function useBand(
  vertical: boolean,
  axisId: string | number,
  numberAxis: boolean
) {
  const xDomain = useXAxisDomain(axisId);
  const yDomain = useYAxisDomain(axisId);
  const xScale = useXAxisScale(axisId);
  const yScale = useYAxisScale(axisId);
  const domain = vertical ? yDomain : xDomain;
  const scale = vertical ? yScale : xScale;
  if (numberAxis || !scale || !domain?.length) return undefined;
  // A category the scale can't place comes back as NaN, which is no size.
  const at = (category: unknown, position: 'start' | 'middle' | 'end') =>
    Number(scale(category, { position }));
  const band = at(domain[0], 'end') - at(domain[0], 'start');
  if (band > 0) return band;
  // A line's categories sit at points, a step apart, rather than in bands.
  const step =
    domain.length > 1
      ? Math.abs(at(domain[1], 'middle') - at(domain[0], 'middle'))
      : 0;
  return step > 0 ? step : undefined;
}

/**
 * A bar's value label, given to a `LabelList` as its `content`: Recharts'
 * own label, drawn only where it fits, so that at a narrow width labels drop
 * out rather than run into each other. The data table still gives every
 * value, and so does the tooltip where the chart has one. Where there are no
 * bands to measure, as on a number axis or outside a chart, the label is
 * drawn as Recharts would draw it.
 */
export function BarValueLabel({
  fit,
  // Recharts hands the label its own `content`, this element, which must not
  // be passed on to the label drawn here.
  content: _content,
  ...label
}: Omit<LabelProps, 'content'> & {
  fit: BarLabelFit;
  content?: unknown;
}) {
  const band = useBand(fit.vertical, fit.axisId, Boolean(fit.numberAxis));
  const box = barBox(label.viewBox);
  if (
    band !== undefined &&
    box &&
    !barLabelFits(fit, fit.format(label.value), box, band)
  ) {
    return null;
  }
  return <Label {...label} />;
}
