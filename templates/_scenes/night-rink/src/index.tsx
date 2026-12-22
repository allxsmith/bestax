/**
 * Night rink: an outdoor rink with the ice to itself. A puck slides toward
 * the net in a spray of ice, the boards run along the far side with a goal
 * lamp behind the net, pole lights throw their pools on the ice, and snow
 * falls over pines and a far ridge. It shows no players and no people. The
 * left of the frame stays calm ice and sky for a headline, and everything
 * the eye goes to sits on the right.
 *
 * The net is the scene's hero. At rest the snow falls, the pole lights
 * breathe and the stars twinkle. Its trick, in a SceneButton, takes the
 * shot: the puck slides in, the mesh shakes and the goal lamp lights.
 *
 * Its default palette is `night`. The seed plants the pines, shapes the
 * ridge and scatters the snow, the spray and the stars.
 */
import {
  Field,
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
  scatter,
  shade,
  subSeed,
  useSceneIds,
  type Palette,
  type SceneProps,
} from '../scene-kit';

const W = 1200;
const H = 600;

/** Where the ice begins, at the foot of the far boards. */
const ICE = 396;

/** The net: its mouth's near post, its size, and how far back its frame runs. */
const NET = { x: 846, y: 384, width: 122, height: 86, back: 44, rise: 22 };

/** Where the puck rests, on its way in. */
const PUCK = { x: 676, y: 506 };

/** The pole lights behind the boards. */
const POLES = [640, 850, 1070] as const;

const MOTION = [
  '.bxs-night-rink .night-rink-snow{animation:night-rink-snow 9s linear infinite}',
  '@keyframes night-rink-snow{0%{transform:translate(0,-30px);opacity:0}12%,85%{opacity:1}',
  '100%{transform:translate(-26px,70px);opacity:0}}',
  '.bxs-night-rink .night-rink-pool{animation:night-rink-pool 6s ease-in-out infinite}',
  '@keyframes night-rink-pool{0%,100%{opacity:1}50%{opacity:.75}}',
  '.bxs-night-rink .night-rink-mesh{transform-box:fill-box;transform-origin:0 50%}',
  '[data-trick] .bxs-night-rink .night-rink-puck{animation:night-rink-shot 1.4s cubic-bezier(.3,.6,.4,1)}',
  '[data-trick] .bxs-night-rink .night-rink-mesh{animation:night-rink-shake 1.4s ease-out}',
  '[data-trick] .bxs-night-rink .night-rink-goal{animation:night-rink-goal 1.4s ease-out}',
  '[data-trick] .bxs-night-rink .night-rink-spray{animation:night-rink-hide 1.4s linear}',
  // Across the ice in front of the near post, then in over the goal line.
  '@keyframes night-rink-shot{0%{transform:translate(0,0);animation-timing-function:linear}',
  '24%{transform:translate(214px,-22px)}30%,82%{transform:translate(226px,-52px);opacity:1}',
  '88%{transform:translate(226px,-52px);opacity:0}88.01%{transform:translate(0,0);opacity:0}',
  '100%{transform:translate(0,0);opacity:1}}',
  '@keyframes night-rink-shake{0%,28%,60%,100%{transform:scaleX(1)}34%{transform:scaleX(1.12)}',
  '42%{transform:scaleX(.96)}50%{transform:scaleX(1.04)}}',
  '@keyframes night-rink-goal{0%,28%{opacity:0}34%,48%,62%,80%{opacity:1}41%,55%{opacity:.35}100%{opacity:0}}',
  '@keyframes night-rink-hide{0%,100%{opacity:1}12%,88%{opacity:0}}',
].join('');

/** A pine standing at (x, base), `h` tall, with snow on its boughs. */
function Pine({
  x,
  base,
  h,
  p,
  color,
}: {
  x: number;
  base: number;
  h: number;
  p: Palette;
  color: string;
}) {
  const w = h * 0.42;
  const tier = (k: number) => {
    const top = base - h + (h * k) / 4;
    const bottom = base - h + (h * (k + 1.7)) / 4;
    const half = (w * (k + 1.2)) / 3.4;
    return `M${n(x)} ${n(top)}L${n(x + half)} ${n(bottom)}H${n(x - half)}Z`;
  };
  return (
    <g>
      <path d={tier(2) + tier(1) + tier(0)} fill={color} />
      <path
        d={[0, 1, 2]
          .map(k => {
            const top = base - h + (h * k) / 4;
            const half = (w * (k + 1.2)) / 3.4;
            return `M${n(x)} ${n(top)}L${n(x + half * 0.5)} ${n(top + h * 0.2)}L${n(x)} ${n(top + h * 0.14)}L${n(x - half * 0.5)} ${n(top + h * 0.2)}Z`;
          })
          .join('')}
        fill={p.pale}
        opacity={p.dark ? 0.5 : 0.9}
      />
    </g>
  );
}

export function NightRink(props: SceneProps) {
  const p = paletteFor(props, 'night');
  const ids = useSceneIds('night-rink', props.idPrefix);
  const seed = props.seed ?? 1;
  const label =
    props.label ??
    'An outdoor ice rink under pole lights: a puck sliding toward a net in a spray of ice, by boards with a goal lamp, with pines, a far ridge and falling snow.';

  const ice = p.dark
    ? ([mix(p.field[2], p.pale, 0.42), mix(p.field[1], p.pale, 0.16)] as const)
    : ([mix(p.pale, p.body[0], 0.12), mix(p.pale, p.body[0], 0.3)] as const);
  const board = p.dark ? mix(p.pale, p.field[2], 0.3) : p.pale;
  const ridge = p.dark
    ? mix(p.field[2], p.body[2], 0.5)
    : mix(p.body[0], p.pale, 0.6);
  const pine = p.dark
    ? mix(p.field[1], p.ink, 0.55)
    : mix(p.body[2], p.glow, 0.35);
  const steel = p.dark
    ? mix(p.field[2], p.ink, 0.35)
    : mix(p.body[2], p.pale, 0.3);
  const line = p.warm;
  // What the puck throws up, and the net's mesh: light on a dark rink, and
  // dark enough to read on a light one's ice.
  const frost = p.dark ? p.pale : mix(p.pale, p.body[0], 0.75);
  const mesh = p.dark ? p.pale : steel;

  const next = random(subSeed(seed, 1));
  const peaks = [0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => ({
    x: i * 150,
    y: n(between(next, 236, 316) - (i > 4 ? 22 : 0)),
  }));
  const ridgePath =
    `M0 ${ICE}V${peaks[0].y}` +
    peaks
      .slice(1)
      .map(
        (pk, i) =>
          `L${n(pk.x - 75)} ${n((peaks[i].y + pk.y) / 2 + 34)}L${pk.x} ${pk.y}`
      )
      .join('') +
    `V${ICE}Z`;
  const pines = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].map(i => ({
    x: n(
      i < 3
        ? 40 + i * 130 + between(next, -20, 20)
        : 520 + (i - 3) * 62 + between(next, -16, 16)
    ),
    h: n(i < 3 ? between(next, 46, 70) : between(next, 70, 128)),
  }));
  const snow = scatter(
    subSeed(seed, 2),
    60,
    { x: 0, y: 0, width: W, height: H - 60 },
    { r: [1.2, 3.2], spacing: 44 }
  );
  const spray = scatter(
    subSeed(seed, 3),
    14,
    { x: PUCK.x - 96, y: PUCK.y - 46, width: 84, height: 44 },
    { r: [1.5, 4], spacing: 9 }
  );

  const mouth = `M${NET.x} ${NET.y + NET.height}V${NET.y}H${NET.x + NET.width}V${NET.y + NET.height}`;
  const backX = NET.x + NET.back;
  const backY = NET.y - NET.rise;
  const frame =
    `M${NET.x} ${NET.y}L${backX} ${backY + 8}H${backX + NET.width - 14}L${NET.x + NET.width} ${NET.y}` +
    `M${backX} ${backY + 8}V${NET.y + NET.height - NET.rise - 4}L${NET.x} ${NET.y + NET.height}` +
    `M${backX + NET.width - 14} ${backY + 8}V${NET.y + NET.height - NET.rise - 4}L${NET.x + NET.width} ${NET.y + NET.height}` +
    `M${backX} ${NET.y + NET.height - NET.rise - 4}H${backX + NET.width - 14}`;

  return (
    <SceneFrame
      {...props}
      name="night-rink"
      width={W}
      height={H}
      label={label}
      motion={MOTION}
    >
      <Field ids={ids} palette={p} width={W} height={H} />
      <defs>
        <Linear
          id={ids.id('ice')}
          stops={[
            [0, ice[0]],
            [1, ice[1]],
          ]}
        />
        <Linear
          id={ids.id('calm')}
          from={[0, 0]}
          to={[1, 0]}
          stops={[
            [0, p.field[2], p.dark ? 0.85 : 0.5],
            [1, p.field[2], 0],
          ]}
        />
        <Linear
          id={ids.id('cone')}
          stops={[
            [0, p.pale, p.dark ? 0.2 : 0.3],
            [1, p.pale, 0],
          ]}
        />
        <Radial
          id={ids.id('pool')}
          stops={[
            [0, p.pale, p.dark ? 0.32 : 0.6],
            [1, p.pale, 0],
          ]}
        />
        <Radial
          id={ids.id('goal')}
          stops={[
            [0, p.warm, 0.9],
            [0.4, p.warm, 0.35],
            [1, p.warm, 0],
          ]}
        />
        <Radial
          id={ids.id('lamp')}
          stops={[
            [0, p.pale, 0.85],
            [0.45, p.pale, 0.35],
            [1, p.pale, 0],
          ]}
        />
        <pattern
          id={ids.id('mesh')}
          width={12}
          height={12}
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M0 0L12 12M12 0L0 12"
            stroke={mesh}
            strokeOpacity={p.dark ? 0.55 : 0.7}
            strokeWidth={1.2}
          />
        </pattern>
      </defs>

      {p.dark ? (
        <Stars
          seed={subSeed(seed, 4)}
          count={70}
          box={{ x: 0, y: 0, width: W, height: 250 }}
          palette={p}
          options={{ r: [0.7, 2], spacing: 18 }}
        />
      ) : null}

      {/* The far ridge and the pines. */}
      <path d={ridgePath} fill={ridge} />
      {peaks.slice(1, 8).map((pk, i) => (
        <path
          key={i}
          d={`M${pk.x} ${pk.y}L${pk.x + 24} ${n(pk.y + 20)}L${pk.x + 8} ${n(pk.y + 16)}L${pk.x - 4} ${n(pk.y + 26)}L${pk.x - 22} ${n(pk.y + 14)}Z`}
          fill={p.pale}
          opacity={p.dark ? 0.35 : 0.9}
        />
      ))}
      {pines.map((t, i) => (
        <Pine
          key={i}
          x={t.x}
          base={ICE - 20}
          h={t.h}
          p={p}
          color={i % 2 ? pine : shade(pine, p.dark ? 0.08 : -0.1)}
        />
      ))}

      {/* The pole lights. */}
      {POLES.map((x, i) => (
        <g key={x}>
          <rect x={x - 3} y={150} width={6} height={ICE - 170} fill={steel} />
          <path
            d={`M${x - 26} 150H${x + 26}L${x + 20} 138H${x - 20}Z`}
            fill={steel}
          />
          <path
            d={`M${x - 22} 152H${x + 22}L${x + 120} ${H}H${x - 120}Z`}
            fill={ids.url('cone')}
          />
          <g
            className="night-rink-pool"
            style={{ animationDelay: `${i * -2}s` }}
          >
            <ellipse cx={x} cy={154} rx={46} ry={26} fill={ids.url('lamp')} />
            <ellipse cx={x} cy={154} rx={22} ry={5} fill={p.pale} />
          </g>
        </g>
      ))}

      {/* The boards along the far side. */}
      <rect y={ICE - 34} width={W} height={34} fill={board} />
      <rect y={ICE - 38} width={W} height={6} fill={p.body[0]} />
      <rect y={ICE - 8} width={W} height={8} fill={line} opacity={0.85} />
      {Array.from({ length: 13 }, (_, i) => (
        <rect
          key={i}
          x={i * 100 + 40}
          y={ICE - 32}
          width={2}
          height={24}
          fill={p.ink}
          opacity={0.12}
        />
      ))}

      {/* The ice, its lines and the lights' pools on it. */}
      <rect y={ICE} width={W} height={H - ICE} fill={ids.url('ice')} />
      <path
        d={`M700 ${ICE}L560 ${H}`}
        stroke={line}
        strokeOpacity={0.55}
        strokeWidth={10}
      />
      <path
        d={`M${NET.x - 70} ${NET.y + NET.height + 4}A150 44 0 0 0 ${NET.x + 230} ${NET.y + NET.height + 4}`}
        fill={p.glow}
        fillOpacity={0.16}
        stroke={line}
        strokeOpacity={0.6}
        strokeWidth={4}
      />
      <path
        d={`M${NET.x - 150} ${NET.y + NET.height + 2}L${NET.x + NET.width + 190} ${NET.y + NET.height + 2}`}
        stroke={line}
        strokeOpacity={0.4}
        strokeWidth={4}
      />
      {POLES.map((x, i) => (
        <ellipse
          key={x}
          cx={x}
          cy={ICE + 76}
          rx={170}
          ry={48}
          fill={ids.url('pool')}
          className="night-rink-pool"
          style={{ animationDelay: `${i * -2}s` }}
        />
      ))}
      <g
        stroke={p.pale}
        strokeOpacity={p.dark ? 0.18 : 0.6}
        strokeWidth={2}
        strokeLinecap="round"
      >
        <path
          d="M720 560Q790 548 870 556M900 520Q960 512 1030 522M610 470Q650 462 700 468M980 574Q1040 566 1110 572"
          fill="none"
        />
      </g>
      <rect width={620} height={H} fill={ids.url('calm')} />

      {/* The goal lamp on the boards, lit by the trick. */}
      <rect x={NET.x + 78} y={ICE - 70} width={6} height={36} fill={steel} />
      <path
        d={`M${NET.x + 67} ${ICE - 70}A14 14 0 0 1 ${NET.x + 95} ${ICE - 70}Z`}
        fill={mix(p.warm, p.ink, 0.55)}
        {...rim(p.pale, 1, 0.3)}
      />
      <g className="night-rink-goal" opacity={0}>
        <circle cx={NET.x + 81} cy={ICE - 76} r={64} fill={ids.url('goal')} />
        <path
          d={`M${NET.x + 67} ${ICE - 70}A14 14 0 0 1 ${NET.x + 95} ${ICE - 70}Z`}
          fill={p.warm}
        />
      </g>

      {/* The net. */}
      <ellipse
        cx={NET.x + NET.width / 2 + 16}
        cy={NET.y + NET.height + 4}
        rx={96}
        ry={10}
        fill={p.ink}
        opacity={0.22}
      />
      <g className="night-rink-mesh">
        <path
          d={
            `M${NET.x} ${NET.y}L${backX} ${backY + 8}H${backX + NET.width - 14}V${NET.y + NET.height - NET.rise - 4}` +
            `L${NET.x + NET.width} ${NET.y + NET.height}H${NET.x}Z`
          }
          fill={ids.url('mesh')}
        />
        <path
          d={frame}
          fill="none"
          stroke={mix(p.pale, steel, 0.4)}
          strokeWidth={3}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </g>
      <path
        d={mouth}
        fill="none"
        stroke={p.dark ? p.ink : steel}
        strokeOpacity={0.35}
        strokeWidth={11}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path
        d={mouth}
        fill="none"
        stroke={p.warm}
        strokeWidth={7}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path
        d={mouth}
        fill="none"
        {...rim(p.glow, 2, 0.7)}
        transform="translate(0 -4)"
      />

      {/* The puck, its track and its spray of ice. */}
      <g className="night-rink-spray">
        <path
          d={`M${PUCK.x - 230} ${PUCK.y + 62}Q${PUCK.x - 120} ${PUCK.y + 22} ${PUCK.x - 26} ${PUCK.y + 4}`}
          fill="none"
          stroke={frost}
          strokeOpacity={p.dark ? 0.5 : 0.9}
          strokeWidth={4}
          strokeLinecap="round"
          strokeDasharray="34 14 18 12 8 10"
        />
        {spray.map((s, i) => (
          <circle
            key={i}
            cx={s.x}
            cy={s.y}
            r={s.r}
            fill={frost}
            opacity={n(0.5 + s.tint * 0.5)}
          />
        ))}
        <path
          d={`M${PUCK.x - 20} ${PUCK.y - 2}Q${PUCK.x - 54} ${PUCK.y - 34} ${PUCK.x - 92} ${PUCK.y - 30}M${PUCK.x - 22} ${PUCK.y + 2}Q${PUCK.x - 60} ${PUCK.y - 14} ${PUCK.x - 100} ${PUCK.y - 4}`}
          fill="none"
          stroke={frost}
          strokeOpacity={0.6}
          strokeWidth={3}
          strokeLinecap="round"
        />
      </g>
      <g className="night-rink-puck">
        <ellipse
          cx={PUCK.x}
          cy={PUCK.y + 9}
          rx={26}
          ry={8}
          fill={p.ink}
          opacity={0.3}
        />
        <path
          d={`M${PUCK.x - 22} ${PUCK.y - 4}A22 8 0 0 1 ${PUCK.x + 22} ${PUCK.y - 4}V${PUCK.y + 4}A22 8 0 0 1 ${PUCK.x - 22} ${PUCK.y + 4}Z`}
          fill={p.dark ? shade(p.ink, 0.06) : p.ink}
          {...rim(p.glow, 1.5, 0.6)}
        />
        <ellipse
          cx={PUCK.x}
          cy={PUCK.y - 4}
          rx={22}
          ry={8}
          fill={mix(p.ink, p.body[1], 0.4)}
        />
      </g>

      {/* Snow. */}
      {snow.map((s, i) => (
        <circle
          key={i}
          className="night-rink-snow"
          style={{ animationDelay: `${n(-s.delay * 2.2)}s` }}
          cx={s.x}
          cy={s.y}
          r={s.r}
          fill={p.dark ? p.pale : mix(p.pale, p.body[0], 0.35)}
          opacity={n(0.4 + s.tint * 0.5)}
        />
      ))}
    </SceneFrame>
  );
}
