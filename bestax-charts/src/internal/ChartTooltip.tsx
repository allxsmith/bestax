import type { ReactNode } from 'react';
import { usePrefixedClassNames } from '@allxsmith/bestax-bulma';
import {
  useChartWidth,
  usePlotArea,
  type SymbolType,
  type TooltipContentProps,
} from 'recharts';
import { Swatch } from './Swatch';

/** One line of a tooltip. */
export interface ChartTooltipRow {
  /** A key unique among the rows. */
  key: string;
  /** What the value is, such as the series' label. */
  name: string;
  /** The value, already written as text. */
  value: string;
  /** The CSS color of the swatch beside it, or none for no swatch. */
  color?: string | undefined;
  /** The shape the swatch draws in place of its square. */
  shape?: SymbolType | undefined;
  /** How opaque the swatch's fill is, for a value drawn faint, such as a band. */
  fillOpacity?: number | undefined;
}

interface ChartTooltipProps {
  /** A heading, such as the category under the pointer. */
  title?: ReactNode | undefined;
  rows: ChartTooltipRow[];
  /**
   * The props Recharts hands the tooltip's content, which say how it's
   * placed across.
   */
  placement?:
    | Pick<
        TooltipContentProps,
        'allowEscapeViewBox' | 'position' | 'portal' | 'reverseDirection'
      >
    | undefined;
}

/**
 * The widest the box can be and still lie inside the chart where Recharts
 * puts it. Recharts keeps a box that fits the plot inside it, and starts one
 * wider at the plot's left edge, so the box has the room from there to the
 * chart's right edge. One that runs the other way, from the pointer
 * (`reverseDirection`), stays inside only while it fits the plot. Nothing
 * where `tooltipProps` take the tooltip out of the chart's hands: a `portal`
 * draws it elsewhere, and an `allowEscapeViewBox` or `position` across lets
 * it leave the plot or fixes its place.
 */
const roomAcross = (
  placement: ChartTooltipProps['placement'],
  plot: { x: number; width: number } | undefined,
  chartWidth: number | undefined
): number | undefined => {
  if (
    !plot ||
    chartWidth === undefined ||
    placement?.portal != null ||
    placement?.allowEscapeViewBox?.x === true ||
    typeof placement?.position?.x === 'number'
  ) {
    return undefined;
  }
  return placement?.reverseDirection?.x === true
    ? plot.width
    : chartWidth - plot.x;
};

/** How far a tooltip a chart places itself sits from the point it's for. */
export const TOOLTIP_OFFSET = 10;

/**
 * Where a chart that places its own tooltip puts the box's top left corner,
 * for a box of `box`'s size about `anchor`, inside an area of `area`'s size:
 * below and after the anchor, as Recharts places one, or before or above it
 * where there's no room after or below. Where there's room on neither side,
 * it's against the area's far edge, or its start for a box bigger than the
 * area.
 */
export function placeTooltip(
  anchor: { x: number; y: number },
  box: { width: number; height: number },
  area: { width: number; height: number }
) {
  const place = (at: number, size: number, room: number) => {
    const after = at + TOOLTIP_OFFSET;
    if (after + size <= room) return after;
    const before = at - TOOLTIP_OFFSET - size;
    if (before >= 0) return before;
    return Math.max(0, room - size);
  };
  return {
    x: place(anchor.x, box.width, area.width),
    y: place(anchor.y, box.height, area.height),
  };
}

/**
 * The tooltip's content: a small Bulma `box` with a heading and a line per
 * value, which follows `Theme` and dark mode like any other box. Recharts
 * places it.
 *
 * Recharts keeps a tooltip inside the plot while it fits there, and starts
 * one wider than the plot at the plot's left edge, from where it can run out
 * of a narrow chart. So inside a chart the box is no wider than the room
 * `roomAcross` gives it. A line too wide for it puts its value under its
 * name, and a word too long for a line breaks, which keeps the box whole on a
 * phone. A tooltip that fits looks as it did.
 */
export function ChartTooltip({ title, rows, placement }: ChartTooltipProps) {
  const plot = usePlotArea();
  const chartWidth = useChartWidth();
  const boxClass = usePrefixedClassNames('chart-tooltip', 'box', 'p-2');
  const titleClass = usePrefixedClassNames(
    'chart-tooltip-title',
    'is-size-7',
    'has-text-weight-semibold',
    'mb-1'
  );
  const rowClass = usePrefixedClassNames(
    'chart-tooltip-row',
    'is-flex',
    'is-flex-wrap-wrap',
    'is-align-items-center',
    'is-gap-1',
    'is-size-7'
  );
  // The swatch stays with its name when the line wraps.
  const nameClass = usePrefixedClassNames(
    'is-flex',
    'is-align-items-center',
    'is-gap-1'
  );
  const valueClass = usePrefixedClassNames(
    'ml-auto',
    'pl-3',
    'has-text-weight-semibold'
  );
  const room = roomAcross(placement, plot, chartWidth);
  const hasTitle =
    title !== undefined && title !== null && title !== '' && title !== false;
  if (!hasTitle && rows.length === 0) return null;
  return (
    <div
      className={boxClass}
      // The room is measured as the chart draws, so no class can give it.
      style={
        room !== undefined && room > 0
          ? { maxWidth: room, overflowWrap: 'anywhere' }
          : undefined
      }
    >
      {hasTitle ? <p className={titleClass}>{title}</p> : null}
      {rows.map(row => (
        <div key={row.key} className={rowClass}>
          <span className={nameClass}>
            {row.color ? (
              <Swatch
                color={row.color}
                shape={row.shape}
                fillOpacity={row.fillOpacity}
              />
            ) : null}
            <span>{row.name}</span>
          </span>
          <span className={valueClass}>{row.value}</span>
        </div>
      ))}
    </div>
  );
}
