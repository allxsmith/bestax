import React, { forwardRef } from 'react';
import {
  Sankey as RechartsSankey,
  Tooltip,
  type LabelProps,
  type TooltipContentProps,
  type TooltipProps,
} from 'recharts';
import { ChartFrame } from '../internal/ChartFrame';
import { ChartTooltip } from '../internal/ChartTooltip';
import { chartTokens, colorAt, type ChartColor } from '../internal/colors';
import { useChartFormat, type ChartFormat } from '../internal/format';
import { FitChart, LABEL_FONT_SIZE } from '../internal/tree';
import type { ChartBaseProps } from '../types';

/** One node of a Sankey diagram: a place the flows run from, to or through. */
export interface SankeyChartNode {
  /** What the node is called, written beside it and in the data table. */
  name: string;
  /**
   * Its color, which the flows leaving it take too. Without one, it takes
   * the next of Bulma's palette colors.
   */
  color?: ChartColor | undefined;
}

/** One flow of a Sankey diagram, from one node to another. */
export interface SankeyChartLink {
  /** The index in `nodes` of the node it runs from. */
  source: number;
  /** The index in `nodes` of the node it runs to. */
  target: number;
  /** How much flows, which sets the link's width. */
  value: number;
}

/** A Sankey diagram's nodes and the flows between them. */
export interface SankeyChartData {
  /** The nodes, which `links` name by their index. */
  nodes: readonly SankeyChartNode[];
  /** The flows between the nodes. */
  links: readonly SankeyChartLink[];
}

/** The header text of a Sankey diagram's data table and tooltip, to translate. */
export interface SankeyChartLabels {
  /**
   * The header of the column of the nodes each flow runs from.
   * @defaultValue 'From'
   */
  source?: string | undefined;
  /**
   * The header of the column of the nodes each flow runs to.
   * @defaultValue 'To'
   */
  target?: string | undefined;
  /**
   * The header of the column of the flows' values.
   * @defaultValue 'Value'
   */
  value?: string | undefined;
  /**
   * What the tooltip calls the total that runs through a node.
   * @defaultValue 'Total'
   */
  total?: string | undefined;
}

/**
 * Props for the Sankey component. The helper props, the other attributes and
 * the `ref` land on its root `<figure>`.
 *
 * @extraProp {React.Ref<HTMLElement>} [ref] - Ref forwarded to the root `<figure>`.
 */
export interface SankeyProps extends ChartBaseProps {
  /**
   * The nodes, and the links that flow between them. A link whose `source`
   * or `target` isn't the index of a node is left out, and so is one that
   * runs from a node to itself or back to a node its flow came from: a
   * Sankey draws flows that only move forward, and a loop leaves Recharts
   * nowhere to put its nodes.
   */
  data: SankeyChartData;
  /**
   * How wide each node's bar is, in pixels.
   * @defaultValue 10
   */
  nodeWidth?: number | undefined;
  /**
   * The gap between the nodes of one column, in pixels.
   * @defaultValue 10
   */
  nodePadding?: number | undefined;
  /**
   * How much the links curve, from 0 (straight) to 1.
   * @defaultValue 0.5
   */
  linkCurvature?: number | undefined;
  /**
   * How opaque the links are, from 0 to 1. Each takes its source node's
   * color, and see-through links let the nodes and the links they cross show.
   * @defaultValue 0.4
   */
  linkOpacity?: number | undefined;
  /**
   * Writes each node's name beside it: on the right, or on the left of a
   * node the flows end at.
   * @defaultValue true
   */
  showLabels?: boolean;
  /** The header text of the data table and the tooltip, to translate. */
  labels?: SankeyChartLabels | undefined;
  /** Props passed to Recharts' `Sankey`, after the chart's own, such as `iterations`. */
  chartProps?: Partial<React.ComponentProps<typeof RechartsSankey>> | undefined;
  /** Props passed to Recharts' `Tooltip`, after the chart's own. */
  tooltipProps?: Partial<TooltipProps> | undefined;
}

/** The keys under which the data handed to Recharts carries each index. */
const NODE_INDEX = 'bestaxNode';
const LINK_INDEX = 'bestaxLink';

/** The flows the diagram draws, and how much runs through each node. */
const flows = (data: SankeyChartData) => {
  const isNode = (index: number) =>
    Number.isInteger(index) && index >= 0 && index < data.nodes.length;
  // Links are kept in order, each unless the ones kept already lead from
  // its target back to its source, which would close a loop.
  const next = data.nodes.map((): number[] => []);
  const reaches = (from: number, to: number): boolean => {
    const seen = new Set<number>();
    const stack = [from];
    while (stack.length) {
      const node = stack.pop()!;
      if (node === to) return true;
      if (seen.has(node)) continue;
      seen.add(node);
      stack.push(...next[node]);
    }
    return false;
  };
  const links = data.links.filter(link => {
    if (!isNode(link.source) || !isNode(link.target)) return false;
    if (reaches(link.target, link.source)) return false;
    next[link.source].push(link.target);
    return true;
  });
  const into = data.nodes.map(() => 0);
  const out = data.nodes.map(() => 0);
  for (const link of links) {
    out[link.source] += link.value;
    into[link.target] += link.value;
  }
  return {
    links,
    totals: data.nodes.map((_, index) => Math.max(into[index], out[index])),
    // A node the flows end at sits at the right, so its name goes left.
    isEnd: data.nodes.map((_, index) => into[index] > 0 && out[index] === 0),
  };
};

const indexOf = (payload: unknown, key: string) => {
  const value =
    payload && typeof payload === 'object'
      ? (payload as Record<string, unknown>)[key]
      : undefined;
  return typeof value === 'number' ? value : undefined;
};

/**
 * The tooltip's content: a link's source, target and value, or a node's name
 * and the total that runs through it.
 */
const sankeyTooltip =
  (
    data: SankeyChartData,
    links: readonly SankeyChartLink[],
    totals: number[],
    colors: string[],
    labels: SankeyChartLabels | undefined,
    format: ChartFormat
  ) =>
  (props: TooltipContentProps) => {
    const { active, payload } = props;
    if (!active) return null;
    // Recharts hands a Sankey's tooltip the hovered node or link wrapped in
    // an entry of its own, with the data it was given as that entry's
    // `payload`.
    const entry = (payload?.[0]?.payload as { payload?: unknown } | undefined)
      ?.payload;
    const linkIndex = indexOf(entry, LINK_INDEX);
    const link = linkIndex === undefined ? undefined : links[linkIndex];
    if (link) {
      return (
        <ChartTooltip
          placement={props}
          rows={[
            {
              key: 'source',
              name: labels?.source ?? 'From',
              value: data.nodes[link.source].name,
              color: colors[link.source],
            },
            {
              key: 'target',
              name: labels?.target ?? 'To',
              value: data.nodes[link.target].name,
              color: colors[link.target],
            },
            {
              key: 'value',
              name: labels?.value ?? 'Value',
              value: format(link.value),
            },
          ]}
        />
      );
    }
    const nodeIndex = indexOf(entry, NODE_INDEX);
    if (nodeIndex === undefined) return null;
    return (
      <ChartTooltip
        placement={props}
        title={data.nodes[nodeIndex].name}
        rows={[
          {
            key: 'total',
            name: labels?.total ?? 'Total',
            value: format(totals[nodeIndex]),
            color: colors[nodeIndex],
          },
        ]}
      />
    );
  };

/**
 * The `Sankey` component draws flows between nodes, each link as wide as the amount that runs along it.
 *
 * It wraps Recharts' `Sankey` with Bulma colors, links in the colors of the
 * nodes they leave, node names beside the nodes, a tooltip in a Bulma box,
 * and a data table of every flow that screen readers read.
 *
 * @function
 * @param {SankeyProps} props - Props for the Sankey component.
 * @param {React.Ref<HTMLElement>} ref - Forwarded ref to the root `<figure>`.
 * @returns {JSX.Element} The rendered chart.
 *
 * @example
 * <Sankey
 *   label="Where visitors go"
 *   data={{
 *     nodes: [{ name: 'Home' }, { name: 'Pricing' }, { name: 'Docs' }],
 *     links: [
 *       { source: 0, target: 1, value: 320 },
 *       { source: 0, target: 2, value: 540 },
 *     ],
 *   }}
 * />
 */
export const Sankey = forwardRef<HTMLElement, SankeyProps>(
  (
    {
      data,
      nodeWidth,
      nodePadding,
      linkCurvature,
      linkOpacity = 0.4,
      showLabels = true,
      labels,
      hasTooltip = true,
      tooltipProps,
      valueFormatter,
      unit,
      width,
      height,
      chartProps,
      label,
      description,
      children,
      ...rest
    },
    ref
  ) => {
    const format = useChartFormat(valueFormatter, unit);
    const colors = data.nodes.map((node, index) => colorAt(node.color, index));
    const { links, totals, isEnd } = flows(data);

    // Recharts gives each node's label the node's rectangle as the viewBox.
    const nodeLabel = ({ index, viewBox }: LabelProps) => {
      const node = data.nodes[Number(index)];
      if (!node) return <g />;
      const box = viewBox as {
        x: number;
        y: number;
        width: number;
        height: number;
      };
      const left = isEnd[Number(index)];
      return (
        <text
          x={left ? box.x - 6 : box.x + box.width + 6}
          y={box.y + box.height / 2}
          textAnchor={left ? 'end' : 'start'}
          dominantBaseline="central"
          // A name often sits over the links, so it's drawn in the strong
          // text color with a halo of the page's background around it, which
          // keeps it readable over a link of any color, in either scheme.
          fill={chartTokens.label}
          stroke={chartTokens.stroke}
          strokeWidth={3}
          strokeLinejoin="round"
          paintOrder="stroke"
          fontSize={LABEL_FONT_SIZE}
          pointerEvents="none"
        >
          {node.name}
        </text>
      );
    };

    return (
      <ChartFrame
        ref={ref}
        label={label}
        description={description}
        table={{
          columns: [
            labels?.source ?? 'From',
            labels?.target ?? 'To',
            labels?.value ?? 'Value',
          ],
          rows: links.map(link => ({
            header: data.nodes[link.source].name,
            cells: [data.nodes[link.target].name, format(link.value)],
          })),
        }}
        {...rest}
      >
        {surface => (
          <FitChart width={width} height={height}>
            {size => (
              <RechartsSankey
                {...surface}
                // Recharts' keyboard layer can't reach a Sankey's nodes and
                // links: it would make the drawing a tab stop whose arrow
                // keys show an empty tooltip. So it's a picture, named and
                // described by the figure, with the data table beside it.
                role="img"
                accessibilityLayer={false}
                data={{
                  nodes: data.nodes.map((node, index) => ({
                    name: node.name,
                    fill: colors[index],
                    fillOpacity: 1,
                    [NODE_INDEX]: index,
                  })),
                  links: links.map((link, index) => ({
                    source: link.source,
                    target: link.target,
                    value: link.value,
                    stroke: colors[link.source],
                    strokeOpacity: linkOpacity,
                    [LINK_INDEX]: index,
                  })),
                }}
                nodeWidth={nodeWidth}
                nodePadding={nodePadding}
                linkCurvature={linkCurvature}
                label={showLabels ? nodeLabel : false}
                {...size}
                {...chartProps}
              >
                {hasTooltip ? (
                  <Tooltip
                    isAnimationActive={false}
                    content={sankeyTooltip(
                      data,
                      links,
                      totals,
                      colors,
                      labels,
                      format
                    )}
                    {...tooltipProps}
                  />
                ) : null}
                {children}
              </RechartsSankey>
            )}
          </FitChart>
        )}
      </ChartFrame>
    );
  }
);
Sankey.displayName = 'Sankey';
