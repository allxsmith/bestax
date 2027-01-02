/** The shapes of the hills, worked out from a day of counts. */
import { sum } from '../blocks/skelderby-world';
import type { Silence, SourceDay } from '../data/day';

type Point = readonly [number, number];

/** Above this share of its own busiest, a source is flat the whole day. */
const FLAT = 0.6;
/** How tall a flat one is drawn, so it isn't a wall in front of the next. */
const FLAT_HEIGHT = 0.66;

/** Each value with its neighbors, which takes the grit off a hill's edge. */
const smooth = (values: number[]) =>
  values.map((_, at) => {
    const near = values.slice(Math.max(0, at - 1), at + 2);
    return sum(near) / near.length;
  });

const curve = (points: Point[]) =>
  points
    .map(([x, y], place) => {
      if (place === 0) return `M${x.toFixed(1)} ${y.toFixed(1)}`;
      const [fromX, fromY] = points[place - 1]!;
      const middle = ((fromX + x) / 2).toFixed(1);
      return `C${middle} ${fromY.toFixed(1)} ${middle} ${y.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join('');

export interface Shape {
  key: string;
  /** Its top edge, and the whole of it down to the ground. */
  edge: string;
  area: string;
}

export interface Gap extends Shape {
  silence: Silence;
  left: number;
  right: number;
  /** Where its usual height starts. */
  top: number;
}

/** The hill and the gaps in it, standing on `ground`. */
export function hill(
  { counts, silences }: SourceDay,
  {
    left = 0,
    width,
    ground,
    height,
  }: { left?: number; width: number; ground: number; height: number }
) {
  const usual = counts.map(count => count.usual);
  const came = counts.map(count => count.came);
  const most = Math.max(1, ...usual, ...came);
  const tall =
    sum(usual) / usual.length / most > FLAT ? height * FLAT_HEIGHT : height;
  const x = (at: number) => left + (at / counts.length) * width;
  const shape = (values: number[], from: number, to: number): Shape => {
    const points: Point[] = smooth(values.slice(from, to)).map(
      (value, place) => [x(from + place), ground - (value / most) * tall]
    );
    // Each count lasts ten minutes, so the last one runs on to its end.
    points.push([x(to), points.at(-1)![1]]);
    const edge = curve(points);
    return {
      key: `${from}`,
      edge,
      area: `${edge}L${x(to).toFixed(1)} ${ground}L${x(from).toFixed(1)} ${ground}Z`,
    };
  };
  // The stretches between the silences.
  const stretches: [number, number][] = [];
  let from = 0;
  for (const silence of silences) {
    stretches.push([from, silence.from]);
    from = silence.to;
  }
  stretches.push([from, counts.length]);
  return {
    parts: stretches
      .filter(([start, end]) => end > start)
      .map(([start, end]) => shape(came, start, end)),
    gaps: silences.map((silence): Gap => ({
      ...shape(usual, silence.from, silence.to),
      silence,
      left: x(silence.from),
      right: x(silence.to),
      top: ground - (usual[silence.from]! / most) * tall,
    })),
    x,
  };
}
