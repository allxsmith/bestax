import React, { forwardRef } from 'react';
import {
  Cell,
  Label,
  Pie,
  PieChart as RechartsPieChart,
  usePlotArea,
  type PieLabelRenderProps,
  type PieProps,
} from 'recharts';
import { ChartFrame, chartSize } from '../internal/ChartFrame';
import { chartTokens } from '../internal/colors';
import {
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
   * unless `isDonut`. `pieProps` radii replace the ones the chart works out
   * from it.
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
  /** Where the labels sit: on each slice, or beside it with a line to it. */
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
}: SlicePieProps) {
  // Recharts draws its chart's parts only once the chart has a size, so
  // there's a plot area whenever this draws.
  const area = usePlotArea()!;
  const inside = labelsPosition === 'inside';
  const outside = showLabels && !inside;
  // Recharts' own radius, 80% of the room, leaves space for labels beside
  // the slices; without them the pie takes nearly all of it.
  const room = Math.min(area.width, area.height) / 2;
  const outerRadius = room * (outside ? 0.8 : 0.95);
  const innerRadius = isDonut ? Math.max(0, outerRadius - thickness) : 0;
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
        fontSize={12}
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
            />
            {tooltip}
            {children}
          </RechartsPieChart>
        )}
      </ChartFrame>
    );
  }
);
PieChart.displayName = 'PieChart';
