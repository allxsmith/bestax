/**
 * Sextant: a sextant over open water, for a course in finding your way, a
 * sailing club or anything that measures twice. Its frame, arm, mirrors and
 * telescope sit on the right, with the sun above them, and the left half
 * stays calm sky and sea for a headline. A line of light runs as it does in
 * a real one: from the sun to the mirror at the top of the arm, down to the
 * mirror on the far side of the frame, and back along the telescope, level
 * with the horizon. At rest the sun pulses and the water glints. The seed
 * scatters the waves and the glints under the sun.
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
  polar,
  pt,
  random,
  rim,
  roundRect,
  subSeed,
  useSceneIds,
  type Point,
  type SceneProps,
} from '../scene-kit';

const W = 1200;
const H = 675;

/** The horizon, which the telescope is level with. */
const SEA = 402;

/** The frame's top corner, where the arm turns, and how far down its arc is. */
const TOP: Point = [872, 176];
const REACH = 344;

/** The frame's two sides, and the arm between them, as headings from the top. */
const NEAR = 122;
const FAR = 58;
const ARM = 101;

const SUN: Point = [1064, 84];

/** A point `r` out from the frame's top corner, at a heading. */
const out = (r: number, heading: number): Point =>
  polar(TOP[0], TOP[1], r, heading);

/** A band of the arc, `half` to each side of `r`, between two headings. */
function arcBand(r: number, half: number, from: number, to: number): string {
  const a = n(r + half);
  const b = n(r - half);
  return (
    `M${pt(out(a, from))}A${a} ${a} 0 0 1 ${pt(out(a, to))}` +
    `L${pt(out(b, to))}A${b} ${b} 0 0 0 ${pt(out(b, from))}Z`
  );
}

/** A bar from one point to another, `w0` wide at its start and `w1` at its end. */
function bar([ax, ay]: Point, [bx, by]: Point, w0: number, w1 = w0): string {
  const length = Math.sqrt((bx - ax) * (bx - ax) + (by - ay) * (by - ay));
  const ux = (by - ay) / length;
  const uy = (ax - bx) / length;
  return (
    `M${pt([ax + (ux * w0) / 2, ay + (uy * w0) / 2])}` +
    `L${pt([bx + (ux * w1) / 2, by + (uy * w1) / 2])}` +
    `L${pt([bx - (ux * w1) / 2, by - (uy * w1) / 2])}` +
    `L${pt([ax - (ux * w0) / 2, ay - (uy * w0) / 2])}Z`
  );
}

/** Where the far mirror and the telescope sit on the frame's sides. */
const FAR_MIRROR = out(268, FAR);
const EYE: Point = [n(FAR_MIRROR[0] - 372), n(FAR_MIRROR[1])];

/** The degree marks along the arc, the tens longer. */
const MARKS = Array.from({ length: 29 }, (_, i) => {
  const heading = FAR + 4 + i * 2;
  const long = i % 5 === 0;
  return `M${pt(out(REACH + 9, heading))}L${pt(out(REACH - (long ? 6 : 1), heading))}`;
}).join('');

const MOTION = [
  '.bxs-sextant .sextant-rays{transform-box:fill-box;transform-origin:center;animation:sextant-rays 7s ease-in-out infinite}',
  '@keyframes sextant-rays{0%,100%{transform:scale(1)}50%{transform:scale(1.08)}}',
  '.bxs-sextant .sextant-light{animation:sextant-light 5s ease-in-out infinite}',
  '@keyframes sextant-light{0%,100%{opacity:.75}50%{opacity:1}}',
].join('');

export function Sextant(props: SceneProps) {
  const {
    seed = 1,
    label = 'A sextant over open water, its arm swung so the mirrors bring the sun down to the horizon, with a small sail far off.',
  } = props;
  const ids = useSceneIds('sextant', props.idPrefix);
  const p = paletteFor(props, 'night');
  const brass = {
    light: mix(p.warm, p.pale, 0.3),
    mid: mix(p.warm, p.ink, 0.22),
    deep: mix(p.warm, p.ink, 0.55),
  };
  const sea = mix(p.field[2], p.ink, 0.3);

  const waves = random(subSeed(seed, 1));
  const crests = Array.from({ length: 26 }, () => {
    const y = between(waves, SEA + 14, H - 12);
    return {
      x: n(between(waves, 10, W - 60)),
      y: n(y),
      w: n(20 + ((y - SEA) / (H - SEA)) * between(waves, 40, 90)),
    };
  });
  const lights = random(subSeed(seed, 2));
  const glints = Array.from({ length: 16 }, (_, i) => {
    const y = SEA + 10 + i * 16;
    const spread = 14 + i * 6;
    return {
      x: n(SUN[0] + between(lights, -spread, spread)),
      y: n(y),
      w: n(between(lights, 16, 30) + i * 2.4),
      delay: n(between(lights, 0, 3)),
    };
  });

  const arcEnd = out(REACH + 4, ARM);
  const sunRay: Point = [n(SUN[0] - 40), n(SUN[1] + 19)];

  return (
    <SceneFrame
      {...props}
      name="sextant"
      width={W}
      height={H}
      label={label}
      motion={MOTION}
    >
      <Field ids={ids} palette={p} width={W} height={H} />
      <defs>
        <Radial
          id={ids.id('sun')}
          stops={[
            [0, p.warm, 0.55],
            [0.35, p.warm, 0.2],
            [1, p.warm, 0],
          ]}
        />
        <Linear
          id={ids.id('sea')}
          stops={[
            [0, sea],
            [1, mix(p.field[0], p.ink, 0.4)],
          ]}
        />
        <Linear
          id={ids.id('brass')}
          from={[0, 0]}
          to={[1, 1]}
          stops={[
            [0, brass.light],
            [0.5, brass.mid],
            [1, brass.deep],
          ]}
        />
        <Linear
          id={ids.id('tube')}
          stops={[
            [0, brass.mid],
            [0.3, brass.light],
            [1, brass.deep],
          ]}
        />
        <Linear
          id={ids.id('glass')}
          from={[0, 0]}
          to={[1, 1]}
          stops={[
            [0, p.pale, 0.95],
            [1, p.glow, 0.7],
          ]}
        />
        <Glow id={ids.id('glow')} blur={4} />
      </defs>

      {/* The sun, and its light on the sky. */}
      <circle
        className="sextant-rays"
        cx={SUN[0]}
        cy={SUN[1]}
        r={210}
        fill={ids.url('sun')}
      />
      <circle
        cx={SUN[0]}
        cy={SUN[1]}
        r={42}
        fill={mix(p.warm, p.pale, 0.35)}
        filter={ids.url('glow')}
      />

      {/* The sea to the horizon, a sail on it, the waves and the sun's glints. */}
      <rect y={SEA} width={W} height={H - SEA} fill={ids.url('sea')} />
      <path
        d={`M0 ${SEA}H${W}`}
        stroke={p.glow}
        strokeOpacity={0.55}
        strokeWidth={1.5}
      />
      <g className="bxs-drift">
        <path
          d={`M1134 ${SEA - 4}V${SEA - 34}Q1152 ${SEA - 20} 1154 ${SEA - 6}Z`}
          fill={p.pale}
          fillOpacity={0.9}
        />
        <path
          d={`M1131 ${SEA - 5}V${SEA - 28}Q1122 ${SEA - 16} 1120 ${SEA - 7}Z`}
          fill={p.pale}
          fillOpacity={0.7}
        />
        <path
          d={`M1118 ${SEA - 3}H1158Q1154 ${SEA + 5} 1146 ${SEA + 5}H1128Q1122 ${SEA + 5} 1118 ${SEA - 3}Z`}
          fill={mix(p.ink, p.field[2], 0.25)}
        />
      </g>
      <g
        stroke={p.pale}
        strokeOpacity={0.14}
        strokeWidth={2}
        strokeLinecap="round"
      >
        {crests.map((c, i) => (
          <path key={i} d={`M${c.x} ${c.y}h${c.w}`} />
        ))}
      </g>
      <g
        stroke={mix(p.warm, p.pale, 0.3)}
        strokeWidth={3}
        strokeLinecap="round"
      >
        {glints.map((g, i) => (
          <path
            key={i}
            className="bxs-twinkle"
            style={{ animationDelay: `${g.delay}s` }}
            strokeOpacity={0.6}
            d={`M${n(g.x - g.w / 2)} ${g.y}h${g.w}`}
          />
        ))}
      </g>

      {/* The frame: two sides, a truss between them and the arc. */}
      <g fill={ids.url('brass')} {...rim(brass.light, 1.2, 0.6)}>
        <path d={bar(TOP, out(REACH, NEAR), 13, 17)} />
        <path d={bar(TOP, out(REACH, FAR), 13, 17)} />
        <path d={arcBand(196, 5, FAR, NEAR)} />
        <path d={bar(out(196, 90), out(REACH, 76), 8)} />
        <path d={bar(out(196, 90), out(REACH, 104), 8)} />
        <path d={bar(out(196, 90), out(REACH, 90), 8)} />
        <path d={arcBand(REACH, 17, FAR - 4, NEAR + 4)} />
      </g>
      <path
        d={arcBand(REACH + 3, 9, FAR - 1, NEAR + 1)}
        fill={mix(p.pale, p.warm, 0.18)}
      />
      <path d={MARKS} stroke={p.ink} strokeWidth={1.6} strokeOpacity={0.85} />

      {/* The telescope on the near side, level with the horizon. */}
      <path
        d={roundRect(EYE[0], EYE[1] - 17, 128, 34, 7)}
        fill={ids.url('tube')}
        {...rim(brass.light, 1.2, 0.6)}
      />
      <path
        d={roundRect(EYE[0] + 122, EYE[1] - 22, 46, 44, 7)}
        fill={ids.url('tube')}
        {...rim(brass.light, 1.2, 0.6)}
      />
      <path
        d={roundRect(EYE[0] - 14, EYE[1] - 13, 18, 26, 5)}
        fill={mix(p.ink, p.body[2], 0.3)}
        {...rim(p.glow, 1, 0.4)}
      />

      {/* The arm, its clamp and the drum that reads the minutes. */}
      <path
        d={bar(TOP, arcEnd, 24, 18)}
        fill={ids.url('tube')}
        {...rim(brass.light, 1.4, 0.8)}
      />
      <g transform={`translate(${pt(arcEnd)}) rotate(${ARM - 90})`}>
        <path
          d={roundRect(-30, -26, 60, 48, 9)}
          fill={ids.url('brass')}
          {...rim(brass.light, 1.4, 0.8)}
        />
        <path d={roundRect(-19, -17, 38, 18, 4)} fill={p.pale} />
        <path
          d="M-13 -17v8M-6.5 -17v8M0 -17v12M6.5 -17v8M13 -17v8"
          stroke={p.ink}
          strokeWidth={1.6}
        />
        <path
          d={roundRect(28, -18, 26, 34, 6)}
          fill={ids.url('tube')}
          {...rim(brass.light, 1.2, 0.7)}
        />
        <path
          d="M34 -17v32M41 -17v32M48 -17v32"
          stroke={brass.deep}
          strokeWidth={1.4}
        />
      </g>

      {/* The light: sun, top mirror, far mirror, telescope. */}
      <g className="sextant-light" opacity={0.9} filter={ids.url('glow')}>
        <path
          d={
            `M${pt(sunRay)}L${pt(TOP)}` +
            `L${pt(FAR_MIRROR)}L${pt([n(EYE[0] + 168), EYE[1]])}`
          }
          fill="none"
          stroke={mix(p.warm, p.pale, 0.25)}
          strokeWidth={3}
          strokeLinejoin="round"
        />
      </g>

      {/* The mirrors, and the pin the arm turns on. */}
      <circle
        cx={TOP[0]}
        cy={TOP[1]}
        r={21}
        fill={ids.url('brass')}
        {...rim(brass.light, 1.4, 0.8)}
      />
      <g transform={`translate(${pt(TOP)}) rotate(${ARM - 90})`}>
        <path
          d={roundRect(-8, -40, 16, 58, 3)}
          fill={ids.url('glass')}
          {...rim(p.pale, 1.5, 0.9)}
        />
      </g>
      <g transform={`translate(${pt(FAR_MIRROR)}) rotate(-17)`}>
        <path
          d={roundRect(-7, -31, 14, 62, 3)}
          fill={ids.url('glass')}
          {...rim(p.pale, 1.5, 0.9)}
        />
      </g>
      <g className="bxs-twinkle">
        <Sparkle x={TOP[0] + 6} y={TOP[1] - 34} size={17} color={p.pale} />
      </g>
      <Sparkle
        x={FAR_MIRROR[0] + 5}
        y={FAR_MIRROR[1] - 27}
        size={10}
        color={p.pale}
      />
    </SceneFrame>
  );
}
