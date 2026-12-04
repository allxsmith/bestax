/** About how many ticks `niceTicks` gives unless it's asked for more or fewer. */
const TICK_COUNT = 5;

/** The steps a tick can take, times a power of ten. */
const STEPS = [1, 2, 2.5, 5, 10];

/** A little room for a sum such as 0.1 + 0.2, which misses 0.3 by a hair. */
const SLACK = 1e-9;

/**
 * Round ticks from `min` to `max`, for an axis the chart lays out itself:
 * about `count` of them (five unless given, and at least two), a step of 1,
 * 2, 2.5 or 5 times a power of ten apart, from the last round value at or
 * below `min` to the first at or above `max`. A range with no width gets room
 * around its one value. A range too wide to step through is given as its two
 * ends.
 */
export function niceTicks(
  min: number,
  max: number,
  count: number = TICK_COUNT
): number[] {
  const pad = min === max ? Math.abs(min) / 10 || 1 : 0;
  const low = Math.min(min, max) - pad;
  const high = Math.max(min, max) + pad;
  const rough = (high - low) / (Math.max(count, 2) - 1);
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = STEPS.map(multiple => multiple * power).find(
    candidate => candidate >= rough * (1 - SLACK)
  );
  if (step === undefined || !Number.isFinite(step) || step <= 0) {
    return [low, high];
  }
  const first = Math.floor(low / step + SLACK);
  const last = Math.ceil(high / step - SLACK);
  // Each tick to fifteen digits, the most a number holds, so it reads 0.3,
  // not 0.30000000000000004.
  return Array.from({ length: last - first + 1 }, (_, index) =>
    Number(((first + index) * step).toPrecision(15))
  );
}
