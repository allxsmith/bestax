import React, { forwardRef, useState } from 'react';
import {
  SunburstChart as RechartsSunburstChart,
  Tooltip,
  type LabelProps,
  type SunburstData,
  type TooltipProps,
} from 'recharts';
import { ChartFrame } from '../internal/ChartFrame';
import { chartTokens, readableTextOn } from '../internal/colors';
import { useChartFormat, usePercentFormat } from '../internal/format';
import {
  FitChart,
  LABEL_FONT_SIZE,
  NODE_KEY,
  buildTree,
  fitsInSector,
  itemOf,
  sectorMiddle,
  treeTable,
  treeTooltip,
  type ChartNode,
  type SectorBox,
  type TreeChartLabels,
  type TreeItem,
} from '../internal/tree';
import type { ChartBaseProps, ChartSize } from '../types';

/**
 * Props for the SunburstChart component. The helper props, the other
 * attributes and the `ref` land on its root `<figure>`.
 *
 * @extraProp {React.Ref<HTMLElement>} [ref] - Ref forwarded to the root `<figure>`.
 */
export interface SunburstChartProps extends ChartBaseProps {
  /**
   * The nodes to draw: the top-level nodes as the inner ring, and each
   * node's `children` in the ring outside it, across the same angle.
   */
  data: readonly ChartNode[];
  /**
   * The radius of the hole in the middle, in pixels.
   * @defaultValue 50
   */
  innerRadius?: number | undefined;
  /**
   * The radius of the outer edge, in pixels.
   * @defaultValue half the smaller of the chart's width and height
   */
  outerRadius?: number | undefined;
  /**
   * Where the rings start, in degrees counterclockwise from three o'clock,
   * so 90 is twelve o'clock.
   * @defaultValue 90
   */
  startAngle?: number | undefined;
  /**
   * Where the rings end, in degrees as `startAngle`. Less than `startAngle`
   * draws clockwise.
   * @defaultValue -270
   */
  endAngle?: number | undefined;
  /**
   * The chart's width, in pixels or as a percentage of its container. A
   * percentage makes the chart follow its container's size, measured in the
   * browser. Recharts' SunburstChart draws its rings once the page has
   * loaded at any size, so on the server the figure renders with its data
   * table and no rings.
   * @defaultValue '100%'
   */
  width?: ChartSize | undefined;
  /**
   * Writes each node's name on its sector, in a color readable on it, where
   * the name fits.
   * @defaultValue true
   */
  showLabels?: boolean;
  /** The header text of the data table and the tooltip, to translate. */
  labels?: TreeChartLabels | undefined;
  /** Props passed to Recharts' `SunburstChart`, after the chart's own, such as `ringPadding`. */
  chartProps?:
    Partial<React.ComponentProps<typeof RechartsSunburstChart>> | undefined;
  /** Props passed to Recharts' `Tooltip`, after the chart's own. */
  tooltipProps?: Partial<TooltipProps> | undefined;
}

/** A node as Recharts draws it, with the item it stands for. */
const sunburstNode = (item: TreeItem): SunburstData => ({
  name: item.name,
  value: item.value,
  fill: item.fill,
  [NODE_KEY]: item,
  children:
    item.children.length > 0 ? item.children.map(sunburstNode) : undefined,
});

/**
 * The `SunburstChart` component draws a tree of values as rings, each node a sector sized by its share of the whole, around its parent.
 *
 * It wraps Recharts' `SunburstChart` with Bulma colors, names written in a
 * color readable on each sector, a tooltip in a Bulma box, and a data table
 * that screen readers read.
 *
 * @function
 * @param {SunburstChartProps} props - Props for the SunburstChart component.
 * @param {React.Ref<HTMLElement>} ref - Forwarded ref to the root `<figure>`.
 * @returns {JSX.Element} The rendered chart.
 *
 * @example
 * <SunburstChart
 *   label="Spending"
 *   data={[
 *     {
 *       name: 'Food',
 *       children: [
 *         { name: 'Groceries', value: 420 },
 *         { name: 'Dining out', value: 180 },
 *       ],
 *     },
 *     { name: 'Rent', value: 1200 },
 *   ]}
 * />
 */
export const SunburstChart = forwardRef<HTMLElement, SunburstChartProps>(
  (
    {
      data,
      innerRadius,
      outerRadius,
      startAngle = 90,
      endAngle = -270,
      showLabels = true,
      labels,
      hasTooltip = true,
      tooltipProps,
      valueFormatter,
      unit,
      // The sizes FitChart takes without them, so a pixel width with no
      // height still gives the rings a size to be laid out to.
      width = '100%',
      height = 300,
      chartProps,
      label,
      description,
      children,
      ...rest
    },
    ref
  ) => {
    const format = useChartFormat(valueFormatter, unit);
    const formatPercent = usePercentFormat();
    const tree = buildTree(data);
    const [measured, setMeasured] = useState<[number, number]>();

    // Recharts counts the root it's given as a ring when it works out how
    // wide each ring is, so it would leave a ring's width empty outside the
    // last one. Laying the rings out to a larger radius puts the last ring's
    // edge where `outerRadius` says, or at the edge of the chart.
    const inner = innerRadius ?? 50;
    const ringPadding = chartProps?.ringPadding ?? 2;
    const size =
      typeof width === 'number' && typeof height === 'number'
        ? [width, height]
        : measured;
    const edge =
      outerRadius ?? (size ? Math.min(size[0], size[1]) / 2 : undefined);
    const layoutRadius =
      edge === undefined || tree.levels === 0
        ? edge
        : inner +
          ((edge - inner - (tree.levels - 1) * ringPadding) *
            (tree.levels + 1)) /
            tree.levels;

    // Recharts gives each sector's label its ring sector as the viewBox.
    const sectorLabel = ({ value, viewBox }: LabelProps) => {
      const item = tree.items[Number(value)];
      const sector = viewBox as SectorBox;
      if (!item || !fitsInSector(item.name, sector)) return <g />;
      const { x, y } = sectorMiddle(sector);
      return (
        <text
          x={x}
          y={y}
          textAnchor="middle"
          dominantBaseline="central"
          fill={readableTextOn(item.color)}
          fontSize={LABEL_FONT_SIZE}
          pointerEvents="none"
        >
          {item.name}
        </text>
      );
    };

    return (
      <ChartFrame
        ref={ref}
        label={label}
        description={description}
        table={treeTable(tree.items, labels, format, formatPercent)}
        {...rest}
      >
        {surface => (
          // Recharts' SunburstChart passes nothing on to its <svg>, so the
          // drawing is named and described on this wrapper instead.
          <div role="img" {...surface}>
            <FitChart
              width={width}
              height={height}
              onResize={(measuredWidth, measuredHeight) =>
                setMeasured([measuredWidth, measuredHeight])
              }
            >
              {size => (
                <RechartsSunburstChart
                  data={{
                    name: label,
                    value: tree.total,
                    // With nothing to share out, there is nothing to draw.
                    children:
                      tree.total > 0 ? tree.roots.map(sunburstNode) : undefined,
                  }}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={inner}
                  outerRadius={layoutRadius}
                  startAngle={startAngle}
                  endAngle={endAngle}
                  stroke={chartTokens.stroke}
                  label={
                    showLabels
                      ? {
                          valueAccessor: entry => itemOf(entry.payload)?.index,
                          content: sectorLabel,
                        }
                      : false
                  }
                  {...size}
                  {...chartProps}
                >
                  {hasTooltip ? (
                    <Tooltip
                      isAnimationActive={false}
                      content={treeTooltip(labels, format, formatPercent)}
                      {...tooltipProps}
                    />
                  ) : null}
                  {children}
                </RechartsSunburstChart>
              )}
            </FitChart>
          </div>
        )}
      </ChartFrame>
    );
  }
);
SunburstChart.displayName = 'SunburstChart';
