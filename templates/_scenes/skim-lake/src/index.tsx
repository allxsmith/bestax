/**
 * Skim lake: a flat stone skipping across a still lake, rings spreading where
 * it touched, with a moon over far hills, for an assistant that gets across a
 * question in a few light hops. The stone, its last touches and the moon sit
 * in the middle of the frame, so a panel as tall as a phone and a short band
 * at fit="cover" both keep them, and the oldest rings run off toward the near
 * left corner, where a headline can sit over them. At rest the rings spread
 * and fade in turn and the stone hangs over the water. The seed moves the
 * hills, and scatters the stars and the ripples.
 */
import {
  Field,
  Glow,
  Linear,
  Radial,
  SceneFrame,
  Stars,
  between,
  mix,
  n,
  paletteFor,
  random,
  rim,
  shade,
  smooth,
  subSeed,
  useSceneIds,
  type Point,
  type SceneProps,
} from '../scene-kit';

const W = 1200;
const H = 675;

/** Where the water meets the far shore. */
const SHORE = 332;

/** The moon, and the stone in the air. */
const MOON = { x: 540, y: 236, r: 44 };
const STONE = { x: 704, y: 356 };

/**
 * Where the stone touched, oldest first: each ring's centre and its width.
 * They shrink toward the far shore, so the lake reads as flat.
 */
const TOUCHES: readonly { x: number; y: number; rx: number }[] = [
  { x: 214, y: 590, rx: 150 },
  { x: 420, y: 492, rx: 100 },
  { x: 560, y: 434, rx: 66 },
  { x: 640, y: 398, rx: 42 },
];

/** A ring is this much as tall as it is wide, seen low across the water. */
const FLAT = 0.2;

/** The hops between the touches, and the last one up to the stone. */
const HOPS =
  'M214 590Q314 428 420 492Q488 372 560 434Q598 348 640 398Q670 340 704 356';

const MOTION = [
  '.bxs-skim-lake .skim-lake-ring{transform-box:fill-box;transform-origin:center;' +
    'animation:skim-lake-ring 4.8s ease-out infinite}',
  '@keyframes skim-lake-ring{0%{transform:scale(.55);opacity:0}25%{opacity:1}' +
    '100%{transform:scale(1.12);opacity:0}}',
  '.bxs-skim-lake .skim-lake-glint{animation:skim-lake-glint 5s ease-in-out infinite}',
  '@keyframes skim-lake-glint{0%,100%{opacity:1}50%{opacity:.35}}',
].join('');

export function SkimLake(props: SceneProps) {
  const {
    seed = 1,
    label = 'A flat stone skipping across a still lake, rings spreading where it touched, with a moon over far hills.',
  } = props;
  const ids = useSceneIds('skim-lake', props.idPrefix);
  const p = paletteFor(props, 'night');

  // The far shore: two ranges of low hills, the seed moving each crest.
  const lift = random(subSeed(seed, 1));
  const range = (base: number, sway: number, step: number): string => {
    const points: Point[] = [];
    for (let x = -step; x <= W + step; x += step) {
      points.push([x, n(base + between(lift, -sway, sway))]);
    }
    return `${smooth(points, { tension: 0.7 })}V${SHORE + 2}H${-step}Z`;
  };
  const farHills = range(SHORE - 44, 16, 150);
  const nearHills = range(SHORE - 20, 12, 120);

  // Short ripples across the water, longer toward the near edge.
  const wave = random(subSeed(seed, 2));
  const ripples = Array.from({ length: 22 }, () => {
    const y = between(wave, SHORE + 14, H - 14);
    const depth = (y - SHORE) / (H - SHORE);
    return {
      x: n(between(wave, 10, W - 80)),
      y: n(y),
      w: n(18 + depth * between(wave, 30, 80)),
    };
  });

  // The moon's light on the water: strokes that narrow toward the near edge.
  const glints = Array.from({ length: 5 }, (_, i) => ({
    y: SHORE + 14 + i * 14,
    w: n(MOON.r * 1.7 - i * 12),
    delay: n(i * 0.6),
  }));

  const hill = mix(p.field[2], p.ink, p.dark ? 0.5 : 0.25);
  const stone = mix(p.pale, p.body[0], 0.18);
  const mark = p.dark ? p.pale : p.body[1];

  return (
    <SceneFrame
      {...props}
      name="skim-lake"
      width={W}
      height={H}
      label={label}
      motion={MOTION}
    >
      <Field ids={ids} palette={p} width={W} height={H} />
      <defs>
        <Linear
          id={ids.id('water')}
          stops={[
            [0, mix(p.field[2], p.body[0], 0.3)],
            [0.5, mix(p.field[1], p.body[1], 0.25)],
            [1, p.field[0]],
          ]}
        />
        <Linear
          id={ids.id('far')}
          stops={[
            [0, mix(hill, p.field[2], 0.55)],
            [1, mix(hill, p.field[2], 0.35)],
          ]}
        />
        <Linear
          id={ids.id('near')}
          stops={[
            [0, shade(hill, 0.08)],
            [1, shade(hill, -0.2)],
          ]}
        />
        <Radial
          id={ids.id('halo')}
          stops={[
            [0, p.pale, p.dark ? 0.34 : 0.7],
            [0.45, p.glow, 0.12],
            [1, p.glow, 0],
          ]}
        />
        <Linear
          id={ids.id('moon')}
          from={[0.2, 0]}
          to={[0.8, 1]}
          stops={[
            [0, p.pale],
            [1, mix(p.pale, p.body[0], 0.28)],
          ]}
        />
        <Linear
          id={ids.id('stone')}
          stops={[
            [0, shade(stone, 0.1)],
            [1, mix(stone, p.body[1], 0.45)],
          ]}
        />
        <Glow id={ids.id('glow')} blur={3} />
      </defs>

      {/* The sky: stars clear of the moon, thin over the calm left. */}
      <Stars
        seed={subSeed(seed, 3)}
        count={70}
        box={{ x: 0, y: 0, width: W, height: SHORE - 70 }}
        palette={p}
        options={{
          r: [0.5, 1.7],
          spacing: 30,
          avoid: (x, y) =>
            (x - MOON.x) * (x - MOON.x) + (y - MOON.y) * (y - MOON.y) <
            (MOON.r + 46) * (MOON.r + 46),
        }}
      />

      {/* The moon and its halo. */}
      <circle
        className="bxs-pulse"
        cx={MOON.x}
        cy={MOON.y}
        r={MOON.r * 3.4}
        fill={ids.url('halo')}
      />
      <circle
        cx={MOON.x}
        cy={MOON.y}
        r={MOON.r}
        fill={ids.url('moon')}
        {...rim(p.glow, 1.5, p.dark ? 0.5 : 0.8)}
      />
      <g fill={mix(p.pale, p.body[0], 0.3)} opacity={0.55}>
        <circle cx={MOON.x - 14} cy={MOON.y - 10} r={7} />
        <circle cx={MOON.x + 12} cy={MOON.y + 14} r={10} />
        <circle cx={MOON.x + 16} cy={MOON.y - 18} r={4} />
      </g>

      {/* The far shore. */}
      <path d={farHills} fill={ids.url('far')} />
      <path d={nearHills} fill={ids.url('near')} />

      {/* The lake, the line of the shore and its ripples. */}
      <rect y={SHORE} width={W} height={H - SHORE} fill={ids.url('water')} />
      <path
        d={`M0 ${SHORE}H${W}`}
        stroke={p.glow}
        strokeOpacity={0.4}
        strokeWidth={1.5}
      />
      <g
        stroke={mark}
        strokeOpacity={p.dark ? 0.13 : 0.2}
        strokeWidth={2}
        strokeLinecap="round"
      >
        {ripples.map((r, i) => (
          <path key={i} d={`M${r.x} ${r.y}h${r.w}`} />
        ))}
      </g>

      {/* The moon on the water. */}
      <g
        stroke={p.dark ? p.pale : p.warm}
        strokeOpacity={0.42}
        strokeWidth={3}
        strokeLinecap="round"
      >
        {glints.map((g, i) => (
          <path
            key={i}
            className="skim-lake-glint"
            style={{ animationDelay: `${g.delay}s` }}
            d={`M${n(MOON.x - g.w / 2)} ${g.y}h${g.w}`}
          />
        ))}
      </g>

      {/* Where the stone touched: rings that spread, the newest brightest. */}
      {TOUCHES.map((t, i) => (
        <g key={i} fill="none" stroke={p.dark ? p.pale : p.body[1]}>
          {[1, 0.62, 0.3].map((size, ring) => (
            <ellipse
              key={ring}
              className="skim-lake-ring"
              style={{ animationDelay: `${n(i * 0.5 + ring * 1.6 - 4.8)}s` }}
              cx={t.x}
              cy={t.y}
              rx={n(t.rx * size)}
              ry={n(t.rx * size * FLAT)}
              strokeWidth={n(2.4 - ring * 0.4)}
              strokeOpacity={n(0.34 + i * 0.1 + ring * 0.08)}
            />
          ))}
        </g>
      ))}

      {/* The hops between them, as a dotted line. */}
      <path
        d={HOPS}
        fill="none"
        stroke={p.dark ? p.pale : p.body[1]}
        strokeOpacity={0.5}
        strokeWidth={2.5}
        strokeDasharray="1 11"
        strokeLinecap="round"
      />

      {/* The stone's shadow on the water, and the stone, tipped as it flies. */}
      <ellipse
        cx={STONE.x + 6}
        cy={STONE.y + 30}
        rx={24}
        ry={4}
        fill={p.ink}
        opacity={p.dark ? 0.45 : 0.18}
      />
      <g className="bxs-bob">
        <g transform={`translate(${STONE.x} ${STONE.y}) rotate(-14)`}>
          <ellipse
            rx={34}
            ry={15}
            fill={ids.url('stone')}
            filter={ids.url('glow')}
            {...rim(p.glow, 2, 0.75)}
          />
          <path
            d="M-20 -4Q-6 -11 12 -9"
            fill="none"
            stroke={p.pale}
            strokeOpacity={0.85}
            strokeWidth={3}
            strokeLinecap="round"
          />
          <path
            d="M-8 6Q6 9 20 4"
            fill="none"
            stroke={p.body[2]}
            strokeOpacity={0.35}
            strokeWidth={2}
            strokeLinecap="round"
          />
        </g>
      </g>
    </SceneFrame>
  );
}
