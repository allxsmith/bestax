// How long requests take, as spreads of them: most are near the median and a
// few are far slower, which a log-normal draws well. A heat map's buckets and
// a percentile read from the same spreads agree, as they would over the
// requests themselves.

/** Some requests that take about as long as each other. */
export interface Spread {
  /** Requests a second. */
  rate: number;
  /** What half of them take at most, in milliseconds. */
  median: number;
  /** How far the slow ones are from that: 0.4 is close, 0.8 is far. */
  tail: number;
}

const sum = (values: readonly number[]) =>
  values.reduce((total, value) => total + value, 0);

/** The share of a normal spread below `z`, to about four places (Abramowitz and Stegun, 7.1.25). */
function below(z: number): number {
  if (z < 0) return 1 - below(-z);
  const x = z / Math.SQRT2;
  const t = 1 / (1 + 0.47047 * x);
  return (
    1 -
    ((0.3480242 * t - 0.0958798 * t ** 2 + 0.7478556 * t ** 3) *
      Math.exp(-x * x)) /
      2
  );
}

/** How many of the requests take less than `ms`, a second. */
export const quickerThan = (spreads: readonly Spread[], ms: number) =>
  sum(
    spreads.map(
      ({ rate, median, tail }) => rate * below(Math.log(ms / median) / tail)
    )
  );

/** The time that a share of the requests, such as 0.95, take at most, in milliseconds. */
export function percentile(spreads: readonly Spread[], share: number) {
  const goal = sum(spreads.map(({ rate }) => rate)) * share;
  let low = 1;
  let high = 60_000;
  for (let step = 0; step < 24; step++) {
    const middle = Math.sqrt(low * high);
    if (quickerThan(spreads, middle) < goal) low = middle;
    else high = middle;
  }
  return Math.round(high);
}
