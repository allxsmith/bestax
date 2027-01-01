import React, { forwardRef } from 'react';
import {
  Cell,
  Funnel,
  FunnelChart as RechartsFunnelChart,
  Label,
  LabelList,
  type FunnelProps,
  type LabelProps,
} from 'recharts';
import { useSteadyAnimation } from '../internal/animation';
import { ChartFrame, chartSize } from '../internal/ChartFrame';
import { chartTokens } from '../internal/colors';
import {
  sliceLabel,
  useSlices,
  type SliceChartProps,
} from '../internal/slices';

/**
 * Props for the FunnelChart component. The helper props, the other attributes
 * and the `ref` land on its root `<figure>`.
 *
 * @extraProp {React.Ref<HTMLElement>} [ref] - Ref forwarded to the root `<figure>`.
 */
export interface FunnelChartProps extends SliceChartProps {
  /**
   * The stages, top to bottom, each a `name`, a `value` and an optional
   * `color`. Each stage is as wide as its value is against the largest, and
   * narrows to the width of the next.
   */
  data: SliceChartProps['data'];
  /**
   * The names of the stages that are hidden, when you hold that state. A
   * hidden stage leaves the drawing and the tooltip, and the stages shown
   * close up, but it stays in the data table.
   */
  hiddenSeries?: string[] | undefined;
  /**
   * Writes each stage's value on or beside it. A label on a stage takes the
   * `-invert` color of a Bulma color, which stays readable on it; on a CSS
   * color it takes the chart's text color, so check that it reads.
   */
  showLabels?: boolean;
  /**
   * Where the labels sit: on each stage, or beside it on the right or the
   * left, where the chart leaves them room.
   */
  labelsPosition?: 'inside' | 'right' | 'left' | undefined;
  /**
   * Draws the funnel upside down, narrowing upward (Recharts' `reversed`).
   */
  isReversed?: boolean;
  /**
   * Props passed to Recharts' `Funnel`, after the chart's own, such as
   * `lastShapeType="rectangle"` for a last stage drawn at its own width.
   */
  funnelProps?: Partial<Omit<FunnelProps, 'ref'>> | undefined;
  /** Props passed to Recharts' `FunnelChart`, after the chart's own, such as `margin`. */
  chartProps?:
    Partial<React.ComponentProps<typeof RechartsFunnelChart>> | undefined;
}

/** The room the chart leaves beside the funnel for labels on that side, in pixels. */
const LABEL_ROOM = 80;

/** Recharts' margin around a chart, in pixels. */
const MARGIN = 5;

/**
 * Widens a trapezoid's viewBox into a rectangle spanning its wider edge so
 * side labels sit clear of the slope instead of starting over the stage.
 */
const wideTrapezoidViewBox = (viewBox: LabelProps['viewBox']) => {
  if (!viewBox || !('width' in viewBox)) return viewBox;
  const { x, y, width, height } = viewBox;
  if (
    typeof x !== 'number' ||
    typeof y !== 'number' ||
    typeof width !== 'number' ||
    typeof height !== 'number'
  ) {
    return viewBox;
  }
  const edges = viewBox as { upperWidth?: unknown; lowerWidth?: unknown };
  const hasEdges =
    typeof edges.upperWidth === 'number' &&
    typeof edges.lowerWidth === 'number';
  const upperWidth = hasEdges ? (edges.upperWidth as number) : width;
  const wideWidth = hasEdges
    ? Math.max(edges.upperWidth as number, edges.lowerWidth as number)
    : width;
  const centerX = x + upperWidth / 2;
  return {
    x: centerX - wideWidth / 2,
    y,
    width: wideWidth,
    height,
    upperWidth: wideWidth,
    lowerWidth: wideWidth,
  };
};

const funnelSideLabel =
  (texts: readonly string[], fills: readonly string[]) =>
  (props: LabelProps) => {
    const index = props.index as number;
    return (
      <Label
        {...props}
        viewBox={wideTrapezoidViewBox(props.viewBox)}
        content={undefined}
        value={texts[index]}
        fill={fills[index]}
      />
    );
  };

/**
 * The `FunnelChart` component draws the stages of a process as a funnel, each stage as wide as its value, such as the visitors who reach each step of a sign-up.
 *
 * It wraps Recharts' `FunnelChart` with Bulma colors, labels that stay
 * readable on each stage, a legend that hides and shows stages, a tooltip in
 * a Bulma box, and a data table that screen readers read. The arrow keys move
 * through the stages once the chart has focus.
 *
 * @function
 * @param {FunnelChartProps} props - Props for the FunnelChart component.
 * @param {React.Ref<HTMLElement>} ref - Forwarded ref to the root `<figure>`.
 * @returns {JSX.Element} The rendered chart.
 *
 * @example
 * <FunnelChart
 *   label="Sign-up funnel"
 *   data={[
 *     { name: 'Visited', value: 5000 },
 *     { name: 'Signed up', value: 1800 },
 *     { name: 'Paid', value: 420 },
 *   ]}
 * />
 */
export const FunnelChart = forwardRef<HTMLElement, FunnelChartProps>(
  (
    {
      data,
      labels,
      showLabels = true,
      labelsPosition = 'inside',
      isReversed = false,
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
      funnelProps,
      chartProps,
      label,
      description,
      children,
      ...rest
    },
    ref
  ) => {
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
      // A funnel's stages are each a part of the one before, so a share of
      // their sum means nothing: each stage is read against the first.
      shareBase: 'first',
      shareLabel: 'Of first stage',
    });
    const inside = labelsPosition === 'inside';
    const room = (side: 'left' | 'right') =>
      showLabels && labelsPosition === side ? LABEL_ROOM : MARGIN;

    const animation = useSteadyAnimation(entries, [
      isReversed,
      labelsPosition,
      showLabels,
      width,
      height,
      funnelProps,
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
          <RechartsFunnelChart
            // The rows go on the chart, not the Funnel, for Recharts' arrow
            // keys to move through them.
            data={entries}
            margin={{
              top: MARGIN,
              bottom: MARGIN,
              left: room('left'),
              right: room('right'),
            }}
            {...surface}
            {...chartSize(width, height)}
            {...chartProps}
          >
            <Funnel
              dataKey="value"
              nameKey="name"
              reversed={isReversed}
              stroke={chartTokens.stroke}
              {...funnelProps}
              {...animation.animate('stages', funnelProps)}
            >
              {shown.map(slice => (
                <Cell key={slice.name} fill={slice.fill} />
              ))}
              {showLabels ? (
                <LabelList
                  position={labelsPosition}
                  fontSize={12}
                  content={(inside ? sliceLabel : funnelSideLabel)(
                    shown.map(slice => format(slice.value)),
                    shown.map(slice =>
                      inside ? slice.textFill : chartTokens.text
                    )
                  )}
                />
              ) : null}
            </Funnel>
            {tooltip}
            {animation.watch}
            {children}
          </RechartsFunnelChart>
        )}
      </ChartFrame>
    );
  }
);
FunnelChart.displayName = 'FunnelChart';
