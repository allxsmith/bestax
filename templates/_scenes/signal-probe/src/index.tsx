/**
 * Signal probe: a small probe adrift over the curve of a world, for a page
 * that has gone missing or a service that is away. It floats in the middle
 * of the sky, tilted, a dish on its back and a panel out on each side, and
 * rings of signal leave its mast for a world that isn't answering. Its
 * orbit is a dashed line behind it, and the lights of the ground run along
 * the world's edge below. The probe is the scene's hero: it bobs, its
 * signal goes out ring after ring and its lamp blinks, and its trick, in a
 * SceneButton, sends one wide ping out across the sky. It sits in the
 * middle with calm sky round it, so a tall box and a short one both keep it
 * whole. The seed scatters the stars and the lights on the ground.
 */
import {
  Field,
  Glow,
  Linear,
  Radial,
  SceneFrame,
  Stars,
  mix,
  n,
  paletteFor,
  polar,
  pt,
  rim,
  roundRect,
  scatter,
  shade,
  subSeed,
  useSceneIds,
  type Palette,
  type SceneProps,
} from '../scene-kit';

const W = 1200;
const H = 675;

/** Where the probe floats, and how far it leans. */
const PROBE = { x: 600, y: 300, tilt: -16 };

/** The world below: a circle so wide only its top shows. */
const WORLD = { x: 600, y: 1560, r: 1010 };

/** How far the world's air reaches above its edge, thinning to nothing. */
const AIR = 70;

/** The top of the probe's mast, in its own units, where its signal leaves. */
const MAST: readonly [number, number] = [0, -92];

const MOTION = [
  '.bxs-signal-probe .signal-probe-wave{animation:signal-probe-wave 3s ease-out infinite}',
  '.bxs-signal-probe .signal-probe-blink{animation:signal-probe-blink 1.5s steps(1,end) infinite}',
  '.bxs-signal-probe .signal-probe-ping{transform-box:fill-box;transform-origin:center}',
  '@keyframes signal-probe-wave{0%,100%{opacity:.15}30%{opacity:1}}',
  '@keyframes signal-probe-blink{0%,100%{opacity:1}50%{opacity:.25}}',
  '[data-trick] .bxs-signal-probe .signal-probe-ping{animation:signal-probe-ping 1.4s ease-out}',
  '@keyframes signal-probe-ping{0%{opacity:0;transform:scale(.15)}20%{opacity:1}',
  '100%{opacity:0;transform:scale(1)}}',
].join('');

/** An arc of signal `radius` from the mast, opening up and away from it. */
const wave = (radius: number) => {
  const from = polar(MAST[0], MAST[1], radius, -138);
  const to = polar(MAST[0], MAST[1], radius, -42);
  return `M${pt(from)}A${n(radius)} ${n(radius)} 0 0 1 ${pt(to)}`;
};

/** One of the probe's panels, its inner edge at `x`, reaching `side` (1 or -1) outward. */
function Panel({
  x,
  side,
  fill,
  p,
}: {
  x: number;
  side: 1 | -1;
  fill: string;
  p: Palette;
}) {
  const near = x + side * 26;
  const left = side === 1 ? near : near - 118;
  return (
    <g>
      <path
        d={`M${x} 0H${near}`}
        stroke={mix(p.pale, p.body[1], 0.5)}
        strokeWidth={5}
        strokeLinecap="round"
      />
      <path
        d={roundRect(left, -30, 118, 60, 5)}
        fill={fill}
        {...rim(p.glow, 1.5, 0.6)}
      />
      <g stroke={p.pale} strokeOpacity={0.3} strokeWidth={1.2}>
        <path
          d={`M${left + 30} -30V30M${left + 59} -30V30M${left + 88} -30V30M${left} 0H${left + 118}`}
        />
      </g>
    </g>
  );
}

export function SignalProbe(props: SceneProps) {
  const {
    seed = 1,
    label = 'A small probe with a dish and two panels adrift over the curve of a world, sending rings of signal out among the stars.',
  } = props;
  const ids = useSceneIds('signal-probe', props.idPrefix);
  const p = paletteFor(props, 'night');
  // Stars are specks of light on a deep sky, and of the body color on a light one.
  const sky: Palette = p.dark ? p : { ...p, pale: p.body[0], warm: p.body[1] };
  const metal = mix(p.pale, p.body[0], 0.3);
  const ground = p.dark
    ? mix(p.body[2], p.ink, 0.45)
    : mix(p.body[1], p.field[1], 0.35);

  // The ground's lights: specks along the world's edge, a little inside it.
  const lights = scatter(
    subSeed(seed, 2),
    60,
    { x: 20, y: 556, width: W - 40, height: 110 },
    {
      r: [0.9, 2.2],
      spacing: 20,
      avoid: (x, y) => {
        const dx = x - WORLD.x;
        const dy = y - WORLD.y;
        return dx * dx + dy * dy > (WORLD.r - 10) * (WORLD.r - 10);
      },
    }
  );

  const awayFromProbe = (x: number, y: number) => {
    const dx = (x - PROBE.x) / 240;
    const dy = (y - (PROBE.y - 30)) / 190;
    return dx * dx + dy * dy < 1;
  };

  return (
    <SceneFrame
      {...props}
      name="signal-probe"
      width={W}
      height={H}
      label={label}
      motion={MOTION}
    >
      <Field ids={ids} palette={p} width={W} height={H} />
      <defs>
        <Linear
          id={ids.id('world')}
          stops={[
            [0, shade(ground, p.dark ? 0.12 : 0)],
            [0.12, ground],
            [1, mix(ground, p.ink, p.dark ? 0.5 : 0.2)],
          ]}
        />
        <Radial
          id={ids.id('air')}
          stops={[
            [WORLD.r / (WORLD.r + AIR), p.glow, p.dark ? 0.42 : 0.3],
            [1, p.glow, 0],
          ]}
        />
        <Radial
          id={ids.id('halo')}
          stops={[
            [0, p.glow, p.dark ? 0.3 : 0.22],
            [1, p.glow, 0],
          ]}
        />
        <Linear
          id={ids.id('hull')}
          stops={[
            [0, shade(metal, 0.25)],
            [0.55, metal],
            [1, mix(metal, p.body[2], 0.55)],
          ]}
        />
        <Linear
          id={ids.id('panel')}
          from={[0, 0]}
          to={[1, 1]}
          stops={[
            [0, p.body[0]],
            [1, p.body[2]],
          ]}
        />
        <Linear
          id={ids.id('dish')}
          stops={[
            [0, shade(metal, 0.3)],
            [1, mix(metal, p.body[1], 0.5)],
          ]}
        />
        <Radial
          id={ids.id('lamp')}
          stops={[
            [0, p.warm, 0.8],
            [0.4, p.warm, 0.35],
            [1, p.warm, 0],
          ]}
        />
        <Glow id={ids.id('soft')} blur={2} strength={1.2} />
      </defs>

      <Stars
        seed={subSeed(seed, 1)}
        count={110}
        box={{ x: 0, y: 0, width: W, height: 540 }}
        palette={sky}
        options={{ r: [0.6, 2], spacing: 26, avoid: awayFromProbe }}
      />

      {/* The orbit the probe has left, and the halo round it. */}
      <circle
        cx={WORLD.x}
        cy={WORLD.y}
        r={WORLD.y - PROBE.y - 6}
        fill="none"
        stroke={p.glow}
        strokeOpacity={p.dark ? 0.35 : 0.5}
        strokeWidth={1.5}
        strokeDasharray="3 11"
        strokeLinecap="round"
      />
      <circle
        className="bxs-pulse"
        cx={PROBE.x}
        cy={PROBE.y}
        r={230}
        fill={ids.url('halo')}
      />

      {/* The world below, its air and the lights of the ground. */}
      <circle
        cx={WORLD.x}
        cy={WORLD.y}
        r={WORLD.r + AIR}
        fill={ids.url('air')}
      />
      <circle
        cx={WORLD.x}
        cy={WORLD.y}
        r={WORLD.r}
        fill={ids.url('world')}
        {...rim(p.glow, 2.5, 0.75)}
        filter={ids.url('soft')}
      />
      <g fill={p.dark ? p.warm : p.pale}>
        {lights.map((s, i) => (
          <circle
            key={i}
            className={i % 3 === 0 ? 'bxs-twinkle' : undefined}
            style={i % 3 === 0 ? { animationDelay: `${s.delay}s` } : undefined}
            cx={s.x}
            cy={s.y}
            r={s.r}
            fillOpacity={n(0.5 + s.tint * 0.5)}
          />
        ))}
      </g>

      {/* The ping the trick sends, wide across the sky. */}
      <g className="signal-probe-ping" opacity={0}>
        {[250, 190, 130].map(r => (
          <circle
            key={r}
            cx={PROBE.x}
            cy={PROBE.y}
            r={r}
            fill="none"
            stroke={p.glow}
            strokeWidth={3}
            strokeOpacity={0.85}
            filter={ids.url('soft')}
          />
        ))}
      </g>

      {/* The probe. */}
      <g className="bxs-bob">
        <g transform={`translate(${PROBE.x} ${PROBE.y}) rotate(${PROBE.tilt})`}>
          {/* Its signal, ring after ring from the mast. */}
          <g
            fill="none"
            stroke={p.glow}
            strokeLinecap="round"
            filter={ids.url('soft')}
          >
            {[30, 52, 74].map((r, i) => (
              <path
                key={r}
                className="signal-probe-wave"
                style={{ animationDelay: `${n(i * 0.45)}s` }}
                d={wave(r)}
                strokeWidth={n(4 - i * 0.6)}
                strokeOpacity={n(0.95 - i * 0.25)}
              />
            ))}
          </g>

          <Panel x={-52} side={-1} fill={ids.url('panel')} p={p} />
          <Panel x={52} side={1} fill={ids.url('panel')} p={p} />

          {/* The dish on its back, and the mast with its lamp. */}
          <path
            d={`M0 -38V${MAST[1] + 6}`}
            stroke={metal}
            strokeWidth={4}
            strokeLinecap="round"
          />
          <path
            d="M-40 -70Q0 -26 40 -70Q0 -58 -40 -70Z"
            fill={ids.url('dish')}
            {...rim(p.glow, 1.5, 0.7)}
          />
          <g className="signal-probe-blink">
            <circle cx={MAST[0]} cy={MAST[1]} r={18} fill={ids.url('lamp')} />
            <circle cx={MAST[0]} cy={MAST[1]} r={6} fill={p.warm} />
          </g>

          {/* Its hull: a rounded body, a gauge of signal with two bars left, and a nozzle. */}
          <path d="M-20 38H20L28 56H-28Z" fill={mix(metal, p.body[2], 0.6)} />
          <path
            d={roundRect(-52, -40, 104, 80, 22)}
            fill={ids.url('hull')}
            {...rim(p.glow, 2.5, 0.8)}
          />
          <path
            d={roundRect(-34, -16, 68, 34, 10)}
            fill={mix(p.ink, p.body[2], 0.35)}
          />
          {[8, 13, 18, 23].map((h, i) => (
            <rect
              key={h}
              x={-22 + i * 12}
              y={11 - h}
              width={7}
              height={h}
              rx={2}
              fill={i < 2 ? p.glow : p.pale}
              opacity={i < 2 ? 1 : 0.22}
            />
          ))}
          <path
            d="M-36 -28Q-30 -34 -8 -34"
            fill="none"
            stroke={p.pale}
            strokeOpacity={0.6}
            strokeWidth={3}
            strokeLinecap="round"
          />
        </g>
      </g>
    </SceneFrame>
  );
}
