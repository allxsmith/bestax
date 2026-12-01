import { validColors, validColorShades } from '@allxsmith/bestax-bulma';

/** Bulma's six palette colors, the ones that come in shades. */
const paletteColors = [
  'primary',
  'link',
  'info',
  'success',
  'warning',
  'danger',
] as const;

/**
 * A color for a series, a slice or a mark. A Bulma color name such as
 * `primary` or `grey-light`, a shade of one of Bulma's six palette colors such
 * as `primary-60` or `info-dark`, or any CSS color, such as `#3e8ed0`,
 * `var(--brand)` or `url(#stripes)` for a pattern the chart's children define.
 * A Bulma name draws with Bulma's own CSS variable, so it follows `Theme` and
 * dark mode.
 */
export type ChartColor =
  | (typeof validColors)[number]
  | `${(typeof paletteColors)[number]}-${(typeof validColorShades)[number]}`
  | (string & {});

const bulmaColorNames = new Set<string>([
  ...validColors,
  ...paletteColors.flatMap(color =>
    validColorShades.map(shade => `${color}-${shade}`)
  ),
]);

/**
 * The CSS color a chart draws `color` with: Bulma's variable for a Bulma
 * name, and anything else as written.
 */
export const resolveColor = (color: ChartColor): string =>
  bulmaColorNames.has(color) ? `var(--bulma-${color})` : color;

/**
 * The color the series, slice or mark at `index` takes when it names none:
 * Bulma's six palette colors in order, then their dark shades, then their
 * light ones, and round again.
 */
export const defaultColor = (index: number): ChartColor => {
  const color = paletteColors[index % paletteColors.length];
  const round = Math.floor(index / paletteColors.length) % 3;
  return round === 0 ? color : `${color}-${round === 1 ? 'dark' : 'light'}`;
};

/** `color` resolved, or the default for `index` when there's none. */
export const colorAt = (color: ChartColor | undefined, index: number) =>
  resolveColor(color ?? defaultColor(index));

/**
 * The colors the chart's own lines and text take, each from a
 * `--bulma-chart-*` variable a page can set, falling back to Bulma's tokens so
 * they follow `Theme` and dark mode with nothing set.
 */
export const chartTokens = {
  /** The grid's lines. */
  grid: 'var(--bulma-chart-grid-color, var(--bulma-border))',
  /** The axis lines. */
  axis: 'var(--bulma-chart-axis-color, var(--bulma-border))',
  /** Tick and label text. */
  text: 'var(--bulma-chart-text-color, var(--bulma-text-weak))',
  /** The highlight behind the hovered category. */
  cursor: 'var(--bulma-chart-cursor-color, var(--bulma-background))',
  /** Reference lines and areas without a color of their own. */
  reference: 'var(--bulma-chart-reference-color, var(--bulma-text))',
  /** The edges between slices, cells and nodes. */
  stroke: 'var(--bulma-chart-stroke-color, var(--bulma-scheme-main))',
  /**
   * The unfilled track behind a radial bar, the color Bulma gives a progress
   * bar's track, as `RingProgress` draws its own.
   */
  track: 'var(--bulma-chart-track-color, var(--bulma-border-weak))',
  /** Text written large in the drawing, such as a donut's center label. */
  label: 'var(--bulma-chart-label-color, var(--bulma-text-strong))',
} as const;

/**
 * The Bulma colors that have an `-invert` variable: Bulma's six palette
 * colors, their shades but `invert` and `on-scheme`, and white, black, light
 * and dark. The greys have none.
 */
const invertibleColorNames = new Set<string>([
  ...paletteColors,
  'white',
  'black',
  'light',
  'dark',
  ...paletteColors.flatMap(color =>
    validColorShades
      .filter(shade => shade !== 'invert' && shade !== 'on-scheme')
      .map(shade => `${color}-${shade}`)
  ),
]);

/**
 * The color of text written on a mark drawn in `color`: the Bulma color's
 * `-invert` variable, which Bulma keeps readable on it under `Theme` and in
 * dark mode, or the chart's text color for a color Bulma has no invert for,
 * such as a grey or a CSS color.
 */
export const textColorOn = (color: ChartColor): string =>
  invertibleColorNames.has(color)
    ? `var(--bulma-${color}-invert)`
    : chartTokens.text;
