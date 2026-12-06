import React, { forwardRef, useEffect, useId, useRef, useState } from 'react';
import { usePrefixedClassNames } from '@allxsmith/bestax-bulma';
import {
  DefaultZIndexes,
  Scatter,
  ScatterChart as RechartsScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZIndexLayer,
  useXAxisScale,
  useYAxisScale,
  type ScaleFunction,
  type TooltipContentProps,
  type TooltipProps,
  type XAxisProps,
  type YAxisProps,
} from 'recharts';
import { ChartFrame, chartSize } from '../internal/ChartFrame';
import { tickStyle, xAxisTitle, yAxisTitle } from '../internal/cartesian';
import { chartTokens, type ChartColor } from '../internal/colors';
import { useChartFormat, type ChartFormat } from '../internal/format';
import {
  bandAt,
  buildGrid,
  colorScale,
  type Band,
  type ChartCategory,
  type ColorScale,
  type Grid,
  type GridCell,
} from '../internal/grid';
import { ChartTooltip, type ChartTooltipRow } from '../internal/ChartTooltip';
import type { ChartTableData } from '../internal/ChartTable';
import { LABEL_FONT_SIZE, fitsInRect } from '../internal/tree';
import type { ChartBaseProps, ChartRow, ChartValueFormatter } from '../types';

export type { ChartCategory };

/** The keys of each row of a heatmap's `data` that hold its cell. */
export interface HeatmapDataKey {
  /** The key that holds the cell's column: its category on the x axis. */
  x: string;
  /** The key that holds the cell's row: its category on the y axis. */
  y: string;
  /** The key that holds the cell's value, which its color shows. */
  value: string;
}

/** The text the chart writes itself, to translate. */
export interface HeatmapLabels {
  /**
   * What the tooltip, the data table and the legend say for a cell with no
   * value.
   * @defaultValue 'No data'
   */
  empty?: string | undefined;
}

/**
 * Props for the Heatmap component. The helper props, the other attributes
 * and the `ref` land on its root `<figure>`.
 *
 * @extraProp {React.Ref<HTMLElement>} [ref] - Ref forwarded to the root `<figure>`.
 */
export interface HeatmapProps extends ChartBaseProps {
  /**
   * The cells to draw: one row each, with the keys `dataKey` names for its
   * column, its row and its value. A pair of categories no row names, or a
   * row whose value isn't a number, is drawn as an empty cell, which the
   * tooltip and the data table call empty. A row whose x or y isn't a string
   * or a number is left out, and when two rows name the same cell, the first
   * is drawn.
   */
  data: readonly ChartRow[];
  /**
   * The keys of each row that hold its cell: `x` its column, `y` its row and
   * `value` the number its color shows. A key with dots or brackets, such as
   * `pair.from`, reads a nested value, as Recharts does, unless a row has
   * that key itself.
   */
  dataKey: HeatmapDataKey;
  /**
   * The x categories, in the order the columns are drawn from the left. A
   * category listed here that no row has is drawn as a column of empty
   * cells, and categories `data` has that this leaves out follow the ones it
   * lists, in the order they first appear. Without it, the columns follow
   * the order their categories first appear in `data`. A category is matched
   * by its text, so `'2024'` here is the year 2024 in the data.
   */
  xCategories?: readonly ChartCategory[] | undefined;
  /**
   * The y categories, in the order the rows are drawn from the top. A
   * category listed here that no row has is drawn as a row of empty cells,
   * and categories `data` has that this leaves out follow the ones it lists,
   * in the order they first appear. Without it, the rows follow the order
   * their categories first appear in `data`. A category is matched by its
   * text, as in `xCategories`.
   */
  yCategories?: readonly ChartCategory[] | undefined;
  /**
   * How the colors run. `sequential` runs from a faint tint of `highColor`
   * at the scale's low end to `highColor` at its high end, for values that
   * run one way, such as counts. `diverging` runs from `lowColor` at the low
   * end, through the page's background at its middle, to `highColor` at the
   * high end, for values on either side of a middle, such as correlations.
   * @defaultValue 'sequential'
   */
  colorScale?: 'sequential' | 'diverging' | undefined;
  /**
   * The color of the scale's high end: a Bulma name, which follows `Theme`
   * and dark mode, or a CSS color. The colors between are mixed from it by
   * the browser with `color-mix()`, which takes a color and not a `url()`
   * pattern.
   * @defaultValue 'primary' on a sequential scale, 'info' on a diverging one
   */
  highColor?: ChartColor | undefined;
  /**
   * The color of the scale's low end, a Bulma name or a CSS color, as
   * `highColor` takes. A sequential scale runs from this color, rather than
   * from a tint of `highColor`, when it's given.
   * @defaultValue 'danger' on a diverging scale
   */
  lowColor?: ChartColor | undefined;
  /**
   * The values at the scale's ends: `[low, high]`, or `[low, middle, high]`
   * on a diverging scale, whose middle is otherwise halfway between. A value
   * past an end takes that end's color. Without one, a sequential scale
   * spans the data's lowest value to its highest, and a diverging one is
   * centered on zero and reaches the value farthest from it.
   */
  domain?: [number, number] | [number, number, number] | undefined;
  /**
   * Writes each cell's value inside it, where it fits, in the strong text
   * color with a halo of the page's background, so it reads on any cell.
   */
  showLabels?: boolean;
  /**
   * Shows a legend of the color scale: a strip of its colors with the values
   * at its ends (and its middle, on a diverging scale), and a swatch for an
   * empty cell when the grid has one. A grid with no values and no `domain`
   * has no strip, since it has no span to show. The legend is a key to the
   * colors, so screen readers skip it and read each value from the data
   * table.
   * @defaultValue true
   */
  hasLegend?: boolean;
  /**
   * Where the legend sits.
   * @defaultValue 'bottom'
   */
  legendPosition?: 'top' | 'bottom' | undefined;
  /**
   * Draws the x axis.
   * @defaultValue true
   */
  hasXAxis?: boolean;
  /**
   * Draws the y axis.
   * @defaultValue true
   */
  hasYAxis?: boolean;
  /**
   * A title for the x axis. It also heads the x category in the tooltip, and
   * the data table's first column after the y axis title, as in
   * "Day / Hour", which use `dataKey.x` without one.
   */
  xAxisLabel?: string | undefined;
  /**
   * A title for the y axis. It also heads the y category in the tooltip and
   * the data table's first column, before the x axis title, which use
   * `dataKey.y` without one.
   */
  yAxisLabel?: string | undefined;
  /**
   * What the values are, such as "Correlation". It titles the legend and
   * heads the value in the tooltip, which uses `dataKey.value` without one.
   */
  valueLabel?: string | undefined;
  /** The text the chart writes itself, in the tooltip, the table and the legend, to translate. */
  labels?: HeatmapLabels | undefined;
  /**
   * Writes each value in the tooltip, the legend, the cells and the data
   * table. Without one, values are written as `useNumberFormat` writes a
   * number, in the `LocaleProvider`'s locale. The categories are written as
   * the data has them.
   */
  valueFormatter?: ChartValueFormatter | undefined;
  /**
   * More Recharts elements to draw inside the chart, such as a
   * `ReferenceArea` over a block of cells, named by their categories.
   */
  children?: React.ReactNode;
  /**
   * Props passed to Recharts' `XAxis`, after the chart's own, such as
   * `orientation`, or `interval: 0` to name every column where the axis
   * would leave some names out to keep them apart.
   */
  xAxisProps?: Partial<XAxisProps> | undefined;
  /**
   * Props passed to Recharts' `YAxis`, after the chart's own, such as
   * `interval: 0` to name every row.
   */
  yAxisProps?: Partial<YAxisProps> | undefined;
  /** Props passed to Recharts' `Tooltip`, after the chart's own. */
  tooltipProps?: Partial<TooltipProps> | undefined;
  /** Props passed to Recharts' `ScatterChart`, which holds the drawing, after the chart's own, such as `margin`. */
  chartProps?:
    Partial<React.ComponentProps<typeof RechartsScatterChart>> | undefined;
}

/** The keys each cell's entry in the data handed to Recharts is read by. */
const X_KEY = 'bestaxX';
const Y_KEY = 'bestaxY';
const CELL_KEY = 'bestaxCell';

/** How many pieces the legend's strip of colors is drawn in. */
const STRIP_STEPS = 40;
const STRIP_WIDTH = 200;
const STRIP_HEIGHT = 12;

/** Whether an event's target is the chart's drawing, the focusable `<svg>`. */
const isSurface = (target: EventTarget) =>
  target instanceof SVGSVGElement &&
  target.classList.contains('recharts-surface');

/** The span of a category's band on an axis: where it starts, and its size. */
const bandOf = (
  scale: ScaleFunction,
  category: ChartCategory
): Band | undefined => {
  const start = scale(category, { position: 'start' });
  const end = scale(category, { position: 'end' });
  if (start === undefined || end === undefined) return undefined;
  return { from: Math.min(start, end), size: Math.abs(end - start) };
};

/**
 * Where a client point falls in the drawing, in its own units. It's measured
 * from the `<svg>` itself, which sits wherever its wrapper puts it (at the
 * plot's right in a right-to-left page, when it's narrower than the plot),
 * and scaled back from a CSS transform.
 */
const pointIn = (surface: Element, clientX: number, clientY: number) => {
  const box = surface.getBoundingClientRect();
  const width = Number(surface.getAttribute('width'));
  const height = Number(surface.getAttribute('height'));
  const scaleX = box.width > 0 && width > 0 ? box.width / width : 1;
  const scaleY = box.height > 0 && height > 0 ? box.height / height : 1;
  return {
    x: (clientX - box.left) / scaleX,
    y: (clientY - box.top) / scaleY,
  };
};

/** Draws a no-shape point: the Scatter only places the tooltip. */
const noPoint = () => <g />;

interface HeatmapCellsProps {
  grid: Grid;
  fills: string[];
  emptyFill: string;
  patternId: string;
  /** The cell the keyboard is on, ringed, or none. */
  cursor: number | null;
  showLabels: boolean;
  format: ChartFormat;
  className: string;
  /** The ids of the axes the cells are drawn against. */
  xAxisId: string | number;
  yAxisId: string | number;
  /** Called with the bands the cells are drawn in, each time they're drawn. */
  onLayout: (layout: CellLayout | null) => void;
}

/** The bands of a grid's columns and rows, as last drawn. */
interface CellLayout {
  columns: (Band | undefined)[];
  rows: (Band | undefined)[];
}

/**
 * The cells, drawn inside the Recharts chart from its axes' bands, with the
 * empty cells' hatching, the labels and the keyboard's ring.
 */
function HeatmapCells({
  grid,
  fills,
  emptyFill,
  patternId,
  cursor,
  showLabels,
  format,
  className,
  xAxisId,
  yAxisId,
  onLayout,
}: HeatmapCellsProps) {
  const xScale = useXAxisScale(xAxisId);
  const yScale = useYAxisScale(yAxisId);
  const columns = xScale
    ? grid.xs.map(category => bandOf(xScale, category))
    : [];
  const rows = yScale ? grid.ys.map(category => bandOf(yScale, category)) : [];
  const drawn = Boolean(xScale && yScale);
  // The chart finds the cell under the pointer from these, so a Recharts
  // element drawn over the cells, such as a ReferenceArea, doesn't hide it.
  useEffect(() => {
    onLayout(drawn ? { columns, rows } : null);
  });
  if (!drawn) return null;
  const box = (cell: GridCell) => {
    const column = columns[cell.column];
    const row = rows[cell.row];
    return column && row
      ? { x: column.from, y: row.from, width: column.size, height: row.size }
      : undefined;
  };
  const ring = cursor === null ? undefined : box(grid.cells[cursor]);
  return (
    <g>
      <defs>
        <pattern
          id={patternId}
          width="6"
          height="6"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <line
            x1="0"
            y1="0"
            x2="0"
            y2="6"
            stroke={chartTokens.grid}
            strokeWidth="2"
          />
        </pattern>
      </defs>
      {grid.cells.map(cell => {
        const rect = box(cell);
        if (!rect) return null;
        const text =
          showLabels && cell.value !== undefined ? format(cell.value) : '';
        return (
          <g key={cell.index}>
            <rect
              {...rect}
              className={className}
              fill={cell.value === undefined ? emptyFill : fills[cell.index]}
              stroke={chartTokens.stroke}
              strokeWidth={2}
            />
            {text && fitsInRect(text, rect.width, rect.height) ? (
              <text
                x={rect.x + rect.width / 2}
                y={rect.y + rect.height / 2}
                textAnchor="middle"
                dominantBaseline="central"
                // A cell can be any color from the background to the scale's
                // ends, so its value is drawn in the strong text color with a
                // halo of the background, which reads on all of them.
                fill={chartTokens.label}
                stroke={chartTokens.stroke}
                strokeWidth={3}
                strokeLinejoin="round"
                paintOrder="stroke"
                fontSize={LABEL_FONT_SIZE}
                pointerEvents="none"
              >
                {text}
              </text>
            ) : null}
          </g>
        );
      })}
      {ring ? (
        // Two rings, dark and light in either scheme, so one shows on any
        // cell, drawn above anything a caller draws over the cells.
        <ZIndexLayer zIndex={DefaultZIndexes.activeDot}>
          <g pointerEvents="none" fill="none" strokeWidth={2}>
            <rect
              x={ring.x + 2}
              y={ring.y + 2}
              width={Math.max(ring.width - 4, 0)}
              height={Math.max(ring.height - 4, 0)}
              stroke={chartTokens.label}
            />
            <rect
              x={ring.x + 4}
              y={ring.y + 4}
              width={Math.max(ring.width - 8, 0)}
              height={Math.max(ring.height - 8, 0)}
              stroke={chartTokens.stroke}
            />
          </g>
        </ZIndexLayer>
      ) : null}
    </g>
  );
}

interface HeatmapLegendProps {
  scale: ColorScale;
  format: ChartFormat;
  title: string | undefined;
  /** What an empty cell is called, when the grid has one to show a swatch for. */
  emptyLabel: string | undefined;
  position: 'top' | 'bottom';
}

/**
 * The color scale's legend: its title, a strip of its colors with the values
 * at its ends and its middle, and a hatched swatch for an empty cell.
 */
function HeatmapLegend({
  scale,
  format,
  title,
  emptyLabel,
  position,
}: HeatmapLegendProps) {
  const legendClass = usePrefixedClassNames(
    'chart-scale',
    'is-flex',
    'is-flex-wrap-wrap',
    'is-justify-content-center',
    'is-align-items-center',
    'is-gap-2',
    'is-size-7',
    position === 'top' ? 'mb-2' : 'mt-2'
  );
  const emptyClass = usePrefixedClassNames(
    'is-flex',
    'is-align-items-center',
    'is-gap-1'
  );
  const [from, ...rest] = scale.stops;
  const to = rest[rest.length - 1];
  const ticks: {
    value: number;
    x: number;
    anchor: 'start' | 'middle' | 'end';
  }[] = [
    { value: from, x: 0, anchor: 'start' },
    ...(scale.stops.length === 3
      ? [{ value: rest[0], x: STRIP_WIDTH / 2, anchor: 'middle' as const }]
      : []),
    { value: to, x: STRIP_WIDTH, anchor: 'end' },
  ];
  const step = STRIP_WIDTH / STRIP_STEPS;
  // A grid with no values has no span to show, only its empty cells.
  if (!scale.isKnown && !emptyLabel) return null;
  return (
    <div className={legendClass} aria-hidden="true">
      {scale.isKnown && title ? <span>{title}</span> : null}
      {scale.isKnown ? (
        <svg
          focusable="false"
          width={STRIP_WIDTH}
          height={STRIP_HEIGHT + 18}
          viewBox={`0 0 ${STRIP_WIDTH} ${STRIP_HEIGHT + 18}`}
        >
          {Array.from({ length: STRIP_STEPS }, (_, index) => (
            <rect
              key={index}
              x={index * step}
              y={0}
              // A hair wider than its step, so no seam shows between pieces.
              width={step + 0.5}
              height={STRIP_HEIGHT}
              fill={scale.colorOf(scale.valueAt((index + 0.5) / STRIP_STEPS))}
            />
          ))}
          {ticks.map(tick => (
            <text
              key={tick.anchor}
              x={tick.x}
              y={STRIP_HEIGHT + 14}
              textAnchor={tick.anchor}
              fill={chartTokens.text}
              fontSize={12}
            >
              {format(tick.value)}
            </text>
          ))}
        </svg>
      ) : null}
      {emptyLabel ? (
        <span className={emptyClass}>
          <svg focusable="false" width="12" height="12" viewBox="0 0 12 12">
            <rect
              x="0.5"
              y="0.5"
              width="11"
              height="11"
              fill="none"
              stroke={chartTokens.grid}
            />
            <path
              d="M-3 6 L6 -3 M0 12 L12 0 M6 15 L15 6"
              stroke={chartTokens.grid}
              strokeWidth="1.5"
            />
          </svg>
          <span>{emptyLabel}</span>
        </span>
      ) : null}
    </div>
  );
}

/**
 * The `Heatmap` component draws a grid of cells colored by value, a column per x category and a row per y category, such as a correlation matrix or activity by hour and day.
 *
 * It draws the cells itself, inside a Recharts chart that holds its axes and
 * its tooltip, since Recharts has no heatmap. The colors run on a sequential
 * or diverging scale mixed from Bulma colors, so they follow `Theme` and dark
 * mode, with a legend of the scale, a tooltip in a Bulma box, and a data
 * table that screen readers read. The arrow keys move through the cells once
 * the chart has focus.
 *
 * @function
 * @param {HeatmapProps} props - Props for the Heatmap component.
 * @param {React.Ref<HTMLElement>} ref - Forwarded ref to the root `<figure>`.
 * @returns {JSX.Element} The rendered chart.
 *
 * @example
 * <Heatmap
 *   label="Asset correlations"
 *   data={[
 *     { a: 'Stocks', b: 'Stocks', r: 1 },
 *     { a: 'Bonds', b: 'Stocks', r: -0.3 },
 *     { a: 'Stocks', b: 'Bonds', r: -0.3 },
 *     { a: 'Bonds', b: 'Bonds', r: 1 },
 *   ]}
 *   dataKey={{ x: 'a', y: 'b', value: 'r' }}
 *   colorScale="diverging"
 *   domain={[-1, 1]}
 *   showLabels
 * />
 */
export const Heatmap = forwardRef<HTMLElement, HeatmapProps>(
  (
    {
      data,
      dataKey,
      xCategories,
      yCategories,
      colorScale: scaleType = 'sequential',
      highColor,
      lowColor,
      domain,
      showLabels = false,
      hasLegend = true,
      legendPosition = 'bottom',
      hasXAxis = true,
      hasYAxis = true,
      xAxisLabel,
      yAxisLabel,
      valueLabel,
      labels,
      xAxisProps,
      yAxisProps,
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
    const cellClass = usePrefixedClassNames('chart-cell');
    const patternId = `bestax-heatmap-empty-${useId().replace(/[^\w-]/g, '')}`;
    const grid = buildGrid(data, dataKey, xCategories, yCategories);
    const scale = colorScale({
      type: scaleType,
      domain,
      values: grid.cells.flatMap(cell =>
        cell.value === undefined ? [] : [cell.value]
      ),
      highColor,
      lowColor,
    });
    const fills = grid.cells.map(cell =>
      cell.value === undefined ? '' : scale.colorOf(cell.value)
    );
    const emptyText = labels?.empty ?? 'No data';
    const xHeader = xAxisLabel ?? dataKey.x;
    const yHeader = yAxisLabel ?? dataKey.y;
    const valueHeader = valueLabel ?? dataKey.value;
    const writeValue = (cell: GridCell) =>
      cell.value === undefined ? emptyText : format(cell.value);

    // The cell under the pointer, and the one the keyboard is on, which shows
    // while the keyboard is in use: from a focus that wasn't a click until
    // the pointer moves onto a cell.
    const [hovered, setHovered] = useState<number | null>(null);
    const [cursor, setCursor] = useState(0);
    const [keyboard, setKeyboard] = useState(false);
    const pressedRef = useRef(false);
    const layoutRef = useRef<CellLayout | null>(null);
    const count = grid.cells.length;
    const keyCell = keyboard && cursor < count ? cursor : null;
    const hoveredCell = hovered !== null && hovered < count ? hovered : null;
    const shown = hoveredCell ?? keyCell;

    // The pointer takes over from the keyboard when it moves onto another
    // cell.
    const hover = (index: number | null) => {
      if (index === hovered) return;
      setHovered(index);
      if (index !== null) setKeyboard(false);
    };

    // The arrow keys move a column or a row the way they point, and stop at
    // the grid's edges. Home and End go to the row's first and last cells,
    // and with Ctrl to the grid's. They go on from the cell under the
    // pointer, when there is one, or else from where they last were.
    const xAxisId = xAxisProps?.xAxisId ?? 0;
    const yAxisId = yAxisProps?.yAxisId ?? 0;
    const xReversed = xAxisProps?.reversed ?? false;
    const yReversed = yAxisProps?.reversed ?? true;
    const columnStep = xReversed ? -1 : 1;
    const rowStep = yReversed ? 1 : -1;
    const onKeyDown = (event: React.KeyboardEvent) => {
      if (!isSurface(event.target) || event.altKey || event.metaKey) return;
      if (count === 0) return;
      const columnCount = grid.xs.length;
      const rowCount = grid.ys.length;
      // The columns and rows drawn at the left and the top.
      const left = columnStep === 1 ? 0 : columnCount - 1;
      const top = rowStep === 1 ? 0 : rowCount - 1;
      const from = hoveredCell ?? Math.min(cursor, count - 1);
      let column = from % columnCount;
      let row = Math.floor(from / columnCount);
      const home = event.key === 'Home';
      if (event.ctrlKey && !home && event.key !== 'End') return;
      if (event.key === 'ArrowRight') column += columnStep;
      else if (event.key === 'ArrowLeft') column -= columnStep;
      else if (event.key === 'ArrowDown') row += rowStep;
      else if (event.key === 'ArrowUp') row -= rowStep;
      else if (home || event.key === 'End') {
        column = home ? left : columnCount - 1 - left;
        if (event.ctrlKey) row = home ? top : rowCount - 1 - top;
      } else return;
      event.preventDefault();
      column = Math.min(Math.max(column, 0), columnCount - 1);
      row = Math.min(Math.max(row, 0), rowCount - 1);
      setCursor(row * columnCount + column);
      setHovered(null);
      setKeyboard(true);
    };
    const plotProps: React.HTMLAttributes<HTMLDivElement> = {
      onKeyDown,
      // A press on the drawing focuses it; one beside it doesn't.
      onMouseDown: event => {
        pressedRef.current = Boolean(
          (event.target as Element).closest('svg.recharts-surface')
        );
      },
      onMouseUp: () => {
        pressedRef.current = false;
      },
      onMouseMove: event => {
        const layout = layoutRef.current;
        const surface = event.currentTarget.querySelector(
          'svg.recharts-surface'
        );
        if (!layout || !surface) return;
        const point = pointIn(surface, event.clientX, event.clientY);
        const column = bandAt(layout.columns, point.x);
        const row = bandAt(layout.rows, point.y);
        hover(column < 0 || row < 0 ? null : row * grid.xs.length + column);
      },
      onMouseLeave: () => hover(null),
      onFocus: event => {
        if (!isSurface(event.target)) return;
        const fromKeyboard = !pressedRef.current;
        pressedRef.current = false;
        setKeyboard(fromKeyboard);
        // Tab hands the cells to the keyboard, from a cell the pointer may
        // be resting on.
        if (fromKeyboard) setHovered(null);
      },
      onBlur: event => {
        if (!isSurface(event.target)) return;
        setKeyboard(false);
        // A press released off the plot never cleared it.
        pressedRef.current = false;
      },
    };

    const table: ChartTableData = {
      // The corner heads the row headers with the y title, and says what the
      // columns are with the x title, as a cross table does.
      columns: [`${yHeader} / ${xHeader}`, ...grid.xs.map(String)],
      rows: grid.ys.map((y, row) => ({
        header: String(y),
        cells: grid.cells
          .slice(row * grid.xs.length, (row + 1) * grid.xs.length)
          .map(writeValue),
      })),
    };

    const tooltipContent = (props: TooltipContentProps) => {
      const { active, payload } = props;
      const cell = (payload?.[0]?.payload as ChartRow | undefined)?.[
        CELL_KEY
      ] as GridCell | undefined;
      if (!active || !cell) return null;
      const rows: ChartTooltipRow[] = [
        { key: 'x', name: xHeader, value: String(cell.x) },
        { key: 'y', name: yHeader, value: String(cell.y) },
        {
          key: 'value',
          name: valueHeader,
          value: writeValue(cell),
          color: cell.value === undefined ? undefined : fills[cell.index],
        },
      ];
      return <ChartTooltip placement={props} rows={rows} />;
    };

    // What Recharts is handed: an entry per cell, row by row, which sets the
    // axes' categories in the grid's order and places the tooltip on a cell.
    const entries = grid.cells.map(cell => ({
      [X_KEY]: cell.x,
      [Y_KEY]: cell.y,
      [CELL_KEY]: cell,
    }));
    const legend = hasLegend ? (
      <HeatmapLegend
        scale={scale}
        format={format}
        title={valueLabel}
        emptyLabel={grid.hasEmpty ? emptyText : undefined}
        position={legendPosition}
      />
    ) : null;

    return (
      <ChartFrame
        ref={ref}
        label={label}
        description={description}
        table={table}
        legend={legend ? { content: legend, position: legendPosition } : null}
        plotProps={plotProps}
        {...rest}
      >
        {surface => (
          <RechartsScatterChart
            data={entries}
            {...surface}
            // The chart keeps a keyboard layer of its own, which moves
            // through the cells in two directions, so Recharts' is off and
            // the drawing is made the tab stop it would have made it.
            accessibilityLayer={false}
            tabIndex={0}
            role="application"
            {...chartSize(width, height)}
            {...chartProps}
          >
            <XAxis
              type="category"
              dataKey={X_KEY}
              allowDuplicatedCategory={false}
              scale="band"
              hide={!hasXAxis}
              tick={tickStyle}
              tickLine={false}
              axisLine={false}
              height={xAxisLabel ? 50 : 30}
              label={xAxisTitle(xAxisLabel)}
              {...xAxisProps}
              // A tick per category, unless the caller lists some. Recharts
              // takes a band-scaled category axis' ticks from every entry, a
              // cell's x once per row, and an interval of 0, which draws them
              // all, would draw each name once per row, under keys that
              // collide. After the spread, so a `ticks` the caller leaves
              // undefined doesn't bring that back.
              ticks={xAxisProps?.ticks ?? grid.xs}
              // What the keyboard reads to move the way the arrows point.
              reversed={xReversed}
            />
            <YAxis
              type="category"
              dataKey={Y_KEY}
              allowDuplicatedCategory={false}
              scale="band"
              hide={!hasYAxis}
              tick={tickStyle}
              tickLine={false}
              axisLine={false}
              width="auto"
              label={yAxisTitle(yAxisLabel, 'left')}
              {...yAxisProps}
              // A tick per category, as on the x axis.
              ticks={yAxisProps?.ticks ?? grid.ys}
              // The first row at the top, as a table reads, unless the
              // caller turns it; the keyboard reads the same value.
              reversed={yReversed}
            />
            <HeatmapCells
              grid={grid}
              fills={fills}
              emptyFill={`url(#${patternId})`}
              patternId={patternId}
              cursor={keyCell}
              showLabels={showLabels}
              format={format}
              className={cellClass}
              xAxisId={xAxisId}
              yAxisId={yAxisId}
              onLayout={layout => {
                layoutRef.current = layout;
              }}
            />
            {hasTooltip ? (
              <Tooltip
                // The chart moves the tooltip itself, from the cell under
                // the pointer or the keyboard, by the index of its entry.
                defaultIndex={shown ?? undefined}
                cursor={false}
                isAnimationActive={false}
                content={tooltipContent}
                {...tooltipProps}
              />
            ) : null}
            {/* Draws nothing: it gives the tooltip each cell's entry and
                where its middle is. */}
            <Scatter
              xAxisId={xAxisId}
              yAxisId={yAxisId}
              shape={noPoint}
              activeShape={noPoint}
              legendType="none"
              isAnimationActive={false}
            />
            {children}
          </RechartsScatterChart>
        )}
      </ChartFrame>
    );
  }
);
Heatmap.displayName = 'Heatmap';
