// ThinkingMark's shape morph. Each outline is resampled to the same number of
// points with the browser's own path geometry (`getTotalLength` and
// `getPointAtLength`, so any path syntax works: lines, curves, arcs), given
// the same winding, and turned until its start lines up with the outline it
// changes into. One shape then becomes the next point by point.

/** A shape's outline as `x0, y0, x1, y1, …`. */
export type Points = Float64Array;

/** One path of a shape, as the component takes it. */
export interface MorphPath {
  d: string;
  fill?: string | undefined;
}

/** One shape: its paths, outermost first. */
export interface MorphShape {
  viewBox: string;
  paths: readonly MorphPath[];
}

/** One layer of a prepared shape. */
export interface MorphLayer {
  pts: Points;
  fill: string;
}

/** The points each outline is resampled to. */
export const POINTS = 120;
const SVG_NS = 'http://www.w3.org/2000/svg';
const DEFAULT_FILL = 'currentColor';

interface MeasuredPath extends SVGElement {
  getTotalLength(): number;
  getPointAtLength(distance: number): { x: number; y: number };
}

/** Twice the area an outline encloses, whose sign is its winding. */
export function signedArea(pts: Points): number {
  let area = 0;
  const n = pts.length / 2;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    area += pts[2 * i] * pts[2 * j + 1] - pts[2 * j] * pts[2 * i + 1];
  }
  return area / 2;
}

/** The same outline, walked the other way. */
export function reversed(pts: Points): Points {
  const n = pts.length / 2;
  const out = new Float64Array(pts.length);
  for (let i = 0; i < n; i++) {
    out[2 * i] = pts[2 * (n - 1 - i)];
    out[2 * i + 1] = pts[2 * (n - 1 - i) + 1];
  }
  return out;
}

/** The mean of an outline's points. */
export function centroid(pts: Points): [number, number] {
  let x = 0;
  let y = 0;
  const n = pts.length / 2;
  for (let i = 0; i < n; i++) {
    x += pts[2 * i];
    y += pts[2 * i + 1];
  }
  return [x / n, y / n];
}

/** An outline with every point at one place, which a layer grows from. */
function collapsed([x, y]: [number, number], n: number): Points {
  const out = new Float64Array(n * 2);
  for (let i = 0; i < n; i++) {
    out[2 * i] = x;
    out[2 * i + 1] = y;
  }
  return out;
}

/**
 * `b` with its start moved to the point that lines it up best with `a`: the
 * turn with the least squared distance between matching points.
 */
export function align(a: Points, b: Points): Points {
  const n = a.length / 2;
  let best = Infinity;
  let shift = 0;
  for (let k = 0; k < n; k++) {
    let sum = 0;
    for (let i = 0; i < n && sum < best; i++) {
      const j = (i + k) % n;
      const dx = a[2 * i] - b[2 * j];
      const dy = a[2 * i + 1] - b[2 * j + 1];
      sum += dx * dx + dy * dy;
    }
    if (sum < best) {
      best = sum;
      shift = k;
    }
  }
  const out = new Float64Array(b.length);
  for (let i = 0; i < n; i++) {
    const j = (i + shift) % n;
    out[2 * i] = b[2 * j];
    out[2 * i + 1] = b[2 * j + 1];
  }
  return out;
}

const hexChannels = (color: string): [number, number, number] | null => {
  const match = /^#([0-9a-f]{6})$/i.exec(color);
  if (!match) return null;
  const value = parseInt(match[1], 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
};

/**
 * The color `t` of the way from `a` to `b`. Two six-digit hex colors mix, and
 * any other pair, such as `currentColor`, changes over halfway.
 */
export function mixColor(a: string, b: string, t: number): string {
  if (t <= 0) return a;
  if (t >= 1) return b;
  const from = hexChannels(a);
  const to = hexChannels(b);
  if (!from || !to) return t < 0.5 ? a : b;
  const mixed = from.map((value, i) => Math.round(value + (to[i] - value) * t));
  return `rgb(${mixed[0]} ${mixed[1]} ${mixed[2]})`;
}

/** An outline as a closed path of straight lines. */
export function toPath(pts: Points): string {
  const n = pts.length / 2;
  let d = `M${pts[0].toFixed(1)} ${pts[1].toFixed(1)}`;
  for (let i = 1; i < n; i++) {
    d += `L${pts[2 * i].toFixed(1)} ${pts[2 * i + 1].toFixed(1)}`;
  }
  return `${d}Z`;
}

/** Each point `t` of the way from `a` to `b`, written into `out`. */
export function lerpPoints(
  a: Points,
  b: Points,
  t: number,
  out: Points = new Float64Array(a.length)
): Points {
  for (let i = 0; i < a.length; i++) out[i] = a[i] + (b[i] - a[i]) * t;
  return out;
}

/**
 * The flow: an outline that ripples around a center, swelling in and out
 * over the cycle. At `phase` 0 it's the outline as given. Every layer of a
 * mark ripples around the same `center` in step, so nested outlines stay
 * nested.
 */
export function flowPoints(
  pts: Points,
  phase: number,
  center: readonly [number, number],
  amount = 0.11
): Points {
  const [cx, cy] = center;
  const n = pts.length / 2;
  const turn = 2 * Math.PI * phase;
  const swell = 0.5 - 0.5 * Math.cos(turn);
  const out = new Float64Array(pts.length);
  for (let i = 0; i < n; i++) {
    const dx = pts[2 * i] - cx;
    const dy = pts[2 * i + 1] - cy;
    const angle = Math.atan2(dy, dx);
    const k =
      1 +
      amount *
        swell *
        (Math.sin(3 * angle + turn) * 0.7 +
          Math.sin(2 * angle - 2 * turn) * 0.3);
    out[2 * i] = cx + dx * k;
    out[2 * i + 1] = cy + dy * k;
  }
  return out;
}

/** Whether the page has the path geometry the morph measures with. */
export function canMeasurePaths(): boolean {
  if (typeof document === 'undefined') return false;
  const path = document.createElementNS(SVG_NS, 'path') as MeasuredPath;
  return (
    typeof path.getTotalLength === 'function' &&
    typeof path.getPointAtLength === 'function'
  );
}

/** A `viewBox` as `[minX, minY, width, height]`, or `null` for one that isn't. */
export function parseViewBox(
  viewBox: string
): [number, number, number, number] | null {
  const parts = viewBox
    .trim()
    .split(/[\s,]+/)
    .map(Number);
  if (parts.length !== 4 || parts.some(part => !Number.isFinite(part))) {
    return null;
  }
  const [minX, minY, width, height] = parts;
  return width > 0 && height > 0 ? [minX, minY, width, height] : null;
}

/**
 * An outline drawn in the box `from`, moved to where it would sit in the box
 * `to`: scaled to fit whole and centered, as an SVG fits its `viewBox`. A box
 * that can't be read leaves the outline as it is.
 */
export function fitPoints(pts: Points, from: string, to: string): Points {
  if (from === to) return pts;
  const source = parseViewBox(from);
  const target = parseViewBox(to);
  if (!source || !target) return pts;
  const scale = Math.min(target[2] / source[2], target[3] / source[3]);
  const fromX = source[0] + source[2] / 2;
  const fromY = source[1] + source[3] / 2;
  const toX = target[0] + target[2] / 2;
  const toY = target[1] + target[3] / 2;
  const out = new Float64Array(pts.length);
  for (let i = 0; i < pts.length; i += 2) {
    out[i] = toX + (pts[i] - fromX) * scale;
    out[i + 1] = toY + (pts[i + 1] - fromY) * scale;
  }
  return out;
}

/**
 * Every shape resampled, layer by layer, or `null` where the page can't
 * measure a path. A shape with fewer paths than the one with most grows the
 * missing layers from a point at the center of its innermost path. The
 * morph is drawn in the first shape's `viewBox`, so a shape with another box
 * is fitted into that one.
 */
export function prepareShapes(
  shapes: readonly MorphShape[],
  points = POINTS
): MorphLayer[][] | null {
  if (!canMeasurePaths()) return null;
  const svg = document.createElementNS(SVG_NS, 'svg');
  const path = document.createElementNS(SVG_NS, 'path') as MeasuredPath;
  // Measured in the page, where every browser's geometry works, and taken
  // out again once it's read.
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('width', '0');
  svg.setAttribute('height', '0');
  svg.appendChild(path);
  document.body.appendChild(svg);
  const sample = (d: string): Points => {
    path.setAttribute('d', d);
    const length = path.getTotalLength();
    const pts = new Float64Array(points * 2);
    for (let i = 0; i < points; i++) {
      const at = path.getPointAtLength((length * i) / points);
      pts[2 * i] = at.x;
      pts[2 * i + 1] = at.y;
    }
    return signedArea(pts) < 0 ? reversed(pts) : pts;
  };
  try {
    const count = Math.max(...shapes.map(shape => shape.paths.length));
    return shapes.map(shape => {
      const own = shape.paths.map(each =>
        fitPoints(sample(each.d), shape.viewBox, shapes[0].viewBox)
      );
      const last = shape.paths.length - 1;
      const anchor = centroid(own[last]);
      return Array.from({ length: count }, (_, layer) => ({
        pts: own[layer] ?? collapsed(anchor, points),
        fill: shape.paths[Math.min(layer, last)].fill || DEFAULT_FILL,
      }));
    });
  } finally {
    svg.remove();
  }
}

/** One layer of a change from one shape to another. */
export interface MorphPair {
  from: Points;
  to: Points;
  fromFill: string;
  toFill: string;
}

/**
 * The layers of the change from one prepared shape to another, lined up, and
 * kept for the next time the same change comes round.
 */
export function pairLayers(
  cache: Map<string, MorphPair[]>,
  prepared: readonly MorphLayer[][],
  from: number,
  to: number
): MorphPair[] {
  const key = `${from}>${to}`;
  let pairs = cache.get(key);
  if (!pairs) {
    pairs = prepared[from].map((layer, index) => ({
      from: layer.pts,
      to: align(layer.pts, prepared[to][index].pts),
      fromFill: layer.fill,
      toFill: prepared[to][index].fill,
    }));
    cache.set(key, pairs);
  }
  return pairs;
}
