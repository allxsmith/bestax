import React, { forwardRef, useEffect, useRef, useState } from 'react';
import {
  Tooltip,
  Treemap as RechartsTreemap,
  type TooltipProps,
  type TreemapNode,
  type TreemapProps as RechartsTreemapProps,
} from 'recharts';
import { usePrefixedClassNames } from '@allxsmith/bestax-bulma';
import { ChartFrame } from '../internal/ChartFrame';
import { chartTokens, readableTextOn } from '../internal/colors';
import { useChartFormat, usePercentFormat } from '../internal/format';
import {
  FitChart,
  LABEL_FONT_SIZE,
  LABEL_PADDING,
  NODE_KEY,
  buildTree,
  fitsInRect,
  itemOf,
  treeTable,
  treeTooltip,
  type ChartNode,
  type TreeChartLabels,
  type TreeItem,
} from '../internal/tree';
import type { ChartBaseProps } from '../types';

export type { ChartNode, TreeChartLabels };

/**
 * Props for the Treemap component. The helper props, the other attributes
 * and the `ref` land on its root `<figure>`.
 *
 * @extraProp {React.Ref<HTMLElement>} [ref] - Ref forwarded to the root `<figure>`.
 */
export interface TreemapProps extends ChartBaseProps {
  /**
   * The nodes to draw, each a tile sized by its value. A node's `children`
   * are drawn inside it.
   */
  data: readonly ChartNode[];
  /**
   * How much of the tree it draws at once. `flat` draws every node, each
   * group's children inside it. `nest` draws one level at a time, a group's
   * name marked with ›: choosing a group, with the pointer or with Enter or
   * Space once Tab has reached it, draws its children in its place, and a
   * breadcrumb above the chart goes back up. The data table lists every node
   * either way.
   * @defaultValue 'flat'
   */
  type?: 'flat' | 'nest' | undefined;
  /**
   * The width to height ratio the tiles keep near. Recharts calls it
   * `aspectRatio`, a name the helper props already give Bulma's aspect ratio
   * classes.
   * @defaultValue 1.618 (the golden ratio)
   */
  tileAspectRatio?: number | undefined;
  /**
   * Writes each node's name inside its tile, in a color readable on it,
   * where the name fits. In a `flat` treemap only the innermost nodes are
   * named, since they cover their groups.
   * @defaultValue true
   */
  showLabels?: boolean;
  /** The header text of the data table and the tooltip, to translate. */
  labels?: TreeChartLabels | undefined;
  /** Props passed to Recharts' `Treemap`, after the chart's own, such as `nodeGap`. */
  chartProps?:
    Partial<React.ComponentProps<typeof RechartsTreemap>> | undefined;
  /** Props passed to Recharts' `Tooltip`, after the chart's own. */
  tooltipProps?: Partial<TooltipProps> | undefined;
}

/** The data Recharts lays out: each node with the item it draws. */
const treemapData = (
  items: TreeItem[],
  deep: boolean
): NonNullable<RechartsTreemapProps['data']> =>
  items.map(item => ({
    name: item.name,
    value: item.value,
    [NODE_KEY]: item,
    children:
      deep && item.children.length > 0
        ? treemapData(item.children, true)
        : undefined,
  }));

/**
 * The `Treemap` component draws a tree of values as nested tiles, each sized by its share of the whole.
 *
 * It wraps Recharts' `Treemap` with Bulma colors, names written in a color
 * readable on each tile, a tooltip in a Bulma box, and a data table that
 * screen readers read. A `nest` treemap draws one level at a time, and its
 * groups open from the keyboard as well as the pointer.
 *
 * @function
 * @param {TreemapProps} props - Props for the Treemap component.
 * @param {React.Ref<HTMLElement>} ref - Forwarded ref to the root `<figure>`.
 * @returns {JSX.Element} The rendered chart.
 *
 * @example
 * <Treemap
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
export const Treemap = forwardRef<HTMLElement, TreemapProps>(
  (
    {
      data,
      type = 'flat',
      tileAspectRatio,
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
    const formatPercent = usePercentFormat();
    const breadcrumbClass = usePrefixedClassNames(
      'chart-breadcrumb',
      'breadcrumb',
      'is-small',
      'mb-2'
    );
    const stepClass = usePrefixedClassNames('button', 'is-ghost', 'is-small');
    const currentClass = usePrefixedClassNames('is-active');
    const currentTextClass = usePrefixedClassNames(
      'px-3',
      'has-text-weight-semibold'
    );
    const tree = buildTree(data);
    const nest = type === 'nest';

    // A nest treemap's open groups, by their place in the tree. Opening or
    // leaving one moves the focus to the breadcrumb's last step, since the
    // tile or step that had it is gone.
    const [openPath, setOpenPath] = useState<number[]>([]);
    const [focused, setFocused] = useState<number | null>(null);
    const currentRef = useRef<HTMLSpanElement>(null);
    const movedRef = useRef(false);
    useEffect(() => {
      if (movedRef.current) {
        movedRef.current = false;
        currentRef.current?.focus();
      }
    }, [openPath]);
    const go = (path: number[]) => {
      movedRef.current = true;
      setFocused(null);
      setOpenPath(path);
    };

    // The groups open, as far as the data still has them.
    const trail: TreeItem[] = [];
    let shown = tree.roots;
    if (nest) {
      for (const index of openPath) {
        const group = shown[index];
        if (!group || group.children.length === 0) break;
        trail.push(group);
        shown = group.children;
      }
    }

    const tile = (node: TreemapNode) => {
      const item = itemOf(node);
      // The root spans the whole chart, under every node.
      if (!item) return <g />;
      const { x, y, width: w, height: h } = node;
      const opens = nest && item.children.length > 0;
      const onTop = nest || item.children.length === 0;
      const textColor = readableTextOn(item.color);
      // A group that opens says so after its name, as Recharts' own nest
      // treemap marks one with an arrow.
      const text = opens ? `${item.name} ›` : item.name;
      return (
        <g
          {...(opens
            ? {
                role: 'button',
                tabIndex: 0,
                'aria-label': item.name,
                cursor: 'pointer',
                style: { outline: 'none' },
                onClick: () => go(item.indexPath),
                onKeyDown: (event: React.KeyboardEvent) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    go(item.indexPath);
                  }
                },
                onFocus: () => setFocused(item.index),
                onBlur: () => setFocused(null),
              }
            : {})}
        >
          <rect
            x={x}
            y={y}
            width={w}
            height={h}
            fill={item.fill}
            stroke={chartTokens.stroke}
            strokeWidth={2}
            // How Recharts finds the tile under a finger as it moves.
            data-recharts-item-index={node.tooltipIndex}
          />
          {focused === item.index ? (
            <rect
              x={x + 3}
              y={y + 3}
              width={Math.max(w - 6, 0)}
              height={Math.max(h - 6, 0)}
              fill="none"
              stroke={textColor}
              strokeWidth={2}
            />
          ) : null}
          {showLabels && onTop && fitsInRect(text, w, h) ? (
            <text
              x={x + LABEL_PADDING}
              y={y + LABEL_PADDING + LABEL_FONT_SIZE}
              fill={textColor}
              fontSize={LABEL_FONT_SIZE}
              pointerEvents="none"
            >
              {text}
            </text>
          ) : null}
        </g>
      );
    };

    const steps = [
      { name: label, path: [] as number[] },
      ...trail.map(group => ({ name: group.name, path: group.indexPath })),
    ];

    return (
      <ChartFrame
        ref={ref}
        label={label}
        description={description}
        table={treeTable(tree.items, labels, format, formatPercent)}
        {...rest}
      >
        {surface => (
          <>
            {nest ? (
              // A navigation landmark named by the chart, as Bulma's
              // breadcrumb is a <nav>, so the trail is found and told apart.
              <nav className={breadcrumbClass} aria-label={label}>
                <ul>
                  {steps.map((step, index) =>
                    index < steps.length - 1 ? (
                      <li key={index}>
                        <button
                          type="button"
                          className={stepClass}
                          onClick={() => go(step.path)}
                        >
                          {step.name}
                        </button>
                      </li>
                    ) : (
                      <li key={index} className={currentClass}>
                        <span
                          ref={currentRef}
                          tabIndex={-1}
                          aria-current="location"
                          className={currentTextClass}
                        >
                          {step.name}
                        </span>
                      </li>
                    )
                  )}
                </ul>
              </nav>
            ) : null}
            <FitChart width={width} height={height}>
              {size => (
                <RechartsTreemap
                  {...surface}
                  // Treemap passes these on to its <svg>. A flat treemap is
                  // one picture; a nest one holds the buttons of its groups.
                  {...{ role: nest ? 'group' : 'img' }}
                  data={
                    nest
                      ? treemapData(shown, false)
                      : treemapData(tree.roots, true)
                  }
                  dataKey="value"
                  nameKey="name"
                  aspectRatio={tileAspectRatio}
                  content={tile}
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
                </RechartsTreemap>
              )}
            </FitChart>
          </>
        )}
      </ChartFrame>
    );
  }
);
Treemap.displayName = 'Treemap';
