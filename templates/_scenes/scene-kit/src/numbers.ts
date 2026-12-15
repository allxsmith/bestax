/**
 * Numbers that draw the same bytes everywhere.
 *
 * A scene's markup is held byte for byte to the preview it last drew, so
 * every number it writes has to come out the same on every engine and every
 * Node release. IEEE 754 fixes `+`, `-`, `*`, `/` and `Math.sqrt` exactly,
 * and JavaScript fixes how a number prints, but `Math.sin` and its kin may
 * differ by a last digit between releases. So a scene uses the arithmetic
 * below for angles, and rounds what it prints with `n`.
 */

/** `x` to two decimals, the precision every coordinate prints at. */
export function n(x: number): number {
  const rounded = Math.round(x * 100) / 100;
  // -0 prints as "0" anyway, but keep the value itself clean.
  return rounded === 0 ? 0 : rounded;
}

const TAU = 6.283185307179586;

/** Sine from arithmetic alone: a Taylor series, under 1e-9 off. */
export function sin(x: number): number {
  // Into [-pi, pi], then [0, pi/2] by symmetry.
  let t = x - TAU * Math.floor(x / TAU + 0.5);
  let sign = 1;
  if (t < 0) {
    t = -t;
    sign = -1;
  }
  if (t > TAU / 4) t = TAU / 2 - t;
  const t2 = t * t;
  let term = t;
  let sum = t;
  for (let k = 1; k <= 6; k++) {
    term *= -t2 / (2 * k * (2 * k + 1));
    sum += term;
  }
  return sign * sum;
}

/** Cosine, as the sine a quarter turn on. */
export function cos(x: number): number {
  return sin(x + TAU / 4);
}

/** Degrees to radians, for the angles a scene thinks in. */
export const rad = (degrees: number): number => (degrees * TAU) / 360;

/** `a` to `b`, `t` of the way. */
export const lerp = (a: number, b: number, t: number): number =>
  a + (b - a) * t;

/** `x` held between `lo` and `hi`. */
export const clamp = (x: number, lo: number, hi: number): number =>
  x < lo ? lo : x > hi ? hi : x;
