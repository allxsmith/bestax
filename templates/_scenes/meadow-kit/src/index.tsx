/**
 * Meadow kit: what the scenes set on a green hill share, a kite on its string
 * and a berry bramble, with the leaf, berry and cream they're painted in.
 */
import {
  between,
  cos,
  mix,
  n,
  rad,
  random,
  shade,
  sin,
  smooth,
  type Point,
} from '../scene-kit';

/** A whole turn, in radians. */
const TAU = 6.283185307179586;

/** The green of leaves and grass, by day. */
export const LEAF = '#4fae7b';
/** The bramble's berries, and whatever a scene paints to match. */
export const BERRY = '#c32243';
/** Painted walls and canvas. */
export const CREAM = '#fff6ea';

/**
 * A diamond kite centred at (x, y), `w` wide, in two tones split along its
 * spars, with a tail of bows trailing down and left, and its string running
 * off toward (sx, sy).
 */
export function Kite({
  x,
  y,
  w,
  color,
  bow,
  spar,
  string,
  sx,
  sy,
  glow,
  tilt = -12,
  className,
  delay = 0,
}: {
  x: number;
  y: number;
  w: number;
  color: string;
  bow: string;
  spar: string;
  string: string;
  sx: number;
  sy: number;
  glow?: string;
  tilt?: number;
  className?: string;
  delay?: number;
}) {
  const h = w * 1.3;
  const top: Point = [0, -h * 0.55];
  const right: Point = [w / 2, -h * 0.12];
  const bottom: Point = [0, h * 0.45];
  const left: Point = [-w / 2, -h * 0.12];
  const mid: Point = [0, -h * 0.12];
  const tri = (a: Point, b: Point, c: Point) =>
    `M${n(a[0])} ${n(a[1])}L${n(b[0])} ${n(b[1])}L${n(c[0])} ${n(c[1])}Z`;
  const tail: Point[] = [];
  for (let i = 0; i <= 6; i++) {
    const t = i / 6;
    tail.push([
      -t * w * 0.9 + (i % 2 ? w * 0.18 : -w * 0.06),
      bottom[1] + t * h * 1.1,
    ]);
  }
  const bows = tail
    .slice(1, 6)
    .map(([bx, by], i) => (
      <path
        key={i}
        d={
          `M${n(bx - w * 0.11)} ${n(by - w * 0.06)}L${n(bx)} ${n(by)}L${n(bx - w * 0.11)} ${n(by + w * 0.06)}Z` +
          `M${n(bx + w * 0.11)} ${n(by - w * 0.06)}L${n(bx)} ${n(by)}L${n(bx + w * 0.11)} ${n(by + w * 0.06)}Z`
        }
        fill={bow}
      />
    ));
  return (
    <g>
      <path
        d={`M${n(x)} ${n(y)}Q${n((x + sx) / 2 - 40)} ${n((y + sy) / 2 + 60)} ${n(sx)} ${n(sy)}`}
        fill="none"
        stroke={string}
        strokeWidth={1.2}
        strokeOpacity={0.55}
      />
      <g transform={`translate(${n(x)} ${n(y)}) rotate(${tilt})`}>
        <g className={className} style={{ animationDelay: `${delay}s` }}>
          <path
            d={smooth(tail)}
            fill="none"
            stroke={string}
            strokeWidth={1.4}
            strokeOpacity={0.7}
          />
          {bows}
          {glow && (
            <path
              d={`M${n(top[0])} ${n(top[1])}L${n(right[0])} ${n(right[1])}L${n(bottom[0])} ${n(bottom[1])}L${n(left[0])} ${n(left[1])}Z`}
              fill="none"
              stroke={glow}
              strokeWidth={6}
              strokeOpacity={0.25}
              strokeLinejoin="round"
            />
          )}
          <path d={tri(top, right, mid)} fill={shade(color, 0.18)} />
          <path d={tri(right, bottom, mid)} fill={shade(color, -0.12)} />
          <path d={tri(bottom, left, mid)} fill={color} />
          <path d={tri(left, top, mid)} fill={shade(color, 0.32)} />
          <path
            d={`M${n(top[0])} ${n(top[1])}L${n(bottom[0])} ${n(bottom[1])}M${n(left[0])} ${n(left[1])}L${n(right[0])} ${n(right[1])}`}
            stroke={spar}
            strokeWidth={1.6}
            strokeOpacity={0.7}
          />
          {glow && (
            <path
              d={`M${n(top[0])} ${n(top[1])}L${n(right[0])} ${n(right[1])}L${n(bottom[0])} ${n(bottom[1])}L${n(left[0])} ${n(left[1])}Z`}
              fill="none"
              stroke={glow}
              strokeWidth={2}
              strokeOpacity={0.7}
              strokeLinejoin="round"
            />
          )}
        </g>
      </g>
    </g>
  );
}

/** A bramble leaf: five soft lobes round (x, y). */
function leafPath(x: number, y: number, r: number, turn: number): string {
  const pts: Point[] = [];
  const count = 30;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * TAU + turn;
    const lobe = 0.7 + 0.3 * Math.abs(cos((i / count) * TAU * 2.5));
    pts.push([x + cos(a) * r * lobe, y + sin(a) * r * lobe * 0.92]);
  }
  return smooth(pts, { closed: true, tension: 0.5 });
}

/** A berry: a dome of drupelets, darker underneath, with one highlight. */
function Berry({
  x,
  y,
  r,
  color,
}: {
  x: number;
  y: number;
  r: number;
  color: string;
}) {
  const cells: Point[] = [
    [0, 0],
    [-0.55, -0.2],
    [0.55, -0.2],
    [-0.3, 0.45],
    [0.3, 0.45],
    [0, -0.55],
    [-0.6, 0.3],
    [0.6, 0.3],
  ];
  return (
    <g>
      <circle cx={n(x)} cy={n(y)} r={n(r * 1.15)} fill={shade(color, -0.35)} />
      {cells.map(([dx, dy], i) => (
        <circle
          key={i}
          cx={n(x + dx * r * 0.7)}
          cy={n(y + dy * r * 0.7)}
          r={n(r * 0.42)}
          fill={i % 3 ? color : shade(color, 0.12)}
        />
      ))}
      <circle
        cx={n(x - r * 0.35)}
        cy={n(y - r * 0.4)}
        r={n(r * 0.18)}
        fill="#ffffff"
        fillOpacity={0.7}
      />
    </g>
  );
}

/** A five-petal white flower with a gold heart. */
function Flower({
  x,
  y,
  r,
  heart,
}: {
  x: number;
  y: number;
  r: number;
  heart: string;
}) {
  return (
    <g>
      {[0, 72, 144, 216, 288].map(a => (
        <circle
          key={a}
          cx={n(x + cos(rad(a)) * r * 0.62)}
          cy={n(y + sin(rad(a)) * r * 0.62)}
          r={n(r * 0.5)}
          fill="#ffffff"
          stroke="#e9e2d6"
          strokeWidth={0.8}
        />
      ))}
      <circle cx={n(x)} cy={n(y)} r={n(r * 0.32)} fill={heart} />
    </g>
  );
}

/**
 * A berry bramble rising from the bottom edge at `x`, `spread` wide:
 * broad leaves, a few berries and a flower or two, laid out from `seed`.
 */
export function Bramble({
  x,
  baseY,
  spread,
  seed,
  dark,
  warm,
  flip = false,
}: {
  x: number;
  baseY: number;
  spread: number;
  seed: number;
  dark: boolean;
  warm: string;
  flip?: boolean;
}) {
  const next = random(seed);
  const leafColor = dark ? mix(LEAF, '#0b1a2a', 0.45) : LEAF;
  const leaves = Array.from({ length: 7 }, (_, i) => {
    const t = i / 6;
    const lx = x + (flip ? -1 : 1) * (t * spread + between(next, -14, 14));
    const ly = baseY - between(next, 20, 95) - sin((t * TAU) / 2) * 40;
    return {
      lx,
      ly,
      r: between(next, 34, 52),
      turn: between(next, 0, 1.2),
      tone: next(),
    };
  });
  return (
    <g>
      {leaves.map((l, i) => (
        <g key={i}>
          <path
            d={`M${n(l.lx)} ${n(l.ly)}Q${n(l.lx + 6)} ${n((l.ly + baseY) / 2)} ${n(l.lx - 4)} ${n(baseY + 10)}`}
            stroke={shade(leafColor, -0.3)}
            strokeWidth={3}
            fill="none"
          />
          <path
            d={leafPath(l.lx, l.ly, l.r, l.turn)}
            fill={l.tone > 0.5 ? leafColor : shade(leafColor, -0.12)}
            stroke={shade(leafColor, -0.35)}
            strokeWidth={1.5}
          />
          <path
            d={[0, 1, 2, 3, 4]
              .map(k => {
                const a = l.turn + (k / 5) * TAU;
                return `M${n(l.lx)} ${n(l.ly)}L${n(l.lx + cos(a) * l.r * 0.75)} ${n(l.ly + sin(a) * l.r * 0.7)}`;
              })
              .join('')}
            stroke={shade(leafColor, 0.25)}
            strokeWidth={1.2}
            strokeOpacity={0.6}
          />
        </g>
      ))}
      {leaves
        .slice(1, 6)
        .map((l, i) =>
          i % 2 ? (
            <Flower key={i} x={l.lx + 18} y={l.ly + 26} r={13} heart={warm} />
          ) : (
            <Berry
              key={i}
              x={l.lx + 22}
              y={l.ly + 30}
              r={10}
              color={dark ? shade(BERRY, 0.1) : BERRY}
            />
          )
        )}
    </g>
  );
}
