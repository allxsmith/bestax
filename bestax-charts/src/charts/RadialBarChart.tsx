import React, { forwardRef } from 'react';
import {
  Cell,
  Label,
  LabelList,
  PolarAngleAxis,
  RadialBar,
  RadialBarChart as RechartsRadialBarChart,
  type LabelProps,
  type RadialBarProps,
} from 'recharts';
import { useSteadyAnimation } from '../internal/animation';
import { ChartFrame, chartSize } from '../internal/ChartFrame';
import { chartTokens } from '../internal/colors';
import { useSlices, type SliceChartProps } from '../internal/slices';

/** The size of a bar's label, in pixels. */
const LABEL_SIZE = 12;

/** The part of a bar's sector its label's room is measured from. */
type BarSector = {
  innerRadius: number;
  outerRadius: number;
  startAngle: number;
  endAngle: number;
};

/**
 * Whether a label fits on its bar. Recharts writes it along the middle of the
 * bar from `offset` degrees past its start, and each character is taken as
 * 0.6em, a little wider than a digit.
 */
const fitsOnBar = (sector: BarSector, text: string, offset: number) => {
  const radius = (sector.innerRadius + sector.outerRadius) / 2;
  const sweep = Math.min(Math.abs(sector.endAngle - sector.startAngle), 360);
  const room = ((sweep - offset) * Math.PI * radius) / 180;
  return text.length * LABEL_SIZE * 0.6 <= room;
};

/**
 * Writes each bar's value at its start, in the `-invert` of the bar's color
 * when it fits on the bar. A bar too short for it, a value of 0 among them,
 * leaves it on the track or the page, so it takes the chart's strong text
 * color there.
 */
const barLabel =
  (texts: readonly string[], fills: readonly string[]) =>
  (props: LabelProps) => {
    // Recharts hands every label in a list its index, and its bar's sector.
    const index = props.index as number;
    const onBar = fitsOnBar(
      props.viewBox as BarSector,
      texts[index],
      Number(props.offset ?? 5)
    );
    return (
      <Label
        {...props}
        content={undefined}
        value={texts[index]}
        fill={onBar ? fills[index] : chartTokens.label}
      />
    );
  };

/**
 * Props for the RadialBarChart component. The helper props, the other
 * attributes and the `ref` land on its root `<figure>`.
 *
 * @extraProp {React.Ref<HTMLElement>} [ref] - Ref forwarded to the root `<figure>`.
 */
export interface RadialBarChartProps extends SliceChartProps {
  /**
   * The bars, from the innermost ring out, each a `name`, a `value` and an
   * optional `color`.
   */
  data: SliceChartProps['data'];
  /**
   * The names of the bars that are hidden, when you hold that state. A
   * hidden bar leaves the drawing and the tooltip, and the rings shown take
   * its room, but it stays in the data table.
   */
  hiddenSeries?: string[] | undefined;
  /**
   * The width of each ring, in pixels. Without one, the rings share the room
   * between the chart's middle and its edge. Rings wider than their share of
   * it overlap.
   */
  barSize?: number | undefined;
  /**
   * Where each bar starts, in degrees counter-clockwise from three o'clock.
   * The default and `endAngle`'s run the bars clockwise from the top, as
   * `RingProgress` does.
   */
  startAngle?: number | undefined;
  /** Where a bar of value `max` ends, in degrees counter-clockwise from three o'clock. */
  endAngle?: number | undefined;
  /** Draws each bar's track, the full ring a bar of value `max` fills. */
  hasBackground?: boolean;
  /**
   * The value a full ring stands for. A larger value still draws a full ring,
   * and one below zero an empty one. A `max` that isn't more than 0 is
   * ignored.
   * @defaultValue the largest value in `data`, hidden bars included, so
   * hiding one leaves the others as they are
   */
  max?: number | undefined;
  /**
   * Writes each bar's value at its start. The label takes the `-invert` color
   * of a Bulma color, which stays readable on the bar; on a CSS color it takes
   * the chart's text color, so check that it reads. A bar too short for its
   * label, such as one of 0, leaves it on the track, in the chart's strong
   * text color.
   */
  showLabels?: boolean;
  /** Props passed to Recharts' `RadialBar`, after the chart's own, such as `cornerRadius`. */
  radialBarProps?: Partial<Omit<RadialBarProps, 'ref'>> | undefined;
  /**
   * Props passed to Recharts' `RadialBarChart`, after the chart's own, such
   * as `innerRadius` for the size of the hole in the middle.
   */
  chartProps?:
    Partial<React.ComponentProps<typeof RechartsRadialBarChart>> | undefined;
}

/**
 * The `RadialBarChart` component draws values as bars bent into rings, one ring per value, each filled as far as its value goes toward a full ring.
 *
 * It wraps Recharts' `RadialBarChart` with Bulma colors, a track behind each
 * bar, a legend that hides and shows bars, a tooltip in a Bulma box, and a
 * data table that screen readers read. The arrow keys move through the bars
 * once the chart has focus.
 *
 * @function
 * @param {RadialBarChartProps} props - Props for the RadialBarChart component.
 * @param {React.Ref<HTMLElement>} ref - Forwarded ref to the root `<figure>`.
 * @returns {JSX.Element} The rendered chart.
 *
 * @example
 * <RadialBarChart
 *   label="Daily goals"
 *   data={[
 *     { name: 'Move', value: 420, color: 'danger' },
 *     { name: 'Exercise', value: 25, color: 'success' },
 *   ]}
 *   max={500}
 *   hasLegend
 * />
 */
export const RadialBarChart = forwardRef<HTMLElement, RadialBarChartProps>(
  (
    {
      data,
      labels,
      barSize,
      startAngle = 90,
      endAngle = -270,
      hasBackground = true,
      max,
      showLabels = false,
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
      radialBarProps,
      chartProps,
      label,
      description,
      children,
      ...rest
    },
    ref
  ) => {
    const amounts = data.map(slice => Number(slice.value) || 0);
    // A scale of nothing would draw nothing at all, so a max that isn't more
    // than 0, or a chart of zeros, measures its bars against 1.
    const full =
      max !== undefined && max > 0 ? max : Math.max(0, ...amounts) || 1;
    const { format, shown, entries, table, legend, tooltip } = useSlices({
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
      // Each bar fills toward `max`, so that's what its share is of.
      shareBase: { max: full },
      shareLabel: 'Of maximum',
    });
    // Recharts stretches a polar axis to fit every value, so a value past
    // `max` is drawn at `max`, a full ring, and one below zero at zero. The
    // tooltip, the labels and the table read the value itself.
    const bars = entries.map(entry => ({
      ...entry,
      value: Math.min(Math.max(Number(entry.value) || 0, 0), full),
    }));

    const animation = useSteadyAnimation(bars, [
      full,
      barSize,
      startAngle,
      endAngle,
      width,
      height,
      radialBarProps,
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
          <RechartsRadialBarChart
            data={bars}
            startAngle={startAngle}
            endAngle={endAngle}
            innerRadius="30%"
            outerRadius="100%"
            {...surface}
            {...chartSize(width, height)}
            {...chartProps}
          >
            {/* The scale of every bar, drawn as nothing: the track shows it. */}
            <PolarAngleAxis
              type="number"
              domain={[0, full]}
              tick={false}
              tickLine={false}
              axisLine={false}
            />
            <RadialBar
              dataKey="value"
              barSize={barSize}
              background={hasBackground ? { fill: chartTokens.track } : false}
              {...radialBarProps}
              {...animation.animate('bars', radialBarProps)}
            >
              {shown.map(slice => (
                <Cell key={slice.name} fill={slice.fill} />
              ))}
              {showLabels ? (
                <LabelList
                  position="insideStart"
                  fontSize={LABEL_SIZE}
                  content={barLabel(
                    shown.map(slice => format(slice.value)),
                    shown.map(slice => slice.textFill)
                  )}
                />
              ) : null}
            </RadialBar>
            {tooltip}
            {animation.watch}
            {children}
          </RechartsRadialBarChart>
        )}
      </ChartFrame>
    );
  }
);
RadialBarChart.displayName = 'RadialBarChart';
