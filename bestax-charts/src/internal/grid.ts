import { resolveColor, type ChartColor } from './colors';
import { readKey } from './keys';
import type { ChartRow } from '../types';

/** A category on one of a grid chart's axes, such as a day or an asset. */
export type ChartCategory = string | number;

/** One place in a grid chart: a column and a row, and the value there. */
export interface GridCell {
  /** Its place in the grid, row by row from the first row's first column. */
  index: number;
  /** Its column's place among the x categories. */
  column: number;
  /** Its row's place among the y categories. */
  row: number;
  x: ChartCategory;
  y: ChartCategory;
  /** Its value, or `undefined` for a cell the data has no number for. */
  value: number | undefined;
}

/** A grid chart's data as it draws it. */
export interface Grid {
  /** The x categories, in the order the columns are drawn. */
  xs: ChartCategory[];
  /** The y categories, in the order the rows are drawn. */
  ys: ChartCategory[];
  /** Every cell, row by row, one for each pair of categories. */
  cells: GridCell[];
  /** Whether a cell has no value. */
  hasEmpty: boolean;
}

/** The keys of each row that hold a cell's place and its value. */
export interface GridKeys {
  x: string;
  y: string;
  value: string;
}

const isCategory = (value: unknown): value is ChartCategory =>
  typeof value === 'string' ||
  (typeof value === 'number' && Number.isFinite(value));

/**
 * What a category is matched by: its text, as the axes, the tooltip and the
 * table write it, so 2024 and '2024' are one category.
 */
const categoryKey = (category: ChartCategory) => String(category);

/**
 * The categories `given` lists, then the others `found` has, each once, as
 * it was first written.
 */
const orderCategories = (
  given: readonly ChartCategory[] | undefined,
  found: ChartCategory[]
): ChartCategory[] => {
  const seen = new Set<string>();
  const ordered: ChartCategory[] = [];
  for (const category of [...(given ?? []), ...found]) {
    if (isCategory(category) && !seen.has(categoryKey(category))) {
      seen.add(categoryKey(category));
      ordered.push(category);
    }
  }
  return ordered;
};

/**
 * Lays a grid chart's rows out as cells: a column per x category and a row
 * per y category, in the order `xCategories` and `yCategories` give and then
 * in the order the rest first appear. Every pair of categories gets a cell,
 * and one the data has no number for has no value. A row whose x or y isn't
 * a string or a finite number is left out, and when two rows name the same
 * cell, the first is drawn. A category is matched by its text.
 */
export function buildGrid(
  data: readonly ChartRow[],
  keys: GridKeys,
  xCategories?: readonly ChartCategory[],
  yCategories?: readonly ChartCategory[]
): Grid {
  const foundX: ChartCategory[] = [];
  const foundY: ChartCategory[] = [];
  const values = new Map<string, Map<string, unknown>>();
  for (const row of data) {
    const x = readKey(row, keys.x);
    const y = readKey(row, keys.y);
    if (!isCategory(x) || !isCategory(y)) continue;
    foundX.push(x);
    foundY.push(y);
    let inRow = values.get(categoryKey(y));
    if (!inRow) {
      inRow = new Map();
      values.set(categoryKey(y), inRow);
    }
    if (!inRow.has(categoryKey(x))) {
      inRow.set(categoryKey(x), readKey(row, keys.value));
    }
  }
  const xs = orderCategories(xCategories, foundX);
  const ys = orderCategories(yCategories, foundY);
  let hasEmpty = false;
  const cells = ys.flatMap((y, row) =>
    xs.map((x, column): GridCell => {
      const raw = values.get(categoryKey(y))?.get(categoryKey(x));
      const value =
        typeof raw === 'number' && Number.isFinite(raw) ? raw : undefined;
      if (value === undefined) hasEmpty = true;
      return { index: row * xs.length + column, column, row, x, y, value };
    })
  );
  return { xs, ys, cells, hasEmpty };
}

/** Where a category's band runs along an axis, in pixels. */
export interface Band {
  from: number;
  size: number;
}

/**
 * The index of the band `at` falls in, or -1. A point on the line between
 * two bands falls in the first.
 */
export const bandAt = (bands: readonly (Band | undefined)[], at: number) =>
  bands.findIndex(
    band => band !== undefined && at >= band.from && at <= band.from + band.size
  );

/** The lowest and the highest of `values`, read in a loop, since a spread of a large grid's values is past what a call takes. */
const extremes = (values: number[]) => {
  let low = Infinity;
  let high = -Infinity;
  for (const value of values) {
    if (value < low) low = value;
    if (value > high) high = value;
  }
  return [low, high];
};

/** The color a scale fades to: the page's main background. */
export const SCALE_BASE = 'var(--bulma-scheme-main)';

/**
 * How much of a sequential scale's color its lowest value takes, in percent,
 * when the scale fades from the background: enough that a cell at the low
 * end still shows as a cell, not as the page behind it.
 */
export const SEQUENTIAL_FLOOR = 15;

/** `color` mixed into `base` by `percent`, as CSS. */
export const mixColor = (color: string, percent: number, base: string) => {
  if (percent >= 100) return color;
  if (percent <= 0) return base;
  return `color-mix(in oklab, ${color} ${Math.round(percent * 10) / 10}%, ${base})`;
};

/**
 * Where `value` sits from `from` to `to`, from 0 to 1. A span of no width,
 * such as a grid whose values are all the same, puts a value at it at the
 * top, so a lone value is drawn in the scale's full color.
 */
const share = (value: number, from: number, to: number) => {
  if (to === from) return value < from ? 0 : 1;
  return Math.min(1, Math.max(0, (value - from) / (to - from)));
};

/** The options a grid chart's color scale is built from. */
export interface ColorScaleOptions {
  type: 'sequential' | 'diverging';
  /** The values the scale was asked to span, if any. */
  domain?: readonly number[] | undefined;
  /** The values it colors, which set its span without a domain. */
  values: number[];
  /** The color of the high end. */
  highColor?: ChartColor | undefined;
  /** The color of the low end. */
  lowColor?: ChartColor | undefined;
}

/** A grid chart's color scale. */
export interface ColorScale {
  type: 'sequential' | 'diverging';
  /** The values at its low end, its middle on a diverging scale, and its high end. */
  stops: number[];
  /**
   * Whether it spans values it was given, a domain or the data's, rather
   * than a stand-in span for a grid with no values.
   */
  isKnown: boolean;
  /** The CSS color a value is drawn in. */
  colorOf: (value: number) => string;
  /** The value at a place along the scale, from 0 at its low end to 1. */
  valueAt: (place: number) => number;
}

/**
 * The values a scale spans: the domain it's given, when that's two or three
 * finite numbers, and otherwise the data's. A sequential scale spans the
 * lowest value to the highest. A diverging one has its middle at the
 * domain's, which is halfway along a domain of two values, and without one
 * spans zero, give or take the value farthest from it.
 */
const givenDomain = (domain: readonly number[] | undefined) =>
  domain &&
  (domain.length === 2 || domain.length === 3) &&
  domain.every(Number.isFinite)
    ? [...domain]
    : undefined;

const scaleStops = (
  type: 'sequential' | 'diverging',
  domain: readonly number[] | undefined,
  values: number[]
): number[] => {
  const given = givenDomain(domain);
  if (type === 'sequential') {
    if (given) return [given[0], given[given.length - 1]];
    return values.length > 0 ? extremes(values) : [0, 1];
  }
  if (given) {
    return given.length === 3
      ? given
      : [given[0], (given[0] + given[1]) / 2, given[1]];
  }
  const [low, high] = extremes(values);
  const reach = Math.max(0, -low, high) || 1;
  return [-reach, 0, reach];
};

/**
 * A grid chart's color scale. A sequential one runs from a faint tint of
 * `highColor` (or from `lowColor`, when given) at its low end to `highColor`
 * at its high end. A diverging one runs from `lowColor` at its low end,
 * through the page's background at its middle, to `highColor` at its high
 * end. Colors are mixed by the browser with `color-mix()`, so a Bulma color
 * follows `Theme` and dark mode, and a value past an end takes that end's
 * color.
 */
export function colorScale({
  type,
  domain,
  values,
  highColor,
  lowColor,
}: ColorScaleOptions): ColorScale {
  const stops = scaleStops(type, domain, values);
  const isKnown = Boolean(givenDomain(domain)) || values.length > 0;
  if (type === 'sequential') {
    const high = resolveColor(highColor ?? 'primary');
    const low = lowColor ? resolveColor(lowColor) : undefined;
    const [from, to] = stops;
    return {
      type,
      stops,
      isKnown,
      colorOf: value => {
        const place = share(value, from, to);
        return low
          ? mixColor(high, place * 100, low)
          : mixColor(
              high,
              SEQUENTIAL_FLOOR + (100 - SEQUENTIAL_FLOOR) * place,
              SCALE_BASE
            );
      },
      valueAt: place => from + (to - from) * place,
    };
  }
  const high = resolveColor(highColor ?? 'info');
  const low = resolveColor(lowColor ?? 'danger');
  const [from, middle, to] = stops;
  return {
    type,
    stops,
    isKnown,
    // A value on the low end's side of the middle takes the low color, on
    // whichever side of it the domain puts that end.
    colorOf: value => {
      if (value === middle) return SCALE_BASE;
      return (value - middle) * (from - middle) > 0
        ? mixColor(low, share(value, middle, from) * 100, SCALE_BASE)
        : mixColor(high, share(value, middle, to) * 100, SCALE_BASE);
    },
    valueAt: place =>
      place < 0.5
        ? from + (middle - from) * (place * 2)
        : middle + (to - middle) * ((place - 0.5) * 2),
  };
}
