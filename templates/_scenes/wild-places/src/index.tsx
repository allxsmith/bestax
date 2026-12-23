/**
 * Wild places: five landscapes for a photographer's gallery, one picture to a
 * kind. A snowy ridge under northern lights with a lit cabin, peaks mirrored
 * in a lake, sea stacks off a cliff, dunes, and a pine forest in mist. They
 * hang where photographs would, so they have no sparkles, no outlines and no
 * trick, and their depth comes from haze: each layer of land lies nearer the
 * color of the air the farther off it is. The seed raises other ridges, moves
 * the light and plants other trees, so two pictures of one kind look like two
 * places. Each keeps its subject in the middle half and its middle band, for
 * upright, square and wide crops. The lights sway, the mist drifts and the
 * light on the water glints.
 */
import { type ReactNode } from 'react';
import {
  Field,
  Linear,
  Radial,
  SceneFrame,
  between,
  clamp,
  kindOf,
  lerp,
  mix,
  n,
  paletteFor,
  random,
  scatter,
  shade,
  smooth,
  subSeed,
  useSceneIds,
  type Palette,
  type Point,
  type SceneIds,
  type SceneProps,
} from '../scene-kit';

/** Each kind, with what its picture shows; the first is the default. */
const KINDS = {
  'aurora-ridge':
    'A snowy ridge under northern lights, with a small cabin below it among pines, its windows lit.',
  'mountain-lake':
    'Snow-topped peaks over a still lake that mirrors them, with a line of pines along the far shore and stones in the shallows.',
  'sea-stacks':
    'Tall sea stacks standing off a cliff, with light on the water between them and foam round their feet.',
  dunes:
    'Layers of dunes with curving crests and ripples drawn by the wind, and tufts of grass on the nearest.',
  'pine-forest':
    'A forest of tall pines standing in layers of mist, with soft light spreading between them.',
};

export type WildPlace = keyof typeof KINDS;

export interface WildPlacesProps extends SceneProps {
  kind?: WildPlace;
  /**
   * Draws the picture reversed, left to right, so two of one kind can hang
   * together without their cliffs or cabins on the same side. The moon keeps
   * its own face.
   */
  mirrored?: boolean;
}

const W = 1200;
const H = 800;

const MOTION = [
  '.bxs-wild-places .wild-places-sway{animation:wild-places-sway 14s ease-in-out infinite}',
  '@keyframes wild-places-sway{0%,100%{transform:translateX(0)}50%{transform:translateX(26px)}}',
  '.bxs-wild-places .wild-places-glint{animation:wild-places-glint 4s ease-in-out infinite}',
  '@keyframes wild-places-glint{0%,100%{opacity:1}50%{opacity:.55}}',
].join('');

/** One decimal, plenty for a treetop and shorter to write. */
const d1 = (x: number) => Math.round(x * 10) / 10;
const at = (x: number, y: number) => `${d1(x)} ${d1(y)}`;
const line = (points: readonly Point[]) =>
  points.map(([x, y], i) => `${i ? 'L' : 'M'}${at(x, y)}`).join('');

/** Rough ground: a seeded line that wanders in [0, 1], with corners. */
function rough(seed: number) {
  const next = random(seed);
  const heights = Array.from({ length: 64 }, () => next());
  const once = (x: number) => {
    const i = Math.floor(x);
    return lerp(heights[i & 63], heights[(i + 1) & 63], x - i);
  };
  return (x: number) =>
    (once(x + 7) * 4 + once(x * 2.3 + 19) * 2 + once(x * 5.1 + 3)) / 7;
}

/** The colors a landscape needs, worked out from a palette. */
interface Land {
  p: Palette;
  ids: SceneIds;
  seed: number;
  /** Whether the picture is drawn reversed. */
  mirrored: boolean;
  /** Whether the light in the sky is a sun; a cool dark sky has a moon. */
  sun: boolean;
  light: string;
  /** The color of far-off air, and of land at the viewer's feet. */
  haze: string;
  deep: string;
  /** Land `t` of the way from the horizon to the viewer. */
  land: (t: number) => string;
  snow: string;
  snowShade: string;
}

function landOf(
  p: Palette,
  ids: SceneIds,
  seed: number,
  mirrored: boolean
): Land {
  const red = parseInt(p.field[2].slice(1, 3), 16);
  const blue = parseInt(p.field[2].slice(5, 7), 16);
  const sun = !p.dark || red > blue;
  const haze = p.dark
    ? mix(mix(p.field[2], p.body[0], 0.4), sun ? p.glow : p.pale, 0.14)
    : mix(p.field[1], p.body[0], 0.24);
  const deep = p.dark
    ? mix(p.ink, p.field[0], 0.35)
    : mix(p.body[2], p.ink, 0.45);
  return {
    p,
    ids,
    seed,
    mirrored,
    sun,
    light: sun ? mix(p.warm, p.pale, p.dark ? 0.25 : 0.35) : p.pale,
    haze,
    deep,
    land: t => mix(haze, deep, t),
    snow: p.dark ? mix(p.pale, p.field[2], 0.22) : p.pale,
    snowShade: p.dark
      ? mix(p.field[2], p.body[0], 0.42)
      : mix(p.body[0], p.field[0], 0.45),
  };
}

/* ---------------------------------------------------------------- the sky */

/** Points of starlight, as one path of round dots to each brightness. */
function NightStars({
  land,
  height,
  count = 260,
}: {
  land: Land;
  height: number;
  count?: number;
}) {
  const { p, seed, sun } = land;
  if (!p.dark) return null;
  const specks = scatter(
    subSeed(seed, 1),
    sun ? Math.round(count * 0.3) : count,
    { x: 0, y: 0, width: W, height },
    { r: [0.5, 1.7], spacing: 7 }
  ).filter(s => s.y < height * (0.35 + s.tint * 0.65));
  const dots = (lo: number, hi: number) =>
    specks
      .filter(s => s.r >= lo && s.r < hi)
      .map(s => `M${at(s.x, s.y)}h0`)
      .join('');
  return (
    <g fill="none" stroke={p.pale} strokeLinecap="round">
      <path d={dots(0, 0.95)} strokeWidth={1.3} strokeOpacity={0.55} />
      <path d={dots(0.95, 1.45)} strokeWidth={2} strokeOpacity={0.75} />
      <path
        className="wild-places-glint"
        d={dots(1.45, 2)}
        strokeWidth={3}
        strokeOpacity={0.95}
      />
    </g>
  );
}

/** The sun or the moon at (x, y), with the glow it gives the air. */
function SkyLight({
  land,
  x,
  y,
  r = 34,
  reach = 460,
}: {
  land: Land;
  x: number;
  y: number;
  r?: number;
  reach?: number;
}) {
  const { p, ids, sun, light, mirrored } = land;
  // The moon has one face, so a reversed picture turns its marks back.
  const face = mirrored ? -1 : 1;
  return (
    <g>
      <defs>
        <Radial
          id={ids.id('air')}
          stops={[
            [0, light, sun ? 0.85 : 0.42],
            [0.28, sun ? p.warm : p.pale, sun ? 0.36 : 0.13],
            [1, p.dark && sun ? p.glow : sun ? p.warm : p.pale, 0],
          ]}
        />
      </defs>
      <circle cx={n(x)} cy={n(y)} r={reach} fill={ids.url('air')} />
      <circle
        cx={n(x)}
        cy={n(y)}
        r={r}
        fill={sun ? shade(light, 0.35) : light}
      />
      {sun ? null : (
        <g fill={p.body[0]} fillOpacity={0.14}>
          <circle
            cx={n(x - face * r * 0.3)}
            cy={n(y - r * 0.2)}
            r={n(r * 0.26)}
          />
          <circle
            cx={n(x + face * r * 0.28)}
            cy={n(y + r * 0.3)}
            r={n(r * 0.2)}
          />
          <circle
            cx={n(x + face * r * 0.2)}
            cy={n(y - r * 0.42)}
            r={n(r * 0.12)}
          />
        </g>
      )}
    </g>
  );
}

/** The band of brighter air that lies along the horizon at `y`. */
function Horizon({
  land,
  y,
  height = 340,
}: {
  land: Land;
  y: number;
  height?: number;
}) {
  const { p, ids, sun } = land;
  const color = !p.dark
    ? p.body[0]
    : sun
      ? p.glow
      : mix(p.body[0], p.glow, 0.35);
  return (
    <g>
      <defs>
        <Linear
          id={ids.id('horizon')}
          stops={[
            [0, color, 0],
            [0.7, color, p.dark ? 0.3 : 0.2],
            [1, sun ? p.warm : color, p.dark ? 0.55 : 0.42],
          ]}
        />
      </defs>
      <rect
        y={y - height}
        width={W}
        height={height}
        fill={ids.url('horizon')}
      />
    </g>
  );
}

/** Long flat clouds, lit along their undersides where the light is low. */
function Clouds({
  land,
  from,
  to,
  count,
  part = 40,
}: {
  land: Land;
  from: number;
  to: number;
  count: number;
  part?: number;
}) {
  const { p, ids, sun, seed } = land;
  const next = random(subSeed(seed, part));
  const top = p.dark ? mix(p.field[1], p.body[0], 0.35) : p.pale;
  const under = !p.dark
    ? mix(p.body[0], p.field[2], 0.5)
    : sun
      ? mix(p.glow, p.warm, 0.4)
      : mix(p.body[0], p.pale, 0.3);
  return (
    <g>
      <defs>
        <Linear
          id={ids.id(`cloud${part}`)}
          stops={[
            [0, top, p.dark ? 0.55 : 0.95],
            [0.55, mix(top, under, 0.4), p.dark ? 0.6 : 0.8],
            [1, under, p.dark ? 0.85 : 0.55],
          ]}
        />
        <filter
          id={ids.id(`wisp${part}`)}
          x="-10%"
          y="-40%"
          width="120%"
          height="180%"
        >
          <feGaussianBlur stdDeviation="7 2.2" />
        </filter>
      </defs>
      <g filter={ids.url(`wisp${part}`)}>
        {Array.from({ length: count }, (_, i) => {
          const down = (i + next() * 0.8) / count;
          const y = lerp(from, to, down);
          const long = between(next, 190, 520) * (1 - down * 0.35);
          const thick = between(next, 14, 34) * (1.15 - down * 0.6);
          const x = between(next, -160, W - 120);
          const upper: Point[] = [];
          const lower: Point[] = [];
          for (let k = 0; k <= 6; k++) {
            const u = k / 6;
            const swell = 4 * u * (1 - u);
            upper.push([
              x + long * u,
              y - thick * swell * between(next, 0.45, 1.2),
            ]);
            lower.unshift([
              x + long * u + between(next, -8, 8),
              y + thick * swell * between(next, 0.05, 0.3),
            ]);
          }
          return (
            <path
              key={i}
              d={`${smooth([...upper, ...lower], { closed: true, tension: 0.8 })}`}
              fill={ids.url(`cloud${part}`)}
              fillOpacity={n(between(next, 0.45, 0.95))}
            />
          );
        })}
      </g>
    </g>
  );
}

/** Northern lights: curtains of upright rays standing on a wandering hem. */
function Curtains({ land, y }: { land: Land; y: number }) {
  const { p, ids, seed } = land;
  const high = mix(p.body[0], p.warm, 0.18);
  const curtains = [0, 1, 2].map(k => {
    const next = random(subSeed(seed, 60 + k));
    const wander = rough(subSeed(seed, 70 + k));
    const slope = between(next, -190, 190);
    const base = y - k * 62 + between(next, -16, 24);
    const hem = (x: number) =>
      base + slope * (x / W - 0.5) + (wander(x / 210) - 0.5) * 210;
    const rays = Array.from({ length: 54 }, (_, i) => {
      const x = -50 + i * 24.5 + between(next, -7, 7);
      const strong = clamp(wander(i / 4.7 + 30) * 1.7 - 0.38, 0.06, 1);
      const tall = between(next, 120, 210) + strong * 150;
      return { x, y: hem(x) - tall, tall, strong: strong * (1 - k * 0.24) };
    });
    const edge: Point[] = [];
    for (let x = -60; x <= W + 60; x += 66) edge.push([x, hem(x) - 13]);
    return { rays, edge };
  });
  return (
    <g>
      <defs>
        <Linear
          id={ids.id('ray')}
          stops={[
            [0, high, 0],
            [0.38, high, 0.3],
            [0.7, p.glow, 0.5],
            [0.93, p.glow, 0.95],
            [1, p.glow, 0],
          ]}
        />
        <filter
          id={ids.id('ray-blur')}
          x="-5%"
          y="-10%"
          width="110%"
          height="120%"
        >
          <feGaussianBlur stdDeviation="6 11" />
        </filter>
        <filter
          id={ids.id('hem-blur')}
          x="-5%"
          y="-40%"
          width="110%"
          height="180%"
        >
          <feGaussianBlur stdDeviation="7" />
        </filter>
      </defs>
      {curtains.map((c, k) => (
        <g
          key={k}
          className="wild-places-sway"
          style={{ animationDelay: `${-k * 4.6}s` }}
        >
          <g filter={ids.url('ray-blur')}>
            {c.rays.map((ray, i) => (
              <rect
                key={i}
                x={d1(ray.x)}
                y={d1(ray.y)}
                width={30}
                height={d1(ray.tall)}
                fill={ids.url('ray')}
                fillOpacity={n(ray.strong * 0.8)}
              />
            ))}
          </g>
          <path
            d={smooth(c.edge, { tension: 0.7 })}
            fill="none"
            stroke={mix(p.glow, p.pale, 0.35)}
            strokeOpacity={n(0.42 - k * 0.13)}
            strokeWidth={9}
            filter={ids.url('hem-blur')}
          />
        </g>
      ))}
    </g>
  );
}

/* --------------------------------------------------------------- the land */

interface Peak {
  x: number;
  h: number;
  w: number;
}

/**
 * A range of peaks standing on `base`: its skyline, the faces turned from the
 * light, and gullies running down both sides. `lit` is where the light is.
 */
function range(
  seed: number,
  base: number,
  peaks: readonly Peak[],
  lit: number
) {
  const wander = rough(seed);
  const next = random(subSeed(seed, 5));
  const top = (x: number) => {
    let h = 0;
    for (const k of peaks) {
      const away = (x < k.x ? k.x - x : x - k.x) / k.w;
      if (away >= 1) continue;
      const slope = 1 - away;
      h = Math.max(h, k.h * (0.55 * slope + 0.45 * slope * slope));
    }
    return base - h - (wander(x / 46) - 0.42) * (18 + h * 0.2);
  };
  const skyline: Point[] = [];
  for (let x = -24; x <= W + 24; x += 8) skyline.push([x, top(x)]);

  // The far side of each summit: down a crooked spine, back up the skyline.
  let shadow = '';
  let gullies = '';
  let ribs = '';
  const summits = [...peaks]
    .map(k => {
      let best: Point = [k.x, top(k.x)];
      for (const pt of skyline) {
        if (pt[0] > k.x - 40 && pt[0] < k.x + 40 && pt[1] < best[1]) best = pt;
      }
      return { ...k, at: best };
    })
    .sort((a, b) => a.at[0] - b.at[0]);
  summits.forEach((k, i) => {
    const side = lit < k.at[0] ? 1 : -1;
    const beside = summits[i + side];
    const stop = beside
      ? clamp((beside.at[0] + k.at[0]) / 2, k.at[0] - k.w, k.at[0] + k.w)
      : k.at[0] + side * k.w;
    const spine: Point[] = [];
    for (let s = 0; s <= 11; s++) {
      const t = s / 11;
      const kink = (s % 2 ? 1 : -1) * between(next, 0.2, 1) * k.w * 0.05;
      spine.push([
        k.at[0] - side * t * k.w * 0.1 + (s ? kink * (0.35 + t) : 0),
        lerp(k.at[1], base, t),
      ]);
    }
    const back = skyline.filter(([x]) =>
      side > 0 ? x > k.at[0] && x <= stop : x < k.at[0] && x >= stop
    );
    if (side > 0) back.reverse();
    // It ends along a spur of the next slope, not on an upright line.
    const across = stop - k.at[0];
    const spur: Point[] = [
      [k.at[0] + across * 0.5, base],
      [k.at[0] + across * 0.66, lerp(base, top(stop), 0.34)],
      [k.at[0] + across * 0.74, lerp(base, top(stop), 0.52)],
      [k.at[0] + across * 0.92, lerp(base, top(stop), 0.82)],
    ];
    shadow += `${line([...spine, ...spur, ...back])}Z`;

    // Gullies fan out from the summit, darker on snow; ribs catch the light.
    for (let g = 0; g < 26; g++) {
      const lean = between(next, -0.86, 0.86);
      const x = k.at[0] + lean * k.w * 0.72;
      const y = top(x) + between(next, 3, 60);
      const long = between(next, 0.2, 0.62) * (base - y);
      const run = lean * long * between(next, 0.62, 0.8);
      const wide = between(next, 2, 7.5) * (0.5 + k.h / 460);
      if (long < 14) continue;
      const sliver = line([
        [x, y],
        [x + run * 0.3 + wide * 0.9, y + long * 0.27],
        [x + run * 0.52 + wide * 0.4, y + long * 0.5],
        [x + run * 0.8 + wide, y + long * 0.76],
        [x + run, y + long],
        [x + run * 0.72 - wide * 0.3, y + long * 0.72],
        [x + run * 0.44 - wide * 0.7, y + long * 0.46],
        [x + run * 0.2, y + long * 0.22],
      ]);
      if (lean * side > 0 && g % 2) ribs += `${sliver}Z`;
      else gullies += `${sliver}Z`;
    }
  });

  const closed = `${line(skyline)}L${W + 24} ${base}L-24 ${base}Z`;
  // Where the snow gives out, in ragged tongues.
  const patchy = rough(subSeed(seed, 6));
  const scree = (depth: number) => {
    const edge: Point[] = [];
    for (let x = -24; x <= W + 24; x += 7) {
      const h = base - top(x);
      edge.push([
        x,
        Math.min(
          base,
          top(x) + (depth * 0.5 + h * 0.34) * (0.3 + patchy(x / 11) * 1.5)
        ),
      ]);
    }
    return `${line(edge)}L${W + 24} ${base}L-24 ${base}Z`;
  };
  return { top, closed, shadow, gullies, ribs, scree };
}

/** A spruce from its foot at (x, base), as a dark shape and its snow. */
function spruce(
  next: () => number,
  x: number,
  base: number,
  h: number,
  tiers: number,
  spread = 0.19
) {
  const down: Point[] = [];
  const up: Point[] = [];
  let snow = '';
  let before: Point = [x, base - h];
  for (let i = 1; i <= tiers; i++) {
    const t = i / tiers;
    const y = base - h + h * 0.93 * t;
    const reach = h * spread * (0.1 + 0.9 * t);
    const right = reach * between(next, 0.72, 1.12);
    const left = reach * between(next, 0.72, 1.12);
    const sag = h * 0.022;
    down.push([x + right, y + sag], [x + right * 0.38, y - sag * 0.4]);
    up.unshift([x - left * 0.38, y - sag * 0.4], [x - left, y + sag]);
    snow += `M${at(before[0], before[1])}L${at(x - left, y + sag)}L${at(x - left * 0.3, y - sag * 1.6)}Z`;
    before = [x - left * 0.2, y - sag];
  }
  const trunk = h * 0.018;
  return {
    tree: `${line([[x, base - h], ...down, [x + trunk, base], [x - trunk, base], ...up])}Z`,
    snow,
  };
}

/** Spruces along the ground `foot`, in clumps, `count` across `from`..`to`. */
function woods(
  seed: number,
  foot: (x: number) => number,
  count: number,
  tall: readonly [number, number],
  tiers: number,
  from = -30,
  to = W + 30,
  clear?: (x: number) => boolean
) {
  const next = random(seed);
  const clump = rough(subSeed(seed, 3));
  let trees = '';
  let snow = '';
  for (let i = 0; i < count; i++) {
    const x = lerp(from, to, (i + between(next, 0, 0.95)) / count);
    const h =
      lerp(tall[0], tall[1], clump(x / 130)) * between(next, 0.72, 1.18);
    const grown = spruce(next, x, foot(x) + between(next, 0, 5), h, tiers);
    if (clear?.(x)) continue;
    trees += grown.tree;
    snow += grown.snow;
  }
  return { trees, snow };
}

/** A bank of mist lying along `y`. */
function Mist({
  land,
  y,
  height,
  strength,
  part,
}: {
  land: Land;
  y: number;
  height: number;
  strength: number;
  part: string;
}) {
  const { ids, haze, p } = land;
  const color = p.dark ? mix(haze, p.pale, 0.22) : mix(p.field[1], p.pale, 0.4);
  return (
    <g>
      <defs>
        <Linear
          id={ids.id(part)}
          stops={[
            [0, color, 0],
            [0.55, color, n(strength)],
            [1, color, 0],
          ]}
        />
      </defs>
      <rect
        x={-40}
        y={d1(y)}
        width={W + 80}
        height={d1(height)}
        fill={ids.url(part)}
      />
    </g>
  );
}

/** Snow-topped mountains: snow, bare rock below it, shade and gullies. */
function Mountains({
  land,
  id,
  peaks,
  base,
  seed,
  lit,
  near,
  bare,
}: {
  land: Land;
  id: string;
  peaks: readonly Peak[];
  base: number;
  seed: number;
  lit: number;
  /** How near they stand, 0 to 1. */
  near: number;
  /** How far down from the skyline the snow gives out. */
  bare: number;
}) {
  const { ids, p, sun, light, haze, snow, snowShade, deep } = land;
  const made = range(seed, base, peaks, lit);
  const air = (color: string, much = 1) => mix(haze, color, near * much);
  const bright = sun ? mix(snow, light, p.dark ? 0.4 : 0.25) : snow;
  const rock = mix(haze, deep, near * 0.72);
  return (
    <g>
      <defs>
        <Linear
          id={ids.id(`${id}-snow`)}
          stops={[
            [0, air(bright)],
            [0.6, air(mix(bright, snowShade, 0.35))],
            [1, air(mix(bright, haze, 0.6))],
          ]}
        />
        <Linear
          id={ids.id(`${id}-shade`)}
          stops={[
            [0, air(mix(snowShade, deep, p.dark ? 0.25 : 0.1)), 0.95],
            [1, air(snowShade), 0.35],
          ]}
        />
        <Linear
          id={ids.id(`${id}-rock`)}
          stops={[
            [0, rock, 0.3],
            [0.6, rock, 0.75],
            [1, mix(rock, haze, 0.45), 1],
          ]}
        />
      </defs>
      <path d={made.closed} fill={ids.url(`${id}-snow`)} />
      <path d={made.shadow} fill={ids.url(`${id}-shade`)} />
      <path d={made.scree(bare)} fill={ids.url(`${id}-rock`)} />
      <path d={made.gullies} fill={rock} fillOpacity={0.42} />
      <path d={made.ribs} fill={air(bright)} fillOpacity={0.5} />
    </g>
  );
}

/* -------------------------------------------------------------- the kinds */

/** A hill's profile between two heights, for snowfields and shores. */
const slope =
  (seed: number, y: number, rise: number, wide = 300) =>
  (x: number) => {
    const wander = rough(seed);
    return y - (wander(x / wide) - 0.5) * rise;
  };

/** A profile as a smooth shape down to the foot of the picture. */
function ground(top: (x: number) => number, step = 60, foot = H + 10) {
  const points: Point[] = [];
  for (let x = -step; x <= W + step; x += step) points.push([x, top(x)]);
  return `${smooth(points, { tension: 0.9 })}L${W + step} ${foot}L${-step} ${foot}Z`;
}

function AuroraRidge({ land }: { land: Land }) {
  const { ids, p, seed, snow, snowShade, deep, haze } = land;
  const next = random(subSeed(seed, 10));
  const main = between(next, 420, 720);
  const cabin = { x: between(next, 742, 822), y: 604 };
  const lit = between(next, 0, 1) > 0.5 ? -200 : W + 200;
  const hill = slope(subSeed(seed, 11), 592, 70, 260);
  const field = slope(subSeed(seed, 12), 668, 60, 420);
  const nearHill = (x: number) =>
    x > cabin.x - 130 && x < cabin.x + 130
      ? Math.max(hill(x), cabin.y - 2)
      : hill(x);
  const far = woods(subSeed(seed, 13), x => nearHill(x) + 8, 74, [20, 46], 5);
  const mid = woods(
    subSeed(seed, 14),
    x => hill(x) + 44,
    15,
    [64, 128],
    8,
    560,
    W + 30,
    x => x > cabin.x - 76 && x < cabin.x + 62
  );
  const close = woods(
    subSeed(seed, 15),
    x => 846 - (x - 860) * 0.12,
    6,
    [170, 270],
    11,
    900,
    W + 50
  );

  return (
    <g>
      <Horizon land={land} y={560} height={420} />
      <NightStars land={land} height={470} count={330} />
      <Curtains land={land} y={between(next, 318, 352)} />
      <Mountains
        land={land}
        id="far"
        seed={subSeed(seed, 17)}
        base={590}
        lit={lit}
        near={0.45}
        bare={120}
        peaks={[
          { x: main - 520, h: between(next, 130, 180), w: 320 },
          { x: main - 210, h: between(next, 120, 170), w: 260 },
          { x: main + 250, h: between(next, 130, 190), w: 280 },
          { x: main + 540, h: between(next, 120, 190), w: 330 },
        ]}
      />
      <Mist land={land} y={440} height={170} strength={0.35} part="mist-a" />
      <Mountains
        land={land}
        id="near"
        seed={subSeed(seed, 18)}
        base={650}
        lit={lit}
        near={0.92}
        bare={150}
        peaks={[
          { x: main - 330, h: between(next, 150, 205), w: 330 },
          { x: main, h: between(next, 262, 306), w: 330 },
          { x: main + 200, h: between(next, 170, 230), w: 240 },
          { x: main + 450, h: between(next, 140, 200), w: 300 },
        ]}
      />
      <defs>
        <Linear
          id={ids.id('hill')}
          stops={[
            [0, mix(snowShade, snow, 0.3)],
            [0.5, mix(snowShade, haze, 0.35)],
            [1, mix(snowShade, deep, 0.5)],
          ]}
        />
        <Linear
          id={ids.id('snowfield')}
          stops={[
            [0, mix(snowShade, snow, p.dark ? 0.55 : 0.8)],
            [0.4, mix(snowShade, snow, p.dark ? 0.2 : 0.5)],
            [1, mix(snowShade, deep, p.dark ? 0.42 : 0.08)],
          ]}
        />
        <Linear
          id={ids.id('drift')}
          stops={[
            [0, mix(snow, snowShade, 0.25), p.dark ? 0.34 : 0.7],
            [0.35, mix(snowShade, deep, p.dark ? 0.25 : 0.05), 0.3],
            [1, mix(snowShade, deep, p.dark ? 0.5 : 0.12), 0.35],
          ]}
        />
        <Linear
          id={ids.id('cast')}
          stops={[
            [0, p.glow, p.dark ? 0.2 : 0.1],
            [1, p.glow, 0],
          ]}
        />
        <Radial
          id={ids.id('lamp')}
          stops={[
            [0, p.warm, 0.75],
            [0.35, p.warm, 0.28],
            [1, p.warm, 0],
          ]}
        />
      </defs>
      {/* The lights color the snow under them. */}
      <Mist land={land} y={520} height={130} strength={0.4} part="mist-b" />
      <path d={ground(nearHill)} fill={ids.url('hill')} />
      <path d={far.trees} fill={mix(haze, deep, 0.72)} />
      <path d={ground(nearHill)} fill={ids.url('cast')} fillOpacity={0.5} />
      <path d={mid.trees} fill={mix(haze, deep, 0.9)} />
      <path d={mid.snow} fill={mix(snow, snowShade, 0.35)} fillOpacity={0.5} />
      <Cabin land={land} x={cabin.x} y={cabin.y} />
      <path d={ground(field)} fill={ids.url('snowfield')} />
      <path d={ground(field)} fill={ids.url('cast')} fillOpacity={0.7} />
      {/* The window's light on the snow, and a path trodden to the door. */}
      <ellipse
        cx={n(cabin.x - 8)}
        cy={n(field(cabin.x) + 12)}
        rx={150}
        ry={26}
        fill={ids.url('lamp')}
        fillOpacity={0.6}
      />
      {/* Drifts: each a rise of snow with its lee in shade. */}
      {[0, 1, 2].map(i => {
        const crest = slope(
          subSeed(seed, 100 + i),
          712 + i * 36,
          40,
          230 + i * 60
        );
        return <path key={i} d={ground(crest)} fill={ids.url('drift')} />;
      })}
      <path
        d={`M${at(cabin.x - 26, field(cabin.x) + 4)}C${at(cabin.x - 60, 700)} ${at(cabin.x + 40, 730)} ${at(cabin.x - 70, 812)}L${at(cabin.x - 20, 812)}C${at(cabin.x + 74, 732)} ${at(cabin.x - 34, 700)} ${at(cabin.x - 14, field(cabin.x) + 4)}Z`}
        fill={mix(snowShade, deep, 0.45)}
        fillOpacity={0.42}
      />
      <path d={close.trees} fill={deep} />
      <path
        d={close.snow}
        fill={mix(snow, snowShade, 0.45)}
        fillOpacity={0.34}
      />
    </g>
  );
}

/** A cabin with snow on its roof, a lit window and a thread of smoke. */
function Cabin({ land, x, y }: { land: Land; x: number; y: number }) {
  const { ids, p, snow, snowShade, deep, haze } = land;
  const wall = mix(deep, p.body[2], 0.35);
  return (
    <g transform={`translate(${n(x)} ${y})`}>
      <defs>
        <Linear
          id={ids.id('smoke')}
          from={[0, 1]}
          to={[0, 0]}
          stops={[
            [0, mix(haze, p.pale, 0.35), 0.6],
            [1, mix(haze, p.pale, 0.35), 0],
          ]}
        />
        <filter
          id={ids.id('smoke-blur')}
          x="-60%"
          y="-10%"
          width="220%"
          height="120%"
        >
          <feGaussianBlur stdDeviation="3.5" />
        </filter>
      </defs>
      <path
        d="M27 -72C22 -96 40 -108 32 -134C26 -156 46 -170 42 -196L56 -196C60 -166 42 -152 46 -132C52 -108 34 -96 37 -72Z"
        fill={ids.url('smoke')}
        filter={ids.url('smoke-blur')}
      />
      <circle
        cx={-18}
        cy={-20}
        r={120}
        fill={ids.url('lamp')}
        fillOpacity={0.55}
      />
      <rect x={25} y={-74} width={13} height={34} fill={shade(wall, -0.25)} />
      <rect x={23} y={-78} width={17} height={6} rx={3} fill={snow} />
      {/* The gable, then the long side running back from it. */}
      <path d="M-2 -34L52 -34L52 14L-2 14Z" fill={shade(wall, -0.2)} />
      <path d="M-50 -30L-24 -62L2 -30L2 16L-50 16Z" fill={wall} />
      <g stroke={shade(wall, -0.35)} strokeWidth={1.4} strokeOpacity={0.8}>
        <path d="M-50 -20H52M-50 -10H52M-50 0H52M-50 10H52" />
      </g>
      <path
        d="M-62 -24L-26 -72Q-23 -75 -20 -72L4 -40L-2 -34L-24 -63L-56 -22Z"
        fill={snow}
      />
      <path
        d="M-23 -74L34 -74L62 -31L4 -31Z"
        fill={mix(snow, snowShade, 0.38)}
      />
      <path d="M4 -31L62 -31L61 -26L7 -26Z" fill={mix(snow, snowShade, 0.7)} />
      <rect x={-41} y={-17} width={19} height={19} fill={shade(p.warm, 0.25)} />
      <rect x={14} y={-17} width={22} height={16} fill={p.warm} />
      <path
        d="M-31.5 -17V2M-41 -7.5H-22M25 -17V-1M14 -9H36"
        stroke={shade(wall, -0.3)}
        strokeWidth={2}
      />
      <rect x={-16} y={-14} width={13} height={30} fill={shade(wall, -0.45)} />
      <path
        d="M-92 25Q-44 8 0 12Q46 8 86 24Q40 21 0 25Q-46 22 -92 25Z"
        fill={mix(snowShade, snow, 0.42)}
      />
    </g>
  );
}

/** Light broken on the water below (x, top): dashes that widen to the foot. */
function glitter(
  seed: number,
  x: number,
  top: number,
  foot: number,
  count: number,
  spread: number
) {
  const next = random(seed);
  const rows = ['', '', ''];
  for (let i = 0; i < count; i++) {
    const t = (i + next()) / count;
    const y = top + (foot - top) * t * (0.35 + 0.65 * t);
    const half = 7 + spread * t;
    const cx = x + (next() + next() - 1) * half;
    const long = between(next, 5, 26) * (0.35 + t * 1.5);
    rows[Math.min(2, Math.floor(t * 3))] +=
      `M${at(cx - long / 2, y)}h${d1(long)}`;
  }
  return rows;
}

function Glitter({ rows, color }: { rows: readonly string[]; color: string }) {
  return (
    <g fill="none" stroke={color} strokeLinecap="round">
      {rows.map((d, i) => (
        <path
          key={i}
          className={i === 1 ? 'wild-places-glint' : undefined}
          d={d}
          strokeWidth={n(1.3 + i * 0.9)}
          strokeOpacity={n(0.85 - i * 0.16)}
        />
      ))}
    </g>
  );
}

/** A stone at the water's edge, lit from above. */
function stone(next: () => number, x: number, y: number, r: number) {
  const flat = between(next, 0.42, 0.62);
  const turn = (k: number): Point => {
    // Eight corners round, taken from a square so no angle is needed.
    const ring: Point[] = [
      [-1, 0.1],
      [-0.78, -0.62],
      [-0.2, -1],
      [0.45, -0.86],
      [0.92, -0.32],
      [1, 0.22],
      [0.5, 0.52],
      [-0.5, 0.5],
    ];
    const [a, b] = ring[k];
    const out = between(next, 0.84, 1.12);
    return [x + a * r * out, y + b * r * flat * out];
  };
  const body = [0, 1, 2, 3, 4, 5, 6, 7].map(turn);
  return {
    body: `${line(body)}Z`,
    top: `${line([body[1], body[2], body[3], body[4], [x + r * 0.2, y - r * flat * 0.38], [x - r * 0.4, y - r * flat * 0.24]])}Z`,
  };
}

function MountainLake({ land }: { land: Land }) {
  const { ids, p, seed, sun, light, haze, deep, land: tone } = land;
  const next = random(subSeed(seed, 20));
  const shore = 508;
  const main = between(next, 430, 770);
  const right = next() > 0.5;
  const lx = right ? between(next, 800, 930) : between(next, 270, 400);
  const ly = sun ? between(next, 236, 290) : between(next, 100, 170);
  const bank = (x: number) =>
    shore - 3 - rough(subSeed(seed, 21))(x / 160) * 16;
  const trees = woods(subSeed(seed, 22), bank, 92, [22, 64], 6);
  const hills = ground(slope(subSeed(seed, 23), 462, 86, 170), 40, shore);
  const world = ids.id('world');
  const stones = random(subSeed(seed, 24));
  const side = right ? 1 : -1;
  const rocks = Array.from({ length: 21 }, (_, i) => {
    const t = i / 20;
    const reach = between(stones, 0, 1);
    const x =
      side > 0
        ? -20 + reach * (240 + t * 420)
        : W + 20 - reach * (240 + t * 420);
    return stone(stones, x, 668 + t * 128, between(stones, 14, 30) + t * 38);
  });
  const reeds = random(subSeed(seed, 25));
  const reedX = side > 0 ? W - 190 : -10;
  const ripples = random(subSeed(seed, 26));
  const scene = (
    <g>
      <SkyLight land={land} x={lx} y={ly} r={sun ? 30 : 34} />
      <Mountains
        land={land}
        id="far"
        seed={subSeed(seed, 27)}
        base={shore}
        lit={lx}
        near={0.42}
        bare={90}
        peaks={[
          { x: main - 470, h: between(next, 170, 240), w: 300 },
          { x: main - 230, h: between(next, 190, 250), w: 250 },
          { x: main + 260, h: between(next, 190, 260), w: 260 },
          { x: main + 510, h: between(next, 170, 240), w: 320 },
        ]}
      />
      <Mist land={land} y={360} height={150} strength={0.4} part="mist-a" />
      <Mountains
        land={land}
        id="near"
        seed={subSeed(seed, 28)}
        base={shore}
        lit={lx}
        near={0.86}
        bare={96}
        peaks={[
          { x: main - 300, h: between(next, 170, 240), w: 260 },
          { x: main, h: between(next, 330, 392), w: 330 },
          {
            x: main + between(next, 170, 230),
            h: between(next, 220, 290),
            w: 250,
          },
          { x: main + 460, h: between(next, 130, 210), w: 260 },
        ]}
      />
      <Mist land={land} y={414} height={96} strength={0.62} part="mist-b" />
      <path d={hills} fill={tone(0.55)} />
      <Mist land={land} y={452} height={60} strength={0.5} part="mist-c" />
      <path d={trees.trees} fill={tone(0.9)} />
      <path d={ground(bank, 40, shore)} fill={tone(0.86)} />
    </g>
  );
  return (
    <g>
      <defs>
        <clipPath id={ids.id('water')}>
          <rect y={shore} width={W} height={H - shore} />
        </clipPath>
        <Linear
          id={ids.id('lake')}
          stops={[
            [
              0,
              sun ? mix(p.glow, p.field[2], p.dark ? 0.55 : 0.7) : haze,
              p.dark ? 0.3 : 0.38,
            ],
            [0.35, p.dark ? p.field[1] : mix(p.field[1], p.body[0], 0.2), 0.34],
            [1, p.dark ? p.field[0] : mix(p.body[0], p.field[1], 0.25), 0.86],
          ]}
        />
        <filter id={ids.id('still')} x="0%" y="0%" width="100%" height="100%">
          <feGaussianBlur stdDeviation="1.2 3" />
        </filter>
        <Linear
          id={ids.id('stone-top')}
          stops={[
            [0, mix(tone(0.55), light, 0.5)],
            [1, tone(0.62)],
          ]}
        />
      </defs>
      <Horizon land={land} y={shore} />
      <NightStars land={land} height={430} />
      <Clouds land={land} from={90} to={330} count={sun ? 8 : 4} />
      <g id={world}>{scene}</g>
      {/* The same land upside down in the lake, softened and dimmed. */}
      <g clipPath={ids.url('water')}>
        <rect
          y={shore}
          width={W}
          height={H - shore}
          fill={p.dark ? p.field[2] : p.field[1]}
        />
        <g filter={ids.url('still')}>
          <use
            href={`#${world}`}
            transform={`translate(0 ${shore * 2}) scale(1 -1)`}
          />
        </g>
        <rect y={shore} width={W} height={H - shore} fill={ids.url('lake')} />
      </g>
      <g fill="none" stroke={mix(haze, p.pale, 0.5)} strokeLinecap="round">
        <path d={`M0 ${shore + 1}H${W}`} strokeWidth={2} strokeOpacity={0.6} />
        {Array.from({ length: 26 }, (_, i) => {
          const t = (i + ripples()) / 26;
          const long = between(ripples, 70, 300) * (0.4 + t);
          const y = shore + 8 + (H - shore) * t * (0.4 + 0.6 * t);
          const x = between(ripples, -80, W - 60);
          return (
            <path
              key={i}
              d={`M${at(x, y)}q${d1(long / 4)} ${d1(-1 - t * 3)} ${d1(long / 2)} 0t${d1(long / 2)} 0`}
              strokeWidth={n(1 + t * 1.8)}
              strokeOpacity={n(between(ripples, 0.12, 0.34))}
            />
          );
        })}
      </g>
      <Glitter
        rows={glitter(subSeed(seed, 29), lx, shore + 6, 760, 54, 70)}
        color={light}
      />
      <g>
        {rocks.map((r, i) => (
          <g key={i}>
            <path d={r.body} fill={mix(tone(0.86), deep, i / 21)} />
            <path d={r.top} fill={ids.url('stone-top')} fillOpacity={0.75} />
          </g>
        ))}
      </g>
      <path
        d={Array.from({ length: 30 }, () => {
          const x = reedX + between(reeds, 0, 200);
          const h = between(reeds, 60, 150);
          const bend = between(reeds, -26, 26);
          return `M${at(x, 806)}Q${at(x + bend * 0.2, 806 - h * 0.6)} ${at(x + bend, 806 - h)}`;
        }).join('')}
        fill="none"
        stroke={deep}
        strokeWidth={3}
        strokeLinecap="round"
      />
    </g>
  );
}

/** A tower of rock standing in the sea, from its foot at (x, base). */
function tower(
  seed: number,
  x: number,
  base: number,
  wide: number,
  tall: number,
  shadeSide: number
) {
  const next = random(seed);
  const left = rough(subSeed(seed, 1));
  const right = rough(subSeed(seed, 2));
  const ragged = rough(subSeed(seed, 3));

  const steps = Math.max(8, Math.round(tall / 13));
  const lean = between(next, -0.12, 0.12) * wide;
  const half = (t: number, edge: (x: number) => number) =>
    (wide / 2) * (1.12 - 0.42 * t + (edge(t * 7) - 0.5) * 0.62);
  const l: Point[] = [];
  const r: Point[] = [];
  const m: Point[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const y = base - tall * t;
    const cx = x + lean * t;
    l.push([cx - half(t, left), y + between(next, -3, 3)]);
    r.push([cx + half(t, right), y + between(next, -3, 3)]);
    m.push([cx + shadeSide * wide * (0.04 + (ragged(t * 9) - 0.5) * 0.42), y]);
  }
  const crown = l[steps];
  const crownR = r[steps];
  const cap: Point[] = [
    [lerp(crown[0], crownR[0], 0.24), base - tall * between(next, 1.02, 1.07)],
    [lerp(crown[0], crownR[0], 0.6), base - tall * between(next, 1.04, 1.1)],
    [lerp(crown[0], crownR[0], 0.86), base - tall * between(next, 0.99, 1.04)],
  ];
  const outline = [...l, ...cap, ...[...r].reverse()];
  const far = shadeSide > 0 ? r : l;
  let strata = '';
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const from = between(next, 0.02, 0.5);
    const to = from + between(next, 0.18, 0.5);
    const y = l[i][1];
    strata += `M${at(lerp(l[i][0], r[i][0], from), y)}L${at(lerp(l[i][0], r[i][0], Math.min(0.97, to)), y + between(next, -3, 4) * (1 - t * 0.4))}`;
  }
  return {
    outline: `${line(outline)}Z`,
    shadow: `${line([...m, cap[1], ...(shadeSide > 0 ? [cap[2]] : [cap[0]]), ...[...far].reverse()])}Z`,
    strata,
    turf: `${line([crown, ...cap, crownR])}L${at(crownR[0] - wide * 0.08, crownR[1] + tall * 0.05)}L${at(lerp(crown[0], crownR[0], 0.6), crown[1] + tall * 0.03)}L${at(lerp(crown[0], crownR[0], 0.3), crown[1] + tall * 0.075)}Z`,
    foot: { x, y: base, wide: wide * 1.12 },
  };
}

/** Foam round a foot of rock: a flat ragged ring of white water. */
function foam(next: () => number, x: number, y: number, wide: number) {
  const over: Point[] = [];
  const under: Point[] = [];
  for (let i = 0; i <= 8; i++) {
    const u = i / 8;
    const swell = 4 * u * (1 - u);
    const px = x + (u - 0.5) * wide * 1.5;
    over.push([px, y - swell * between(next, 1, 7)]);
    under.unshift([px, y + swell * between(next, 2, 8) + 1]);
  }
  return smooth([...over, ...under], { closed: true, tension: 0.8 });
}

function SeaStacks({ land }: { land: Land }) {
  const { ids, p, seed, sun, light, haze, deep, land: tone } = land;
  const next = random(subSeed(seed, 30));
  const sea = 414;
  const lx = between(next, 560, 900);
  const ly = sun && p.dark ? between(next, 330, 372) : between(next, 150, 236);
  const count = 3 + Math.floor(next() * 2.3);
  const first = between(next, 500, 640);
  const tallest = next() > 0.62 ? 1 : 0;
  const stacks = Array.from({ length: count }, (_, i) => {
    const near = 1 - i / count;
    const x =
      first +
      i * between(next, 92, 168) +
      (i === 1 ? between(next, -10, 40) : 0);
    const tall =
      (i === tallest ? between(next, 236, 286) : between(next, 96, 214)) *
      (0.5 + near * 0.55);
    const wide = between(next, 58, 124) * (0.5 + near * 0.6);
    const base = sea + 20 + near * near * 112;
    return {
      near,
      ...tower(subSeed(seed, 31 + i), x, base, wide, tall, x < lx ? -1 : 1),
    };
  }).reverse();
  // The cliff on the left: ledges stepping down and out to the water.
  const face = rough(subSeed(seed, 36));
  const brow = between(next, 196, 306);
  const reach = between(next, 230, 340);
  const edge: Point[] = [];
  for (let i = 0; i <= 26; i++) {
    const t = i / 26;
    edge.push([
      reach + t * 96 + (face(t * 9) - 0.5) * 92,
      lerp(brow + 26, 580, t),
    ]);
  }
  const lip: Point[] = [];
  for (let x = -30; x < reach; x += 34) {
    lip.push([
      x,
      brow + (face(x / 90 + 20) - 0.5) * 34 + (x / reach) * (x / reach) * 18,
    ]);
  }
  const cliff = `${line([...lip, ...edge])}L${d1(reach + 60)} 640L-30 700Z`;
  // The turf hangs over the edge in uneven tongues.
  const under: Point[] = [];
  for (let x = reach - 14; x > -40; x -= 17) {
    under.push([
      x,
      brow + 16 + (x / reach) * (x / reach) * 16 + face(x / 21 + 40) * 38,
    ]);
  }
  const turf = `${line([...lip, edge[0], edge[1], ...under])}Z`;
  const cut = random(subSeed(seed, 37));
  const cracks = Array.from({ length: 46 }, () => {
    const t = cut();
    const x = between(cut, -10, reach + 40 + t * 60);
    const y = lerp(brow + 46, 590, t);
    const h = between(cut, 30, 120);
    const w = between(cut, 1.5, 5.5);
    return `M${at(x, y)}l${d1(w)} ${d1(h * 0.4)}l${d1(-w * 0.4)} ${d1(h * 0.6)}l${d1(-w)} ${d1(-h * 0.5)}Z`;
  }).join('');
  const ledges = Array.from({ length: 20 }, (_, i) => {
    const y = brow + 40 + i * 16 + between(cut, -5, 5);
    const x = between(cut, -20, reach - 40);
    return `M${at(x, y)}l${d1(between(cut, 40, 150))} ${d1(between(cut, 2, 12))}`;
  }).join('');
  const waves = random(subSeed(seed, 38));
  const wash = random(subSeed(seed, 39));
  const beach = (x: number) =>
    822 - (1 - x / 860) * 178 - (rough(subSeed(seed, 41))(x / 150) - 0.5) * 34;
  const strand = (lift: number): Point[] => {
    const pts: Point[] = [];
    for (let x = -40; x <= 900; x += 47) pts.push([x, beach(x) - lift]);
    return pts;
  };
  const rocks = Array.from({ length: 15 }, (_, i) => {
    const t = i / 14;
    const x = between(wash, -10, 470 - t * 120);
    return { x, y: 600 + t * 130, r: between(wash, 12, 34) + t * 16 };
  }).map(r => ({ ...r, ...stone(wash, r.x, r.y, r.r) }));
  return (
    <g>
      <defs>
        <Linear
          id={ids.id('sea')}
          stops={[
            [
              0,
              sun
                ? mix(mix(p.field[2], p.glow, p.dark ? 0.42 : 0.18), haze, 0.3)
                : mix(haze, p.field[2], 0.3),
            ],
            [
              0.3,
              p.dark
                ? mix(p.body[2], p.body[1], 0.35)
                : mix(p.body[0], p.field[0], 0.42),
            ],
            [
              1,
              p.dark
                ? mix(p.field[0], p.body[2], 0.4)
                : mix(p.body[0], p.glow, 0.25),
            ],
          ]}
        />
        <Linear
          id={ids.id('cliff')}
          from={[0, 0]}
          to={[1, 0.9]}
          stops={[
            [0, tone(0.98)],
            [0.7, tone(0.84)],
            [1, tone(0.7)],
          ]}
        />
        <Linear
          id={ids.id('sand')}
          from={[0.6, 0]}
          to={[0.2, 1]}
          stops={[
            [0, mix(haze, light, p.dark ? 0.22 : 0.4)],
            [0.5, p.dark ? tone(0.6) : mix(p.field[2], p.warm, 0.3)],
            [1, p.dark ? tone(0.88) : mix(p.warm, p.body[1], 0.3)],
          ]}
        />
        <Linear
          id={ids.id('spill')}
          stops={[
            [0, light, sun ? 0.55 : 0.4],
            [1, light, 0],
          ]}
        />
        <clipPath id={ids.id('face')}>
          <path d={cliff} />
        </clipPath>
        <Linear
          id={ids.id('mirror')}
          stops={[
            [0, deep, 0.5],
            [1, deep, 0],
          ]}
        />
        <filter
          id={ids.id('soft')}
          x="-20%"
          y="-10%"
          width="140%"
          height="120%"
        >
          <feGaussianBlur stdDeviation="5 2" />
        </filter>
        <filter
          id={ids.id('spill-blur')}
          x="-60%"
          y="-5%"
          width="220%"
          height="110%"
        >
          <feGaussianBlur stdDeviation="30 8" />
        </filter>
      </defs>
      <Horizon land={land} y={sea} />
      <NightStars land={land} height={390} />
      <SkyLight land={land} x={lx} y={ly} r={sun ? 32 : 30} />
      <Clouds land={land} from={70} to={380} count={sun ? 11 : 6} />
      {/* A far headland, almost air. */}
      <path
        d={`M${W + 10} ${sea}L${W + 10} ${sea - 58}L1130 ${sea - 50}L1092 ${sea - 34}L1048 ${sea - 30}L1012 ${sea - 12}L960 ${sea}Z`}
        fill={tone(0.28)}
      />
      <rect y={sea} width={W} height={H - sea} fill={ids.url('sea')} />
      <path
        d={`M${at(lx - 26, sea)}L${at(lx + 26, sea)}L${at(lx + 150, 800)}L${at(lx - 150, 800)}Z`}
        fill={ids.url('spill')}
        filter={ids.url('spill-blur')}
      />
      {/* Swell: long low waves, each lit on top and dark beneath. */}
      <g fill="none" strokeLinecap="round">
        {Array.from({ length: 34 }, (_, i) => {
          const t = (i + waves()) / 34;
          const y = sea + 6 + (H - sea) * t * (0.32 + 0.68 * t);
          const long = between(waves, 60, 240) * (0.35 + t * 1.3);
          const x = between(waves, 60, W);
          const rise = 1 + t * 7;
          const d = `q${d1(long / 4)} ${d1(-rise)} ${d1(long / 2)} 0t${d1(long / 2)} 0`;
          return (
            <g key={i}>
              <path
                d={`M${at(x, y + 1.5 + t * 3)}${d}`}
                stroke={p.dark ? deep : p.body[1]}
                strokeWidth={n(1.4 + t * 3)}
                strokeOpacity={p.dark ? 0.4 : 0.22}
              />
              <path
                d={`M${at(x, y)}${d}`}
                stroke={mix(haze, p.pale, 0.55)}
                strokeWidth={n(0.9 + t * 1.5)}
                strokeOpacity={0.38}
              />
            </g>
          );
        })}
      </g>
      <Glitter
        rows={glitter(subSeed(seed, 42), lx, sea + 4, 790, 150, 150)}
        color={sun ? shade(light, 0.3) : light}
      />
      {stacks.map((s, i) => {
        const depth = 0.4 + s.near * 0.52;
        return (
          <g key={i}>
            <path
              d={`M${at(s.foot.x - s.foot.wide / 2, s.foot.y)}h${d1(s.foot.wide)}l${d1(-s.foot.wide * 0.16)} ${d1(40 + s.near * 120)}h${d1(-s.foot.wide * 0.6)}Z`}
              fill={ids.url('mirror')}
              filter={ids.url('soft')}
            />
            <path
              d={s.outline}
              fill={mix(tone(depth * 0.78), light, p.dark ? 0.16 : 0.12)}
            />
            <path d={s.shadow} fill={tone(Math.min(1, depth * 1.12))} />
            <path
              d={s.strata}
              fill="none"
              stroke={tone(Math.min(1, depth * 1.15))}
              strokeOpacity={0.6}
              strokeWidth={n(1.2 + s.near * 1.2)}
              strokeLinecap="round"
            />
            <path
              d={s.turf}
              fill={
                p.dark
                  ? mix(tone(depth), p.glow, 0.22)
                  : mix(p.glow, tone(depth), 0.45)
              }
            />
            <path
              d={foam(wash, s.foot.x, s.foot.y, s.foot.wide)}
              fill={mix(haze, p.pale, 0.75)}
              fillOpacity={0.85}
            />
          </g>
        );
      })}
      {/* The cliff, its cracks and the turf along its brow. */}
      <path d={cliff} fill={ids.url('cliff')} />
      <g clipPath={ids.url('face')}>
        <path d={cracks} fill={deep} fillOpacity={0.5} />
      </g>
      <path
        d={ledges}
        fill="none"
        stroke={mix(tone(0.55), light, 0.25)}
        strokeOpacity={0.24}
        strokeWidth={2.4}
        strokeLinecap="round"
      />
      <path
        d={turf}
        fill={
          p.dark ? mix(tone(0.82), p.glow, 0.24) : mix(p.glow, tone(0.8), 0.42)
        }
      />
      {/* The strand, wet where the last wave ran up it. */}
      <path
        d={`${smooth(strand(0))}L900 830L-40 830Z`}
        fill={ids.url('sand')}
      />
      <path
        d={`${smooth(strand(26))}${smooth(strand(6).reverse()).replace('M', 'L')}Z`}
        fill={mix(haze, p.pale, 0.8)}
        fillOpacity={0.55}
      />
      <path
        d={smooth(strand(3))}
        fill="none"
        stroke={p.pale}
        strokeOpacity={0.8}
        strokeWidth={3.5}
        strokeLinecap="round"
      />
      <path
        d={smooth(strand(46))}
        fill="none"
        stroke={p.pale}
        strokeOpacity={0.45}
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeDasharray="150 34 60 22"
      />
      {rocks.map((r, i) => (
        <g key={i}>
          <path
            d={foam(wash, r.x, r.y + r.r * 0.3, r.r * 1.7)}
            fill={p.pale}
            fillOpacity={0.4}
          />
          <path d={r.body} fill={tone(0.95)} />
          <path
            d={r.top}
            fill={mix(tone(0.6), light, 0.28)}
            fillOpacity={0.7}
          />
        </g>
      ))}
    </g>
  );
}

function Dunes({ land }: { land: Land }) {
  const { ids, p, seed, sun, light, haze, deep } = land;
  const next = random(subSeed(seed, 50));
  const lx = between(next, 330, 870);
  const ly = between(next, 246, 312);
  const side = lx < W / 2 ? 1 : -1;
  // Sand takes the palette's warm side in the light and its body in the shade.
  const sandLit = p.dark
    ? mix(p.body[0], sun ? p.warm : p.pale, sun ? 0.4 : 0.22)
    : mix(p.warm, p.field[2], 0.42);
  const sandDark = p.dark
    ? mix(p.body[2], p.field[0], 0.3)
    : mix(p.body[1], p.warm, 0.18);
  const dunes = [0, 1, 2, 3, 4].map(k => {
    const own = random(subSeed(seed, 51 + k));
    const base = 420 + k * 78 + (k === 4 ? 26 : 0);
    const amp = 52 + k * 19;
    const top = between(own, 0.18, 0.82) * W;
    const second = top + (top > W / 2 ? -1 : 1) * between(own, 420, 620);
    const wide = between(own, 300, 420);
    const crest = (x: number) => {
      const bump = (c: number, w: number) => {
        const u = clamp(1 - ((x - c) * (x - c)) / (w * w), 0, 1);
        return u * u;
      };
      return (
        base -
        amp * (bump(top, wide) + 0.6 * bump(second, wide * 0.8)) -
        (x / W - 0.5) * (k % 2 ? 26 : -26)
      );
    };
    const points: Point[] = [];
    for (let x = -60; x <= W + 60; x += 40) points.push([x, crest(x)]);
    // The crest winds down toward the viewer from the summit; past it, shade.
    const fold = (sx: number, reach: number): string => {
      const sy = crest(sx);
      const bend = (lo: number, hi: number) =>
        side * reach * between(own, lo, hi);
      const spine = smooth(
        [
          [sx, sy - 4],
          [sx + bend(0.1, 0.42), sy + amp * between(own, 0.35, 0.6)],
          [sx + bend(-0.22, 0.16), sy + amp * between(own, 0.85, 1.2)],
          [sx + bend(0.06, 0.6), sy + amp * between(own, 1.55, 2)],
          [sx + bend(-0.1, 0.5), sy + amp * 2.8],
        ],
        { tension: 0.95 }
      );
      return `${spine}L${at(sx + side * wide * 1.5, sy + amp * 2.8)}L${at(sx + side * wide * 1.5, sy - 60)}L${at(sx, sy - 60)}Z`;
    };
    return {
      k,
      d: `${smooth(points, { tension: 1 })}L${W + 60} 810L-60 810Z`,
      crest,
      folds:
        k === 1
          ? [fold(top, wide * 0.5)]
          : [fold(top, wide * 0.62), fold(second, wide * 0.4)],
      near: 0.24 + k * 0.19,
    };
  });
  const front = dunes[4];
  const wind = random(subSeed(seed, 57));
  const ripples = Array.from({ length: 24 }, (_, i) => {
    const pts: Point[] = [];
    const drop = 14 + i * 9 + i * i * 0.34;
    const wave = rough(subSeed(seed, 90 + (i % 4)));
    for (let x = -40; x <= W + 40; x += 62) {
      pts.push([
        x,
        front.crest(x) * (1 - i * 0.012) +
          drop +
          i * 5 +
          (wave(x / 110 + i * 0.13) - 0.5) * (10 + i * 0.9),
      ]);
    }
    return smooth(pts, { tension: 1 });
  });
  const tufts = Array.from({ length: 7 }, (_, i) => {
    const x = side > 0 ? between(wind, 20, 520) : between(wind, 680, 1180);
    const y = front.crest(x) + 8 + i * 22;
    return Array.from({ length: 13 }, () => {
      const h = between(wind, 26, 66) * (0.7 + i * 0.09);
      const bend = side * between(wind, 4, 40) - side * 6;
      const foot = x + between(wind, -13, 13);
      return `M${at(foot, y)}Q${at(foot + bend * 0.15, y - h * 0.7)} ${at(foot + bend, y - h)}`;
    }).join('');
  }).join('');
  const mesa = rough(subSeed(seed, 58));
  const far: Point[] = [];
  for (let x = -20; x <= W + 20; x += 28) {
    far.push([x, 398 - Math.max(0, mesa(x / 190) - 0.36) * 116]);
  }
  return (
    <g>
      <Horizon land={land} y={430} height={390} />
      <NightStars land={land} height={360} />
      <SkyLight land={land} x={lx} y={ly} r={sun ? 44 : 34} reach={540} />
      <Clouds land={land} from={80} to={330} count={sun ? 8 : 4} />
      <path
        d={`${line(far)}L${W + 20} 450L-20 450Z`}
        fill={mix(haze, sandDark, 0.32)}
      />
      <defs>
        {dunes.map(dune => (
          <g key={dune.k}>
            <Linear
              id={ids.id(`sand${dune.k}`)}
              from={[side > 0 ? 0 : 1, 0]}
              to={[side > 0 ? 0.7 : 0.3, 1]}
              stops={[
                [
                  0,
                  mix(
                    haze,
                    shade(sandLit, sun ? 0.16 : 0),
                    0.3 + dune.near * 0.7
                  ),
                ],
                [0.5, mix(haze, sandLit, 0.25 + dune.near * 0.7)],
                [
                  1,
                  mix(
                    haze,
                    mix(sandLit, sandDark, 0.55),
                    0.2 + dune.near * 0.75
                  ),
                ],
              ]}
            />
            <Linear
              id={ids.id(`shade${dune.k}`)}
              from={[side > 0 ? 0 : 1, 0]}
              to={[side > 0 ? 1 : 0, 0.25]}
              stops={[
                [0, mix(haze, sandDark, 0.3 + dune.near * 0.68), 0.95],
                [0.45, mix(haze, sandDark, 0.25 + dune.near * 0.6), 0.7],
                [1, mix(haze, sandDark, 0.2 + dune.near * 0.5), 0],
              ]}
            />
            <clipPath id={ids.id(`dune${dune.k}`)}>
              <path d={dune.d} />
            </clipPath>
          </g>
        ))}
      </defs>
      {dunes.map(dune => (
        <g key={dune.k}>
          <path d={dune.d} fill={ids.url(`sand${dune.k}`)} />
          <g clipPath={ids.url(`dune${dune.k}`)}>
            {dune.k === 4 ? (
              <g fill="none" stroke={sandDark} strokeOpacity={0.3}>
                {ripples.map((d, i) => (
                  <path key={i} d={d} strokeWidth={n(1.2 + i * 0.1)} />
                ))}
              </g>
            ) : null}
            {dune.folds.map((d, i) => (
              <path key={i} d={d} fill={ids.url(`shade${dune.k}`)} />
            ))}
          </g>
          {dune.k < 3 ? (
            <Mist
              land={land}
              y={432 + dune.k * 78}
              height={96}
              strength={0.3 - dune.k * 0.08}
              part={`mist-${dune.k}`}
            />
          ) : null}
        </g>
      ))}
      <path
        d={tufts}
        fill="none"
        stroke={p.dark ? mix(deep, p.body[2], 0.3) : p.body[2]}
        strokeWidth={2.4}
        strokeLinecap="round"
      />
      <path
        d={tufts}
        fill="none"
        stroke={light}
        strokeOpacity={0.35}
        strokeWidth={1}
        strokeLinecap="round"
        transform={`translate(${-side} -0.5)`}
      />
    </g>
  );
}

function PineForest({ land }: { land: Land }) {
  const { ids, p, seed, light, haze, deep, land: tone } = land;
  const next = random(subSeed(seed, 80));
  const lx = between(next, 420, 780);
  const ly = p.dark ? 96 : between(next, 190, 260);
  const lean = lx > 600 ? -1 : 1;
  const layers = [0, 1, 2, 3].map(k => {
    const foot = slope(subSeed(seed, 81 + k), 500 + k * 74, 70 + k * 12, 260);
    return {
      k,
      foot,
      ...woods(
        subSeed(seed, 85 + k),
        foot,
        [54, 34, 21, 13][k],
        [
          [90, 170],
          [140, 250],
          [200, 340],
          [260, 430],
        ][k] as [number, number],
        [6, 8, 10, 13][k]
      ),
    };
  });
  // The nearest stand at the sides, leaving the middle open to the light.
  const gap = lx + lean * 60;
  const near = woods(
    subSeed(seed, 90),
    () => 850,
    9,
    [470, 690],
    17,
    -60,
    W + 60,
    x => x > gap - 260 && x < gap + 260
  );
  const rays = random(subSeed(seed, 91));
  const fern = random(subSeed(seed, 92));
  // By day each row of pines sinks into the fog at its feet, so the gaps
  // between its lower branches stay soft.
  const fog = p.dark ? haze : mix(p.pale, haze, 0.34);
  const front = mix(tone(0.97), deep, 0.5);
  const rowTone = (k: number) =>
    tone(p.dark ? 0.2 + k * 0.22 : 0.08 + k * 0.19);
  const flock = random(subSeed(seed, 96));
  return (
    <g>
      <defs>
        <Linear
          id={ids.id('shaft')}
          stops={[
            [0, mix(light, p.pale, 0.45), 0],
            [0.34, mix(light, p.pale, 0.45), 0.5],
            [1, mix(light, p.pale, 0.45), 0],
          ]}
        />
        {p.dark
          ? null
          : [0, 1, 2, 3].map(k => (
              <Linear
                key={k}
                id={ids.id(`row-${k}`)}
                stops={[
                  [0, rowTone(k)],
                  [0.4, rowTone(k)],
                  [0.95, mix(rowTone(k), fog, 0.86)],
                ]}
              />
            ))}
        <Linear
          id={ids.id('front')}
          stops={[
            [0, front],
            [0.5, front],
            [0.95, mix(front, fog, 0.42)],
          ]}
        />
        <filter
          id={ids.id('shaft-blur')}
          x="-20%"
          y="-5%"
          width="140%"
          height="110%"
        >
          <feGaussianBlur stdDeviation="14 5" />
        </filter>
        <filter
          id={ids.id('puff')}
          x="-20%"
          y="-60%"
          width="140%"
          height="220%"
        >
          <feGaussianBlur stdDeviation="26 12" />
        </filter>
      </defs>
      <Horizon land={land} y={600} height={460} />
      <NightStars land={land} height={470} count={300} />
      {p.dark ? (
        <Curtains land={land} y={between(next, 300, 350)} />
      ) : (
        <>
          <SkyLight land={land} x={lx} y={ly} r={34} reach={560} />
          {/* Hills the fog has nearly taken, and birds over the wood. */}
          <path
            d={ground(slope(subSeed(seed, 97), 452, 150, 190))}
            fill={tone(0.02)}
            fillOpacity={0.55}
          />
          <path
            d={ground(slope(subSeed(seed, 98), 506, 110, 150))}
            fill={tone(0.06)}
            fillOpacity={0.6}
          />
          <path
            d={Array.from({ length: 9 }, (_, i) => {
              const wing = between(flock, 8, 17);
              const x = lx + lean * (110 + i * 26 + between(flock, -10, 10));
              const y =
                ly + 26 + (i % 2 ? i * 9 : i * -6) + between(flock, -8, 8);
              return `M${at(x - wing, y - wing * 0.35)}Q${at(x - wing * 0.4, y - wing * 0.7)} ${at(x, y)}Q${at(x + wing * 0.4, y - wing * 0.7)} ${at(x + wing, y - wing * 0.3)}`;
            }).join('')}
            fill="none"
            stroke={tone(0.7)}
            strokeWidth={2.6}
            strokeLinecap="round"
          />
        </>
      )}
      {layers.map(layer => {
        const puffs = random(subSeed(seed, 95 + layer.k));
        return (
          <g key={layer.k}>
            <path
              d={layer.trees}
              fill={p.dark ? rowTone(layer.k) : ids.url(`row-${layer.k}`)}
            />
            <path
              d={ground(layer.foot)}
              fill={p.dark ? rowTone(layer.k) : mix(rowTone(layer.k), fog, 0.8)}
            />
            {!p.dark && layer.k < 3 ? (
              <g filter={ids.url('shaft-blur')}>
                {[0, 1, 2].map(i => {
                  const top = lx + (i - 1) * 46;
                  const wide = between(rays, 30, 90);
                  const run = lean * between(rays, 120, 330) + (i - 1) * 130;
                  return (
                    <path
                      key={i}
                      d={`M${at(top - 14, ly)}L${at(top + 14, ly)}L${at(top + run + wide, 790)}L${at(top + run - wide, 790)}Z`}
                      fill={ids.url('shaft')}
                    />
                  );
                })}
              </g>
            ) : null}
            <Mist
              land={land}
              y={(p.dark ? 430 : 380) + layer.k * 74}
              height={p.dark ? 170 : 230}
              strength={
                (p.dark ? 0.6 : 0.96) - layer.k * (p.dark ? 0.13 : 0.08)
              }
              part={`mist-${layer.k}`}
            />
            <g
              className="bxs-drift"
              style={{ animationDelay: `${-layer.k * 3.5}s` }}
              fill={p.dark ? mix(haze, p.pale, 0.3) : fog}
              filter={ids.url('puff')}
            >
              {[0, 1, 2].map(i => (
                <ellipse
                  key={i}
                  cx={d1(between(puffs, 40, W - 40))}
                  cy={d1(490 + layer.k * 76 + between(puffs, -16, 22))}
                  rx={d1(between(puffs, 130, 270))}
                  ry={d1(between(puffs, 12, 26))}
                  fillOpacity={n((p.dark ? 0.3 : 0.62) - layer.k * 0.07)}
                />
              ))}
            </g>
          </g>
        );
      })}
      <path d={near.trees} fill={p.dark ? front : ids.url('front')} />
      <path d={near.snow} fill={tone(0.7)} fillOpacity={0.4} />
      <path d={ground(slope(subSeed(seed, 93), 776, 34, 200))} fill={front} />
      <path
        d={Array.from({ length: 70 }, () => {
          const x = between(fern, -10, W + 10);
          const h = between(fern, 14, 46);
          const bend = between(fern, -22, 22);
          return `M${at(x, 796)}Q${at(x + bend * 0.2, 786 - h * 0.7)} ${at(x + bend, 786 - h)}`;
        }).join('')}
        fill="none"
        stroke={front}
        strokeWidth={3}
        strokeLinecap="round"
      />
    </g>
  );
}

const PLACES: Record<WildPlace, (props: { land: Land }) => ReactNode> = {
  'aurora-ridge': AuroraRidge,
  'mountain-lake': MountainLake,
  'sea-stacks': SeaStacks,
  dunes: Dunes,
  'pine-forest': PineForest,
};

export function WildPlaces(props: WildPlacesProps) {
  const kind = kindOf(KINDS, props.kind);
  const { seed = 1, label = KINDS[kind], mirrored = false } = props;
  const ids = useSceneIds('wild-places', props.idPrefix);
  const p = paletteFor(props, 'aurora');
  const Place = PLACES[kind];
  return (
    <SceneFrame
      {...props}
      name="wild-places"
      width={W}
      height={H}
      label={label}
      motion={MOTION}
    >
      <g transform={mirrored ? `translate(${W} 0) scale(-1 1)` : undefined}>
        <Field ids={ids} palette={p} width={W} height={H} />
        <Place land={landOf(p, ids, seed, mirrored)} />
      </g>
    </SceneFrame>
  );
}
