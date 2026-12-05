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
   * How many bars stand side by side in a category, each with a label of its
   * own: one for a waterfall, and one per stack or unstacked series otherwise.
   */
  slots: number;
  /** Whether the categories run down the side, the bars across. */
  vertical: boolean;
  /** Whether the label is written inside its bar, as a stacked bar's is. */
  inside: boolean;
}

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
  // one: the next is at least a bar away, whatever gap Recharts leaves.
  const room = fit.slots > 1 ? (fit.vertical ? height : width) : band;
  // A label beside a vertical chart's bar sits between the bars above and
  // below it, so its height must fit; above a bar, its width must.
  const size = fit.vertical ? LABEL_FONT_SIZE : textWidth(text);
  return size + LABEL_PADDING * 2 <= room;
};

/** A bar's box, as Recharts hands it to the bar's label. */
const barBox = (viewBox: LabelProps['viewBox']) =>
  viewBox && 'height' in viewBox
    ? { width: Number(viewBox.width), height: Number(viewBox.height) }
    : null;

/**
 * The size of a category along the category axis `axisId`, from the axis'
 * own scale and the categories it draws, which a Brush can make fewer than
 * the rows. Nothing for an axis with no bands, such as a number axis.
 */
function useBand(vertical: boolean, axisId: string | number) {
  const xDomain = useXAxisDomain(axisId);
  const yDomain = useYAxisDomain(axisId);
  const xScale = useXAxisScale(axisId);
  const yScale = useYAxisScale(axisId);
  const domain = vertical ? yDomain : xDomain;
  const scale = vertical ? yScale : xScale;
  if (!scale || !domain?.length) return undefined;
  // A scale with no band puts its start and end at one place, and one that
  // can't place the category puts neither: both leave no band.
  const band =
    Number(scale(domain[0], { position: 'end' })) -
    Number(scale(domain[0], { position: 'start' }));
  return band > 0 ? band : undefined;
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
  const band = useBand(fit.vertical, fit.axisId);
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
