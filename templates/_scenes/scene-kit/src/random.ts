/**
 * Seeded variety: every scatter of stars, every lit window and every small
 * choice a scene makes comes from a seed, never from `Math.random`, so a
 * scene draws the same picture on every render, on the server and in the
 * test that holds it to its preview.
 */
import { n } from './numbers';

/**
 * A stream of numbers in [0, 1) from `seed`. It counts up by a fixed odd
 * step and scrambles each count with shifts and one multiply, all in 32-bit
 * integer arithmetic, which every engine does the same way.
 */
export function random(seed: number): () => number {
  let count = Math.imul((seed | 0) ^ 0x3c6ef372, 0x2c1b3c6d) >>> 0;
  return () => {
    count = (count + 0x9e3779b9) >>> 0;
    let x = count;
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    x = Math.imul(x ^ (x >>> 15), 0x2c1b3c6d);
    x ^= x >>> 13;
    return (x >>> 0) / 4294967296;
  };
}

/** A seed for one part of a scene, so its parts vary apart from each other. */
export const subSeed = (seed: number, part: number): number =>
  (Math.imul(seed | 0, 31) + part * 7919) | 0;

/** A number between `lo` and `hi` from `next`. */
export const between = (next: () => number, lo: number, hi: number): number =>
  lo + (hi - lo) * next();

/** One of `items`, picked by `next`. */
export function pick<T>(next: () => number, items: readonly T[]): T {
  return items[Math.floor(next() * items.length) % items.length];
}

/** A small point of light: where it sits, its size, and its timing. */
export interface Speck {
  x: number;
  y: number;
  r: number;
  /** In [0, 1): which tint a scene gives it, by its own thresholds. */
  tint: number;
  /** Seconds to hold off its twinkle, so the specks don't pulse together. */
  delay: number;
}

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ScatterOptions {
  /** Smallest and largest radius. */
  r?: [number, number];
  /** Where no speck may land, such as behind the moon or a headline. */
  avoid?: (x: number, y: number) => boolean;
  /** How far apart, at least, two specks sit. */
  spacing?: number;
}

/** Whether `s` sits within `distance` of (x, y). */
function near(s: Speck, x: number, y: number, distance: number): boolean {
  const dx = s.x - x;
  const dy = s.y - y;
  return dx * dx + dy * dy < distance * distance;
}

/**
 * `count` specks in `box`, placed from `seed`. A speck that lands where
 * `avoid` says, or too near another, is tried again a few times and then
 * left out, so a crowded box gets fewer rather than a clump.
 */
export function scatter(
  seed: number,
  count: number,
  box: Box,
  { r = [0.6, 1.8], avoid, spacing = 0 }: ScatterOptions = {}
): Speck[] {
  const next = random(seed);
  const specks: Speck[] = [];
  for (let i = 0; i < count; i++) {
    for (let attempt = 0; attempt < 6; attempt++) {
      const x = box.x + next() * box.width;
      const y = box.y + next() * box.height;
      const radius = between(next, r[0], r[1]);
      const tint = next();
      const delay = next() * 4;
      if (avoid?.(x, y)) continue;
      if (spacing > 0 && specks.some(s => near(s, x, y, spacing))) continue;
      specks.push({
        x: n(x),
        y: n(y),
        r: n(radius),
        tint,
        delay: n(delay),
      });
      break;
    }
  }
  return specks;
}
