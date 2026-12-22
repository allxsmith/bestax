/**
 * Drafting compass: a compass standing on a sheet of paper on a studio table,
 * its pencil leg drawing a glowing arc, among the things a designer and
 * developer keeps to hand: a browser window, a pair of code brackets, swatch
 * cards, a pen curve with its handles, a pencil and a set square, over a
 * faint dot grid. Drawn for a CV's tall art half and a studio's wide panel
 * alike: the picture is square, with the compass in its middle, so at
 * `fit="cover"` a tall box keeps the compass, its arc and the floating things
 * round it, and a 16:9 one keeps the compass, its arc and the pencil, losing
 * the top of the sky and the set square. At rest the floating things bob and
 * the lead's tip glows. The compass is the hero object, with no face: its
 * trick, in a SceneButton, sweeps the pencil leg once round the needle,
 * along the arc's ellipse, and the circle it draws lights up behind the
 * lead, then fades. The seed nudges the floating things, picks which dots of
 * the grid shine brighter and scatters the stars.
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
  cos,
  mix,
  n,
  paletteFor,
  pt,
  rad,
  random,
  rim,
  roundRect,
  shade,
  sin,
  subSeed,
  useSceneIds,
  type Palette,
  type Point,
  type SceneIds,
  type SceneProps,
} from '../scene-kit';

const W = 720;
const H = 720;

/** The needle's point, which is the arc's centre, and the arc's radii. */
const NEEDLE: Point = [352, 500];
const RX = 150;
const RY = 46;
/** The hinge at the compass's head, which the pencil leg turns about. */
const HINGE: Point = [376, 240];
/**
 * Where on the arc the lead rests, in degrees round the ellipse from its
 * right-hand end, which grow clockwise on screen: 90 is the arc's near side
 * and 270 its far side, behind the needle.
 */
const LEAD_AT = 24;
/** Where the needle leg's shadow ends: the hinge's shadow on the sheet. */
const HINGE_SHADOW: Point = [502, 470];
/** The table's back edge, where the dot grid behind it stops. */
const TABLE = 452;

/** A point on the arc's ellipse, `degrees` round from its right-hand end. */
const onArc = (degrees: number): Point => [
  NEEDLE[0] + RX * cos(rad(degrees)),
  NEEDLE[1] + RY * sin(rad(degrees)),
];

const LEAD = onArc(LEAD_AT);

/**
 * The arc drawn so far: the 240 degrees behind the lead, which came round
 * the far side to where it rests.
 */
const ARC = `M${pt(LEAD)}A${RX} ${RY} 0 1 0 ${pt(onArc(LEAD_AT - 240))}`;

/** The whole ellipse, from the lead the way it travels, which the trick lights. */
const CIRCLE =
  `M${pt(LEAD)}A${RX} ${RY} 0 1 1 ${pt(onArc(LEAD_AT + 180))}` +
  `A${RX} ${RY} 0 1 1 ${pt(LEAD)}`;

/** The point `t` of the way from `a` to `b`. */
const along = (a: Point, b: Point, t: number): Point => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
];

/** The pencil leg at rest, which the trick starts from and comes back to. */
const REST = 'matrix(1,0,0,1,0,0)';

/** The trick's steps round the ellipse, 12 degrees each, a full turn in all. */
const STEPS = 30;
/** Where in the trick the sweep starts and ends; the light fades after it. */
const SWEEP_FROM = 0.06;
const SWEEP_TO = 0.78;

/**
 * Eases the sweep in and out: how far along the circle the lead is at time
 * `u` of the sweep, both from 0 to 1.
 */
const ease = (u: number): number => u * u * (3 - 2 * u);

/** The time of the sweep at which the lead is `s` of the way round, by halving. */
function easeInverse(s: number): number {
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (ease(mid) < s) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/**
 * One row of the trick's matrix, its two terms at two decimals: each rounded
 * down or up, whichever pair carries the leg at rest, (`x0`, `y0`), nearest
 * `target`, the row's coordinate of the point the lead is to reach.
 */
function matrixRow(
  first: number,
  second: number,
  x0: number,
  y0: number,
  target: number
): [number, number] {
  const ways = (term: number) => [
    Math.floor(term * 100) / 100,
    Math.ceil(term * 100) / 100,
  ];
  let best: [number, number] = [n(first), n(second)];
  let miss = Infinity;
  for (const p of ways(first)) {
    for (const q of ways(second)) {
      const off = Math.abs(p * x0 + q * y0 - target);
      if (off < miss) {
        miss = off;
        best = [n(p), n(q)];
      }
    }
  }
  return best;
}

/**
 * The trick's keyframes, worked out from the drawing so the lead stays on
 * the ellipse and the light keeps up with it: for each step, its time as a
 * percentage of the trick, the matrix that carries the pencil leg about the
 * hinge onto the step's point of the ellipse, and how much of the circle (its
 * `stroke-dashoffset`, out of 100) is still to draw. The lead moves at an even
 * speed along the ellipse, eased at either end, so the light, which the dash
 * reveals by length, stays under it.
 *
 * The matrix turns the leg and stretches it along its length only, so it
 * keeps its width as it reaches nearer and farther, and leaves the hinge
 * where it is. Its terms print at two decimals, as every number a scene
 * prints does; rounded to the nearest, they would set the lead a pixel or two
 * off the line, so each row takes whichever way of rounding its two terms
 * lands the lead nearest it, under a pixel off.
 */
function trickSteps() {
  // The ellipse's length from the lead at each quarter degree of the turn.
  const fine = STEPS * 48;
  const length = [0];
  let prev = LEAD;
  for (let i = 1; i <= fine; i++) {
    const here = onArc(LEAD_AT + (360 * i) / fine);
    const dx = here[0] - prev[0];
    const dy = here[1] - prev[1];
    length.push(length[i - 1] + Math.sqrt(dx * dx + dy * dy));
    prev = here;
  }
  const total = length[fine];
  // The leg at rest, from the hinge to the lead: its length, its direction
  // and the direction across it.
  const v0x = LEAD[0] - HINGE[0];
  const v0y = LEAD[1] - HINGE[1];
  const r0 = Math.sqrt(v0x * v0x + v0y * v0y);
  const [u0x, u0y] = [v0x / r0, v0y / r0];
  const [p0x, p0y] = [-u0y, u0x];
  return Array.from({ length: STEPS + 1 }, (_, k) => {
    const degrees = LEAD_AT + (360 * k) / STEPS;
    const at = onArc(degrees);
    const vx = at[0] - HINGE[0];
    const vy = at[1] - HINGE[1];
    const r = Math.sqrt(vx * vx + vy * vy);
    const [p1x, p1y] = [-vy / r, vx / r];
    // The leg's length onto the hinge-to-point line, the width across it
    // kept: the map sends the rest direction to v / r0, and the across one
    // to the new across one.
    const [a, c] = matrixRow(
      (vx / r0) * u0x + p1x * p0x,
      (vx / r0) * u0y + p1x * p0y,
      v0x,
      v0y,
      vx
    );
    const [b, d] = matrixRow(
      (vy / r0) * u0x + p1y * p0x,
      (vy / r0) * u0y + p1y * p0y,
      v0x,
      v0y,
      vy
    );
    const done = length[(fine * k) / STEPS] / total;
    return {
      degrees,
      pct: n(100 * (SWEEP_FROM + (SWEEP_TO - SWEEP_FROM) * easeInverse(done))),
      matrix: `matrix(${a},${b},${c},${d},0,0)`,
      dash: n(100 * (1 - done)),
    };
  });
}

/**
 * Rest: the floating things bob (the kit's class) and the lead's tip pulses.
 * Trick, while the SceneButton round it carries `data-trick`: the pencil
 * leg sweeps once round the ellipse about the hinge, a pinned point of the
 * drawing, and the circle lights up behind the lead, then fades. While the
 * lead is on the far side, behind the needle, a copy of the needle leg shows
 * over the pencil leg, which passes behind it. The copy fades in as the lead
 * goes on from the arc's left-hand end (180 degrees) and out as it comes back
 * to the right-hand end (360): there the legs overlap only just below the
 * head, so which one is in front changes in a soft blend rather than a jump,
 * and the copy is whole by the time the legs cross lower down. The pencil
 * leg's shadow, which
 * would point the wrong way once the leg turns, fades out for the sweep and
 * back. Every trick element starts hidden or at rest in its attributes, and
 * every animation lasts as long as the button holds `data-trick`.
 */
const MOTION = (() => {
  const steps = trickSteps();
  const sweep = steps.map(s => `${s.pct}%{transform:${s.matrix}}`).join('');
  const dash = steps
    .map(s => `${s.pct}%{stroke-dashoffset:${s.dash}}`)
    .join('');
  // When the lead first reaches `degrees`; the sweep starts on the near side.
  const reach = (degrees: number) => {
    const step = steps.find(s => s.degrees >= degrees);
    if (!step) throw new Error(`the sweep never reaches ${degrees} degrees`);
    return step.pct;
  };
  const behind = [reach(180), reach(216)];
  const ahead = [reach(324), reach(360)];
  const end = n(SWEEP_TO * 100);
  const name = '.bxs-drafting-compass .drafting-compass';
  return [
    `${name}-leg{transform-box:view-box;transform-origin:${HINGE[0]}px ${HINGE[1]}px}`,
    `[data-trick] ${name}-leg{animation:drafting-compass-sweep 1.4s linear}`,
    `[data-trick] ${name}-circle{animation:drafting-compass-draw 1.4s linear}`,
    `[data-trick] ${name}-front{animation:drafting-compass-front 1.4s linear}`,
    `[data-trick] ${name}-leg-shadow{animation:drafting-compass-shadow 1.4s linear}`,
    `@keyframes drafting-compass-sweep{0%{transform:${REST}}${sweep}100%{transform:${REST}}}`,
    `@keyframes drafting-compass-draw{0%{opacity:1;stroke-dashoffset:100}${dash}`,
    `${n(end + 6)}%{opacity:1}100%{opacity:0;stroke-dashoffset:0}}`,
    `@keyframes drafting-compass-front{0%,${behind[0]}%{opacity:0}${behind[1]}%,`,
    `${ahead[0]}%{opacity:1}${ahead[1]}%,100%{opacity:0}}`,
    `@keyframes drafting-compass-shadow{0%{opacity:1}${n(SWEEP_FROM * 100)}%,`,
    `${end}%{opacity:0}100%{opacity:1}}`,
  ].join('');
})();

/** A leg from the hinge to its tip: a tapered bar, `width` at the hinge. */
function leg(from: Point, to: Point, width: number, tipWidth: number): string {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const length = Math.sqrt(dx * dx + dy * dy);
  const ux = dx / length;
  const uy = dy / length;
  const nx = -uy;
  const ny = ux;
  const half = width / 2;
  const tipHalf = tipWidth / 2;
  const points: Point[] = [
    [from[0] + nx * half, from[1] + ny * half],
    [to[0] + nx * tipHalf, to[1] + ny * tipHalf],
    [to[0] - nx * tipHalf, to[1] - ny * tipHalf],
    [from[0] - nx * half, from[1] - ny * half],
  ];
  return `M${points.map(pt).join('L')}Z`;
}

/**
 * The faint dot grid behind the table, a pattern, with a few of its dots,
 * which the seed picks, a little brighter.
 */
function DotGrid({
  ids,
  seed,
  p,
}: {
  ids: SceneIds;
  seed: number;
  p: Palette;
}) {
  const next = random(seed);
  const color = p.dark ? p.pale : p.ink;
  const scale = p.dark ? 1 : 0.55;
  const bright: { x: number; y: number; o: number }[] = [];
  for (let y = 18; y < TABLE; y += 26) {
    for (let x = 18; x < W; x += 26) {
      if (next() < 0.12) {
        bright.push({ x, y, o: n(between(next, 0.18, 0.28) * scale) });
      }
    }
  }
  return (
    <g>
      <defs>
        <pattern
          id={ids.id('dots')}
          x={5}
          y={5}
          width={26}
          height={26}
          patternUnits="userSpaceOnUse"
        >
          <circle
            cx={13}
            cy={13}
            r={1.3}
            fill={color}
            opacity={n(0.12 * scale)}
          />
        </pattern>
      </defs>
      <rect width={W} height={TABLE} fill={ids.url('dots')} />
      <g fill={color}>
        {bright.map((d, i) => (
          <circle key={i} cx={d.x} cy={d.y} r={1.3} opacity={d.o} />
        ))}
      </g>
    </g>
  );
}

/** The needle leg: its bar, a line of shine, the needle and its knuckle. */
function NeedleLeg({
  ids,
  p,
  edge,
}: {
  ids: SceneIds;
  p: Palette;
  edge: string;
}) {
  const knuckle = along(HINGE, NEEDLE, 0.46);
  return (
    <>
      <path
        d={leg(HINGE, along(HINGE, NEEDLE, 0.9), 26, 11)}
        fill={ids.url('metal')}
        {...rim(edge, 1.5, 0.7)}
      />
      <path
        d={`M${pt(along(HINGE, NEEDLE, 0.12))}L${pt(along(HINGE, NEEDLE, 0.86))}`}
        stroke={p.pale}
        strokeOpacity={0.55}
        strokeWidth={2}
        strokeLinecap="round"
        transform="translate(-4 0)"
      />
      <path
        d={`M${pt(along(HINGE, NEEDLE, 0.9))}L${pt(NEEDLE)}`}
        stroke={mix(p.pale, p.body[2], 0.3)}
        strokeWidth={3}
        strokeLinecap="round"
      />
      <circle
        cx={n(knuckle[0])}
        cy={n(knuckle[1])}
        r={4.5}
        fill={p.warm}
        {...rim(shade(p.warm, -0.4), 1.2, 0.7)}
      />
    </>
  );
}

export function DraftingCompass(props: SceneProps) {
  const {
    seed = 1,
    label = 'A drafting compass drawing a glowing arc across a sheet on a studio table, among a browser window, code brackets, swatch cards and a pencil, under sparkles.',
  } = props;
  const ids = useSceneIds('drafting-compass', props.idPrefix);
  const p = paletteFor(props, 'aurora');
  const next = random(subSeed(seed, 1));
  // Each floating thing's place and tilt, nudged a little by the seed.
  const nudge = (at: number) => n(at + between(next, -8, 8));
  const tilt = (at: number) => n(at + between(next, -3, 3));
  const browser = { x: nudge(96), y: nudge(178), r: tilt(-5) };
  const code = { x: nudge(512), y: nudge(184), r: tilt(6) };
  const swatch = { x: nudge(536), y: nudge(316), r: tilt(0) };
  const curve = { x: nudge(112), y: nudge(348), r: tilt(0) };

  const ink = p.ink;
  const paper = p.dark ? mix(p.pale, p.body[0], 0.08) : p.pale;
  const paperShade = p.dark
    ? mix(p.pale, p.body[1], 0.3)
    : mix(p.pale, p.body[0], 0.16);
  const metal: [string, string, string] = [
    shade(mix(p.pale, p.body[0], 0.35), 0.1),
    mix(p.pale, p.body[1], 0.55),
    mix(p.body[1], p.body[2], 0.6),
  ];
  const table = p.dark
    ? [mix(p.field[2], p.body[2], 0.45), shade(p.field[0], -0.2)]
    : [mix(p.field[2], p.body[0], 0.26), mix(p.field[2], p.body[1], 0.36)];
  const lineColor = p.dark ? p.pale : ink;
  const arcCore = mix(p.glow, p.ink, p.dark ? 0.3 : 0.12);
  const edge = p.dark ? p.glow : mix(p.glow, ink, 0.25);
  const swatches = [p.glow, p.warm, p.body[0], mix(p.glow, p.warm, 0.5)];
  // On a light field the kit's pale stars would vanish, so they take the body.
  const sky = p.dark ? p : { ...p, pale: mix(p.body[1], p.field[1], 0.3) };
  // Stars keep off the compass, the table and each floating thing.
  const inside = (
    x: number,
    y: number,
    box: [number, number, number, number]
  ) => x > box[0] && x < box[2] && y > box[1] && y < box[3];
  const sparkAvoid = (x: number, y: number) =>
    y > 440 ||
    inside(x, y, [260, 160, 490, 560]) ||
    inside(x, y, [70, 140, 300, 330]) ||
    inside(x, y, [490, 160, 660, 300]) ||
    inside(x, y, [480, 290, 700, 470]) ||
    inside(x, y, [80, 310, 280, 430]);
  const leadKnuckle = along(HINGE, LEAD, 0.44);

  return (
    <SceneFrame
      {...props}
      name="drafting-compass"
      width={W}
      height={H}
      label={label}
      motion={MOTION}
    >
      <defs>
        <Radial
          id={ids.id('halo')}
          stops={[
            [0, p.glow, p.dark ? 0.26 : 0.18],
            [0.55, p.glow, p.dark ? 0.08 : 0.05],
            [1, p.glow, 0],
          ]}
        />
        <Linear
          id={ids.id('table')}
          stops={[
            [0, table[0], p.dark ? 0.95 : 0.8],
            [1, table[1], 1],
          ]}
        />
        <Linear
          id={ids.id('paper')}
          from={[0, 0]}
          to={[1, 1]}
          stops={[
            [0, paper],
            [1, paperShade],
          ]}
        />
        <Linear
          id={ids.id('metal')}
          from={[0, 0]}
          to={[1, 0]}
          stops={[
            [0, metal[0]],
            [0.45, metal[1]],
            [1, metal[2]],
          ]}
        />
        <Linear
          id={ids.id('head')}
          stops={[
            [0, shade(p.warm, 0.35)],
            [0.6, p.warm],
            [1, shade(p.warm, -0.35)],
          ]}
        />
        <Linear
          id={ids.id('card')}
          from={[0, 0]}
          to={[1, 1]}
          stops={[
            [0, p.dark ? mix(p.body[0], p.pale, 0.12) : p.pale],
            [1, p.dark ? p.body[2] : mix(p.pale, p.body[0], 0.2)],
          ]}
        />
        <Linear
          id={ids.id('pencil')}
          from={[0, 0]}
          to={[0, 1]}
          stops={[
            [0, shade(p.warm, 0.3)],
            [0.5, p.warm],
            [1, shade(p.warm, -0.3)],
          ]}
        />
        <Radial
          id={ids.id('tip')}
          stops={[
            [0, p.pale, 0.95],
            [0.3, p.glow, 0.6],
            [1, p.glow, 0],
          ]}
        />
        <Glow id={ids.id('glow')} blur={3} strength={1.6} />
        {/* Room for the blur round a thin shape, whose box is only its own. */}
        <filter
          id={ids.id('shadow')}
          x="-30%"
          y="-150%"
          width="160%"
          height="400%"
        >
          <feGaussianBlur stdDeviation={4} />
        </filter>
        <Glow id={ids.id('soft')} blur={1.6} strength={1.2} />
      </defs>

      <Field ids={ids} palette={p} width={W} height={H} />
      <DotGrid ids={ids} seed={subSeed(seed, 2)} p={p} />
      <ellipse cx={360} cy={360} rx={330} ry={300} fill={ids.url('halo')} />

      {/* The table: a surface from the back edge down, its edge lit. */}
      <path d={`M0 ${TABLE}H${W}V${H}H0Z`} fill={ids.url('table')} />
      <path
        d={`M0 ${TABLE}H${W}`}
        stroke={edge}
        strokeOpacity={p.dark ? 0.35 : 0.3}
        strokeWidth={1.5}
      />

      <g filter={ids.url('glow')}>
        <Stars
          seed={subSeed(seed, 3)}
          count={26}
          box={{ x: 20, y: 24, width: 680, height: 420 }}
          palette={sky}
          options={{ r: [1, 2.8], avoid: sparkAvoid, spacing: 40 }}
        />
      </g>

      {/* The sheet, lying on the table, with a ruled margin. */}
      <path
        d="M150 446L578 430L660 584L96 606Z"
        fill={ink}
        opacity={p.dark ? 0.35 : 0.1}
        transform="translate(6 10)"
      />
      <path
        d="M150 446L578 430L660 584L96 606Z"
        fill={ids.url('paper')}
        {...rim(edge, 1.5, p.dark ? 0.45 : 0.35)}
      />
      <path
        d="M178 468L574 454M168 488L594 474M126 582L638 566"
        stroke={lineColor}
        strokeOpacity={p.dark ? 0.12 : 0.1}
        strokeWidth={1.5}
      />

      {/* The pencil, lying on the sheet's near left, clear of the arc. */}
      <g transform="translate(198 548) rotate(-5)">
        <path
          d="M-80 -6H38L60 0L38 6H-80Z"
          fill={ink}
          opacity={p.dark ? 0.3 : 0.12}
          transform="translate(3 6)"
          filter={ids.url('shadow')}
        />
        <rect
          x={-80}
          y={-6}
          width={120}
          height={12}
          rx={1.5}
          fill={ids.url('pencil')}
        />
        <path
          d="M-80 -2H38"
          stroke={shade(p.warm, 0.5)}
          strokeOpacity={0.6}
          strokeWidth={1.5}
        />
        <rect
          x={-98}
          y={-6}
          width={11}
          height={12}
          rx={3}
          fill={mix(p.glow, p.pale, 0.2)}
        />
        <rect
          x={-89}
          y={-6.8}
          width={10}
          height={13.6}
          rx={1}
          fill={mix(p.pale, p.body[1], 0.4)}
        />
        <path d="M38 -6L58 -1.6V1.6L38 6Z" fill={mix(p.warm, '#f6dcb4', 0.6)} />
        <path d="M54 -2.4L64 0L54 2.4Z" fill={ink} />
      </g>

      {/*
        The compass's shadow on the sheet, cast away from the light at the
        upper left: the needle leg's, to the hinge's shadow, and the pencil
        leg's, from there to the lead.
      */}
      <g
        fill="none"
        stroke={ink}
        strokeOpacity={p.dark ? 0.4 : 0.16}
        strokeWidth={9}
        strokeLinecap="round"
        filter={ids.url('shadow')}
      >
        <path d={`M${pt(NEEDLE)}L${pt(HINGE_SHADOW)}`} />
        <path
          className="drafting-compass-leg-shadow"
          d={`M${pt(HINGE_SHADOW)}L${pt(LEAD)}`}
        />
      </g>

      {/* The arc drawn so far, lit along its length. */}
      <path
        d={ARC}
        fill="none"
        stroke={p.glow}
        strokeOpacity={0.35}
        strokeWidth={7}
        strokeLinecap="round"
        filter={ids.url('glow')}
      />
      <path
        d={ARC}
        fill="none"
        stroke={arcCore}
        strokeWidth={2.6}
        strokeLinecap="round"
      />

      {/* The whole circle the trick draws, hidden at rest. */}
      <path
        className="drafting-compass-circle"
        d={CIRCLE}
        pathLength={100}
        strokeDasharray="100"
        strokeDashoffset="100"
        fill="none"
        stroke={p.glow}
        strokeWidth={4}
        strokeLinecap="round"
        opacity={0}
        filter={ids.url('glow')}
      />

      {/* A set square, lying on the table's near right. */}
      <g transform="translate(470 684) rotate(-6)">
        <path
          d="M0 0L150 0L0 -88Z"
          fill={ink}
          opacity={p.dark ? 0.3 : 0.1}
          transform="translate(4 6)"
          filter={ids.url('shadow')}
        />
        <path
          d="M0 0L150 0L0 -88ZM18 -16L18 -50L76 -16Z"
          fillRule="evenodd"
          fill={p.glow}
          fillOpacity={p.dark ? 0.22 : 0.18}
          {...rim(edge, 1.6, 0.7)}
        />
        {[0, 1, 2, 3, 4, 5, 6].map(i => (
          <path
            key={i}
            d={`M${12 + i * 18} 0V${i % 2 ? -6 : -10}`}
            stroke={lineColor}
            strokeOpacity={0.4}
            strokeWidth={1.2}
          />
        ))}
      </g>

      {/* The floating things, each bobbing on its own beat. */}
      <g
        transform={`translate(${browser.x} ${browser.y}) rotate(${browser.r})`}
      >
        <g className="bxs-bob" style={{ animationDelay: '0.4s' }}>
          <path d={roundRect(4, 8, 176, 124, 12)} fill={ink} opacity={0.22} />
          <path
            d={roundRect(0, 0, 176, 124, 12)}
            fill={ids.url('card')}
            {...rim(edge, 1.6, 0.6)}
          />
          <path
            d={roundRect(0, 0, 176, 26, 12)}
            fill={p.body[1]}
            opacity={p.dark ? 0.55 : 0.35}
          />
          {[16, 30, 44].map((x, i) => (
            <circle
              key={x}
              cx={x}
              cy={13}
              r={4}
              fill={[p.glow, p.warm, p.pale][i]}
              opacity={0.9}
            />
          ))}
          <rect
            x={62}
            y={9}
            width={98}
            height={8}
            rx={4}
            fill={p.pale}
            opacity={p.dark ? 0.3 : 0.7}
          />
          <rect
            x={14}
            y={40}
            width={148}
            height={34}
            rx={6}
            fill={p.glow}
            opacity={0.3}
          />
          <rect
            x={24}
            y={50}
            width={70}
            height={7}
            rx={3.5}
            fill={lineColor}
            opacity={0.55}
          />
          <rect
            x={24}
            y={62}
            width={46}
            height={5}
            rx={2.5}
            fill={lineColor}
            opacity={0.3}
          />
          <rect
            x={14}
            y={84}
            width={44}
            height={28}
            rx={5}
            fill={p.warm}
            opacity={0.4}
          />
          <rect
            x={66}
            y={84}
            width={44}
            height={28}
            rx={5}
            fill={p.body[0]}
            opacity={0.45}
          />
          <rect
            x={118}
            y={84}
            width={44}
            height={28}
            rx={5}
            fill={p.glow}
            opacity={0.35}
          />
        </g>
      </g>

      <g transform={`translate(${code.x} ${code.y}) rotate(${code.r})`}>
        <g className="bxs-bob" style={{ animationDelay: '1.6s' }}>
          <path d={roundRect(4, 8, 124, 86, 16)} fill={ink} opacity={0.22} />
          <path
            d={roundRect(0, 0, 124, 86, 16)}
            fill={ids.url('card')}
            {...rim(edge, 1.6, 0.6)}
          />
          <g
            fill="none"
            stroke={p.glow}
            strokeWidth={7}
            strokeLinecap="round"
            strokeLinejoin="round"
            filter={ids.url('soft')}
          >
            <path d="M42 26L22 43L42 60" />
            <path d="M82 26L102 43L82 60" />
            <path d="M69 22L55 64" stroke={p.warm} />
          </g>
        </g>
      </g>

      <g transform={`translate(${swatch.x} ${swatch.y}) rotate(${swatch.r})`}>
        <g className="bxs-bob" style={{ animationDelay: '2.4s' }}>
          {swatches.map((color, i) => (
            <g key={i} transform={`rotate(${-18 + i * 12} 30 132)`}>
              <path d={roundRect(4, 8, 60, 116, 9)} fill={ink} opacity={0.16} />
              <path
                d={roundRect(0, 0, 60, 116, 9)}
                fill={p.dark ? mix(p.pale, p.body[0], 0.1) : p.pale}
                {...rim(edge, 1.2, 0.5)}
              />
              <path d={roundRect(5, 5, 50, 76, 6)} fill={color} />
              <rect
                x={10}
                y={90}
                width={34}
                height={6}
                rx={3}
                fill={ink}
                opacity={0.25}
              />
              <rect
                x={10}
                y={101}
                width={22}
                height={5}
                rx={2.5}
                fill={ink}
                opacity={0.15}
              />
            </g>
          ))}
        </g>
      </g>

      <g transform={`translate(${curve.x} ${curve.y}) rotate(${curve.r})`}>
        <g className="bxs-bob" style={{ animationDelay: '3.1s' }}>
          <path
            d="M0 52C30 -10 96 -14 140 30"
            fill="none"
            stroke={p.warm}
            strokeWidth={3.5}
            strokeLinecap="round"
            filter={ids.url('soft')}
          />
          <path
            d="M0 52L22 2M140 30L112 -18"
            stroke={lineColor}
            strokeOpacity={0.55}
            strokeWidth={1.5}
          />
          <rect
            x={-6}
            y={46}
            width={12}
            height={12}
            rx={2}
            fill={p.pale}
            {...rim(p.warm, 2, 0.9)}
          />
          <rect
            x={134}
            y={24}
            width={12}
            height={12}
            rx={2}
            fill={p.pale}
            {...rim(p.warm, 2, 0.9)}
          />
          <circle cx={22} cy={2} r={5} fill={p.glow} />
          <circle cx={112} cy={-18} r={5} fill={p.glow} />
        </g>
      </g>

      {/* The compass: the needle leg, the pencil leg, then the head. */}
      <NeedleLeg ids={ids} p={p} edge={edge} />
      <g className="drafting-compass-leg">
        <path
          d={leg(HINGE, along(HINGE, LEAD, 0.78), 26, 12)}
          fill={ids.url('metal')}
          {...rim(edge, 1.5, 0.7)}
        />
        <path
          d={`M${pt(along(HINGE, LEAD, 0.12))}L${pt(along(HINGE, LEAD, 0.74))}`}
          stroke={p.pale}
          strokeOpacity={0.55}
          strokeWidth={2}
          strokeLinecap="round"
          transform="translate(-3 1)"
        />
        {/* The clamp that holds the lead, and the lead. */}
        <path
          d={leg(along(HINGE, LEAD, 0.74), along(HINGE, LEAD, 0.93), 15, 11)}
          fill={ids.url('head')}
          {...rim(shade(p.warm, -0.4), 1.2, 0.6)}
        />
        <path
          d={`M${pt(along(HINGE, LEAD, 0.93))}L${pt(LEAD)}`}
          stroke={ink}
          strokeWidth={4}
          strokeLinecap="round"
        />
        <circle
          cx={n(leadKnuckle[0])}
          cy={n(leadKnuckle[1])}
          r={4.5}
          fill={p.warm}
          {...rim(shade(p.warm, -0.4), 1.2, 0.7)}
        />
        {/* The glow where the lead meets the paper, and a sparkle by it. */}
        <g className="bxs-pulse">
          <circle
            cx={n(LEAD[0])}
            cy={n(LEAD[1])}
            r={22}
            fill={ids.url('tip')}
          />
        </g>
        <g filter={ids.url('glow')}>
          <Sparkle
            x={n(LEAD[0] + 18)}
            y={n(LEAD[1] - 24)}
            size={11}
            color={p.dark ? p.pale : p.warm}
            className="bxs-twinkle"
            delay={0.6}
          />
        </g>
      </g>
      {/* The needle leg again, over the pencil leg while that passes behind. */}
      <g className="drafting-compass-front" opacity={0}>
        <NeedleLeg ids={ids} p={p} edge={edge} />
      </g>

      {/* The head: a hinge disc under a knurled grip. */}
      <path
        d={roundRect(HINGE[0] - 26, HINGE[1] - 18, 52, 36, 18)}
        fill={ids.url('head')}
        {...rim(p.glow, 2, 0.75)}
      />
      <path
        d={`M${n(HINGE[0] - 18)} ${n(HINGE[1] - 9)}H${n(HINGE[0] + 18)}`}
        stroke={p.pale}
        strokeOpacity={0.6}
        strokeWidth={3}
        strokeLinecap="round"
      />
      <circle
        cx={HINGE[0]}
        cy={n(HINGE[1] + 3)}
        r={7}
        fill={mix(p.warm, p.pale, 0.35)}
        stroke={shade(p.warm, -0.4)}
        strokeWidth={1.5}
      />
      <path
        d={`M${n(HINGE[0] - 4)} ${n(HINGE[1] + 7)}L${n(HINGE[0] + 4)} ${n(HINGE[1] - 1)}`}
        stroke={shade(p.warm, -0.5)}
        strokeWidth={1.8}
        strokeLinecap="round"
      />
      <path
        d={roundRect(HINGE[0] - 9, HINGE[1] - 66, 18, 50, 6)}
        fill={ids.url('metal')}
        {...rim(edge, 1.5, 0.7)}
      />
      {[0, 1, 2, 3, 4].map(i => (
        <path
          key={i}
          d={`M${n(HINGE[0] - 9)} ${n(HINGE[1] - 58 + i * 8)}H${n(HINGE[0] + 9)}`}
          stroke={ink}
          strokeOpacity={0.3}
          strokeWidth={1.5}
        />
      ))}

      <g filter={ids.url('glow')}>
        <Sparkle
          x={n(HINGE[0] + 40)}
          y={n(HINGE[1] - 52)}
          size={9}
          color={p.warm}
          className="bxs-twinkle"
          delay={1.8}
        />
      </g>
    </SceneFrame>
  );
}
