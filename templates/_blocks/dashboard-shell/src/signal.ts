// Made-up figures over real time. Each is a function of the moment alone, so
// a dashboard can ask for any range: stepping back and on again, or opening a
// longer one, shows the same past, as a store of measurements would.
import { useMemo } from 'react';
import { seeded } from '../live-data';
import { useDashboard, windowTimes } from './state.tsx';

/** A figure that wanders: how long each of its swings takes, in minutes, and its share of the whole. */
const SWINGS = [
  { minutes: 240, share: 0.4 },
  { minutes: 45, share: 0.3 },
  { minutes: 8, share: 0.2 },
  { minutes: 0.25, share: 0.1 },
];

export interface SignalOptions {
  /** The middle of the figure's range. */
  base: number;
  /** How far it wanders to either side of `base`. */
  spread: number;
  /** What the busiest hour of the day, 15:00 UTC, adds, and the quietest takes away. */
  day?: number;
  /** @defaultValue 0 */
  min?: number;
  max?: number;
}

/** The number from 0 up to 1 that `seed` gives the `index`th step. */
const step = (seed: number, index: number) =>
  seeded(Math.imul(seed, 7919) + index)();

/** A figure as a function of time, in milliseconds: the same one for the same seed. */
export function signal(
  seed: number,
  { base, spread, day = 0, min = 0, max = Infinity }: SignalOptions
): (time: number) => number {
  return time => {
    const minutes = time / 60000;
    let sum = 0;
    SWINGS.forEach((swing, k) => {
      const at = minutes / swing.minutes;
      const index = Math.floor(at);
      const part = at - index;
      const before = step(seed + k * 101, index);
      const after = step(seed + k * 101, index + 1);
      // Eased between one step and the next, so the line has no corners.
      sum +=
        (before + (after - before) * part * part * (3 - 2 * part)) *
        swing.share;
    });
    const hour = (minutes / 60) % 24;
    const busy = Math.sin(((hour - 9) / 24) * 2 * Math.PI);
    return Math.min(
      max,
      Math.max(min, base + (sum * 2 - 1) * spread + busy * day)
    );
  };
}

export interface Moments {
  /** The moments a chart draws, oldest first, in milliseconds. The last is the clock's latest tick. */
  times: number[];
  /** The same moments as the chart's x-axis writes them. */
  labels: string[];
}

/**
 * The dashboard's range as moments to draw, evenly spaced: at most `most` of
 * them, and never closer than a minute.
 */
export function useMoments(most = 73): Moments {
  const { from, to, at } = useDashboard();
  return useMemo(() => {
    const span = to.getTime() - from.getTime();
    const points = Math.max(2, Math.min(most, Math.floor(span / 60000) + 1));
    const times = Array.from({ length: points }, (_, k) =>
      k === points - 1
        ? at.getTime()
        : from.getTime() + (k * span) / (points - 1)
    );
    return { times, labels: windowTimes(from, to, points) };
  }, [from, to, at, most]);
}
