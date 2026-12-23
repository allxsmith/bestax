import React, { forwardRef } from 'react';
import {
  Cell,
  Label,
  Pie,
  PieChart as RechartsPieChart,
  useChartHeight,
  useChartWidth,
  usePlotArea,
  type PieLabelRenderProps,
  type PieProps,
} from 'recharts';
import { useSteadyAnimation } from '../internal/animation';
import { ChartFrame, chartSize } from '../internal/ChartFrame';
import { chartTokens } from '../internal/colors';
import {
  labelWidth,
  useSlices,
  type ShownSlice,
  type SliceChartProps,
} from '../internal/slices';

export type {
  ChartSlice,
  ChartSliceLabels,
  SliceChartProps,
} from '../internal/slices';

/**
 * Props for the PieChart component. The helper props, the other attributes
 * and the `ref` land on its root `<figure>`.
 *
 * @extraProp {React.Ref<HTMLElement>} [ref] - Ref forwarded to the root `<figure>`.
 */
export interface PieChartProps extends SliceChartProps {
  /**
   * The names of the slices that are hidden, when you hold that state. A
   * hidden slice leaves the drawing and the tooltip, and the slices shown
   * share the whole pie, but it stays in the data table.
   */
  hiddenSeries?: string[] | undefined;
  /** Draws the pie as a ring, with a hole in the middle. */
  isDonut?: boolean;
  /**
   * The ring's width in pixels, measured in from the pie's edge. Ignored
   * unless `isDonut`. When the pie draws smaller to keep its labels inside
   * the chart, the ring keeps its share of the radius. `pieProps` radii
   * replace the ones the chart works out from it.
   */
  thickness?: number | undefined;
  /**
   * Text written in the middle of a donut, such as a total. Ignored unless
   * `isDonut`. It's drawn only, so a screen reader doesn't read it: say it in
   * `description` too when it matters.
   */
  centerLabel?: string | undefined;
  /** The gap between slices, in degrees. */
  paddingAngle?: number | undefined;
  /**
   * Where the first slice starts, in degrees counter-clockwise from three
   * o'clock. The default and `endAngle`'s run the slices clockwise from the
   * top, as `RingProgress` does; `startAngle={180}` and `endAngle={0}` draw
   * a half pie.
   */
  startAngle?: number | undefined;
  /** Where the last slice ends, in degrees counter-clockwise from three o'clock. */
  endAngle?: number | undefined;
  /**
   * Writes each slice's value, or its share with `labelsType="percent"`, on
   * or beside it. A label on a slice takes the `-invert` color of a Bulma
   * color, which stays readable on it; on a CSS color it takes the chart's
   * text color, so check that it reads.
   */
  showLabels?: boolean;
  /**
   * What the labels write: each slice's value, or its share of the slices
   * shown.
   */
  labelsType?: 'value' | 'percent' | undefined;
  /**
   * Where the labels sit: on each slice, or beside it with a line to it.
   * Beside the slices, on a chart too narrow or too short for the labels,
   * the pie draws smaller to keep them inside the chart, down to a quarter
   * of the radius that would fill the plot. A label too wide to fit even
   * then leaves the pie its size, and so does `pieProps` that moves the pie
   * or its labels, draws other data or sets the radius itself: `cx`, `cy`,
   * `minAngle`, `label`, `data`, `dataKey` or `outerRadius`.
   */
  labelsPosition?: 'inside' | 'outside' | undefined;
  /**
   * The width of the border drawn around each slice in the page's
   * background color, which keeps neighbouring slices apart. `0` draws none.
   */
  strokeWidth?: number | undefined;
  /** Props passed to Recharts' `Pie`, after the chart's own, such as `cornerRadius`. */
  pieProps?: Partial<Omit<PieProps, 'ref'>> | undefined;
  /** Props passed to Recharts' `PieChart`, after the chart's own, such as `margin`. */
  chartProps?:
    Partial<React.ComponentProps<typeof RechartsPieChart>> | undefined;
}

/** One degree, in radians. */
const RADIAN = Math.PI / 180;

/** The size of a slice's label, in pixels. */
const LABEL_SIZE = 12;

/** How far past its slice Recharts writes a label that sits outside it. */
const LABEL_OFFSET = 20;

/** Half a label's height, and a little over, in pixels. */
const LABEL_HALF_HEIGHT = LABEL_SIZE * 0.6;

/** Closer to zero than this, a cosine or a sine counts as zero. */
const EPSILON = 1e-9;

/** A value as Recharts counts it in a pie: a number, or nothing. */
const counted = (value: number) => (Number.isFinite(value) ? value : 0);

/** Whether Recharts gives a value a slice of the pie. */
const isNonZero = (value: number) => counted(value) !== 0;

/**
 * Each slice's middle angle, in degrees counter-clockwise from three
 * o'clock, laid out as Recharts lays out a pie's slices: they share the sweep
 * from `startAngle` to `endAngle`, at most a full turn, in proportion to
 * their values, less `paddingAngle` between each two that aren't zero.
 */
function middleAngles(
  values: number[],
  startAngle: number,
  endAngle: number,
  paddingAngle: number
): number[] {
  const sign = Math.sign(endAngle - startAngle);
  const sweep = Math.min(Math.abs(endAngle - startAngle), 360);
  const nonZero = values.filter(isNonZero).length;
  const padding = nonZero <= 1 ? 0 : paddingAngle;
  const gaps = (sweep >= 360 ? nonZero : nonZero - 1) * padding;
  const total = values.reduce((sum, value) => sum + counted(value), 0);
  const firstNonZero = values.findIndex(isNonZero);
  let end = startAngle;
  return values.map((value, index) => {
    // A gap comes before each slice that isn't zero, but the first of them.
    const gap = isNonZero(value) && index !== firstNonZero ? padding : 0;
    const start = index === 0 ? startAngle : end + sign * gap;
    end = start + (sign * counted(value) * (sweep - gaps)) / total;
    return (start + end) / 2;
  });
}

/** What `fitOutsideLabels` fits: the labels, and the box they stay in. */
interface OutsideLabels {
  /** The smallest radius the pie draws at. */
  floor: number;
  /** Each label's middle angle, as `middleAngles` gives it. */
  angles: number[];
  /** Each label's text. */
  texts: string[];
  /** The pie's center. */
  cx: number;
  cy: number;
  /** The chart's box, from its top left corner at 0, 0. */
  width: number;
  height: number;
}

/**
 * The largest radius, up to `radius`, at which each label beside the pie
 * stays inside the chart's box. Recharts writes a label `LABEL_OFFSET` past
 * its slice at the slice's middle angle, running away from the pie: from its
 * start on the right half, from its end on the left. On a narrow chart, a
 * label near three or nine o'clock runs past the edge at the radius that
 * fills the room, so the pie shrinks until it doesn't. A chart whose labels
 * already fit keeps its radius, and a label that wouldn't fit even at
 * `floor` doesn't shrink the pie, since shrinking can't bring it inside.
 */
function fitOutsideLabels(
  radius: number,
  { floor, angles, texts, cx, cy, width, height }: OutsideLabels
): number {
  // Each bound a label sets on the radius, kept when the pie can meet it.
  const within = (fitted: number, bound: number) =>
    bound >= floor ? Math.min(fitted, bound) : fitted;
  return angles.reduce((fitted, angle, index) => {
    const cos = Math.cos(angle * RADIAN);
    const sin = Math.sin(angle * RADIAN);
    const textWidth = labelWidth(texts[index], LABEL_SIZE);
    let most = fitted;
    if (cos > EPSILON) {
      most = within(most, (width - cx - textWidth) / cos - LABEL_OFFSET);
    } else if (cos < -EPSILON) {
      most = within(most, (cx - textWidth) / -cos - LABEL_OFFSET);
    }
    if (sin > EPSILON) {
      most = within(most, (cy - LABEL_HALF_HEIGHT) / sin - LABEL_OFFSET);
    } else if (sin < -EPSILON) {
      most = within(
        most,
        (height - cy - LABEL_HALF_HEIGHT) / -sin - LABEL_OFFSET
      );
    }
    return most;
  }, radius);
}

interface SlicePieProps extends Required<
  Pick<
    PieChartProps,
    | 'isDonut'
    | 'thickness'
    | 'paddingAngle'
    | 'startAngle'
    | 'endAngle'
    | 'showLabels'
    | 'labelsPosition'
    | 'strokeWidth'
  >
> {
  entries: { name: string; value: number }[];
  shown: ShownSlice[];
  /** Each shown slice's label text. */
  texts: string[];
  centerLabel: string | undefined;
  pieProps: PieChartProps['pieProps'];
  animation: Pick<
    PieProps,
    'isAnimationActive' | 'onAnimationStart' | 'onAnimationEnd'
  >;
}

/**
 * The `Pie` itself, drawn inside Recharts' chart so it can read the plot's
 * size: a donut's inner radius is its outer radius less `thickness`, in
 * pixels.
 */
function SlicePie({
  entries,
  shown,
  texts,
  isDonut,
  thickness,
  centerLabel,
  paddingAngle,
  startAngle,
  endAngle,
  showLabels,
  labelsPosition,
  strokeWidth,
  pieProps,
  animation,
}: SlicePieProps) {
  // Recharts draws its chart's parts only once the chart has a size, so
  // there's a plot area whenever this draws.
  const area = usePlotArea()!;
  const chartWidth = useChartWidth()!;
  const chartHeight = useChartHeight()!;
  const inside = labelsPosition === 'inside';
  const outside = showLabels && !inside;
  // Recharts' own radius, 80% of the room, leaves space for labels beside
  // the slices; without them the pie takes nearly all of it.
  const room = Math.min(area.width, area.height) / 2;
  const fullRadius = room * (outside ? 0.8 : 0.95);
  // Labels beside the slices keep inside the chart, the pie no smaller than
  // a quarter of its room, unless pieProps moves the pie or its labels,
  // draws other data or sets the radius itself, where this can't follow.
  const fitsLabels =
    outside &&
    pieProps?.cx === undefined &&
    pieProps?.cy === undefined &&
    pieProps?.minAngle === undefined &&
    pieProps?.label === undefined &&
    pieProps?.data === undefined &&
    pieProps?.dataKey === undefined &&
    pieProps?.outerRadius === undefined;
  const outerRadius = fitsLabels
    ? fitOutsideLabels(fullRadius, {
        floor: room * 0.25,
        angles: middleAngles(
          entries.map(entry => entry.value),
          pieProps?.startAngle ?? startAngle,
          pieProps?.endAngle ?? endAngle,
          pieProps?.paddingAngle ?? paddingAngle
        ),
        texts,
        cx: area.x + area.width / 2,
        cy: area.y + area.height / 2,
        width: chartWidth,
        height: chartHeight,
      })
    : fullRadius;
  // A pie drawn smaller for its labels keeps its ring's share of the radius,
  // so a donut keeps its hole.
  const ring = thickness * (outerRadius / fullRadius);
  const innerRadius = isDonut ? Math.max(0, outerRadius - ring) : 0;
  const renderLabel = (props: PieLabelRenderProps) => {
    const { cx, cy, index } = props;
    // A label on a slice sits halfway across it, at its middle angle.
    const angle = -(props.midAngle as number) * RADIAN;
    const radius = props.middleRadius as number;
    return (
      <text
        x={inside ? cx + radius * Math.cos(angle) : props.x}
        y={inside ? cy + radius * Math.sin(angle) : props.y}
        textAnchor={inside ? 'middle' : props.textAnchor}
        dominantBaseline="central"
        fill={inside ? shown[index].textFill : chartTokens.text}
        fontSize={LABEL_SIZE}
        className="recharts-pie-label-text"
      >
        {texts[index]}
      </text>
    );
  };
  return (
    <Pie
      data={entries}
      dataKey="value"
      nameKey="name"
      innerRadius={innerRadius}
      outerRadius={outerRadius}
      paddingAngle={paddingAngle}
      startAngle={startAngle}
      endAngle={endAngle}
      stroke={chartTokens.stroke}
      strokeWidth={strokeWidth}
      // The chart's drawing is its one tab stop: Recharts' arrow keys move
      // through the slices from there, and the Pie's own does nothing.
      rootTabIndex={-1}
      label={showLabels ? renderLabel : false}
      labelLine={outside}
      {...pieProps}
      {...animation}
    >
      {shown.map(slice => (
        <Cell key={slice.name} fill={slice.fill} />
      ))}
      {isDonut && centerLabel ? (
        <Label
          position="center"
          value={centerLabel}
          fill={chartTokens.label}
          fontSize={Math.max(12, Math.min(24, innerRadius / 3))}
          fontWeight={600}
        />
      ) : null}
    </Pie>
  );
}

/**
 * The `PieChart` component draws parts of a whole as the slices of a pie or a donut, with each slice's share in the tooltip and the data table.
 *
 * It wraps Recharts' `PieChart` with Bulma colors, a legend that hides and
 * shows slices, a tooltip in a Bulma box, and a data table that screen
 * readers read. The arrow keys move through the slices once the chart has
 * focus.
 *
 * @function
 * @param {PieChartProps} props - Props for the PieChart component.
 * @param {React.Ref<HTMLElement>} ref - Forwarded ref to the root `<figure>`.
 * @returns {JSX.Element} The rendered chart.
 *
 * @example
 * <PieChart
 *   label="Sales by channel"
 *   data={[
 *     { name: 'Online', value: 540, color: 'primary' },
 *     { name: 'Retail', value: 320, color: 'info' },
 *   ]}
 *   isDonut
 *   hasLegend
 * />
 */
export const PieChart = forwardRef<HTMLElement, PieChartProps>(
  (
    {
      data,
      labels,
      isDonut = false,
      thickness = 40,
      centerLabel,
      paddingAngle = 0,
      startAngle = 90,
      endAngle = -270,
      showLabels = false,
      labelsType = 'value',
      labelsPosition = 'outside',
      strokeWidth = 1,
      hasTooltip,
      tooltipProps,
      hasLegend,
      legendPosition,
      hiddenSeries,
      defaultHiddenSeries,
      onHiddenSeriesChange,
      valueFormatter,
      unit,
      width,
      height,
      pieProps,
      chartProps,
      label,
      description,
      children,
      ...rest
    },
    ref
  ) => {
    const { format, formatPercent, shown, entries, table, legend, tooltip } =
      useSlices({
        data,
        labels,
        valueFormatter,
        unit,
        hasLegend,
        legendPosition,
        hiddenSeries,
        defaultHiddenSeries,
        onHiddenSeriesChange,
        hasTooltip,
        tooltipProps,
      });
    const texts = shown.map(slice =>
      labelsType === 'percent'
        ? formatPercent(slice.share)
        : format(slice.value)
    );

    const animation = useSteadyAnimation(entries, [
      isDonut,
      thickness,
      paddingAngle,
      startAngle,
      endAngle,
      showLabels,
      labelsPosition,
      width,
      height,
      pieProps,
      chartProps,
    ]);

    return (
      <ChartFrame
        ref={ref}
        label={label}
        description={description}
        table={table}
        legend={legend}
        {...rest}
      >
        {surface => (
          <RechartsPieChart
            {...surface}
            {...chartSize(width, height)}
            {...chartProps}
          >
            <SlicePie
              entries={entries}
              shown={shown}
              texts={texts}
              isDonut={isDonut}
              thickness={thickness}
              centerLabel={centerLabel}
              paddingAngle={paddingAngle}
              startAngle={startAngle}
              endAngle={endAngle}
              showLabels={showLabels}
              labelsPosition={labelsPosition}
              strokeWidth={strokeWidth}
              pieProps={pieProps}
              animation={animation.animate('slices', pieProps)}
            />
            {tooltip}
            {children}
            {animation.watch}
          </RechartsPieChart>
        )}
      </ChartFrame>
    );
  }
);
PieChart.displayName = 'PieChart';
