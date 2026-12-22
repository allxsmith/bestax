// INTERNAL: deliberately not exported from src/index.ts.

/**
 * The suffix of the CSS variable each count prop of a per-viewport family
 * writes (`itemsToShow` and `itemsToShowMobile` on `Carousel`, `columns` and
 * `columnsMobile` on `TimeGrid`), in the order such a component lists them:
 * `useBulmaViewport`'s viewports, widest first, then mobile, and last the
 * prop with no viewport in its name.
 */
export const VIEWPORT_COUNT_SUFFIXES = [
  '-fullhd',
  '-widescreen',
  '-desktop',
  '-tablet',
  '-mobile',
  '',
];

/**
 * A count prop as the whole number a component works with: rounded down,
 * and never below 1, so a zero or a stray `NaN` can't divide by nothing.
 *
 * @function
 * @param {number | undefined} count - The prop as given.
 * @returns {number | undefined} The count, or `undefined` when unset.
 */
export const wholeCount = (count: number | undefined) =>
  count === undefined ? undefined : Math.max(1, Math.floor(count) || 1);

/**
 * The count props as the stylesheet reads them: each one that is set, as the
 * `--bulma-<name><suffix>` variable of its viewport, for the component's own
 * element. The stylesheet's defaults fall back the way the props do.
 *
 * @function
 * @param {string} name - The variable's name without `--bulma-`, such as `carousel-items-to-show`.
 * @param {Array<number | undefined>} counts - The counts, in the order of `VIEWPORT_COUNT_SUFFIXES`.
 * @returns {Record<string, number>} The variables to spread into `style`.
 */
export const viewportCountStyle = (
  name: string,
  counts: ReadonlyArray<number | undefined>
): Record<string, number> => {
  const style: Record<string, number> = {};
  counts.forEach((count, i) => {
    if (count !== undefined) {
      style[`--bulma-${name}${VIEWPORT_COUNT_SUFFIXES[i]}`] = count;
    }
  });
  return style;
};
