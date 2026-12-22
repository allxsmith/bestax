/**
 * Cairn ridge: a tall cairn of stacked stones on a ridge, with a lantern
 * glowing on its top stone. A trail of small lights climbs the near slope to
 * it and runs on, ridge to ridge, to smaller cairns that carry lanterns of
 * their own, under ribbons of light and stars. The cairn is the scene's hero
 * and stands in the middle third, so a tall panel that crops the sides, as a
 * sign-in page's does, keeps it whole.
 *
 * Its default palette is `aurora`. The seed shapes every stone and scatters
 * the stars and the small lights round the lantern.
 */
import {
  Field,
  Glow,
  Linear,
  Radial,
  SceneFrame,
  Sparkle,
  Stars,
  between,
  blob,
  mix,
  n,
  paletteFor,
  random,
  rim,
  scatter,
  shade,
  smooth,
  subSeed,
  useSceneIds,
  type Point,
  type SceneProps,
} from '../scene-kit';

const W = 1200;
const H = 675;

/** The stones of a cairn, bottom up: how far off center, how wide and how tall. */
const STONES = [
  [0, 150, 62],
  [-10, 118, 54],
  [8, 94, 46],
  [-6, 72, 38],
  [4, 52, 30],
] as const;

/** Where the hero cairn stands. */
const BASE: Point = [600, 520];

/** The smaller cairns on the far ridges: where each stands, and its size beside the hero. */
const FAR_CAIRNS = [
  [830, 418, 0.42],
  [985, 352, 0.28],
  [352, 402, 0.32],
] as const;

/** The lights of the trail up the near slope, from the frame's foot to the cairn. */
const TRAIL: readonly Point[] = [
  [262, 656],
  [316, 630],
  [372, 606],
  [428, 586],
  [482, 566],
  [530, 546],
];

const MOTION = [
  '.bxs-cairn-ridge .cairn-ridge-ribbon{animation:cairn-ridge-ribbon 14s ease-in-out infinite}',
  '@keyframes cairn-ridge-ribbon{0%,100%{transform:translate(0,0)}50%{transform:translate(-26px,8px)}}',
  '.bxs-cairn-ridge .cairn-ridge-link{animation:cairn-ridge-link 5s linear infinite}',
  '@keyframes cairn-ridge-link{to{stroke-dashoffset:-48}}',
].join('');

/** A cairn standing at (cx, cy): each stone's outline, middle, top and size. */
function cairn(cx: number, cy: number, scale: number, seed: number) {
  const next = random(seed);
  let y = cy;
  return STONES.map(([dx, w, h]) => {
    const width = w * scale;
    const height = h * scale;
    const x = n(cx + dx * scale + between(next, -3, 3) * scale);
    const top = n(y - height);
    const d = blob(x, n(top + height / 2), n(width / 2), n(height / 2), [
      0.04,
      n(between(next, 0, 0.1)),
      -0.04,
      0.02,
      n(between(next, 0, 0.08)),
      -0.06,
      0.05,
      n(between(next, 0, 0.1)),
    ]);
    y = top + height * 0.16;
    return { d, x, top, width: n(width), height: n(height) };
  });
}

export function CairnRidge(props: SceneProps) {
  const p = paletteFor(props, 'aurora');
  const ids = useSceneIds('cairn-ridge', props.idPrefix);
  const seed = props.seed ?? 1;
  const label =
    props.label ??
    'A tall cairn of stacked stones on a ridge, a lantern glowing on its top stone, and a trail of small lights climbing to it and on to small cairns on far ridges.';

  const far = p.dark
    ? mix(p.field[2], p.body[2], 0.55)
    : mix(p.body[0], p.pale, 0.55);
  const mid = p.dark
    ? mix(p.field[2], p.ink, 0.35)
    : mix(p.body[1], p.pale, 0.3);
  const near = p.dark
    ? mix(p.field[1], p.ink, 0.65)
    : mix(p.body[2], p.ink, 0.2);
  const smallStone = p.dark
    ? mix(p.body[2], p.ink, 0.35)
    : mix(p.body[2], p.ink, 0.3);
  const iron = shade(p.body[2], -0.3);
  const flame = mix(p.warm, p.pale, 0.4);

  const stones = cairn(BASE[0], BASE[1], 1, subSeed(seed, 1));
  const top = stones[stones.length - 1];
  const lampX = top.x;
  const lampY = n(top.top - 16);
  const link = smooth(
    [
      [lampX + 20, lampY + 40],
      [720, 400],
      [830, 404],
      [910, 372],
      [985, 344],
    ],
    { tension: 0.5 }
  );
  const linkLeft = smooth(
    [
      [lampX - 20, lampY + 40],
      [470, 380],
      [352, 392],
    ],
    { tension: 0.5 }
  );
  const sparks = scatter(
    subSeed(seed, 3),
    9,
    { x: lampX - 130, y: lampY - 120, width: 260, height: 150 },
    {
      r: [3, 7],
      spacing: 34,
      avoid: (x, y) =>
        (x - lampX) * (x - lampX) + (y - lampY) * (y - lampY) < 44 * 44,
    }
  );

  return (
    <SceneFrame
      {...props}
      name="cairn-ridge"
      width={W}
      height={H}
      label={label}
      motion={MOTION}
    >
      <Field ids={ids} palette={p} width={W} height={H} />
      <defs>
        <Linear
          id={ids.id('ribbon')}
          from={[0, 0]}
          to={[1, 0]}
          stops={[
            [0, p.glow, 0],
            [0.3, p.glow, p.dark ? 0.42 : 0.3],
            [1, p.body[0], 0],
          ]}
        />
        <Linear
          id={ids.id('stone')}
          stops={[
            [0, mix(p.body[0], p.pale, 0.18)],
            [0.55, p.body[1]],
            [1, shade(p.body[2], -0.25)],
          ]}
        />
        <Linear
          id={ids.id('near')}
          stops={[
            [0, near],
            [1, shade(near, -0.3)],
          ]}
        />
        <Radial
          id={ids.id('lamp')}
          stops={[
            [0, p.warm, 0.85],
            [0.35, p.warm, 0.3],
            [1, p.warm, 0],
          ]}
        />
        <Glow id={ids.id('glow')} blur={4} strength={1.6} />
        <Glow id={ids.id('soft')} blur={18} strength={1} />
      </defs>

      {/* Ribbons of light, and the stars. */}
      <g className="cairn-ridge-ribbon">
        <path
          d="M-40 210C180 120 380 250 620 170S1000 70 1240 150V230C1000 160 860 270 620 250S200 220 -40 300Z"
          fill={ids.url('ribbon')}
          filter={ids.url('soft')}
          opacity={0.75}
        />
      </g>
      <g className="cairn-ridge-ribbon" style={{ animationDelay: '-6s' }}>
        <path
          d="M-40 120C240 60 420 150 700 90S1060 30 1240 70V110C1040 80 880 160 690 140S240 110 -40 170Z"
          fill={ids.url('ribbon')}
          filter={ids.url('soft')}
          opacity={0.45}
        />
      </g>
      {p.dark ? (
        <Stars
          seed={subSeed(seed, 2)}
          count={110}
          box={{ x: 0, y: 0, width: W, height: 330 }}
          palette={p}
          options={{
            r: [0.6, 2],
            spacing: 10,
            avoid: (x, y) => x > 470 && x < 730 && y > 260,
          }}
        />
      ) : null}

      {/* The ridges, far to near. */}
      <path
        d={
          smooth(
            [
              [-20, 460],
              [160, 400],
              [340, 392],
              [520, 430],
              [700, 380],
              [880, 350],
              [1000, 340],
              [1220, 380],
            ],
            { tension: 0.5 }
          ) + 'L1220 700L-20 700Z'
        }
        fill={far}
      />
      <path
        d={
          smooth(
            [
              [-20, 520],
              [200, 470],
              [380, 480],
              [560, 500],
              [740, 440],
              [900, 430],
              [1220, 470],
            ],
            { tension: 0.5 }
          ) + 'L1220 700L-20 700Z'
        }
        fill={mid}
      />

      {/* The far cairns, and the lights that link them to the hero. */}
      <path
        className="cairn-ridge-link"
        d={link}
        fill="none"
        stroke={p.warm}
        strokeWidth={2.5}
        strokeDasharray="2 10"
        strokeLinecap="round"
        opacity={0.8}
      />
      <path
        className="cairn-ridge-link"
        d={linkLeft}
        fill="none"
        stroke={p.warm}
        strokeWidth={2.5}
        strokeDasharray="2 10"
        strokeLinecap="round"
        opacity={0.65}
      />
      {FAR_CAIRNS.map(([x, y, s], k) => {
        const small = cairn(x, y, s, subSeed(seed, 10 + k));
        const cap = small[small.length - 1];
        const cy = n(cap.top - 14 * s);
        return (
          <g key={k}>
            {small.map((stone, j) => (
              <path
                key={j}
                d={stone.d}
                fill={smallStone}
                {...rim(p.glow, 1, 0.35)}
              />
            ))}
            <circle
              className="bxs-pulse"
              style={{ animationDelay: `${k * -2}s` }}
              cx={cap.x}
              cy={cy}
              r={n(28 * s)}
              fill={ids.url('lamp')}
            />
            <circle cx={cap.x} cy={cy} r={n(6.4 * s)} fill={flame} />
          </g>
        );
      })}

      {/* The near slope, and the trail of lights up it. */}
      <path
        d={
          smooth(
            [
              [-20, 640],
              [180, 590],
              [400, 560],
              [600, 512],
              [800, 560],
              [1000, 600],
              [1220, 580],
            ],
            { tension: 0.5 }
          ) + 'L1220 700L-20 700Z'
        }
        fill={ids.url('near')}
      />
      <path
        d={smooth(
          [
            [238, 690],
            [330, 640],
            [450, 600],
            [540, 548],
            [600, 528],
          ],
          { tension: 0.6 }
        )}
        fill="none"
        stroke={mix(p.warm, near, 0.55)}
        strokeWidth={10}
        strokeLinecap="round"
        opacity={0.35}
      />
      {TRAIL.map(([x, y], k) => (
        <g
          key={k}
          className="bxs-twinkle"
          style={{ animationDelay: `${n(k * -0.6)}s` }}
        >
          <circle cx={x} cy={y} r={14} fill={ids.url('lamp')} />
          <circle cx={x} cy={y} r={3} fill={flame} />
        </g>
      ))}

      {/* The hero cairn. */}
      <ellipse
        cx={BASE[0]}
        cy={BASE[1] + 4}
        rx={120}
        ry={14}
        fill={p.ink}
        opacity={0.45}
      />
      {stones.map((s, k) => (
        <path
          key={k}
          d={s.d}
          fill={ids.url('stone')}
          {...rim(p.glow, 2, 0.55)}
        />
      ))}
      {stones.map((s, k) => (
        <path
          key={k}
          d={`M${n(s.x - s.width * 0.3)} ${n(s.top + s.height * 0.28)}Q${s.x} ${n(s.top + s.height * 0.05)} ${n(s.x + s.width * 0.28)} ${n(s.top + s.height * 0.26)}`}
          fill="none"
          stroke={p.pale}
          strokeOpacity={0.35}
          strokeWidth={2}
          strokeLinecap="round"
        />
      ))}

      {/* The lantern on the top stone, and the small lights round it. */}
      <circle
        className="bxs-pulse"
        cx={lampX}
        cy={lampY}
        r={72}
        fill={ids.url('lamp')}
      />
      <path
        d={`M${n(lampX - 8)} ${n(lampY - 19)}Q${lampX} ${n(lampY - 36)} ${n(lampX + 8)} ${n(lampY - 19)}`}
        fill="none"
        stroke={iron}
        strokeWidth={3}
      />
      <rect
        x={n(lampX - 11)}
        y={n(lampY - 14)}
        width={22}
        height={26}
        rx={5}
        fill={flame}
        filter={ids.url('glow')}
      />
      <path
        d={`M${lampX} ${n(lampY - 14)}V${n(lampY + 12)}`}
        stroke={iron}
        strokeOpacity={0.5}
        strokeWidth={2}
      />
      <rect
        x={n(lampX - 14)}
        y={n(lampY - 19)}
        width={28}
        height={6}
        rx={3}
        fill={iron}
      />
      <rect
        x={n(lampX - 14)}
        y={n(lampY + 11)}
        width={28}
        height={6}
        rx={3}
        fill={iron}
      />
      {sparks.map((s, i) => (
        <g
          key={i}
          className={i % 2 ? 'bxs-rise' : 'bxs-twinkle'}
          style={{ animationDelay: `${n(-s.delay)}s` }}
        >
          <Sparkle
            x={s.x}
            y={s.y}
            size={s.r}
            color={
              p.dark
                ? s.tint > 0.5
                  ? p.pale
                  : p.glow
                : s.tint > 0.5
                  ? p.warm
                  : p.glow
            }
          />
        </g>
      ))}
    </SceneFrame>
  );
}
