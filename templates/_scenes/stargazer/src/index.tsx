/**
 * Stargazer: a sleek telescope on an engineered tripod, standing on a
 * hilltop and aimed up and to the right at the highest star of a
 * constellation that climbs like a rising line chart, for analytics, data
 * and insight pages. The tube is faceted, with glowing seams, vents, a dial
 * and a small readout, and its lens glows where it points, with clear sky
 * between it and the stars. It is a hero's backdrop and its mascot at once:
 * the left half of the frame stays calm sky for a headline, and the
 * telescope stands just right of the middle and near the frame's vertical
 * middle, clear of a card over the hero's bottom fifth. The seed scatters
 * the stars, nudges the constellation's points and moves the comet. Its
 * trick, in a SceneButton, tracks the telescope up the constellation as its
 * lens flares, then follows a shooting star along it down to the highest
 * star, which flares as it arrives.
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
  clamp,
  mix,
  n,
  paletteFor,
  random,
  rim,
  shade,
  subSeed,
  useSceneIds,
  type Point,
  type SceneProps,
} from '../scene-kit';

const W = 1200;
const H = 675;

/**
 * Where the tripod holds the telescope, and which way it points: up and to
 * the right, along the line from the mount to the constellation's last and
 * highest star (RISE, below), which the seed never moves.
 */
const MOUNT: Point = [695, 340];
const AIM = -36;

/**
 * Where the lens sits at rest, and at the top of the trick's track, 14
 * degrees further up, worked out from MOUNT, AIM, SCALE and LENS: the
 * background stars keep clear of both.
 */
const LENS_AT_REST: Point = [779, 279];
const LENS_TRACKED: Point = [762, 261];

/** How large the telescope is drawn, against its own coordinates. */
const SCALE = 0.85;

const HILL = 'M430 675C500 510 600 432 710 426C830 420 1010 460 1220 530V675Z';
const FAR_HILL =
  'M830 675C880 486 980 446 1080 446C1150 446 1200 460 1220 470V675Z';

/**
 * The telescope, drawn along +x from the mount, where it pivots: a faceted
 * housing at the back, a tube in three bands that widens toward the front, a
 * chamfered hood, and the lens at its mouth.
 */
const HOUSING = 'M-74 -20L-64 -30L-30 -28L-30 28L-64 30L-74 20Z';
const TUBE_TOP = 'M-30 -22L92 -28L92 -10L-30 -8Z';
const TUBE_MID = 'M-30 -8L92 -10L92 10L-30 8Z';
const TUBE_BOTTOM = 'M-30 8L92 10L92 28L-30 22Z';
const TUBE = 'M-30 -22L92 -28L92 28L-30 22Z';
const HOOD = 'M92 -32L114 -37L122 -30V30L114 37L92 32Z';
const LENS: Point = [122, 0];

/** The tripod's legs, from the crown to the feet, and its knees. */
const LEGS = 'M686 376L640 440M695 378V446M704 376L750 438';
const KNEES: readonly Point[] = [
  [663, 408],
  [695, 412],
  [727, 407],
];

/** The constellation's points before the seed nudges them: a rising line. */
const RISE: readonly Point[] = [
  [612, 204],
  [712, 160],
  [800, 176],
  [888, 108],
  [990, 92],
  [1108, 42],
];

const PLANET: Point = [1122, 404];

/** The comet's tail, from its head to its tip. */
const TAIL: Point = [150, -40];

/** Rounded bushes on the hill: where each sits, and its size. */
const BUSHES: readonly (readonly [number, number, number])[] = [
  [552, 526, 16],
  [588, 514, 11],
  [1000, 476, 14],
  [1150, 530, 18],
];

/**
 * The trick, played while the SceneButton round the scene carries
 * `data-trick`: the telescope tracks up to the middle of the constellation
 * as its lens flares, a shooting star runs along the constellation, and the
 * telescope follows it back down onto the last star, which flares as it
 * arrives. The tracking group sits inside the group that places the
 * telescope, so it turns about the mount, and every part of the trick starts
 * hidden in its attributes.
 */
const MOTION = [
  '.bxs-stargazer .stargazer-track{transform-box:view-box;transform-origin:0 0}',
  '.bxs-stargazer .stargazer-flare,.bxs-stargazer .stargazer-lens',
  '{transform-box:fill-box;transform-origin:center}',
  '[data-trick] .bxs-stargazer .stargazer-track{animation:stargazer-track 1.4s ease-in-out}',
  '[data-trick] .bxs-stargazer .stargazer-lens{animation:stargazer-lens 1.4s ease-out}',
  '[data-trick] .bxs-stargazer .stargazer-streak{animation:stargazer-streak 1.4s ease-in}',
  '[data-trick] .bxs-stargazer .stargazer-flare{animation:stargazer-flare 1.4s ease-out}',
  '@keyframes stargazer-track{0%,68%,100%{transform:rotate(0)}22%,45%{transform:rotate(-14deg)}}',
  '@keyframes stargazer-lens{0%,100%{opacity:0;transform:scale(.5)}',
  '20%{opacity:1;transform:scale(1.3)}45%{opacity:.6;transform:scale(1)}}',
  '@keyframes stargazer-streak{0%,12%{opacity:0;stroke-dashoffset:90}20%,62%{opacity:1}',
  '72%,100%{opacity:0;stroke-dashoffset:-600}}',
  '@keyframes stargazer-flare{0%,55%{opacity:0;transform:scale(.6)}',
  '70%{opacity:1;transform:scale(1.4)}100%{opacity:0;transform:scale(1)}}',
].join('');

/** The constellation for `seed`: each point nudged, the last kept where the telescope aims. */
function constellation(seed: number): Point[] {
  const next = random(seed);
  return RISE.map(([x, y], i) => {
    if (i === RISE.length - 1) return [x, y];
    return [n(x + between(next, -12, 12)), n(y + between(next, -12, 12))];
  });
}

/**
 * Whether (x, y) is somewhere a background star would clash with what is
 * drawn there: the hill, the telescope's housing round the mount, its lens
 * at rest and at the top of its track, the planet, the comet's head and the
 * brighter part of its tail, and the constellation.
 */
function crowded(points: readonly Point[], comet: Point) {
  return (x: number, y: number) => {
    if (x > 500 && y > 390) return true;
    const near = (px: number, py: number, r: number) => {
      const dx = x - px;
      const dy = y - py;
      return dx * dx + dy * dy < r * r;
    };
    // How far along the comet's tail (x, y) lies, held to its brighter part.
    const along = clamp(
      ((x - comet[0]) * TAIL[0] + (y - comet[1]) * TAIL[1]) /
        (TAIL[0] * TAIL[0] + TAIL[1] * TAIL[1]),
      0,
      0.6
    );
    return (
      near(MOUNT[0], MOUNT[1], 84) ||
      near(LENS_AT_REST[0], LENS_AT_REST[1], 74) ||
      near(LENS_TRACKED[0], LENS_TRACKED[1], 74) ||
      near(PLANET[0], PLANET[1], 56) ||
      near(comet[0] + TAIL[0] * along, comet[1] + TAIL[1] * along, 16) ||
      points.some(([px, py]) => near(px, py, 20))
    );
  };
}

export function Stargazer(props: SceneProps) {
  const {
    seed = 1,
    label = 'A sleek telescope on an engineered tripod on a hilltop, aimed at the highest star of a rising constellation of linked stars, by a ringed planet and a comet.',
  } = props;
  const ids = useSceneIds('stargazer', props.idPrefix);
  const p = paletteFor(props, 'night');
  const points = constellation(subSeed(seed, 1));
  const line = points.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join('');
  const [bx, by] = points[points.length - 1];
  const next = random(subSeed(seed, 2));
  const comet: Point = [n(between(next, 930, 990)), n(between(next, 236, 276))];
  const tilt = n(between(next, -14, 14));
  const hill = mix(p.field[2], p.ink, 0.35);
  const farHill = mix(p.field[2], p.body[2], 0.5);
  const metal = mix(p.body[2], p.ink, 0.45);
  const bush = mix(hill, p.body[2], 0.3);
  const [lx, ly] = LENS;

  return (
    <SceneFrame
      {...props}
      name="stargazer"
      width={W}
      height={H}
      label={label}
      motion={MOTION}
    >
      <Field ids={ids} palette={p} width={W} height={H} />
      <defs>
        <Linear
          id={ids.id('metal')}
          from={[0, 0]}
          to={[1, 0]}
          stops={[
            [0, shade(metal, -0.2)],
            [0.6, metal],
            [1, mix(metal, p.body[1], 0.5)],
          ]}
        />
        <Radial
          id={ids.id('lens')}
          stops={[
            [0, p.pale],
            [0.35, mix(p.glow, p.pale, 0.4)],
            [1, shade(p.glow, -0.35)],
          ]}
        />
        <Radial
          id={ids.id('beam')}
          stops={[
            [0, p.glow, 0.5],
            [0.4, p.glow, 0.14],
            [1, p.glow, 0],
          ]}
        />
        <Linear
          id={ids.id('hill')}
          stops={[
            [0, shade(hill, 0.12)],
            [1, shade(hill, -0.3)],
          ]}
        />
        <Linear
          id={ids.id('planet')}
          from={[0, 0]}
          to={[1, 1]}
          stops={[
            [0, mix(p.warm, p.pale, 0.35)],
            [1, shade(p.warm, -0.45)],
          ]}
        />
        <Linear
          id={ids.id('comet')}
          from={[0, 0]}
          to={[1, 0]}
          stops={[
            [0, p.pale, 0.75],
            [1, p.pale, 0],
          ]}
        />
        <Radial
          id={ids.id('halo')}
          stops={[
            [0, p.glow, 0.55],
            [0.45, p.glow, 0.16],
            [1, p.glow, 0],
          ]}
        />
        <Glow id={ids.id('glow')} blur={2.6} />
      </defs>

      {/* The calm left half: a thin scatter of small stars, no sparkles. */}
      <Stars
        seed={subSeed(seed, 3)}
        count={46}
        box={{ x: 0, y: 0, width: 560, height: 560 }}
        palette={p}
        options={{ r: [0.5, 1.2], spacing: 26 }}
      />
      <g filter={ids.url('glow')}>
        <Stars
          seed={subSeed(seed, 4)}
          count={70}
          box={{ x: 600, y: 0, width: 600, height: 400 }}
          palette={p}
          options={{
            r: [0.6, 2.2],
            avoid: crowded(points, comet),
            spacing: 18,
          }}
        />
      </g>

      {/* The comet, faint, drifting. */}
      <g className="bxs-drift">
        <path
          d={`M${comet[0]} ${n(comet[1] - 2.5)}L${n(comet[0] + TAIL[0])} ${n(comet[1] + TAIL[1])}L${comet[0]} ${n(comet[1] + 2.5)}Z`}
          fill={ids.url('comet')}
          opacity={0.7}
        />
        <circle
          cx={comet[0]}
          cy={comet[1]}
          r={3.5}
          fill={p.pale}
          filter={ids.url('glow')}
        />
      </g>

      {/* The constellation: a rising line of linked stars, the last the brightest. */}
      <circle cx={bx} cy={by} r={64} fill={ids.url('halo')} />
      <path
        d={line}
        fill="none"
        stroke={p.glow}
        strokeOpacity={0.5}
        strokeWidth={2}
        strokeLinejoin="round"
        filter={ids.url('glow')}
      />
      <g filter={ids.url('glow')}>
        {points.slice(0, -1).map(([x, y], i) => (
          <circle
            key={i}
            className="bxs-twinkle"
            style={{ animationDelay: `${n(i * 0.6)}s` }}
            cx={x}
            cy={y}
            r={3.6 + (i % 2) * 1.2}
            fill={p.pale}
          />
        ))}
        <circle cx={bx} cy={by} r={6} fill={p.pale} />
        <g className="bxs-pulse">
          <Sparkle x={bx} y={by} size={20} color={p.pale} />
        </g>
        <path
          className="stargazer-streak"
          d={line}
          fill="none"
          stroke={p.glow}
          strokeOpacity={0.6}
          strokeWidth={14}
          strokeLinecap="round"
          strokeDasharray="90 1200"
          strokeDashoffset={90}
          opacity={0}
        />
        <path
          className="stargazer-streak"
          d={line}
          fill="none"
          stroke={p.pale}
          strokeWidth={6}
          strokeLinecap="round"
          strokeDasharray="90 1200"
          strokeDashoffset={90}
          opacity={0}
        />
        <g className="stargazer-flare" opacity={0}>
          <circle cx={bx} cy={by} r={34} fill={ids.url('halo')} />
          <Sparkle x={bx} y={by} size={40} color={p.warm} />
        </g>
      </g>

      {/* A ringed planet, low in the corner. */}
      <g transform={`rotate(${tilt} ${PLANET[0]} ${PLANET[1]})`}>
        <ellipse
          cx={PLANET[0]}
          cy={PLANET[1]}
          rx={38}
          ry={9}
          fill="none"
          stroke={p.pale}
          strokeOpacity={0.35}
          strokeWidth={3}
        />
        <circle
          cx={PLANET[0]}
          cy={PLANET[1]}
          r={20}
          fill={ids.url('planet')}
          {...rim(p.glow, 1.5, 0.5)}
        />
        <path
          d={`M${PLANET[0] - 38} ${PLANET[1]}A38 9 0 0 0 ${PLANET[0] + 38} ${PLANET[1]}`}
          fill="none"
          stroke={p.pale}
          strokeOpacity={0.75}
          strokeWidth={3}
        />
      </g>

      {/* The hills. */}
      <path d={FAR_HILL} fill={farHill} opacity={0.85} />
      <path d={HILL} fill={ids.url('hill')} />
      <path
        d="M430 675C500 510 600 432 710 426C830 420 1010 460 1220 530"
        fill="none"
        {...rim(p.glow, 2, 0.45)}
      />
      <ellipse cx={696} cy={442} rx={78} ry={10} fill={p.glow} opacity={0.12} />
      <ellipse cx={698} cy={440} rx={62} ry={7} fill={p.ink} opacity={0.35} />
      <g fill={bush} {...rim(p.glow, 1.5, 0.3)}>
        {BUSHES.map(([x, y, r], i) => (
          <path
            key={i}
            d={blob(x, y, r * 1.5, r, [0, 0.15, 0.05, 0.2, 0, 0.1, 0.18, 0.06])}
          />
        ))}
      </g>

      {/* The tripod: long, straight legs with jointed knees, and its pillar. */}
      <g fill="none" strokeLinecap="round">
        <path d={LEGS} stroke={metal} strokeWidth={7} />
        <path d={LEGS} stroke={p.glow} strokeOpacity={0.45} strokeWidth={1.5} />
        <path
          d="M634 441H654M686 447H704M736 439H756"
          stroke={metal}
          strokeWidth={5}
        />
      </g>
      <g fill={p.glow} filter={ids.url('glow')}>
        {KNEES.map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r={3} />
        ))}
      </g>
      <rect
        x={680}
        y={370}
        width={30}
        height={10}
        rx={4}
        fill={metal}
        {...rim(p.glow, 1.5, 0.5)}
      />
      <rect
        x={689}
        y={340}
        width={12}
        height={32}
        rx={3}
        fill={metal}
        {...rim(p.glow, 1.5, 0.5)}
      />

      {/* The telescope, placed on its mount and aimed; it tracks within. */}
      <g
        transform={`translate(${MOUNT[0]} ${MOUNT[1]}) rotate(${AIM}) scale(${SCALE})`}
      >
        <g className="stargazer-track">
          <path d={HOUSING} fill={metal} {...rim(p.glow, 1.5, 0.55)} />
          <path
            d="M-64 -14H-38M-64 -6H-38M-64 2H-38"
            stroke={p.ink}
            strokeOpacity={0.8}
            strokeWidth={2.5}
            strokeLinecap="round"
          />
          <circle
            cx={-50}
            cy={17}
            r={6}
            fill={p.ink}
            stroke={p.warm}
            strokeWidth={1.5}
          />
          <path
            d="M-50 17L-44.5 16"
            stroke={p.warm}
            strokeWidth={1.5}
            strokeLinecap="round"
          />
          <path d={TUBE_TOP} fill={mix(metal, p.body[0], 0.45)} />
          <path d={TUBE_MID} fill={ids.url('metal')} />
          <path d={TUBE_BOTTOM} fill={shade(metal, -0.3)} />
          <path d={TUBE} fill="none" {...rim(p.glow, 2, 0.6)} />
          <g filter={ids.url('glow')} fill="none" strokeLinecap="round">
            <path d="M8 -24V24M52 -26V26" stroke={p.glow} strokeWidth={2} />
            <path
              d="M-30 -8L92 -10M-30 8L92 10"
              stroke={p.glow}
              strokeOpacity={0.45}
              strokeWidth={1}
            />
            <path
              d="M-22 16L86 19"
              stroke={p.warm}
              strokeOpacity={0.85}
              strokeWidth={2}
            />
          </g>
          <rect
            x={18}
            y={-21}
            width={26}
            height={9}
            rx={2}
            fill={p.ink}
            opacity={0.85}
          />
          <g strokeWidth={2} strokeLinecap="round">
            <path d="M22 -16.5H30" stroke={p.glow} />
            <path d="M33 -16.5H36" stroke={p.warm} />
            <path d="M38 -16.5H40" stroke={p.glow} />
          </g>
          <path d={HOOD} fill={shade(metal, -0.15)} {...rim(p.glow, 2, 0.7)} />
          <circle cx={lx} cy={ly} r={46} fill={ids.url('beam')} />
          <ellipse
            cx={lx}
            cy={ly}
            rx={7}
            ry={29}
            fill={ids.url('lens')}
            filter={ids.url('glow')}
          />
          <g className="stargazer-lens" opacity={0}>
            <circle cx={lx} cy={ly} r={70} fill={ids.url('halo')} />
            <Sparkle x={lx + 4} y={ly} size={34} color={p.pale} />
          </g>
        </g>
      </g>
      <circle
        cx={MOUNT[0]}
        cy={MOUNT[1]}
        r={11}
        fill={metal}
        {...rim(p.glow, 2, 0.6)}
      />
      <circle
        cx={MOUNT[0]}
        cy={MOUNT[1]}
        r={3.5}
        fill={p.glow}
        filter={ids.url('glow')}
      />
    </SceneFrame>
  );
}
