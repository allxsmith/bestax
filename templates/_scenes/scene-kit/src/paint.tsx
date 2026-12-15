/**
 * The paint every scene uses: gradient fills of two or three stops, radial
 * lights, a soft glow and the thin luminous rim round a hero object.
 */
import { n } from './numbers';

/** A gradient stop: where it sits (0 to 1), its color, and its opacity. */
export type Stop = readonly [offset: number, color: string, opacity?: number];

const stopsOf = (stops: readonly Stop[]) =>
  stops.map(([offset, color, opacity]) => (
    <stop
      key={`${offset}-${color}`}
      offset={n(offset)}
      stopColor={color}
      stopOpacity={opacity}
    />
  ));

/**
 * A linear gradient across the shape it fills, from (x1, y1) to (x2, y2) in
 * fractions of its box: top to bottom unless told otherwise.
 */
export function Linear({
  id,
  stops,
  from = [0, 0],
  to = [0, 1],
}: {
  id: string;
  stops: readonly Stop[];
  from?: readonly [number, number];
  to?: readonly [number, number];
}) {
  return (
    <linearGradient
      id={id}
      x1={n(from[0])}
      y1={n(from[1])}
      x2={n(to[0])}
      y2={n(to[1])}
    >
      {stopsOf(stops)}
    </linearGradient>
  );
}

/**
 * A radial light: brightest at (cx, cy) and fading out to radius `r`, all in
 * fractions of the box it fills.
 */
export function Radial({
  id,
  stops,
  cx = 0.5,
  cy = 0.5,
  r = 0.5,
}: {
  id: string;
  stops: readonly Stop[];
  cx?: number;
  cy?: number;
  r?: number;
}) {
  return (
    <radialGradient id={id} cx={n(cx)} cy={n(cy)} r={n(r)}>
      {stopsOf(stops)}
    </radialGradient>
  );
}

/**
 * A soft glow: the shape blurred into a halo of its own colors, laid under
 * the sharp shape. `blur` is the halo's reach and `strength` how bright it
 * is.
 */
export function Glow({
  id,
  blur = 3,
  strength = 1.4,
}: {
  id: string;
  blur?: number;
  strength?: number;
}) {
  return (
    <filter
      id={id}
      x="-40%"
      y="-40%"
      width="180%"
      height="180%"
      colorInterpolationFilters="sRGB"
    >
      <feGaussianBlur in="SourceGraphic" stdDeviation={n(blur)} result="halo" />
      <feComponentTransfer in="halo" result="bright">
        <feFuncA type="linear" slope={n(strength)} />
      </feComponentTransfer>
      <feMerge>
        <feMergeNode in="bright" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
  );
}

/** The stroke props `rim` gives, which any shape takes. */
export interface Rim {
  stroke: string;
  strokeWidth: number;
  strokeOpacity: number;
  strokeLinejoin: 'round';
  strokeLinecap: 'round';
}

/**
 * The thin luminous outline round a hero object: the glow color at most of
 * its strength, with round joins so a corner never spikes.
 */
export const rim = (color: string, width = 2, opacity = 0.65): Rim => ({
  stroke: color,
  strokeWidth: n(width),
  strokeOpacity: n(opacity),
  strokeLinejoin: 'round',
  strokeLinecap: 'round',
});
