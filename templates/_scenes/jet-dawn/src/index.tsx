/**
 * Jet dawn: an airliner climbing out over a sea of clouds as the sun comes
 * up, for an airline's help center. The sun sits low on the right, half sunk
 * in the clouds, and through a gap in them a runway's lights show as two
 * dotted lines far below. The airliner is small and high, in the band above
 * where a centered headline sits, and its contrail falls away behind it
 * across the frame, soft enough to read words over. Everything sits in the
 * middle band a wide hero crops to. The airliner bobs, the runway's lights
 * run one after another, the sun's glow pulses and the near clouds drift.
 * The seed shapes the clouds and scatters the specks of light.
 */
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
  shade,
  subSeed,
  useSceneIds,
  type SceneProps,
} from '../scene-kit';

const W = 1200;
const H = 675;

/** The airliner: where it flies, how far it is tipped up, and its size. */
const JET = { x: 800, y: 192, climb: -14, scale: 0.66 };

/** The sun, low on the right. */
const SUN = { x: 900, y: 396, r: 46 };

/** The gap in the clouds the runway shows through. */
const GAP = { x: 330, y: 490, rx: 230, ry: 32 };

/** The contrail, from the airliner's tail back down across the frame. */
const CONTRAIL = 'M736.5 209.9L735.5 206.1L52.6 359.5L61.4 394.5Z';

const MOTION = [
  '.bxs-jet-dawn .jet-dawn-run{animation:jet-dawn-run 2.4s linear infinite}',
  '@keyframes jet-dawn-run{0%,100%{opacity:.35}20%{opacity:1}45%{opacity:.35}}',
].join('');

/** A bank of cloud: a row of puffs over a flat floor, as one path. */
function bank(
  rand: () => number,
  base: number,
  step: number,
  size: readonly [number, number]
): string {
  let d = `M-90 ${base}V${H + 10}H${W + 90}V${base}Z`;
  for (let x = -70; x <= W + 70; x += step) {
    const r = n(between(rand, size[0], size[1]));
    const cx = n(x + between(rand, -12, 12));
    const cy = n(base + between(rand, -6, 14));
    d += `M${n(cx - r)} ${cy}a${r} ${n(r * 0.62)} 0 1 0 ${n(r * 2)} 0a${r} ${n(r * 0.62)} 0 1 0 ${n(-r * 2)} 0Z`;
  }
  return d;
}

export function JetDawn(props: SceneProps) {
  const {
    seed = 1,
    label = 'An airliner climbing over a sea of clouds toward a low sun, trailing a long soft contrail, with a dotted line of runway lights far below.',
  } = props;
  const ids = useSceneIds('jet-dawn', props.idPrefix);
  const p = paletteFor(props, 'sunlit');
  const white = p.dark ? mix(p.pale, p.field[2], 0.35) : '#ffffff';
  // On a light sky, where white would not show: the contrail and specks in the sun's color.
  const lit = p.dark ? white : mix(p.warm, '#ffffff', 0.3);
  const cloud = mix(white, p.warm, p.dark ? 0.12 : 0.1);
  const under = mix(p.field[2], p.body[0], p.dark ? 0.25 : 0.3);
  // The ground through the gap, in the clouds' own shade so it reads as haze.
  const ground = p.dark
    ? mix(p.ink, p.body[2], 0.35)
    : mix(under, p.body[2], 0.55);
  const skin = p.dark ? mix(p.pale, p.body[0], 0.15) : '#ffffff';

  const far = bank(random(subSeed(seed, 1)), 430, 74, [50, 78]);
  const mid = bank(random(subSeed(seed, 2)), 462, 92, [58, 88]);
  const near = bank(random(subSeed(seed, 3)), 562, 104, [64, 92]);

  const speck = random(subSeed(seed, 4));
  const specks = Array.from({ length: 9 }, () => ({
    x: n(between(speck, 40, W - 40)),
    y: n(between(speck, 30, 330)),
    size: n(between(speck, 3, 6)),
  }));

  // The runway: two rows of lights closing toward the far end.
  const lights = Array.from({ length: 9 }, (_, i) => {
    const t = i / 8;
    return {
      x: n(GAP.x - 150 + t * 290),
      near: n(GAP.y + 10 - t * 14),
      far: n(GAP.y + 1 - t * 9),
      r: n(2.6 - t * 1.2),
    };
  });

  return (
    <SceneFrame
      {...props}
      name="jet-dawn"
      width={W}
      height={H}
      label={label}
      motion={MOTION}
    >
      <Field ids={ids} palette={p} width={W} height={H} />
      <defs>
        <Radial
          id={ids.id('sunlight')}
          stops={[
            [0, p.warm, p.dark ? 0.55 : 0.7],
            [0.4, p.warm, 0.22],
            [1, p.warm, 0],
          ]}
        />
        <Radial
          id={ids.id('sun')}
          stops={[
            [0, mix(p.warm, '#ffffff', 0.75)],
            [0.7, mix(p.warm, '#ffffff', 0.4)],
            [1, p.warm],
          ]}
        />
        <Linear
          id={ids.id('cloud')}
          stops={[
            [0, cloud],
            [0.35, mix(cloud, under, 0.45)],
            [1, under],
          ]}
        />
        <Linear
          id={ids.id('trail')}
          from={[1, 0]}
          to={[0, 1]}
          stops={[
            [0, lit, 0.8],
            [0.5, lit, 0.4],
            [1, lit, 0],
          ]}
        />
        <Linear
          id={ids.id('skin')}
          stops={[
            [0, skin],
            [0.55, skin],
            [1, mix(skin, p.body[1], 0.4)],
          ]}
        />
        <Radial
          id={ids.id('gap')}
          stops={[
            [0, ground, 0.92],
            [0.7, ground, 0.7],
            [1, ground, 0],
          ]}
        />
        <Glow id={ids.id('glow')} blur={3} strength={1.3} />
        <filter
          id={ids.id('haze')}
          x="-10%"
          y="-30%"
          width="120%"
          height="160%"
        >
          <feGaussianBlur stdDeviation="5" />
        </filter>
      </defs>

      {/* The sun's light across the sky. */}
      <ellipse
        className="bxs-pulse"
        cx={SUN.x}
        cy={SUN.y}
        rx={520}
        ry={330}
        fill={ids.url('sunlight')}
      />
      {specks.map((s, i) => (
        <Sparkle
          key={i}
          x={s.x}
          y={s.y}
          size={s.size}
          color={p.dark ? p.pale : p.warm}
          className="bxs-twinkle"
          delay={n(i * 0.5)}
        />
      ))}

      {/* The contrail. */}
      <path d={CONTRAIL} fill={ids.url('trail')} filter={ids.url('haze')} />

      {/* The sun, and the far clouds it sinks into. */}
      <circle cx={SUN.x} cy={SUN.y} r={SUN.r} fill={ids.url('sun')} />
      <path d={far} fill={ids.url('cloud')} opacity={0.9} />

      <path d={mid} fill={ids.url('cloud')} />
      {/* The runway, through a gap in the clouds. */}
      <ellipse
        cx={GAP.x}
        cy={GAP.y}
        rx={GAP.rx}
        ry={GAP.ry}
        fill={ids.url('gap')}
      />
      <g filter={ids.url('glow')}>
        {lights.map((light, i) => (
          <g
            key={i}
            className="jet-dawn-run"
            style={{ animationDelay: `${n(i * 0.24)}s` }}
            fill={
              i === 8 ? p.glow : mix(p.warm, '#ffffff', p.dark ? 0.35 : 0.7)
            }
          >
            <circle cx={light.x} cy={light.near} r={light.r} />
            <circle cx={light.x} cy={light.far} r={light.r} />
          </g>
        ))}
      </g>

      {/* The nearer clouds. */}
      <ellipse
        cx={SUN.x}
        cy={SUN.y + 94}
        rx={420}
        ry={110}
        fill={ids.url('sunlight')}
        opacity={0.4}
      />
      <g className="bxs-drift">
        <path d={near} fill={ids.url('cloud')} />
      </g>

      {/* The airliner. */}
      <g
        transform={`translate(${JET.x} ${JET.y}) rotate(${JET.climb}) scale(${JET.scale})`}
      >
        <g className="bxs-bob">
          <path
            d="M14 -10L-14 -40H0L40 -12Z"
            fill={mix(skin, p.body[1], 0.45)}
          />
          <path
            d="M-92 -8L-120 -52H-98L-62 -13Z"
            fill={p.glow}
            {...rim(p.ink, 1.5, 0.25)}
          />
          <path
            d="M-100 0C-100 -10 -80 -13 -60 -13H60C84 -13 100 -4 104 2C98 9 84 12 60 12H-70C-90 10 -100 6 -100 0Z"
            fill={ids.url('skin')}
            {...rim(p.dark ? p.glow : p.ink, 1.5, p.dark ? 0.7 : 0.3)}
          />
          <path
            d="M-98 3H96"
            stroke={p.glow}
            strokeWidth={2.5}
            strokeLinecap="round"
          />
          <g fill={mix(p.ink, p.body[1], 0.3)}>
            {[-56, -44, -32, -20, -8, 4, 16, 28, 40, 52].map(x => (
              <rect key={x} x={x} y={-7} width={5} height={5} rx={1.5} />
            ))}
            <path d="M74 -9Q88 -8 94 -3H74Z" />
          </g>
          <path d="M-90 2L-122 -6H-104L-74 2Z" fill={shade(skin, -0.12)} />
          <rect
            x={-26}
            y={18}
            width={30}
            height={12}
            rx={6}
            fill={mix(skin, p.body[1], 0.35)}
            {...rim(p.ink, 1, 0.25)}
          />
          <path
            d="M-4 4L-52 46H-30L32 6Z"
            fill={shade(skin, -0.08)}
            {...rim(p.dark ? p.glow : p.ink, 1.5, p.dark ? 0.6 : 0.3)}
          />
        </g>
      </g>
    </SceneFrame>
  );
}
