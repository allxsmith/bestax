/**
 * Ops sky: a night sky for the operations dashboards. A constellation of
 * linked lights stands for the systems being watched, a signal line runs
 * over a glowing grid near the horizon, and a pulse travels along it. The
 * middle of the sky stays calm, for a headline or a sign-in card.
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
  n,
  random,
  sin,
  smooth,
  subSeed,
  paletteFor,
  useSceneIds,
  type Point,
  type SceneProps,
} from '../scene-kit';

const W = 1200;
const H = 675;
const HORIZON = 520;
const VANISH_X = 600;

const MOTION = [
  '.bxs-ops-sky .ops-sky-pulse{animation:ops-sky-travel 9s linear infinite}',
  '@keyframes ops-sky-travel{0%{stroke-dashoffset:1400}100%{stroke-dashoffset:-200}}',
].join('');

/** A seeded series across the width: the signal's points, `base` its middle. */
function series(seed: number, base: number, swing: number): Point[] {
  const next = random(seed);
  const phase = next() * 6.28;
  const points: Point[] = [];
  let drift = 0;
  for (let k = 0; k <= 21; k++) {
    const x = -30 + k * 60;
    drift += between(next, -1, 1) * swing * 0.35;
    drift *= 0.7;
    points.push([x, base + swing * sin(phase + x * 0.009) + drift]);
  }
  return points;
}

/**
 * The constellation: seven lights in the upper corners, clear of the calm
 * middle, each in a slot of its own so none crowd, each linked to the next
 * and a couple across.
 */
function constellation(seed: number): {
  nodes: Point[];
  links: [number, number][];
} {
  const next = random(seed);
  const nodes: Point[] = [];
  for (let i = 0; i < 7; i++) {
    const slot = i < 4 ? 60 + i * 85 : 830 + (i - 4) * 100;
    const x = slot + between(next, 0, 60);
    const y = i % 2 ? between(next, 70, 170) : between(next, 190, 330);
    nodes.push([n(x), n(y)]);
  }
  const links: [number, number][] = [
    [0, 1],
    [1, 2],
    [2, 3],
    [4, 5],
    [5, 6],
    [0, 2],
    [4, 6],
  ];
  return { nodes, links };
}

/** Where no star may land: the calm middle, and below the horizon. */
const calm = (x: number, y: number) => {
  const dx = (x - 600) / 300;
  const dy = (y - 250) / 150;
  return dx * dx + dy * dy < 1 || y > HORIZON - 130;
};

export function OpsSky(props: SceneProps) {
  const {
    seed = 1,
    label = 'A sky with a constellation of linked lights in its upper corners, over a glowing grid that runs to the horizon, where two signal lines cross the width.',
  } = props;
  const ids = useSceneIds('ops-sky', props.idPrefix);
  const p = paletteFor(props, 'night');
  const signal = series(subSeed(seed, 1), 450, 34);
  const echo = series(subSeed(seed, 2), 478, 22);
  const signalPath = smooth(signal);
  const { nodes, links } = constellation(subSeed(seed, 3));

  // The grid: lines across, closer together toward the horizon, and lines
  // that run out to the vanishing point.
  const across: number[] = [];
  for (let k = 1; k <= 7; k++)
    across.push(HORIZON + (k * k * (H - HORIZON)) / 49);
  const rays: number[] = [];
  for (let k = -10; k <= 10; k++) rays.push(VANISH_X + k * 150);

  return (
    <SceneFrame
      {...props}
      name="ops-sky"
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
            [0, p.glow, 0.3],
            [1, p.glow, 0],
          ]}
        />
        <Linear
          id={ids.id('area')}
          stops={[
            [0, p.glow, 0.22],
            [1, p.glow, 0],
          ]}
        />
        <Linear
          id={ids.id('floor')}
          stops={[
            [0, p.field[2], 0],
            [1, p.ink, 0.65],
          ]}
        />
        <Glow id={ids.id('glow')} blur={3} />
      </defs>

      <Stars
        seed={subSeed(seed, 4)}
        count={140}
        box={{ x: 0, y: 0, width: W, height: HORIZON }}
        palette={p}
        options={{ r: [0.5, 1.7], avoid: calm, spacing: 12 }}
      />

      <g stroke={p.glow} strokeOpacity={0.35} strokeWidth={1.2}>
        {links.map(([a, b]) => (
          <line
            key={`${a}-${b}`}
            x1={nodes[a][0]}
            y1={nodes[a][1]}
            x2={nodes[b][0]}
            y2={nodes[b][1]}
          />
        ))}
      </g>
      <g filter={ids.url('glow')}>
        {nodes.map(([x, y], i) => (
          <g key={`${x}-${y}`}>
            <circle
              className="bxs-pulse"
              style={{ animationDelay: `${n(i * 0.7)}s` }}
              cx={x}
              cy={y}
              r={i === 2 || i === 5 ? 6 : 4}
              fill={i === 2 ? p.warm : p.glow}
            />
            {i === 2 || i === 5 ? (
              <Sparkle x={x} y={y} size={16} color={p.pale} />
            ) : null}
          </g>
        ))}
      </g>

      <ellipse
        cx={VANISH_X}
        cy={HORIZON}
        rx={760}
        ry={150}
        fill={ids.url('horizon')}
      />
      <rect
        y={HORIZON}
        width={W}
        height={H - HORIZON}
        fill={ids.url('floor')}
      />
      <g stroke={p.glow} strokeOpacity={0.22} strokeWidth={1}>
        {across.map(y => (
          <line key={y} x1={0} y1={n(y)} x2={W} y2={n(y)} />
        ))}
        {rays.map(x => (
          <line
            key={x}
            x1={VANISH_X}
            y1={HORIZON}
            x2={n(VANISH_X + (x - VANISH_X) * 3)}
            y2={H}
          />
        ))}
      </g>
      <line
        x1={0}
        y1={HORIZON}
        x2={W}
        y2={HORIZON}
        stroke={p.glow}
        strokeOpacity={0.5}
        strokeWidth={1.5}
      />

      <path
        d={`${smooth(echo)}L${W + 20} ${HORIZON}L-20 ${HORIZON}Z`}
        fill={p.warm}
        opacity={0.08}
      />
      <path
        d={smooth(echo)}
        fill="none"
        stroke={p.warm}
        strokeOpacity={0.45}
        strokeWidth={2}
      />
      <path
        d={`${signalPath}L${W + 20} ${HORIZON}L-20 ${HORIZON}Z`}
        fill={ids.url('area')}
      />
      <g filter={ids.url('glow')}>
        <path
          d={signalPath}
          fill="none"
          stroke={p.glow}
          strokeWidth={3}
          strokeLinecap="round"
        />
        <path
          className="ops-sky-pulse"
          d={signalPath}
          fill="none"
          stroke={p.pale}
          strokeWidth={5}
          strokeLinecap="round"
          strokeDasharray="60 1600"
          strokeDashoffset={-700}
        />
      </g>
    </SceneFrame>
  );
}
