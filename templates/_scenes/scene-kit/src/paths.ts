/**
 * Path helpers: smooth curves through a few points, so a cloud, a leaf or a
 * wisp of steam is a handful of numbers rather than a hand-tuned path.
 */
import { cos, n, rad, sin } from './numbers';

export type Point = readonly [number, number];

/** "x y", rounded, for a path's `d`. */
export const pt = ([x, y]: Point): string => `${n(x)} ${n(y)}`;

/**
 * A smooth curve through `points`: each span is a cubic Bezier whose handles
 * point along the line between its neighbours, so the curve passes through
 * every point with no corner. `tension` sets how far the handles reach (0 is
 * straight lines). A closed curve wraps round to its first point.
 */
export function smooth(
  points: readonly Point[],
  { closed = false, tension = 0.5 } = {}
): string {
  const count = points.length;
  if (count < 2) return '';
  const at = (i: number): Point =>
    closed
      ? points[(i + count) % count]
      : points[Math.max(0, Math.min(count - 1, i))];
  const k = tension / 3;
  let d = `M${pt(points[0])}`;
  const spans = closed ? count : count - 1;
  for (let i = 0; i < spans; i++) {
    const p0 = at(i - 1);
    const p1 = at(i);
    const p2 = at(i + 1);
    const p3 = at(i + 2);
    const c1: Point = [
      p1[0] + (p2[0] - p0[0]) * k,
      p1[1] + (p2[1] - p0[1]) * k,
    ];
    const c2: Point = [
      p2[0] - (p3[0] - p1[0]) * k,
      p2[1] - (p3[1] - p1[1]) * k,
    ];
    d += `C${pt(c1)} ${pt(c2)} ${pt(p2)}`;
  }
  return closed ? `${d}Z` : d;
}

/** The point `radius` from (cx, cy) at `degrees`, clockwise from 3 o'clock. */
export const polar = (
  cx: number,
  cy: number,
  radius: number,
  degrees: number
): Point => [cx + radius * cos(rad(degrees)), cy + radius * sin(rad(degrees))];

/**
 * A rounded blob round (cx, cy): `lobes` bumps of radius `rx` by `ry`, each
 * pushed out by its entry in `bumps` (a fraction of the radius), joined with
 * smooth(). Clouds, bushes and puffs of steam are blobs.
 */
export function blob(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  bumps: readonly number[]
): string {
  const count = bumps.length;
  const points = bumps.map((bump, i): Point => {
    const angle = rad((360 * i) / count);
    return [
      cx + rx * (1 + bump) * cos(angle),
      cy + ry * (1 + bump) * sin(angle),
    ];
  });
  return smooth(points, { closed: true, tension: 0.6 });
}

/**
 * A rectangle with rounded corners as a path, for shapes that a gradient or
 * a clip has to follow exactly.
 */
export function roundRect(
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
): string {
  const r = Math.min(radius, width / 2, height / 2);
  return (
    `M${pt([x + r, y])}H${n(x + width - r)}` +
    `Q${pt([x + width, y])} ${pt([x + width, y + r])}V${n(y + height - r)}` +
    `Q${pt([x + width, y + height])} ${pt([x + width - r, y + height])}H${n(x + r)}` +
    `Q${pt([x, y + height])} ${pt([x, y + height - r])}V${n(y + r)}` +
    `Q${pt([x, y])} ${pt([x + r, y])}Z`
  );
}
