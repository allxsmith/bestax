/**
 * Rain garden: a windowsill with a sprout in a pot, and a small rain cloud
 * of its own floating over it. The cloud's drops fall into the pot, a
 * watering can and a little succulent stand either side, hills roll past
 * the window behind, and seeds of light drift in the air. The sprout is the
 * scene's hero: it sways as the rain lands, and its leaves carry the rim.
 *
 * Everything sits in the middle of the frame, so a box of another shape at
 * `fit="cover"`, a tall panel or a low band on a phone, keeps the cloud, the
 * rain and the pot and trims the window's frame and the wall. The seed
 * shapes the cloud, times the drops and scatters the lights.
 */
import type { CSSProperties } from 'react';
import {
  Field,
  Glow,
  Linear,
  Radial,
  SceneFrame,
  Sparkle,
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
  type SceneProps,
} from '../scene-kit';

const W = 800;
const H = 600;

/** The top of the sill, where everything stands. */
const SILL = 470;

/** The window's glass. */
const GLASS = { x: 96, y: 44, width: 608, height: SILL - 44 };

/** The cloud's middle, and the pot's: the rain falls from one to the other. */
const CLOUD = { x: 400, y: 150 };
const POT = { x: 400, top: 392 };

/** The plants' own green and the pot's own clay, which every palette starts from. */
const LEAF = '#58b368';
const CLAY = '#d9825b';

const MOTION = [
  '.bxs-rain-garden .rain-garden-drop{animation:rain-garden-drop 1.8s linear infinite}',
  // Each drop rests somewhere on its way down, and falls the whole way from there.
  '@keyframes rain-garden-drop{0%{transform:translateY(var(--rain-garden-from));opacity:0}10%{opacity:1}',
  '92%{opacity:1}100%{transform:translateY(var(--rain-garden-to));opacity:0}}',
  '.bxs-rain-garden .rain-garden-sway{animation:rain-garden-sway 5s ease-in-out infinite;',
  'transform-box:fill-box;transform-origin:50% 100%}',
  '@keyframes rain-garden-sway{0%,100%{transform:rotate(-2.5deg)}50%{transform:rotate(2.5deg)}}',
  '.bxs-rain-garden .rain-garden-ripple{animation:rain-garden-ripple 1.8s ease-out infinite;',
  'transform-box:fill-box;transform-origin:center}',
  '@keyframes rain-garden-ripple{0%{transform:scale(.4);opacity:.9}100%{transform:scale(1.25);opacity:0}}',
].join('');

/** A raindrop with its point up, `size` tall, its middle at (x, y). */
const drop = (x: number, y: number, size: number) =>
  `M${n(x)} ${n(y - size * 0.6)}` +
  `C${n(x + size * 0.1)} ${n(y - size * 0.25)} ${n(x + size * 0.36)} ${n(y)} ${n(x + size * 0.36)} ${n(y + size * 0.12)}` +
  `A${n(size * 0.36)} ${n(size * 0.36)} 0 1 1 ${n(x - size * 0.36)} ${n(y + size * 0.12)}` +
  `C${n(x - size * 0.36)} ${n(y)} ${n(x - size * 0.1)} ${n(y - size * 0.25)} ${n(x)} ${n(y - size * 0.6)}Z`;

/** A leaf rising from the origin, `length` long and bowed to one side by `bow`. */
function leafPath(length: number, bow: number) {
  return (
    `M0 0C${n(bow)} ${n(-length * 0.3)} ${n(bow)} ${n(-length * 0.75)} 0 ${-length}` +
    `C${n(-bow * 0.35)} ${n(-length * 0.7)} ${n(-bow * 0.35)} ${n(-length * 0.3)} 0 0Z`
  );
}

export function RainGarden(props: SceneProps) {
  const p = paletteFor(props, 'day');
  const ids = useSceneIds('rain-garden', props.idPrefix);
  const seed = props.seed ?? 1;
  const label =
    props.label ??
    'A small rain cloud over a sprout in a pot on a windowsill, its drops falling into the pot, beside a watering can and a succulent, with seeds of light drifting.';

  const leaf = mix(LEAF, p.glow, 0.18);
  const clay = mix(CLAY, p.warm, 0.2);
  const wall = p.dark
    ? mix(p.field[1], p.body[2], 0.4)
    : mix(p.field[1], p.body[0], 0.14);
  const trim = p.dark ? shade(wall, 0.22) : mix(p.pale, wall, 0.15);
  const sill = p.dark ? shade(wall, 0.32) : p.pale;
  const hill = p.dark
    ? mix(p.field[2], p.ink, 0.35)
    : mix(mix(LEAF, p.pale, 0.45), p.glow, 0.12);
  const cloud = p.dark
    ? ([mix(p.pale, p.body[0], 0.22), mix(p.pale, p.body[1], 0.55)] as const)
    : ([mix(p.pale, p.body[1], 0.16), mix(p.pale, p.body[1], 0.5)] as const);
  const water = p.dark
    ? mix(p.glow, p.pale, 0.35)
    : mix(p.glow, p.body[0], 0.45);
  const tin = p.dark ? p.body[0] : p.body[1];

  // The cloud: a flat foot under four puffs, the middle two sized by the seed.
  const cloudNext = random(subSeed(seed, 1));
  const puffs = [n(between(cloudNext, 47, 58)), n(between(cloudNext, 47, 58))];
  const cloudPath =
    `M${CLOUD.x - 118} ${CLOUD.y + 44}` +
    `A36 36 0 1 1 ${CLOUD.x - 100} ${CLOUD.y - 12}` +
    `A${puffs[0]} ${puffs[0]} 0 0 1 ${CLOUD.x - 22} ${CLOUD.y - 50}` +
    `A${puffs[1]} ${puffs[1]} 0 0 1 ${CLOUD.x + 66} ${CLOUD.y - 34}` +
    `A44 44 0 1 1 ${CLOUD.x + 112} ${CLOUD.y + 44}Z`;

  const dropNext = random(subSeed(seed, 2));
  const drops = [0, 1, 2, 3, 4, 5, 6].map(i => ({
    x: n(CLOUD.x - 54 + i * 18 + between(dropNext, -3, 3)),
    y: n(between(dropNext, 240, 345)),
    size: n(between(dropNext, 15, 22)),
    delay: n(-between(dropNext, 0, 1.8)),
  }));

  const lights = scatter(
    subSeed(seed, 3),
    16,
    { x: 130, y: 70, width: 540, height: 360 },
    {
      r: [3, 7],
      spacing: 70,
      avoid: (x, y) =>
        (x > 270 && x < 530 && y > 60) || (y > 380 && x > 200 && x < 660),
    }
  );

  return (
    <SceneFrame
      {...props}
      name="rain-garden"
      width={W}
      height={H}
      label={label}
      motion={MOTION}
    >
      <defs>
        <Linear
          id={ids.id('cloud')}
          stops={[
            [0, cloud[0]],
            [1, cloud[1]],
          ]}
        />
        <Linear
          id={ids.id('pot')}
          from={[0, 0]}
          to={[1, 0]}
          stops={[
            [0, shade(clay, 0.12)],
            [0.55, clay],
            [1, shade(clay, -0.25)],
          ]}
        />
        <Linear
          id={ids.id('tin')}
          from={[0, 0]}
          to={[1, 0]}
          stops={[
            [0, shade(tin, 0.2)],
            [1, shade(tin, -0.2)],
          ]}
        />
        <Linear
          id={ids.id('leaf')}
          from={[0, 1]}
          to={[1, 0]}
          stops={[
            [0, shade(leaf, -0.2)],
            [1, shade(leaf, 0.2)],
          ]}
        />
        <Radial
          id={ids.id('sun')}
          stops={[
            [0, p.warm, p.dark ? 0.5 : 0.6],
            [0.5, p.warm, 0.16],
            [1, p.warm, 0],
          ]}
        />
        <Glow id={ids.id('glow')} blur={5} strength={1.4} />
        <clipPath id={ids.id('glass')}>
          <rect
            x={GLASS.x}
            y={GLASS.y}
            width={GLASS.width}
            height={GLASS.height}
            rx={10}
          />
        </clipPath>
      </defs>

      {/* The wall, and the sky in the window. */}
      <rect width={W} height={H} fill={wall} />
      <g clipPath={ids.url('glass')}>
        <Field ids={ids} palette={p} width={W} height={H} />
        <ellipse cx={560} cy={150} rx={230} ry={210} fill={ids.url('sun')} />
        <circle
          cx={560}
          cy={150}
          r={38}
          fill={mix(p.warm, p.pale, 0.35)}
          opacity={0.9}
        />
        <path
          d={`M${GLASS.x} 400C210 350 300 392 420 372S620 350 ${GLASS.x + GLASS.width} 384V${SILL}H${GLASS.x}Z`}
          fill={hill}
          opacity={0.7}
        />
        <path
          d={`M${GLASS.x} 432C230 404 330 440 470 418S640 420 ${GLASS.x + GLASS.width} 408V${SILL}H${GLASS.x}Z`}
          fill={shade(hill, -0.14)}
        />
      </g>
      <path
        d={`M${GLASS.x + GLASS.width / 2} ${GLASS.y}V${SILL}`}
        stroke={trim}
        strokeWidth={8}
      />
      <rect
        x={GLASS.x}
        y={GLASS.y}
        width={GLASS.width}
        height={GLASS.height}
        rx={10}
        fill="none"
        stroke={trim}
        strokeWidth={16}
      />
      <rect
        x={GLASS.x - 8}
        y={GLASS.y - 8}
        width={GLASS.width + 16}
        height={GLASS.height + 16}
        rx={16}
        fill="none"
        stroke={p.ink}
        strokeOpacity={p.dark ? 0.3 : 0.1}
        strokeWidth={1.5}
      />

      {/* The sill. */}
      <rect
        y={SILL + 26}
        width={W}
        height={H - SILL - 26}
        fill={shade(wall, p.dark ? -0.18 : -0.06)}
      />
      <rect y={SILL} width={W} height={26} fill={sill} />
      <rect
        y={SILL + 26}
        width={W}
        height={10}
        fill={p.ink}
        opacity={p.dark ? 0.35 : 0.12}
      />
      <rect
        y={SILL}
        width={W}
        height={3}
        fill={p.pale}
        opacity={p.dark ? 0.2 : 0.9}
      />

      {/* Seeds of light. */}
      {lights.map((s, i) => (
        <g
          key={i}
          className={i % 2 ? 'bxs-bob' : 'bxs-twinkle'}
          style={{ animationDelay: `${n(-s.delay)}s` }}
        >
          <Sparkle
            x={s.x}
            y={s.y}
            size={s.r}
            color={s.tint > 0.5 ? p.warm : p.glow}
          />
        </g>
      ))}

      {/* The succulent, in its little pot. */}
      <ellipse
        cx={236}
        cy={SILL + 2}
        rx={46}
        ry={6}
        fill={p.ink}
        opacity={0.14}
      />
      {[-48, -24, 0, 24, 48].map((angle, i) => (
        <g key={angle} transform={`translate(236 426) rotate(${angle})`}>
          <path
            d={leafPath(i === 2 ? 46 : 40, 15)}
            fill={i % 2 ? shade(leaf, -0.16) : leaf}
          />
        </g>
      ))}
      <path
        d="M204 424H268L262 464Q261 470 255 470H217Q211 470 210 464Z"
        fill={ids.url('tin')}
      />
      <rect
        x={200}
        y={418}
        width={72}
        height={11}
        rx={4}
        fill={shade(tin, 0.28)}
      />

      {/* The watering can. */}
      <ellipse
        cx={572}
        cy={SILL + 2}
        rx={70}
        ry={7}
        fill={p.ink}
        opacity={0.14}
      />
      <path
        d="M604 412C646 396 652 446 606 452"
        fill="none"
        stroke={shade(tin, -0.1)}
        strokeWidth={9}
        strokeLinecap="round"
      />
      <path d="M540 424L500 388L490 398L536 446Z" fill={shade(tin, -0.05)} />
      <path d="M484 382L506 404L494 410L478 392Z" fill={shade(tin, 0.2)} />
      <path
        d="M536 398H610V458Q610 470 598 470H548Q536 470 536 458Z"
        fill={ids.url('tin')}
        {...rim(p.pale, 1.5, 0.35)}
      />
      <rect
        x={532}
        y={392}
        width={82}
        height={11}
        rx={5}
        fill={shade(tin, 0.28)}
      />
      <path
        d="M550 420V452"
        stroke={p.pale}
        strokeOpacity={0.35}
        strokeWidth={5}
        strokeLinecap="round"
      />

      {/* The rain, and the cloud it falls from. */}
      {drops.map((d, i) => (
        <path
          key={i}
          className="rain-garden-drop"
          style={
            {
              animationDelay: `${d.delay}s`,
              '--rain-garden-from': `${n(CLOUD.y + 44 - d.y)}px`,
              '--rain-garden-to': `${n(POT.top - d.y)}px`,
            } as CSSProperties
          }
          d={drop(d.x, d.y, d.size)}
          fill={water}
          opacity={0.9}
        />
      ))}
      <g className="bxs-bob">
        <ellipse
          cx={CLOUD.x}
          cy={CLOUD.y + 12}
          rx={170}
          ry={84}
          fill={p.pale}
          opacity={p.dark ? 0.1 : 0.5}
          filter={ids.url('glow')}
        />
        <path
          d={cloudPath}
          fill={ids.url('cloud')}
          {...rim(p.dark ? p.glow : p.body[1], 2, p.dark ? 0.5 : 0.3)}
        />
        <path
          d={`M${CLOUD.x - 62} ${CLOUD.y - 34}Q${CLOUD.x - 40} ${CLOUD.y - 56} ${CLOUD.x - 12} ${CLOUD.y - 58}`}
          fill="none"
          stroke={p.pale}
          strokeOpacity={0.7}
          strokeWidth={6}
          strokeLinecap="round"
        />
      </g>

      {/* The sprout in its pot. */}
      <ellipse
        cx={POT.x}
        cy={SILL + 3}
        rx={86}
        ry={8}
        fill={p.ink}
        opacity={0.16}
      />
      <g className="rain-garden-sway">
        <path
          d={`M${POT.x} ${POT.top + 6}C${POT.x - 6} ${POT.top - 30} ${POT.x + 6} ${POT.top - 60} ${POT.x} ${POT.top - 96}`}
          fill="none"
          stroke={shade(leaf, -0.2)}
          strokeWidth={8}
          strokeLinecap="round"
        />
        <path
          d={`M${POT.x} ${POT.top - 58}C${POT.x - 26} ${POT.top - 104} ${POT.x - 78} ${POT.top - 106} ${POT.x - 92} ${POT.top - 84}C${POT.x - 70} ${POT.top - 54} ${POT.x - 30} ${POT.top - 46} ${POT.x} ${POT.top - 58}Z`}
          fill={ids.url('leaf')}
          {...rim(p.glow, 2, 0.55)}
        />
        <path
          d={`M${POT.x} ${POT.top - 76}C${POT.x + 22} ${POT.top - 128} ${POT.x + 70} ${POT.top - 138} ${POT.x + 90} ${POT.top - 118}C${POT.x + 72} ${POT.top - 84} ${POT.x + 32} ${POT.top - 68} ${POT.x} ${POT.top - 76}Z`}
          fill={ids.url('leaf')}
          {...rim(p.glow, 2, 0.55)}
        />
        <path
          d={`M${POT.x - 8} ${POT.top - 62}Q${POT.x - 46} ${POT.top - 84} ${POT.x - 76} ${POT.top - 86}M${POT.x + 8} ${POT.top - 82}Q${POT.x + 44} ${POT.top - 108} ${POT.x + 74} ${POT.top - 116}`}
          fill="none"
          stroke={p.pale}
          strokeOpacity={0.45}
          strokeWidth={2.5}
          strokeLinecap="round"
        />
        <path
          d={`M${POT.x} ${POT.top - 96}C${POT.x - 12} ${POT.top - 112} ${POT.x - 8} ${POT.top - 130} ${POT.x + 4} ${POT.top - 138}C${POT.x + 14} ${POT.top - 124} ${POT.x + 12} ${POT.top - 108} ${POT.x} ${POT.top - 96}Z`}
          fill={shade(leaf, 0.22)}
        />
      </g>
      <path
        d={`M${POT.x - 60} ${POT.top + 8}H${POT.x + 60}L${POT.x + 48} ${SILL - 8}Q${POT.x + 46} ${SILL} ${POT.x + 38} ${SILL}H${POT.x - 38}Q${POT.x - 46} ${SILL} ${POT.x - 48} ${SILL - 8}Z`}
        fill={ids.url('pot')}
      />
      <ellipse
        cx={POT.x}
        cy={POT.top + 4}
        rx={62}
        ry={9}
        fill={mix(p.ink, clay, 0.35)}
      />
      <ellipse
        cx={POT.x}
        cy={POT.top + 4}
        rx={40}
        ry={5}
        fill="none"
        stroke={water}
        strokeWidth={2}
        opacity={0.7}
        className="rain-garden-ripple"
      />
      <path
        d={`M${POT.x - 68} ${POT.top + 4}A68 10 0 0 0 ${POT.x + 68} ${POT.top + 4}V${POT.top + 18}A68 10 0 0 1 ${POT.x - 68} ${POT.top + 18}Z`}
        fill={shade(clay, 0.16)}
      />
      <path
        d={`M${POT.x - 40} ${POT.top + 40}V${SILL - 18}`}
        stroke={p.pale}
        strokeOpacity={0.3}
        strokeWidth={6}
        strokeLinecap="round"
      />
    </SceneFrame>
  );
}
