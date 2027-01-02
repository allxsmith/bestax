/**
 * A board as it's kept: a list of tiles in order, each with its widget's id,
 * a size and what was chosen. Never a column and a row, so one board fits a
 * phone and a desktop, and the order read aloud is the order on screen.
 */
import type { Widget, WidgetSize } from './widget';

export interface Tile {
  /** Names this tile on its board, since a board can hold one widget twice. */
  key: string;
  /** The widget's id. One the app no longer has keeps its tile. */
  widget: string;
  size: WidgetSize;
  settings: Record<string, unknown>;
}

/** A tile of the board a person starts with. */
export interface StartTile {
  widget: string;
  /** Unset, the widget's first size. */
  size?: WidgetSize;
  settings?: Record<string, unknown>;
}

const SIZES: readonly unknown[] = ['small', 'wide', 'tall', 'large'];
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

let made = 0;
/** A key no tile has, here or in another tab. */
export const newKey = () =>
  `${Date.now().toString(36)}-${(made++).toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

/** The size to draw a tile at: its own, if the widget can take it. */
export const sizeOf = (tile: Tile, widget: Widget | undefined): WidgetSize =>
  !widget || widget.sizes.includes(tile.size) ? tile.size : widget.sizes[0];

export const startTiles = (
  start: readonly StartTile[],
  widgets: readonly Widget[]
): Tile[] =>
  start.map((tile, at) => ({
    key: `start-${at}`,
    widget: tile.widget,
    size:
      tile.size ??
      widgets.find(widget => widget.id === tile.widget)?.sizes[0] ??
      'small',
    settings: tile.settings ?? {},
  }));

/**
 * Reads a saved board. What makes no sense in it is left out, a tile at a
 * time, and text that is no board at all gives nothing, so the page falls back
 * on the board it starts with.
 */
export function readTiles(saved: string | null): Tile[] | undefined {
  if (!saved) return undefined;
  let value: unknown;
  try {
    value = JSON.parse(saved);
  } catch {
    return undefined;
  }
  if (!isRecord(value) || !Array.isArray(value.tiles)) return undefined;
  const keys = new Set<string>();
  return value.tiles.flatMap((tile: unknown): Tile[] => {
    if (!isRecord(tile) || typeof tile.widget !== 'string' || !tile.widget)
      return [];
    const isOwn = typeof tile.key === 'string' && !keys.has(tile.key);
    const key = isOwn ? (tile.key as string) : newKey();
    keys.add(key);
    return [
      {
        key,
        widget: tile.widget,
        size: SIZES.includes(tile.size) ? (tile.size as WidgetSize) : 'small',
        settings: isRecord(tile.settings) ? tile.settings : {},
      },
    ];
  });
}

export const writeTiles = (tiles: readonly Tile[]) => JSON.stringify({ tiles });

/**
 * Columns and rows a size takes on a board this many columns wide, as
 * widget-board.css draws them: a tall tile takes both of two columns.
 */
export function spanOf(
  size: WidgetSize,
  columns: number
): readonly [number, number] {
  const rows = size === 'large' || (size === 'tall' && columns > 2) ? 2 : 1;
  if (columns < 2) return [1, rows];
  const isWide =
    size === 'wide' || size === 'large' || (size === 'tall' && columns === 2);
  return [isWide ? 2 : 1, rows];
}

/** The size in the widget's list that grows or shrinks one way, or none. */
export function nextSize(
  sizes: readonly WidgetSize[],
  from: WidgetSize,
  way: 'wider' | 'narrower' | 'taller' | 'shorter',
  columns: number
): WidgetSize | undefined {
  const own = spanOf(from, columns);
  const at = way === 'wider' || way === 'narrower' ? 0 : 1;
  const wanted = way === 'wider' || way === 'taller' ? 2 : 1;
  if (own[at] === wanted) return undefined;
  const fits = sizes.filter(size => spanOf(size, columns)[at] === wanted);
  // The one that changes nothing else, or else whichever there is.
  return (
    fits.find(size => spanOf(size, columns)[1 - at] === own[1 - at]) ?? fits[0]
  );
}
