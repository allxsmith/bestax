/**
 * Seaside resort: a resort hotel's two wings seen down the middle, in
 * one-point perspective toward the sea's horizon, round a glowing pool on a
 * tiled deck, with palms at the front corners, parasols and loungers by the
 * water, and a string of lanterns over the pool, tied to the palms. The
 * middle of the frame, where a hero's title sits, is open sky and sea, dark
 * enough for white words on the default palette. At rest the pool shimmers;
 * its trick, in a SceneButton, dims the lanterns and lights them again one
 * by one, each with a flare. The seed lights the windows and scatters the
 * stars or the clouds.
 */
import {
  Field,
  Glow,
  Linear,
  Radial,
  SceneFrame,
  Stars,
  between,
  blob,
  cos,
  rad,
  sin,
  mix,
  n,
  paletteFor,
  random,
  rim,
  roundRect,
  smooth,
  subSeed,
  useSceneIds,
  TRICK_MS,
  type Palette,
  type Point,
  type SceneProps,
} from '../scene-kit';

const W = 1440;
const H = 900;
/** The vanishing point, on the horizon, and the deck's height below it at the front. */
const VP = { x: 720, y: 500 };
const DECK = 330;
/** The wings: how far out each front corner stands, its roof's height and depth. */
const WING = { front: 780, roof: 330, depth: 2.69, floors: 6, bays: 9 };
const POOL = { half: 380, near: 1.16, far: 2.2 };
const LANTERNS = 11;
/** Seconds one lantern takes to light, in the trick. */
const LIGHT = 0.5;
/**
 * Seconds between one lantern lighting and the next, so the last ends as the
 * trick does (`TRICK_MS`).
 */
const STAGGER = n((TRICK_MS / 1000 - LIGHT) / (LANTERNS - 1));
/** The palms at the front corners, whose trunks the lanterns' string is tied to. */
const PALMS = [
  { base: [155, 830] as Point, height: 430, lean: 50 },
  { base: [1275, 830] as Point, height: 450, lean: -56 },
];
/** Partway up a palm's trunk, a point its curve passes through. */
const trunkMid = ({ base, height, lean }: (typeof PALMS)[number]): Point => [
  base[0] + lean * 0.25,
  base[1] - height * 0.55,
];

/**
 * The trick: each lantern's light runs `seaside-resort-light`, held at its
 * first frame (dim) through its own delay by `both`, so every lantern dims
 * at once and they light again one by one. A flare blooms over each as it
 * lights.
 */
const MOTION = [
  '.bxs-seaside-resort .seaside-resort-shimmer{animation:seaside-resort-shimmer 4.5s ease-in-out infinite}',
  '@keyframes seaside-resort-shimmer{0%,100%{opacity:.7}50%{opacity:.3}}',
  `[data-trick] .bxs-seaside-resort .seaside-resort-lamp{animation:seaside-resort-light ${LIGHT}s ease-out both}`,
  '@keyframes seaside-resort-light{0%{opacity:.15}50%,100%{opacity:1}}',
  `[data-trick] .bxs-seaside-resort .seaside-resort-flare{animation:seaside-resort-flare ${LIGHT}s ease-out both}`,
  '@keyframes seaside-resort-flare{0%{opacity:0}40%{opacity:1}100%{opacity:0}}',
].join('');

/** A point on the ground at lateral `x` (screen pixels at depth 1) and depth `z`. */
const ground = (x: number, z: number): Point => [VP.x + x / z, VP.y + DECK / z];
/** A point on a wing's face: `side` -1 or 1, depth `z`, height `t` from roof (0) to ground (1). */
function face(side: number, z: number, t: number): Point {
  const atFront = -WING.roof + t * (DECK + WING.roof);
  return [VP.x + (side * WING.front) / z, VP.y + atFront / z];
}
const P = ([x, y]: Point) => `${n(x)} ${n(y)}`;
const quad = (a: Point, b: Point, c: Point, d: Point) =>
  `M${P(a)}L${P(b)}L${P(c)}L${P(d)}Z`;

/** A wing's windows, floors and balcony rails, as paths. */
function wing(side: number, seed: number, litShare: number) {
  const next = random(seed);
  let lit = '';
  let dim = '';
  let rails = '';
  const zStep = (WING.depth - 1) / WING.bays;
  for (let f = 0; f < WING.floors; f++) {
    const t0 = 0.08 + (f * 0.84) / WING.floors;
    const t1 = t0 + 0.84 / WING.floors - 0.05;
    for (let b = 0; b < WING.bays; b++) {
      const z0 = 1 + b * zStep + zStep * 0.18;
      const z1 = 1 + (b + 1) * zStep - zStep * 0.18;
      const q = quad(
        face(side, z0, t0),
        face(side, z1, t0),
        face(side, z1, t1),
        face(side, z0, t1)
      );
      if (next() < litShare) lit += q;
      else dim += q;
    }
    const rail = t1 + 0.012;
    rails += `M${P(face(side, 0.96, rail))}L${P(face(side, WING.depth, rail))}`;
  }
  return { lit, dim, rails };
}

/** A palm: its trunk curving up from `base`, and fronds round its crown. */
function Palm({
  base,
  height,
  lean,
  trunk,
  frond,
  edge,
  seed,
}: {
  base: Point;
  height: number;
  lean: number;
  trunk: string;
  frond: string;
  edge: string;
  seed: number;
}) {
  const next = random(seed);
  const top: Point = [base[0] + lean, base[1] - height];
  const mid = trunkMid({ base, height, lean });
  const spine = smooth([base, mid, top], { tension: 0.6 });
  // Rings up the trunk.
  const rings: string[] = [];
  for (let k = 1; k < 14; k++) {
    const t = k / 14;
    const x = base[0] + lean * t * t;
    const y = base[1] - height * t;
    rings.push(`M${n(x - 7)} ${n(y)}q7 4 14 0`);
  }
  // Fronds: each a leaf along a drooping midrib, from the crown out.
  const angles = [-172, -146, -120, -96, -70, -42, -14, 10];
  const midribs: string[] = [];
  const fronds = angles.map(deg => {
    const a = rad(deg + between(next, -6, 6));
    const len = between(next, 150, 185);
    const dir: Point = [cos(a), sin(a)];
    const ctrl: Point = [
      top[0] + dir[0] * len * 0.55,
      top[1] + dir[1] * len * 0.5 - 18,
    ];
    // The tip droops most on a frond reaching sideways, and an upright one
    // only bends over, so no frond folds back down onto itself.
    const sideways = dir[0] < 0 ? -dir[0] : dir[0];
    const tip: Point = [
      ctrl[0] + dir[0] * len * 0.45,
      ctrl[1] + dir[1] * len * 0.15 + len * (0.2 + 0.26 * sideways),
    ];
    midribs.push(`M${P(top)}Q${P(ctrl)} ${P(tip)}`);
    const steps = 8;
    const one: Point[] = [];
    const other: Point[] = [];
    for (let k = 0; k <= steps; k++) {
      const t = k / steps;
      const u = 1 - t;
      const x = u * u * top[0] + 2 * u * t * ctrl[0] + t * t * tip[0];
      const y = u * u * top[1] + 2 * u * t * ctrl[1] + t * t * tip[1];
      const tx = 2 * u * (ctrl[0] - top[0]) + 2 * t * (tip[0] - ctrl[0]);
      const ty = 2 * u * (ctrl[1] - top[1]) + 2 * t * (tip[1] - ctrl[1]);
      const length = Math.sqrt(tx * tx + ty * ty) || 1;
      const width = 20 * sin(t * 3.14159) + 2;
      one.push([x - (ty / length) * width, y + (tx / length) * width]);
      other.push([
        x + (ty / length) * width * 0.9,
        y - (tx / length) * width * 0.9,
      ]);
    }
    return smooth([...one, ...other.reverse()], { closed: true, tension: 0.5 });
  });
  return (
    <g>
      <path
        d={spine}
        stroke={trunk}
        strokeWidth={16}
        strokeLinecap="round"
        fill="none"
      />
      <path
        d={rings.join('')}
        stroke={edge}
        strokeOpacity={0.35}
        strokeWidth={1.5}
        fill="none"
      />
      <path d={fronds.join('')} fill={frond} />
      <path d={fronds.join('')} fill="none" {...rim(edge, 1, 0.3)} />
      <path
        d={midribs.join('')}
        fill="none"
        stroke={edge}
        strokeOpacity={0.35}
        strokeWidth={1.2}
      />
      <circle cx={n(top[0])} cy={n(top[1] + 4)} r={9} fill={trunk} />
    </g>
  );
}

export function SeasideResort(props: SceneProps) {
  const {
    seed = 1,
    label = "A resort hotel's two wings round a glowing pool, with palms, parasols and loungers on the deck, lanterns strung over the water, and the sea beyond.",
  } = props;
  const ids = useSceneIds('seaside-resort', props.idPrefix);
  const p: Palette = paletteFor(props, 'dusk');
  const dark = p.dark;

  const wall = dark
    ? mix(p.body[2], p.field[0], 0.35)
    : mix(p.pale, p.warm, 0.16);
  const wallFar = dark
    ? mix(p.body[2], p.field[1], 0.5)
    : mix(p.field[1], p.body[0], 0.2);
  const deck = dark
    ? mix(p.body[2], p.ink, 0.45)
    : mix(p.field[2], p.warm, 0.22);
  const deckFar = dark
    ? mix(p.body[1], p.field[2], 0.4)
    : mix(p.field[2], p.pale, 0.4);
  const glassDim = dark
    ? mix(p.ink, p.body[1], 0.35)
    : mix(p.body[0], p.pale, 0.55);
  const lit = mix(p.warm, p.pale, dark ? 0.15 : 0.55);
  const trunk = dark ? mix(p.body[2], p.ink, 0.25) : mix(p.warm, p.ink, 0.45);
  const leaf = mix('#2f8a63', p.glow, 0.15);
  const frond = dark ? mix(leaf, p.ink, 0.55) : mix(leaf, p.body[2], 0.15);
  const water = mix('#3fc9d6', p.glow, 0.22);
  const sea = dark
    ? mix(p.body[1], p.field[1], 0.5)
    : mix(mix(water, p.body[0], 0.3), p.pale, 0.3);

  const left = wing(-1, subSeed(seed, 1), dark ? 0.55 : 0.18);
  const right = wing(1, subSeed(seed, 2), dark ? 0.55 : 0.18);

  // The pool, on the ground plane, and its water's ripples.
  const pool = quad(
    ground(-POOL.half, POOL.far),
    ground(POOL.half, POOL.far),
    ground(POOL.half, POOL.near),
    ground(-POOL.half, POOL.near)
  );
  const ripples: string[] = [];
  for (let k = 1; k < 6; k++) {
    const z = POOL.near + ((POOL.far - POOL.near) * k) / 6;
    const [x0, y] = ground(-POOL.half * 0.85, z);
    const [x1] = ground(POOL.half * 0.85, z);
    const w = (x1 - x0) / 6;
    let d = `M${n(x0)} ${n(y)}`;
    for (let s = 0; s < 6; s++) d += `q${n(w / 2)} ${n(-4 / z)} ${n(w)} 0`;
    ripples.push(d);
  }

  // Tiles on the deck: lines toward the vanishing point, and across.
  let tiles = '';
  for (let k = -9; k <= 9; k++) {
    const a = ground(k * 110, 1);
    const b = ground(k * 110, WING.depth);
    tiles += `M${P(a)}L${P(b)}`;
  }
  for (const z of [1.08, 1.2, 1.36, 1.56, 1.84, 2.2]) {
    tiles += `M${P(ground(-WING.front, z))}L${P(ground(WING.front, z))}`;
  }

  // The lanterns' string, sagging over the pool, tied to the palms' trunks.
  // Its curve's control point sits `2 * sag` below the ends' midpoint, so the
  // string dips `sag` at its middle, and each lantern hangs on it.
  const from = trunkMid(PALMS[0]);
  const to = trunkMid(PALMS[1]);
  const sag = 60;
  const lanterns: Point[] = [];
  for (let k = 1; k <= LANTERNS; k++) {
    const t = k / (LANTERNS + 1);
    const x = from[0] + (to[0] - from[0]) * t;
    const y = from[1] + (to[1] - from[1]) * t + 4 * sag * t * (1 - t);
    lanterns.push([x, y]);
  }

  const sky = dark ? { x: 1270, y: 120, r: 34 } : { x: 1250, y: 140, r: 44 };
  const calm = (x: number, y: number) =>
    (x > 420 && x < 1020 && y > 300 && y < 600) ||
    (x - sky.x) * (x - sky.x) + (y - sky.y) * (y - sky.y) < 80 * 80;
  const cloudNext = random(subSeed(seed, 4));
  const bumps = () =>
    [0, 1, 2, 3, 4, 5, 6, 7].map(() => n(between(cloudNext, -0.12, 0.18)));

  return (
    <SceneFrame
      {...props}
      name="seaside-resort"
      width={W}
      height={H}
      label={label}
      motion={MOTION}
    >
      <Field ids={ids} palette={p} width={W} height={H} />
      <defs>
        <Radial
          id={ids.id('sky-glow')}
          stops={[
            [0, p.pale, dark ? 0.3 : 0.5],
            [0.4, p.warm, dark ? 0.1 : 0.2],
            [1, p.warm, 0],
          ]}
        />
        <Linear
          id={ids.id('orb')}
          from={[0.2, 0]}
          to={[0.8, 1]}
          stops={
            dark
              ? [
                  [0, p.pale],
                  [1, mix(p.pale, p.warm, 0.4)],
                ]
              : [
                  [0, mix(p.warm, p.pale, 0.75)],
                  [1, mix(p.warm, p.pale, 0.3)],
                ]
          }
        />
        <Linear
          id={ids.id('sea')}
          stops={[
            [0, mix(sea, p.glow, 0.12)],
            [1, mix(sea, p.ink, dark ? 0.35 : 0.1)],
          ]}
        />
        <Linear
          id={ids.id('horizon')}
          stops={[
            [0, p.glow, 0],
            [1, dark ? p.warm : p.glow, dark ? 0.22 : 0.18],
          ]}
        />
        <Linear
          id={ids.id('wall-left')}
          from={[0, 0]}
          to={[1, 0]}
          stops={[
            [0, mix(wall, p.pale, dark ? 0.04 : 0.15)],
            [1, wallFar],
          ]}
        />
        <Linear
          id={ids.id('wall-right')}
          from={[1, 0]}
          to={[0, 0]}
          stops={[
            [0, mix(wall, p.pale, dark ? 0.04 : 0.15)],
            [1, wallFar],
          ]}
        />
        <Linear
          id={ids.id('deck')}
          stops={[
            [0, deckFar],
            [1, deck],
          ]}
        />
        <Radial
          id={ids.id('pool')}
          cy={0.35}
          r={0.75}
          stops={[
            [0, mix(water, p.pale, 0.45)],
            [0.55, water],
            [1, mix(water, p.ink, dark ? 0.45 : 0.25)],
          ]}
        />
        <Radial
          id={ids.id('pool-light')}
          stops={[
            [0, water, dark ? 0.35 : 0.22],
            [1, water, 0],
          ]}
        />
        <Radial
          id={ids.id('lantern')}
          stops={[
            [0, p.warm, dark ? 0.7 : 0.45],
            [1, p.warm, 0],
          ]}
        />
        <Linear
          id={ids.id('glass')}
          stops={[
            [0, mix(glassDim, p.pale, 0.2)],
            [1, glassDim],
          ]}
        />
        <Linear
          id={ids.id('cloud')}
          stops={[
            [0, p.pale, 0.95],
            [1, mix(p.pale, p.body[0], 0.2), 0.85],
          ]}
        />
        <Glow id={ids.id('glow')} blur={4} />
        <Glow id={ids.id('soft')} blur={8} strength={1} />
      </defs>

      {dark ? (
        <Stars
          seed={subSeed(seed, 3)}
          count={120}
          box={{ x: 0, y: 0, width: W, height: VP.y - 20 }}
          palette={p}
          options={{ r: [0.5, 1.7], spacing: 16, avoid: calm }}
        />
      ) : (
        [
          [560, 150, 1.1],
          [880, 92, 0.8],
          [1080, 230, 0.7],
        ].map(([x, y, s], i) => (
          <g
            key={i}
            className="bxs-drift"
            style={{ animationDelay: `${i * -6}s` }}
          >
            <path
              d={blob(
                n(x + between(cloudNext, -30, 30)),
                y,
                n(96 * s),
                n(24 * s),
                bumps()
              )}
              fill={ids.url('cloud')}
              filter={ids.url('soft')}
            />
          </g>
        ))
      )}

      {/* The moon, or the sun on a light palette, high in the corner. */}
      <circle
        cx={sky.x}
        cy={sky.y}
        r={dark ? 150 : 200}
        fill={ids.url('sky-glow')}
      />
      <g filter={ids.url('glow')}>
        <circle
          cx={sky.x}
          cy={sky.y}
          r={sky.r}
          fill={ids.url('orb')}
          {...rim(dark ? p.pale : p.warm, 2, 0.45)}
        />
      </g>

      {/* The sea, a glow along the horizon, a far headland and glints. */}
      <rect y={VP.y} width={W} height={160} fill={ids.url('sea')} />
      <rect y={VP.y - 70} width={W} height={70} fill={ids.url('horizon')} />
      <path
        d={`M820 ${VP.y}Q880 ${VP.y - 22} 940 ${VP.y - 16}Q990 ${VP.y - 24} 1040 ${VP.y}Z`}
        fill={mix(sea, p.ink, dark ? 0.35 : 0.15)}
        opacity={0.8}
      />
      <path
        d={`M0 ${VP.y}H${W}`}
        stroke={p.glow}
        strokeOpacity={0.45}
        strokeWidth={1.5}
      />
      <g
        className="seaside-resort-shimmer"
        stroke={mix(p.pale, p.warm, 0.3)}
        strokeLinecap="round"
        strokeWidth={2}
      >
        {[0, 1, 2, 3, 4, 5].map(k => (
          <path
            key={k}
            d={`M${n(560 + k * 52 - (k % 2) * 20)} ${VP.y + 14 + k * 13}h${n(30 - k * 2)}`}
            opacity={n(0.6 - k * 0.06)}
          />
        ))}
      </g>

      {/* The deck and its tiles. */}
      <path d={`M0 ${VP.y + 115}H${W}V${H}H0Z`} fill={ids.url('deck')} />
      <path
        d={tiles}
        stroke={dark ? p.pale : p.ink}
        strokeOpacity={dark ? 0.06 : 0.07}
        strokeWidth={1.2}
      />
      {/* A balustrade along the sea, between the wings. */}
      <g
        stroke={dark ? p.pale : mix(p.ink, p.body[1], 0.4)}
        strokeOpacity={dark ? 0.35 : 0.4}
      >
        <path
          d={`M410 ${VP.y + 104}H1030M410 ${VP.y + 116}H1030`}
          strokeWidth={2}
        />
        <path
          d={Array.from(
            { length: 32 },
            (_, k) => `M${n(416 + k * 19)} ${VP.y + 104}v12`
          ).join('')}
          strokeWidth={1.4}
        />
      </g>

      {/* The wings: their faces, windows lit or glazed, and the balcony rails. */}
      {[
        { side: -1, data: left, fill: ids.url('wall-left') },
        { side: 1, data: right, fill: ids.url('wall-right') },
      ].map(({ side, data, fill }) => (
        <g key={side}>
          <path
            d={quad(
              face(side, 0.9, 0),
              face(side, WING.depth, 0),
              face(side, WING.depth, 1),
              face(side, 0.9, 1)
            )}
            fill={fill}
          />
          <path
            d={data.dim}
            fill={ids.url('glass')}
            opacity={dark ? 0.85 : 0.9}
          />
          <path d={data.lit} fill={lit} opacity={0.92} />
          <path
            d={data.rails}
            stroke={dark ? p.pale : p.ink}
            strokeOpacity={dark ? 0.3 : 0.22}
            strokeWidth={2}
          />
          {/* The roof's edge, catching the glow. */}
          <path
            d={`M${P(face(side, 0.9, 0))}L${P(face(side, WING.depth, 0))}V${n(face(side, WING.depth, 1)[1])}`}
            fill="none"
            {...rim(p.glow, 2, 0.55)}
          />
          <path
            d={quad(
              face(side, 0.9, -0.03),
              face(side, WING.depth, -0.03),
              face(side, WING.depth, 0),
              face(side, 0.9, 0)
            )}
            fill={mix(wall, p.ink, dark ? 0.2 : 0.12)}
          />
        </g>
      ))}

      {/* The pool's light on the deck, the pool, its coping and ripples. */}
      <ellipse
        cx={VP.x}
        cy={n(ground(0, 1.55)[1])}
        rx={520}
        ry={150}
        fill={ids.url('pool-light')}
      />
      <path d={pool} fill={ids.url('pool')} />
      <path
        d={pool}
        fill="none"
        stroke={mix(p.pale, deck, 0.25)}
        strokeWidth={6}
        strokeLinejoin="round"
      />
      <path d={pool} fill="none" {...rim(water, 1.5, 0.6)} />
      <path
        className="seaside-resort-shimmer"
        d={ripples.join('')}
        stroke={p.pale}
        strokeOpacity={0.55}
        strokeWidth={1.6}
        fill="none"
      />

      {/* Loungers and parasols on each side of the pool. */}
      {[-1, 1].map(side =>
        [1.3, 1.62, 1.98].map((z, i) => {
          const [x, y] = ground(side * 500, z);
          const s = 1 / z;
          const w = 96 * s;
          // Pale cushions on a dark deck; on a light one, pool-blue ones, so they read.
          const cushion = dark
            ? mix(p.pale, p.warm, 0.35)
            : mix(water, p.body[1], 0.35);
          const back = side < 0 ? x - w / 2 + 6 * s : x + w / 2 - 6 * s;
          return (
            <g key={`${side}-${z}`} opacity={dark ? 0.85 : 1}>
              <ellipse
                cx={n(x)}
                cy={n(y + 3 * s)}
                rx={n(w * 0.6)}
                ry={n(6 * s)}
                fill={p.ink}
                opacity={0.18}
              />
              <path
                d={`M${n(x - w / 2 + 8 * s)} ${n(y - 4 * s)}v${n(9 * s)}M${n(x + w / 2 - 8 * s)} ${n(y - 4 * s)}v${n(9 * s)}`}
                stroke={trunk}
                strokeWidth={n(3.5 * s)}
                strokeLinecap="round"
              />
              <path
                d={roundRect(x - w / 2, y - 16 * s, w, 13 * s, 5 * s)}
                fill={cushion}
                {...rim(p.glow, 1, 0.35)}
              />
              <path
                d={`M${n(back)} ${n(y - 12 * s)}L${n(back + side * 26 * s)} ${n(y - 44 * s)}`}
                stroke={cushion}
                strokeWidth={n(12 * s)}
                strokeLinecap="round"
              />
              {i !== 1 ? (
                <g>
                  <path
                    d={`M${n(x + side * 62 * s)} ${n(y + 2 * s)}V${n(y - 150 * s)}`}
                    stroke={trunk}
                    strokeWidth={n(4 * s)}
                  />
                  <path
                    d={`M${n(x + side * 62 * s - 74 * s)} ${n(y - 132 * s)}Q${n(x + side * 62 * s)} ${n(y - 196 * s)} ${n(x + side * 62 * s + 74 * s)} ${n(y - 132 * s)}q${n(-12 * s)} ${n(8 * s)} ${n(-24.6 * s)} 0q${n(-12 * s)} ${n(8 * s)} ${n(-24.6 * s)} 0q${n(-12 * s)} ${n(8 * s)} ${n(-24.6 * s)} 0q${n(-12 * s)} ${n(8 * s)} ${n(-24.6 * s)} 0q${n(-12 * s)} ${n(8 * s)} ${n(-24.6 * s)} 0q${n(-12 * s)} ${n(8 * s)} ${n(-24.6 * s)} 0Z`}
                    fill={
                      i === 0
                        ? mix(p.warm, p.pale, 0.25)
                        : mix(water, p.pale, 0.3)
                    }
                    {...rim(p.glow, 1, 0.45)}
                  />
                  <path
                    d={`M${n(x + side * 62 * s)} ${n(y - 164 * s)}L${n(x + side * 62 * s - 40 * s)} ${n(y - 134 * s)}M${n(x + side * 62 * s)} ${n(y - 164 * s)}L${n(x + side * 62 * s + 40 * s)} ${n(y - 134 * s)}`}
                    stroke={p.ink}
                    strokeOpacity={0.15}
                    strokeWidth={n(2 * s)}
                  />
                </g>
              ) : null}
            </g>
          );
        })
      )}

      {/* Palms at the front corners. */}
      {PALMS.map((palm, i) => (
        <Palm
          key={i}
          {...palm}
          trunk={trunk}
          frond={frond}
          edge={p.glow}
          seed={subSeed(seed, 5 + i)}
        />
      ))}

      {/* The string of lanterns over the pool. */}
      <path
        d={`M${P(from)}Q${n((from[0] + to[0]) / 2)} ${n((from[1] + to[1]) / 2 + sag * 2)} ${P(to)}`}
        stroke={dark ? p.pale : p.ink}
        strokeOpacity={0.4}
        strokeWidth={1.4}
        fill="none"
      />
      {lanterns.map(([x, y], i) => (
        <g key={i}>
          <path
            d={`M${n(x)} ${n(y - 2)}v4`}
            stroke={dark ? p.pale : p.ink}
            strokeOpacity={0.5}
            strokeWidth={1}
          />
          {/* The paper shade unlit, which the trick shows while its light is dim. */}
          <path
            d={roundRect(x - 7, y + 2, 14, 18, 6)}
            fill={mix(p.warm, p.ink, 0.5)}
            {...rim(p.warm, 1, 0.4)}
          />
          <g
            className="seaside-resort-lamp"
            style={{ animationDelay: `${n(i * STAGGER)}s` }}
          >
            <circle cx={n(x)} cy={n(y + 10)} r={26} fill={ids.url('lantern')} />
            <path
              d={roundRect(x - 7, y + 2, 14, 18, 6)}
              fill={mix(p.warm, p.pale, 0.35)}
              {...rim(p.warm, 1, 0.7)}
            />
          </g>
          <circle
            className="seaside-resort-flare"
            style={{ animationDelay: `${n(i * STAGGER)}s` }}
            cx={n(x)}
            cy={n(y + 11)}
            r={16}
            fill={p.pale}
            opacity={0}
            filter={ids.url('soft')}
          />
        </g>
      ))}
    </SceneFrame>
  );
}
