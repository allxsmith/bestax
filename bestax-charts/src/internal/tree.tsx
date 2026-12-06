import React from 'react';
import { ResponsiveContainer, type TooltipContentProps } from 'recharts';
import { defaultColor, resolveColor, type ChartColor } from './colors';
import { ChartTooltip } from './ChartTooltip';
import type { ChartFormat } from './format';
import type { ChartTableData } from './ChartTable';
import type { ChartSize } from '../types';

/** One node of a tree chart's `data`, such as a category or one of its parts. */
export interface ChartNode {
  /**
   * What the node is called. The chart writes it on the node, and the data
   * table heads the node's row with it, after its ancestors' names.
   */
  name: string;
  /**
   * The node's size. A node with children takes the sum of theirs instead,
   * and a missing or negative value counts as zero.
   */
  value?: number | undefined;
  /**
   * Its color. Without one, a top-level node takes the next of Bulma's
   * palette colors, and a node below takes its parent's, so each branch
   * draws in one color.
   */
  color?: ChartColor | undefined;
  /** The nodes inside this one. */
  children?: ChartNode[] | undefined;
}

/** The header text of a tree chart's data table and tooltip, to translate. */
export interface TreeChartLabels {
  /**
   * The header of the column of node names.
   * @defaultValue 'Name'
   */
  name?: string | undefined;
  /**
   * The header of the column of values.
   * @defaultValue 'Value'
   */
  value?: string | undefined;
  /**
   * The header of the column of each node's share of the whole.
   * @defaultValue 'Share'
   */
  share?: string | undefined;
}

/** A node of `data` as a tree chart draws it. */
export interface TreeItem {
  /** Its place in the depth-first order the data table lists. */
  index: number;
  name: string;
  /** Its own name after its ancestors', from the top. */
  path: string[];
  /** Where it sits: its index among its siblings at each level, from the top. */
  indexPath: number[];
  value: number;
  /** Its value as a share of the whole, from 0 to 1. */
  share: number;
  /** Its color, its own or the one it takes from its parent or the palette. */
  color: ChartColor;
  /** `color` as CSS. */
  fill: string;
  children: TreeItem[];
}

/** A tree chart's data as it draws it. */
export interface Tree {
  /** The top-level nodes. */
  roots: TreeItem[];
  /** Every node, depth first. */
  items: TreeItem[];
  /** The sum of the top-level nodes' values. */
  total: number;
  /** How many levels deep it goes. */
  levels: number;
}

/** The key under which the data handed to Recharts carries each node. */
export const NODE_KEY = 'bestaxNode';

const ownValue = (value: unknown) =>
  typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : 0;

/**
 * Works out what a tree chart draws: each node's value (a parent's is the sum
 * of its children's), its share of the whole, its path, and its color.
 */
export function buildTree(data: readonly ChartNode[]): Tree {
  const items: TreeItem[] = [];
  const visit = (
    node: ChartNode,
    siblingIndex: number,
    parent: TreeItem | undefined
  ): TreeItem => {
    const color = node.color ?? parent?.color ?? defaultColor(siblingIndex);
    const item: TreeItem = {
      index: items.length,
      name: node.name,
      path: [...(parent?.path ?? []), node.name],
      indexPath: [...(parent?.indexPath ?? []), siblingIndex],
      value: 0,
      share: 0,
      color,
      fill: resolveColor(color),
      children: [],
    };
    items.push(item);
    item.children = (node.children ?? []).map((child, index) =>
      visit(child, index, item)
    );
    item.value =
      item.children.length > 0
        ? item.children.reduce((sum, child) => sum + child.value, 0)
        : ownValue(node.value);
    return item;
  };
  const roots = data.map((node, index) => visit(node, index, undefined));
  const total = roots.reduce((sum, item) => sum + item.value, 0);
  let levels = 0;
  for (const item of items) {
    item.share = total > 0 ? item.value / total : 0;
    levels = Math.max(levels, item.path.length);
  }
  return { roots, items, total, levels };
}

/** What a node is called in the data table and the tooltip. */
export const itemPath = (item: TreeItem) => item.path.join(' / ');

/**
 * A tree chart's data table: a row per node, depth first, headed by its path
 * ("Fruit / Apples"), with its value and its share of the whole.
 */
export const treeTable = (
  items: TreeItem[],
  labels: TreeChartLabels | undefined,
  format: ChartFormat,
  formatPercent: (share: number) => string
): ChartTableData => ({
  columns: [
    labels?.name ?? 'Name',
    labels?.value ?? 'Value',
    labels?.share ?? 'Share',
  ],
  rows: items.map(item => ({
    header: itemPath(item),
    cells: [format(item.value), formatPercent(item.share)],
  })),
});

/** The node a Recharts tooltip entry or label entry carries, if any. */
export const itemOf = (payload: unknown): TreeItem | undefined =>
  payload && typeof payload === 'object'
    ? ((payload as Record<string, unknown>)[NODE_KEY] as TreeItem | undefined)
    : undefined;

/**
 * The tooltip's content for a tree chart: the hovered node's path, then its
 * value and its share of the whole.
 */
export const treeTooltip =
  (
    labels: TreeChartLabels | undefined,
    format: ChartFormat,
    formatPercent: (share: number) => string
  ) =>
  (props: TooltipContentProps) => {
    const { active, payload } = props;
    const item = itemOf(payload?.[0]?.payload);
    if (!active || !item) return null;
    return (
      <ChartTooltip
        placement={props}
        title={itemPath(item)}
        rows={[
          {
            key: 'value',
            name: labels?.value ?? 'Value',
            value: format(item.value),
            color: item.fill,
          },
          {
            key: 'share',
            name: labels?.share ?? 'Share',
            value: formatPercent(item.share),
          },
        ]}
      />
    );
  };

/** The size of the text the tree and flow charts write on their marks. */
export const LABEL_FONT_SIZE = 12;

/**
 * About how wide `text` is drawn at the labels' size. Measuring needs a
 * browser, and the server draws the chart too, so this estimates it from an
 * average character's width.
 */
export const textWidth = (text: string) => text.length * LABEL_FONT_SIZE * 0.6;

/** Space kept between a label and the edge of the mark it's written in. */
export const LABEL_PADDING = 4;

/** Whether `text` fits inside a `width` by `height` rectangle. */
export const fitsInRect = (text: string, width: number, height: number) =>
  textWidth(text) + LABEL_PADDING * 2 <= width &&
  LABEL_FONT_SIZE + LABEL_PADDING * 2 <= height;

/** A ring sector, as Recharts describes one (angles in degrees). */
export interface SectorBox {
  cx: number;
  cy: number;
  innerRadius: number;
  outerRadius: number;
  startAngle: number;
  endAngle: number;
}

/** The middle of a sector, where its label goes. */
export const sectorMiddle = (sector: SectorBox) => {
  const angle = ((sector.startAngle + sector.endAngle) / 2) * (Math.PI / 180);
  const radius = (sector.innerRadius + sector.outerRadius) / 2;
  return {
    x: sector.cx + radius * Math.cos(angle),
    y: sector.cy - radius * Math.sin(angle),
  };
};

/**
 * Whether `text`, written level at the middle of `sector`, stays inside it:
 * every corner of the text's box is between the sector's two radii and
 * within its angles.
 */
export const fitsInSector = (text: string, sector: SectorBox) => {
  const sweep = Math.abs(sector.endAngle - sector.startAngle);
  const from = Math.min(sector.startAngle, sector.endAngle);
  const middle = sectorMiddle(sector);
  const halfWidth = textWidth(text) / 2;
  const halfHeight = LABEL_FONT_SIZE / 2;
  return [
    [-halfWidth, -halfHeight],
    [halfWidth, -halfHeight],
    [-halfWidth, halfHeight],
    [halfWidth, halfHeight],
  ].every(([dx, dy]) => {
    const x = middle.x + dx - sector.cx;
    const y = sector.cy - (middle.y + dy);
    const radius = Math.hypot(x, y);
    const angle = (Math.atan2(y, x) * 180) / Math.PI;
    const into = (((angle - from) % 360) + 360) % 360;
    return (
      radius >= sector.innerRadius &&
      radius <= sector.outerRadius &&
      (sweep >= 360 || into <= sweep)
    );
  });
};

interface FitChartProps {
  width?: ChartSize | undefined;
  height?: ChartSize | undefined;
  /** Called with the container's size each time it's measured. */
  onResize?: ((width: number, height: number) => void) | undefined;
  /** Draws the chart at the size it's given: in pixels, or none to fill the container. */
  children: (size: { width?: number; height?: number }) => React.ReactElement;
}

/**
 * Sizes a Recharts chart that never follows its container on its own, as
 * Treemap and Sankey don't: pixels go to the chart, and a percentage puts it
 * in Recharts' `ResponsiveContainer`, which measures the container in the
 * browser and follows it as it changes.
 */
export function FitChart({
  width = '100%',
  height = 300,
  onResize,
  children,
}: FitChartProps) {
  if (typeof width === 'number' && typeof height === 'number') {
    return children({ width, height });
  }
  return (
    <ResponsiveContainer width={width} height={height} onResize={onResize}>
      {children({})}
    </ResponsiveContainer>
  );
}
