/**
 * The arithmetic and the budget behind `page-weight.mjs`, kept apart from the
 * browser so they can be tested on their own.
 */

/**
 * The page every page checked is held to: the busiest charts API page when
 * the budget was set, the one with the most live examples.
 */
export const REFERENCE = '/docs/api/charts/areachart';

/** A long task's time past this is what blocks the main thread. */
const LONG_TASK_MS = 50;

/**
 * How far a page's total blocking time may run past the reference's before
 * it is over budget: a quarter more, or 50 ms more where that is larger.
 * Blocking time moves from run to run on the same build, so the allowance
 * keeps that noise from failing a page. The JavaScript a page loads is the
 * same on every run and gets none.
 *
 * @param {number} referenceMs
 * @returns {number}
 */
export function blockingLimit(referenceMs) {
  return Math.max(referenceMs * 1.25, referenceMs + LONG_TASK_MS);
}

const DEFAULTS = { base: 'http://localhost:3005', runs: 5 };

/**
 * Reads the command line: the page paths to check, then `--base=<url>` for
 * the server (a `docusaurus serve` of the build) and `--runs=<n>` for how
 * many loads each page's numbers are the median of.
 *
 * @param {string[]} argv
 * @returns {{ base: string, runs: number, paths: string[] }}
 */
export function parseArgs(argv) {
  const options = { ...DEFAULTS, paths: [] };
  for (const arg of argv) {
    if (arg.startsWith('--base=')) {
      const base = arg.slice('--base='.length).replace(/\/+$/, '');
      if (!/^https?:\/\/[^/]+$/.test(base)) {
        throw new Error(
          `--base takes the server's origin, such as ${DEFAULTS.base} (got ${arg}).`
        );
      }
      options.base = base;
    } else if (arg.startsWith('--runs=')) {
      const runs = Number(arg.slice('--runs='.length));
      if (!Number.isInteger(runs) || runs < 1) {
        throw new Error(`--runs takes a whole number from 1 (got ${arg}).`);
      }
      options.runs = runs;
    } else if (arg.startsWith('/')) {
      options.paths.push(arg);
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }
  if (!options.paths.length) {
    throw new Error(
      'Name the pages to check by path, such as /docs/guides/library/charts/gallery.'
    );
  }
  return options;
}

/**
 * Total blocking time as Lighthouse counts it: each long task's time past
 * 50 ms, counting only its part after first contentful paint, so a task that
 * starts before the paint and runs past it counts from the paint.
 *
 * @param {[start: number, duration: number][]} longTasks
 * @param {number} firstContentfulPaint
 * @returns {number} milliseconds
 */
export function blockingTime(longTasks, firstContentfulPaint) {
  return longTasks.reduce((total, [start, duration]) => {
    const counted = start + duration - Math.max(start, firstContentfulPaint);
    return total + Math.max(0, counted - LONG_TASK_MS);
  }, 0);
}

/**
 * @param {number[]} values at least one
 * @returns {number}
 */
export function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = sorted.length >> 1;
  return sorted.length % 2
    ? sorted[middle]
    : (sorted[middle - 1] + sorted[middle]) / 2;
}

/**
 * Where a page goes over the reference's numbers, one sentence each, empty
 * when it is within budget.
 *
 * @param {{ blockingMs: number, scriptBytes: number }} page
 * @param {{ blockingMs: number, scriptBytes: number }} reference
 * @returns {string[]}
 */
export function overBudget(page, reference) {
  const reasons = [];
  if (page.scriptBytes > reference.scriptBytes) {
    reasons.push(
      `It loads ${kb(page.scriptBytes)} of JavaScript, past the reference's ${kb(
        reference.scriptBytes
      )}.`
    );
  }
  const limit = blockingLimit(reference.blockingMs);
  if (page.blockingMs > limit) {
    reasons.push(
      `It blocks the main thread for ${Math.round(
        page.blockingMs
      )} ms, past the ${Math.round(limit)} ms the reference allows.`
    );
  }
  return reasons;
}

/** @param {number} bytes */
export function kb(bytes) {
  return `${(bytes / 1024).toFixed(1)} KB`;
}
