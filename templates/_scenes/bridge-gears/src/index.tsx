/**
 * Bridge gears: a teaspoon caught between the cog wheels that turn a bridge,
 * under its girders, in the light of a lamp. The spoon is in the middle of the
 * frame, so a square crop keeps it. The seed places the dust in the light.
 */
import {
  Field,
  Linear,
  Radial,
  SceneFrame,
  Sparkle,
  cos,
  mix,
  n,
  paletteFor,
  rad,
  random,
  rim,
  shade,
  sin,
  subSeed,
  useSceneIds,
  type SceneProps,
} from '../scene-kit';
const W = 1200;
const H = 675;
const LABEL =
  'A teaspoon caught between two great cog wheels under a bridge, beneath a hanging lamp.';

/** A cog wheel's outline. */
const gear = (
  cx: number,
  cy: number,
  r: number,
  teeth: number,
  tooth: number,
  turn: number
) => {
  const pts: string[] = [];
  const step = 360 / teeth;
  for (let i = 0; i < teeth; i++)
    for (const [k, rr] of [
      [0, r],
      [0.2, r + tooth],
      [0.48, r + tooth],
      [0.68, r],
    ] as const) {
      const a = rad(turn + (i + k) * step);
      pts.push(`${n(cx + rr * cos(a))} ${n(cy + rr * sin(a))}`);
    }
  return `M${pts.join('L')}Z`;
};
export function BridgeGears(props: SceneProps) {
  const { seed = 1, label = LABEL } = props;
  const ids = useSceneIds('bridge-gears', props.idPrefix);
  const p = paletteFor(props, 'slate');
  const brass = mix(p.warm, '#a8702a', 0.5),
    iron = mix(p.body[1], '#56616b', 0.55),
    red = '#b8432e';
  const dust = random(subSeed(seed, 1));
  const wheel = (
    cx: number,
    cy: number,
    r: number,
    teeth: number,
    tooth: number,
    turn: number,
    fill: string,
    spokes: number,
    key: string
  ) => (
    <g key={key}>
      <path
        d={gear(cx + 9, cy + 14, r, teeth, tooth, turn)}
        fill={p.ink}
        opacity={0.45}
      />
      <path
        d={gear(cx, cy, r, teeth, tooth, turn)}
        fill={ids.url(key)}
        {...rim(shade(fill, 0.45), 2, 0.6)}
      />
      <circle cx={cx} cy={cy} r={n(r * 0.82)} fill={shade(fill, -0.34)} />
      <circle cx={cx} cy={cy} r={n(r * 0.74)} fill={shade(p.field[0], -0.1)} />
      {Array.from({ length: spokes }, (_, i) => {
        const a = rad(turn + 14 + (360 * i) / spokes);
        return (
          <path
            key={i}
            d={`M${n(cx + r * 0.16 * cos(a))} ${n(cy + r * 0.16 * sin(a))}L${n(cx + r * 0.78 * cos(a))} ${n(cy + r * 0.78 * sin(a))}`}
            stroke={shade(fill, -0.08)}
            strokeWidth={n(r * 0.13)}
          />
        );
      })}
      <circle
        cx={cx}
        cy={cy}
        r={n(r * 0.25)}
        fill={fill}
        {...rim(shade(fill, 0.45), 2, 0.5)}
      />
      <circle cx={cx} cy={cy} r={n(r * 0.11)} fill={shade(fill, -0.55)} />
      {Array.from({ length: 6 }, (_, i) => (
        <circle
          key={i}
          cx={n(cx + r * 0.18 * cos(rad(i * 60)))}
          cy={n(cy + r * 0.18 * sin(rad(i * 60)))}
          r={n(r * 0.022)}
          fill={shade(fill, -0.5)}
        />
      ))}
    </g>
  );
  return (
    <SceneFrame
      {...props}
      name="bridge-gears"
      width={W}
      height={H}
      label={label}
    >
      <Field ids={ids} palette={p} width={W} height={H} />
      <defs>
        <Linear
          id={ids.id('big')}
          from={[0, 0]}
          to={[1, 1]}
          stops={[
            [0, shade(iron, 0.35)],
            [0.5, iron],
            [1, shade(iron, -0.4)],
          ]}
        />
        <Linear
          id={ids.id('small')}
          from={[0, 0]}
          to={[1, 1]}
          stops={[
            [0, shade(brass, 0.4)],
            [0.5, brass],
            [1, shade(brass, -0.4)],
          ]}
        />
        <Linear
          id={ids.id('spoon')}
          from={[0, 0]}
          to={[0, 1]}
          stops={[
            [0, '#ffffff'],
            [0.45, '#cfd8de'],
            [1, '#8797a3'],
          ]}
        />
        <Radial
          id={ids.id('pool')}
          cx={0.5}
          cy={0.5}
          r={0.5}
          stops={[
            [0, p.warm, 0.5],
            [0.5, p.warm, 0.14],
            [1, p.warm, 0],
          ]}
        />
      </defs>
      {/* Riveted girders of the bridge overhead. */}
      <rect width={W} height={78} fill={shade(red, -0.35)} />
      <rect y={70} width={W} height={14} fill={red} />
      {Array.from({ length: 24 }, (_, i) => (
        <circle
          key={i}
          cx={26 + i * 50}
          cy={50}
          r={6}
          fill={shade(red, -0.05)}
        />
      ))}
      <path
        d="M130 84L330 675M1110 84L930 675"
        stroke={shade(red, -0.5)}
        strokeWidth={34}
      />
      <circle cx={664} cy={330} r={420} fill={ids.url('pool')} />
      {wheel(360, 440, 300, 34, 30, 3, iron, 6, 'big')}
      {wheel(836, 300, 168, 19, 30, 7.5, brass, 5, 'small')}
      <circle cx={664} cy={342} r={150} fill={ids.url('pool')} />
      <g transform="translate(672 352) rotate(-62)">
        <path
          d="M-20 10Q40 2 190 6Q206 7 206 14T190 24Q40 22 -20 24Z"
          fill={p.ink}
          opacity={0.45}
        />
        <path
          d="M-26 -5Q60 -7 196 -12Q216 -12 216 0T196 12Q60 7 -26 5Z"
          fill={ids.url('spoon')}
        />
        <path
          d="M-20 -6Q-46 -36 -96 -32Q-142 -26 -142 0T-96 32Q-46 36 -20 6Z"
          fill={ids.url('spoon')}
          {...rim('#ffffff', 2, 0.8)}
        />
        <path
          d="M-40 -3Q-62 -22 -96 -20Q-126 -16 -126 2Q-118 22 -92 22Q-58 20 -40 -3Z"
          fill="#7b8b98"
          opacity={0.55}
        />
        <path
          d="M-112 -8Q-100 -17 -84 -15"
          stroke="#fff"
          strokeWidth={5}
          strokeLinecap="round"
          fill="none"
        />
        <path d="M172 -5l8 5l-8 5l-8 -5Z" fill="#8797a3" />
      </g>
      {/* The inspection lamp, on its hook. */}
      <path
        d="M664 84V128"
        stroke={p.pale}
        strokeWidth={3}
        strokeOpacity={0.6}
      />
      <path d="M630 160a34 34 0 0 1 68 0Z" fill={shade(iron, -0.3)} />
      <ellipse
        cx={664}
        cy={162}
        rx={24}
        ry={9}
        fill={mix(p.warm, p.pale, 0.5)}
      />
      {/* Dust in the light, thickest near the lamp. */}
      {Array.from({ length: 34 }, (_, i) => {
        const a = rad(dust() * 360);
        const far = 40 + dust() * dust() * 330;
        return (
          <circle
            key={i}
            cx={n(664 + far * cos(a))}
            cy={n(330 + far * 0.72 * sin(a))}
            r={n(1.2 + dust() * 1.8)}
            fill={p.pale}
            opacity={n(0.25 + dust() * 0.4)}
          />
        );
      })}
      <Sparkle x={604} y={452} size={17} color={p.pale} />
      <Sparkle x={762} y={196} size={12} color={p.warm} />
    </SceneFrame>
  );
}
