/**
 * Garden party: a long table laid for a dinner on a terrace by the water.
 * The table runs across the middle under a long cloth hung with swags of
 * leaves, with candles, glasses and low bowls of flowers along a runner of
 * leaves, and chairs drawn up along its far side. Behind them a low wall,
 * the water and a far shore under a soft glow at the horizon, and over it
 * all two strings of lights, one hung between posts at the wall and one
 * swooping in from the frame's edges. It suits a wedding's reception as well
 * as a hotel's terrace or a restaurant's garden, and it draws no people. The
 * bulbs glow, the flames flicker and the water shimmers; it has no hero
 * object or trick. The seed picks the flowers and the glasses, sets the
 * bulbs' timing and scatters the stars and the glitter. It is drawn for a
 * box near its own shape: a much wider one crops the strings of lights and
 * the front of the table.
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
  mix,
  n,
  paletteFor,
  pick,
  random,
  rim,
  roundRect,
  shade,
  subSeed,
  useSceneIds,
  type Palette,
  type SceneProps,
} from '../scene-kit';

const W = 1200;
const H = 675;
/** Where the water meets the far shore. */
const HORIZON = 318;
/** The terrace wall's coping, and the foot of its face. */
const WALL = 392;
const WALL_FOOT = 420;
/** The table's top, its back and front edges, and the hem of its cloth. */
const TABLE = {
  back: 452,
  front: 536,
  backL: 176,
  backR: 1024,
  frontL: 112,
  frontR: 1088,
};
const HEM = 648;
/** The posts the far string hangs between. */
const POSTS = [96, 1104];
/** The chairs along the table's far side. */
const CHAIRS = [236, 340, 444, 548, 652, 756, 860, 964];
/** The candles along the table, and the bowls of flowers between them. */
const CANDLES = [214, 418, 522, 678, 782, 986];
const BOWLS = [
  { x: 322, size: 1.35 },
  { x: 600, size: 1.75 },
  { x: 878, size: 1.35 },
];
/** Glasses in pairs near the front edge. */
const FRONT_GLASSES = [457, 483, 538, 564, 636, 662, 717, 743];
/** A dark wine, whatever the palette. */
const WINE = '#8a1c2b';

/**
 * The bulbs' halos breathe and the candle flames flicker, each on its own
 * beat; the glitter on the water shimmers. Every halo's and the glitter's
 * strength sits on a group round it, so the animation, which sets the
 * element's own opacity, leaves that strength alone.
 */
const MOTION = [
  '.bxs-garden-party .garden-party-halo{animation:garden-party-halo 4.2s ease-in-out infinite}',
  '.bxs-garden-party .garden-party-flame{animation:garden-party-flicker 1.5s ease-in-out infinite alternate;',
  'transform-box:fill-box;transform-origin:50% 100%}',
  '.bxs-garden-party .garden-party-shimmer{animation:garden-party-shimmer 5s ease-in-out infinite}',
  '@keyframes garden-party-halo{0%,100%{opacity:1}50%{opacity:.55}}',
  '@keyframes garden-party-flicker{0%{transform:scale(1,1)}40%{transform:scale(.92,1.1)}100%{transform:scale(1.05,.94)}}',
  '@keyframes garden-party-shimmer{0%,100%{opacity:1}50%{opacity:.4}}',
].join('');

type Pt = readonly [number, number];

/** A point on the quadratic curve from `a` to `b` that sags `sag` at its middle. */
function hang(a: Pt, b: Pt, sag: number, t: number): [number, number] {
  const cy = (a[1] + b[1]) / 2 + sag * 2;
  const u = 1 - t;
  return [
    n(a[0] + (b[0] - a[0]) * t),
    n(u * u * a[1] + 2 * u * t * cy + t * t * b[1]),
  ];
}

/** The wire of that curve, as a path. */
const wire = (a: Pt, b: Pt, sag: number): string =>
  `M${a[0]} ${a[1]}Q${n((a[0] + b[0]) / 2)} ${n((a[1] + b[1]) / 2 + sag * 2)} ${b[0]} ${b[1]}`;

/**
 * What glass and wax are edged in: the palette's pale light on a dark field,
 * and its ink on a light one, where pale would vanish.
 */
const edge = (p: Palette) =>
  p.dark
    ? { stroke: p.pale, strokeOpacity: 0.7 }
    : { stroke: p.ink, strokeOpacity: 0.4 };

/** A wine glass standing at (x, y), `s` times its own size, with wine in it. */
function WineGlass({
  x,
  y,
  s,
  p,
}: {
  x: number;
  y: number;
  s: number;
  p: Palette;
}) {
  const at = (dx: number, dy: number) => `${n(x + dx * s)} ${n(y + dy * s)}`;
  const bowl = `M${at(-7, -26)}Q${at(-8, -13)} ${at(0, -11)}Q${at(8, -13)} ${at(7, -26)}Z`;
  const wine = `M${at(-6.5, -19)}Q${at(-6.5, -12.5)} ${at(0, -11.5)}Q${at(6.5, -12.5)} ${at(6.5, -19)}Z`;
  return (
    <g>
      <path d={wine} fill={WINE} opacity={0.9} />
      <path
        d={bowl}
        fill={p.pale}
        fillOpacity={0.14}
        {...edge(p)}
        strokeWidth={n(1.2 * s)}
      />
      <path
        d={`M${at(0, -11)}L${at(0, -1)}M${at(-5, 0)}L${at(5, 0)}`}
        {...edge(p)}
        strokeWidth={n(1.4 * s)}
        strokeLinecap="round"
      />
    </g>
  );
}

/** A tall flute standing at (x, y), `s` times its own size, with sparkling wine. */
function Flute({
  x,
  y,
  s,
  p,
}: {
  x: number;
  y: number;
  s: number;
  p: Palette;
}) {
  const at = (dx: number, dy: number) => `${n(x + dx * s)} ${n(y + dy * s)}`;
  const bowl = `M${at(-4, -32)}L${at(-3.5, -14)}Q${at(0, -11)} ${at(3.5, -14)}L${at(4, -32)}Z`;
  const fizz = `M${at(-3.7, -25)}L${at(-3.4, -14.5)}Q${at(0, -12)} ${at(3.4, -14.5)}L${at(3.7, -25)}Z`;
  return (
    <g>
      <path d={fizz} fill={mix(p.warm, '#f6e7a8', 0.4)} opacity={0.9} />
      <path
        d={bowl}
        fill={p.pale}
        fillOpacity={0.14}
        {...edge(p)}
        strokeWidth={n(1.2 * s)}
      />
      <path
        d={`M${at(0, -11)}L${at(0, -1)}M${at(-4.5, 0)}L${at(4.5, 0)}`}
        {...edge(p)}
        strokeWidth={n(1.4 * s)}
        strokeLinecap="round"
      />
    </g>
  );
}

/** A blossom of five round petals round a centre, `r` its petal size. */
function Blossom({
  x,
  y,
  r,
  petal,
  middle,
  turn,
}: {
  x: number;
  y: number;
  r: number;
  petal: string;
  middle: string;
  turn: number;
}) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn})`}>
      {[0, 72, 144, 216, 288].map(a => (
        <ellipse
          key={a}
          cx={0}
          cy={n(-r * 0.85)}
          rx={n(r * 0.68)}
          ry={n(r * 0.95)}
          transform={`rotate(${a})`}
          fill={petal}
          stroke={shade(petal, -0.2)}
          strokeOpacity={0.5}
          strokeWidth={0.8}
        />
      ))}
      <circle r={n(r * 0.5)} fill={middle} />
    </g>
  );
}

/** A slim leaf from (0, 0) out to (0, -length). */
const leaf = (length: number, width: number): string =>
  `M0 0C${n(width * 0.6)} ${n(-length * 0.25)} ${n(width * 0.5)} ${n(-length * 0.75)} 0 ${n(-length)}` +
  `C${n(-width * 0.5)} ${n(-length * 0.75)} ${n(-width * 0.6)} ${n(-length * 0.25)} 0 0Z`;

/** A candle's flame, a teardrop rising from (x, base). */
const flame = (x: number, base: number, w: number, h: number): string =>
  `M${n(x - w / 2)} ${base}C${n(x - w / 2)} ${n(base - h * 0.45)} ${n(x - w * 0.1)} ${n(base - h * 0.65)} ${x} ${n(base - h)}` +
  `C${n(x + w * 0.1)} ${n(base - h * 0.65)} ${n(x + w / 2)} ${n(base - h * 0.45)} ${n(x + w / 2)} ${base}Z`;

export function GardenParty(props: SceneProps) {
  const {
    seed = 1,
    label = 'A long table laid with candles, glasses and flowers under strings of lights on a terrace by the water, with chairs drawn up along its far side.',
  } = props;
  const ids = useSceneIds('garden-party', props.idPrefix);
  const p = paletteFor(props, 'dusk');

  const shore = p.dark
    ? mix(p.field[2], p.ink, 0.45)
    : mix(p.body[0], p.field[2], 0.55);
  const stone = p.dark
    ? mix(p.body[2], p.pale, 0.18)
    : mix(p.field[2], p.body[0], 0.3);
  const cloth = p.dark
    ? mix(p.pale, p.body[0], 0.08)
    : mix(p.pale, p.field[1], 0.3);
  const chair = p.dark ? mix(p.warm, p.body[2], 0.3) : mix(p.warm, p.ink, 0.3);
  const post = mix(p.ink, p.body[2], 0.35);
  const leafGreen = mix('#6fae7d', p.glow, 0.15);
  const bulb = p.dark ? mix(p.warm, p.pale, 0.35) : p.warm;
  const wax = mix(p.pale, p.warm, 0.12);
  const flameColor = mix('#ffb347', p.warm, 0.4);
  const line = p.dark ? p.glow : p.ink;
  const petals = [
    mix(p.glow, p.pale, 0.4),
    p.pale,
    mix(p.body[0], p.pale, 0.35),
    mix(p.warm, p.pale, 0.45),
  ];

  // The two strings of lights: the far one between the posts, the near one
  // swooping in from beyond the frame, higher and with bigger bulbs.
  const far = {
    a: [POSTS[0], 100] as const,
    b: [POSTS[1], 100] as const,
    sag: 60,
    count: 17,
    r: 4,
  };
  const near = {
    a: [-40, 24] as const,
    b: [W + 40, 24] as const,
    sag: 100,
    count: 13,
    r: 7,
  };
  const timing = random(subSeed(seed, 2));
  const bulbs = [far, near].flatMap((s, layer) =>
    Array.from({ length: s.count }, (_, k) => {
      const [x, y] = hang(s.a, s.b, s.sag, (k + 0.5) / s.count);
      return { x, y, r: s.r, layer, delay: n(between(timing, 0, 4.2)) };
    })
  );

  // The runner of leaves down the middle of the table.
  const sway = random(subSeed(seed, 3));
  const runner = Array.from({ length: 40 }, (_, k) => ({
    x: n(TABLE.backL + 6 + k * 21.6 + between(sway, -4, 4)),
    y: n(498 + between(sway, -3, 3)),
    a: n(k % 2 === 0 ? between(sway, -80, -40) : between(sway, 40, 80)),
    l: n(between(sway, 18, 26)),
  }));

  // Each bowl's blossoms, their colors and turns from the seed.
  const bloom = random(subSeed(seed, 4));
  const bowls = BOWLS.map(({ x, size }) => ({
    x,
    size,
    blossoms: [
      [-28, -6, 7],
      [28, -6, 7],
      [-20, -12, 8],
      [20, -12, 8],
      [0, -20, 9],
      [-10, -5, 7.5],
      [11, -4, 7.5],
    ].map(([dx, dy, r]) => ({
      x: n(x + dx * size),
      y: n(494 + dy * size),
      r: n(r * size),
      petal: pick(bloom, petals),
      turn: n(between(bloom, 0, 72)),
    })),
  }));

  // The glasses: one at each place on the far side, and pairs near the front.
  const pour = random(subSeed(seed, 5));
  // Each glass stands on the side of its plate that faces the table's middle,
  // so the glasses mirror each other, as the candles between them do.
  const backGlasses = CHAIRS.map(x => ({
    x: x < 600 ? x + 26 : x - 26,
    flute: pour() < 0.5,
  }));
  const frontGlasses = FRONT_GLASSES.map(x => ({ x, flute: pour() < 0.5 }));

  // The swags of leaves along the cloth's front edge, and a blossom where
  // each pair meets.
  const SWAGS = 6;
  const swagWidth = (TABLE.frontR - TABLE.frontL) / SWAGS;
  const swagEnds = Array.from({ length: SWAGS }, (_, i): [Pt, Pt] => [
    [n(TABLE.frontL + i * swagWidth), TABLE.front + 6],
    [n(TABLE.frontL + (i + 1) * swagWidth), TABLE.front + 6],
  ]);
  const swagLeaves = swagEnds.flatMap(([a, b]) =>
    Array.from({ length: 13 }, (_, k) => {
      const [x, y] = hang(a, b, 22, (k + 0.5) / 13);
      return {
        x,
        y,
        a: n((k % 2 === 0 ? -60 : 60) + between(sway, -15, 15)),
      };
    })
  );
  const swagKnots = Array.from({ length: SWAGS + 1 }, (_, i) => ({
    x: n(TABLE.frontL + i * swagWidth),
    petal: pick(bloom, petals),
    turn: n(between(bloom, 0, 72)),
  }));

  // Glitter on the water under the glow at the horizon, widening toward the
  // wall.
  const glint = random(subSeed(seed, 6));
  const glitter: string[] = [];
  for (let k = 0; k < 8; k++) {
    const y = HORIZON + 8 + k * 8;
    const spread = 30 + k * 22;
    for (let j = 0; j < 3; j++) {
      const x = 600 + between(glint, -spread, spread);
      const half = between(glint, 6, 12 + k * 3);
      glitter.push(`M${n(x - half)} ${y}H${n(x + half)}`);
    }
  }

  // Stars keep clear of the far shore and of both strings of lights.
  const keepClear = (x: number, y: number) => {
    const nearY = hang(
      near.a,
      near.b,
      near.sag,
      (x - near.a[0]) / (near.b[0] - near.a[0])
    )[1];
    const farY = hang(
      far.a,
      far.b,
      far.sag,
      (x - far.a[0]) / (far.b[0] - far.a[0])
    )[1];
    const onFar = x > POSTS[0] - 30 && x < POSTS[1] + 30;
    return (
      y > HORIZON - 60 ||
      (y > nearY - 30 && y < nearY + 50) ||
      (onFar && y > farY - 24 && y < farY + 40)
    );
  };

  return (
    <SceneFrame
      {...props}
      name="garden-party"
      width={W}
      height={H}
      label={label}
      motion={MOTION}
    >
      <Field ids={ids} palette={p} width={W} height={H} />
      <defs>
        <Radial
          id={ids.id('horizon')}
          stops={[
            [0, p.glow, p.dark ? 0.45 : 0.3],
            [0.5, p.glow, p.dark ? 0.14 : 0.08],
            [1, p.glow, 0],
          ]}
        />
        <Linear
          id={ids.id('water')}
          stops={[
            [0, mix(p.field[2], p.glow, p.dark ? 0.18 : 0.12)],
            [
              1,
              p.dark
                ? mix(p.field[1], p.ink, 0.45)
                : mix(p.body[0], p.field[1], 0.5),
            ],
          ]}
        />
        <Linear
          id={ids.id('wall')}
          stops={[
            [0, stone],
            [1, shade(stone, -0.3)],
          ]}
        />
        <Linear
          id={ids.id('floor')}
          stops={[
            [
              0,
              p.dark
                ? mix(p.body[2], p.ink, 0.25)
                : mix(p.field[2], p.body[1], 0.25),
            ],
            [
              1,
              p.dark
                ? mix(p.body[2], p.ink, 0.65)
                : mix(p.field[2], p.body[1], 0.45),
            ],
          ]}
        />
        <Linear
          id={ids.id('top')}
          stops={[
            [0, shade(cloth, -0.06)],
            [1, cloth],
          ]}
        />
        <Linear
          id={ids.id('drape')}
          stops={[
            [0, cloth],
            [1, shade(cloth, p.dark ? -0.3 : -0.14)],
          ]}
        />
        <Radial
          id={ids.id('halo')}
          stops={[
            [0, p.warm, p.dark ? 0.75 : 0.5],
            [0.35, p.warm, p.dark ? 0.22 : 0.12],
            [1, p.warm, 0],
          ]}
        />
        <Radial
          id={ids.id('candlelight')}
          stops={[
            [0, p.warm, p.dark ? 0.4 : 0.18],
            [1, p.warm, 0],
          ]}
        />
        <Glow id={ids.id('glow')} blur={2.4} />
      </defs>

      {p.dark ? (
        <Stars
          seed={subSeed(seed, 7)}
          count={60}
          box={{ x: 0, y: 0, width: W, height: HORIZON }}
          palette={p}
          options={{ r: [0.5, 1.6], avoid: keepClear, spacing: 22 }}
        />
      ) : null}

      {/* The glow at the horizon, the far shore and the water. */}
      <ellipse
        cx={600}
        cy={HORIZON}
        rx={600}
        ry={200}
        fill={ids.url('horizon')}
      />
      <path
        d={`M0 ${HORIZON}V${HORIZON - 22}Q90 ${HORIZON - 44} 190 ${HORIZON - 30}T380 ${HORIZON - 20}Q470 ${HORIZON - 12} 520 ${HORIZON - 8}H690Q770 ${HORIZON - 14} 850 ${HORIZON - 34}T1040 ${HORIZON - 28}Q1130 ${HORIZON - 46} ${W} ${HORIZON - 30}V${HORIZON}Z`}
        fill={shore}
      />
      {[
        [214, -26],
        [262, -22],
        [884, -30],
        [930, -27],
        [1002, -24],
      ].map(([x, dy]) => (
        <circle
          key={x}
          cx={x}
          cy={HORIZON + dy}
          r={1.6}
          fill={p.warm}
          opacity={p.dark ? 0.85 : 0.6}
        />
      ))}
      <rect
        y={HORIZON}
        width={W}
        height={WALL - HORIZON + 4}
        fill={ids.url('water')}
      />
      <line
        x1={0}
        y1={HORIZON}
        x2={W}
        y2={HORIZON}
        stroke={p.glow}
        strokeOpacity={0.35}
        strokeWidth={1.5}
      />
      <g opacity={p.dark ? 0.55 : 0.75}>
        <path
          className="garden-party-shimmer"
          d={glitter.join('')}
          stroke={p.dark ? mix(p.pale, p.glow, 0.4) : mix(p.glow, p.pale, 0.3)}
          strokeWidth={2.5}
          strokeLinecap="round"
        />
      </g>

      {/* The terrace: its floor, its low wall, and the posts for the lights. */}
      <rect
        y={WALL_FOOT}
        width={W}
        height={H - WALL_FOOT}
        fill={ids.url('floor')}
      />
      <g
        stroke={p.dark ? p.pale : p.ink}
        strokeOpacity={0.07}
        strokeWidth={1.5}
      >
        {[442, 470, 506, 552, 610].map(y => (
          <line key={y} x1={0} y1={y} x2={W} y2={y} />
        ))}
        {[-900, -600, -300, 0, 300, 600, 900, 1200, 1500, 1800, 2100].map(x => (
          <line key={x} x1={600} y1={WALL_FOOT} x2={x} y2={H} />
        ))}
      </g>
      <rect
        y={WALL}
        width={W}
        height={WALL_FOOT - WALL}
        fill={ids.url('wall')}
      />
      <rect
        y={WALL - 4}
        width={W}
        height={8}
        rx={2}
        fill={shade(stone, 0.18)}
      />
      {POSTS.map(x => (
        <g key={x}>
          <rect
            x={x - 5}
            y={96}
            width={10}
            height={WALL_FOOT - 96}
            rx={2}
            fill={post}
            {...rim(p.glow, 1, 0.3)}
          />
          <circle cx={x} cy={94} r={7} fill={post} />
        </g>
      ))}
      <path
        d={wire(far.a, far.b, far.sag)}
        fill="none"
        stroke={post}
        strokeWidth={1.6}
      />

      {/* The chairs drawn up along the far side. */}
      {CHAIRS.map(x => (
        <g key={x}>
          <path
            d={roundRect(x - 27, 366, 54, 104, 12)}
            fill="none"
            stroke={chair}
            strokeWidth={6}
          />
          <path
            d={`M${x - 10} 372V456M${x + 10} 372V456M${x - 24} 396H${x + 24}`}
            stroke={chair}
            strokeWidth={3.2}
          />
          <path
            d={`M${x - 23} 373Q${x} 361 ${x + 23} 373`}
            fill="none"
            stroke={shade(chair, 0.35)}
            strokeOpacity={0.7}
            strokeWidth={2}
            strokeLinecap="round"
          />
        </g>
      ))}

      {/* The table's warm light, and its shadow on the floor. */}
      <ellipse
        cx={600}
        cy={HEM + 8}
        rx={520}
        ry={18}
        fill={p.ink}
        opacity={0.35}
      />
      <ellipse
        cx={600}
        cy={480}
        rx={600}
        ry={150}
        fill={ids.url('candlelight')}
      />

      {/* The table under its cloth: its top and the drape at the front. */}
      <path
        d={`M${TABLE.backL} ${TABLE.back}H${TABLE.backR}L${TABLE.frontR} ${TABLE.front}H${TABLE.frontL}Z`}
        fill={ids.url('top')}
        {...rim(line, 1.2, p.dark ? 0.35 : 0.2)}
      />
      <path
        d={`M${TABLE.frontL} ${TABLE.front}H${TABLE.frontR}V${HEM}Q${n(TABLE.frontR - 122)} ${HEM + 7} ${n(TABLE.frontR - 244)} ${HEM}T600 ${HEM}T${n(TABLE.frontL + 244)} ${HEM}T${TABLE.frontL} ${HEM}Z`}
        fill={ids.url('drape')}
        {...rim(line, 1.2, p.dark ? 0.35 : 0.2)}
      />
      <g stroke={p.ink} strokeOpacity={p.dark ? 0.16 : 0.06} strokeWidth={2}>
        {[194, 356, 518, 682, 844, 1006].map(x => (
          <line key={x} x1={x} y1={TABLE.front + 40} x2={x} y2={HEM - 4} />
        ))}
      </g>

      {/* Along the far side: a plate and a glass at each place. */}
      {CHAIRS.map(x => (
        <ellipse
          key={x}
          cx={x}
          cy={462}
          rx={22}
          ry={6}
          fill={shade(cloth, 0.3)}
          {...edge(p)}
          strokeWidth={0.8}
        />
      ))}
      {backGlasses.map(g =>
        g.flute ? (
          <Flute key={g.x} x={g.x} y={468} s={1.25} p={p} />
        ) : (
          <WineGlass key={g.x} x={g.x} y={468} s={1.25} p={p} />
        )
      )}

      {/* The runner of leaves, the bowls of flowers and the candles. */}
      {runner.map((l, i) => (
        <path
          key={i}
          d={leaf(l.l, 11)}
          transform={`translate(${l.x} ${l.y}) rotate(${l.a})`}
          fill={leafGreen}
          stroke={shade(leafGreen, -0.3)}
          strokeOpacity={0.5}
          strokeWidth={0.8}
        />
      ))}
      {bowls.map(b => (
        <g key={b.x}>
          <path
            d={`M${n(b.x - 26 * b.size)} 496Q${b.x} ${n(496 + 22 * b.size)} ${n(b.x + 26 * b.size)} 496Z`}
            fill={mix(p.pale, p.body[0], 0.25)}
            {...edge(p)}
            strokeWidth={1.2}
          />
          {b.blossoms.map((f, i) => (
            <Blossom
              key={i}
              x={f.x}
              y={f.y}
              r={f.r}
              petal={f.petal}
              middle={p.warm}
              turn={f.turn}
            />
          ))}
        </g>
      ))}
      {CANDLES.map(x => (
        <g key={x}>
          <ellipse
            cx={x}
            cy={506}
            rx={12}
            ry={4}
            fill={p.warm}
            opacity={0.85}
          />
          <rect
            x={x - 4.5}
            y={448}
            width={9}
            height={58}
            rx={2.5}
            fill={wax}
            {...(p.dark ? {} : { ...edge(p), strokeWidth: 1 })}
          />
          <g opacity={p.dark ? 1 : 0.8}>
            <circle cx={x} cy={434} r={28} fill={ids.url('halo')} />
          </g>
          <g filter={ids.url('glow')}>
            <path
              className="garden-party-flame"
              d={flame(x, 447, 9, 20)}
              fill={flameColor}
            />
          </g>
        </g>
      ))}

      {/* Near the front: pairs of glasses. */}
      {frontGlasses.map(g =>
        g.flute ? (
          <Flute key={g.x} x={g.x} y={532} s={1.4} p={p} />
        ) : (
          <WineGlass key={g.x} x={g.x} y={532} s={1.4} p={p} />
        )
      )}

      {/* The swags of leaves along the cloth's front edge. */}
      <path
        d={swagEnds.map(([a, b]) => wire(a, b, 22)).join('')}
        fill="none"
        stroke={shade(leafGreen, -0.3)}
        strokeWidth={2}
      />
      {swagLeaves.map((l, i) => (
        <path
          key={i}
          d={leaf(14, 8)}
          transform={`translate(${l.x} ${l.y}) rotate(${l.a})`}
          fill={leafGreen}
          stroke={shade(leafGreen, -0.3)}
          strokeOpacity={0.5}
          strokeWidth={0.8}
        />
      ))}
      {swagKnots.map(k => (
        <Blossom
          key={k.x}
          x={k.x}
          y={TABLE.front + 6}
          r={8}
          petal={k.petal}
          middle={p.warm}
          turn={k.turn}
        />
      ))}

      {/* Planters at the corners of the terrace. */}
      {[60, W - 60].map(x => (
        <g key={x}>
          <path
            d={blob(
              x,
              586,
              70,
              58,
              [0.08, -0.05, 0.1, 0, 0.12, -0.04, 0.06, 0]
            )}
            fill={leafGreen}
            {...rim(shade(leafGreen, 0.3), 1.5, 0.4)}
          />
          <path
            d={blob(x - 16, 572, 34, 28, [0.05, 0, 0.08, -0.04, 0.06, 0])}
            fill={shade(leafGreen, 0.15)}
            opacity={0.8}
          />
          <path
            d={`M${x - 52} 622H${x + 52}L${x + 44} ${H}H${x - 44}Z`}
            fill={stone}
            {...rim(line, 1.2, 0.3)}
          />
          <rect
            x={x - 56}
            y={616}
            width={112}
            height={12}
            rx={3}
            fill={shade(stone, 0.15)}
          />
        </g>
      ))}

      {/* The near string of lights, over everything, and every bulb. */}
      <path
        d={wire(near.a, near.b, near.sag)}
        fill="none"
        stroke={post}
        strokeWidth={2.2}
      />
      {bulbs.map((b, i) => (
        <g key={i}>
          <g opacity={b.layer === 1 ? 1 : 0.8}>
            <circle
              className="garden-party-halo"
              style={{ animationDelay: `${b.delay}s` }}
              cx={b.x}
              cy={n(b.y + b.r + 4)}
              r={n(b.r * 5)}
              fill={ids.url('halo')}
            />
          </g>
          <rect
            x={n(b.x - b.r * 0.45)}
            y={b.y}
            width={n(b.r * 0.9)}
            height={n(b.r * 0.8)}
            fill={post}
          />
          <circle
            cx={b.x}
            cy={n(b.y + b.r + 3)}
            r={b.r}
            fill={bulb}
            {...(p.dark ? {} : rim(mix(p.ink, p.warm, 0.4), 0.8, 0.5))}
          />
        </g>
      ))}
    </SceneFrame>
  );
}
