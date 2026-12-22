/**
 * Front desk: a hotel's reception. A long desk stands across the frame with
 * a service bell, a guest book and a vase of flowers on its top. Behind it a
 * cabinet of pigeonholes holds the room keys on their hooks, with letters in
 * a few, under a row of clocks, and a cluster of pendant lamps hangs over the
 * bell. A tall plant stands at the desk's end. The bell is the scene's hero:
 * at rest the lamps glow and sparkles wink round it, and its trick, in a
 * SceneButton, presses its button so the bell rings out and the keys swing on
 * their hooks. The seed hangs the keys, fills the pigeonholes, sets the
 * clocks and shapes the plant.
 */
import {
  Field,
  Glow,
  Linear,
  Radial,
  SceneFrame,
  Sparkle,
  between,
  cos,
  mix,
  n,
  paletteFor,
  random,
  rad,
  rim,
  roundRect,
  shade,
  sin,
  smooth,
  subSeed,
  useSceneIds,
  TRICK_MS,
  type Palette,
  type Point,
  type SceneProps,
} from '../scene-kit';

const W = 1200;
const H = 675;
/** The desk's top, its front's foot, and the floor. */
const TOP = 430;
const FLOOR = 618;
const DESK = { x: 236, width: 912 };

/** The cabinet of pigeonholes on the back wall, whose foot the desk hides. */
const CABINET = {
  x: 604,
  y: 168,
  cols: 7,
  rows: 4,
  cell: 66,
  high: 60,
  frame: 12,
};

/** The bell, standing on the desk: its center, its base's top and its dome's height. */
const BELL = { x: 430, base: TOP - 16, r: 58, dome: 62 };

/** The pendant lamps over the bell: where each hangs, and how low. */
const LAMPS = [
  { x: 318, drop: 88 },
  { x: 430, drop: 128 },
  { x: 542, drop: 70 },
];

/** The plant's leaves, the same in every palette, darkened on a dark one. */
const LEAF = '#4f9e6a';
/** Where the plant's pot stands, its leaves fanned within the frame. */
const PLANT = 150;

/** Seconds a key swings for, and how long after the press the first one starts. */
const SWING = 1;
const FIRST = 0.1;
/**
 * Seconds between one key and the next one along, so the farthest, at the
 * cabinet's top right, ends as the trick does (`TRICK_MS`). A row counts
 * for half a column.
 */
const KEY_STEP =
  (TRICK_MS / 1000 - SWING - FIRST) /
  (CABINET.cols - 1 + (CABINET.rows - 1) / 2);

/**
 * Motion. At rest the lamps' light pulses. The trick presses the bell's
 * button, rocks the dome on its base, sends rings of sound out round it,
 * and swings each key about its hook, the nearest first. Each part
 * that turns or grows does so about a point of the drawing's own, its group
 * placed there by a `transform` and the motion on a group inside it.
 */
const MOTION = [
  '.bxs-front-desk .front-desk-shake,.bxs-front-desk .front-desk-ring,.bxs-front-desk .front-desk-swing',
  '{transform-box:view-box;transform-origin:0 0}',
  `[data-trick] .bxs-front-desk .front-desk-press{animation:front-desk-press ${TRICK_MS}ms ease-out}`,
  '@keyframes front-desk-press{0%,24%,100%{transform:translateY(0)}10%{transform:translateY(9px)}}',
  `[data-trick] .bxs-front-desk .front-desk-shake{animation:front-desk-shake ${TRICK_MS}ms ease-out}`,
  '@keyframes front-desk-shake{0%,12%,80%,100%{transform:rotate(0)}20%{transform:rotate(4deg)}',
  '30%{transform:rotate(-3.5deg)}40%{transform:rotate(2.6deg)}50%{transform:rotate(-1.8deg)}',
  '60%{transform:rotate(1deg)}70%{transform:rotate(-.5deg)}}',
  '[data-trick] .bxs-front-desk .front-desk-ring{animation:front-desk-ring .8s ease-out both}',
  '@keyframes front-desk-ring{0%{opacity:0;transform:scale(.55)}20%{opacity:1}',
  '100%{opacity:0;transform:scale(1.5)}}',
  `[data-trick] .bxs-front-desk .front-desk-swing{animation:front-desk-swing ${SWING}s ease-in-out both}`,
  '@keyframes front-desk-swing{0%,100%{transform:rotate(0)}18%{transform:rotate(16deg)}',
  '38%{transform:rotate(-12deg)}58%{transform:rotate(7deg)}78%{transform:rotate(-3deg)}}',
].join('');

/** What one pigeonhole holds: a key on its hook, a letter, both, or nothing. */
type Hole = { key: boolean; letter: boolean; tag: number };

/** A room key hanging from its hook at (0, 0): a ring, the key below it, and a tag beside. */
function Key({ tag, p }: { tag: string; p: Palette }) {
  const metal = mix(p.warm, p.pale, 0.35);
  return (
    <g>
      <circle cx={0} cy={6} r={5} fill="none" stroke={metal} strokeWidth={2} />
      <path
        d="M0 11V30h-4v4h4v3h-4v4h4"
        fill="none"
        stroke={metal}
        strokeWidth={2.4}
        strokeLinejoin="round"
      />
      <path
        d="M6 11H14Q17 11 17 15V36Q17 45 10 46Q3 45 3 36V15Q3 11 6 11Z"
        fill={tag}
        {...rim(shade(tag, -0.35), 1.2, 0.6)}
      />
      <circle cx={10} cy={16} r={1.8} fill={p.ink} opacity={0.5} />
    </g>
  );
}

/** A clock's face at (x, y), its hands at `hours` o'clock. */
function Clock({
  x,
  y,
  hours,
  p,
  ring,
}: {
  x: number;
  y: number;
  hours: number;
  p: Palette;
  ring: string;
}) {
  const hour = rad(hours * 30 - 90);
  const minute = rad((hours % 1) * 360 - 90);
  const ticks: string[] = [];
  for (let k = 0; k < 12; k++) {
    const a = rad(k * 30);
    const inner = k % 3 === 0 ? 15 : 18;
    ticks.push(
      `M${n(x + cos(a) * inner)} ${n(y + sin(a) * inner)}L${n(x + cos(a) * 21)} ${n(y + sin(a) * 21)}`
    );
  }
  return (
    <g>
      <circle cx={x} cy={y} r={27} fill={ring} {...rim(p.glow, 1.5, 0.5)} />
      <circle cx={x} cy={y} r={23} fill={mix(p.pale, p.warm, 0.08)} />
      <path
        d={ticks.join('')}
        stroke={p.ink}
        strokeOpacity={0.55}
        strokeWidth={1.6}
      />
      <path
        d={`M${x} ${y}L${n(x + cos(hour) * 11)} ${n(y + sin(hour) * 11)}`}
        stroke={p.ink}
        strokeWidth={3}
        strokeLinecap="round"
      />
      <path
        d={`M${x} ${y}L${n(x + cos(minute) * 17)} ${n(y + sin(minute) * 17)}`}
        stroke={p.ink}
        strokeWidth={2}
        strokeLinecap="round"
      />
      <circle cx={x} cy={y} r={2.4} fill={p.warm} />
    </g>
  );
}

/** A long leaf rising from (x, y) at `deg` (0 is straight up), `len` long. */
function leaf(
  x: number,
  y: number,
  deg: number,
  len: number,
  width: number
): string {
  const a = rad(deg - 90);
  const tip: Point = [x + cos(a) * len, y + sin(a) * len];
  // The leaf arcs over toward its lean as it rises.
  const bend = deg < 0 ? -1 : 1;
  const mid: Point = [
    x + cos(a) * len * 0.55 + bend * len * 0.08,
    y + sin(a) * len * 0.55,
  ];
  const nx = -sin(a);
  const ny = cos(a);
  const left: Point = [mid[0] + nx * width, mid[1] + ny * width];
  const right: Point = [mid[0] - nx * width, mid[1] - ny * width];
  return smooth([[x, y], left, tip, right], { closed: true, tension: 0.55 });
}

export function FrontDesk(props: SceneProps) {
  const {
    seed = 1,
    label = "A hotel's front desk with a service bell and a guest book, room keys in pigeonholes and clocks behind it, pendant lamps above and a tall plant beside it.",
  } = props;
  const ids = useSceneIds('front-desk', props.idPrefix);
  const p = paletteFor(props, 'sunlit');
  const dark = p.dark;

  const wood = dark
    ? mix(p.body[2], p.warm, 0.22)
    : mix(p.body[1], p.warm, 0.18);
  const panel = dark
    ? mix(p.body[2], p.field[1], 0.45)
    : mix(p.body[0], p.pale, 0.35);
  const hole = dark ? mix(p.ink, p.body[2], 0.35) : mix(p.body[2], p.ink, 0.35);
  const stone = dark
    ? mix(p.body[1], p.pale, 0.22)
    : mix(p.pale, p.field[2], 0.55);
  const brass = mix(p.warm, '#d9a441', 0.35);
  const pot = dark ? mix(p.body[1], p.ink, 0.2) : mix(p.pale, p.body[0], 0.25);
  const leafColor = dark ? mix(LEAF, p.ink, 0.25) : LEAF;
  const tags = [p.warm, p.glow, mix(p.body[0], p.pale, dark ? 0.2 : 0)];

  // The pigeonholes: most hold a key, some a letter too or a letter alone,
  // and a few nothing.
  const next = random(subSeed(seed, 1));
  const holes: Hole[] = [];
  for (let k = 0; k < CABINET.cols * CABINET.rows; k++) {
    const roll = next();
    holes.push({
      key: roll < 0.8,
      letter: roll > 0.64 && roll < 0.9,
      tag: Math.floor(next() * tags.length) % tags.length,
    });
  }

  // The clocks' hours, from the seed.
  const clockNext = random(subSeed(seed, 2));
  const hours = [0, 1, 2].map(() => n(between(clockNext, 1, 12.9)));

  // The plant's leaves, fanned from its pot.
  const plantNext = random(subSeed(seed, 3));
  const leaves = [-34, -24, -13, -4, 6, 16, 26, 36].map(deg => ({
    deg: n(deg + between(plantNext, -5, 5)),
    len: n(between(plantNext, 190, 290) * (1 - Math.abs(deg) / 140)),
  }));

  const cabinetW = CABINET.cols * CABINET.cell + CABINET.frame * 2;
  const cabinetH = CABINET.rows * CABINET.high + CABINET.frame * 2;
  const bellTop = BELL.base - BELL.dome;

  return (
    <SceneFrame
      {...props}
      name="front-desk"
      width={W}
      height={H}
      label={label}
      motion={MOTION}
    >
      <Field ids={ids} palette={p} width={W} height={H} />
      <defs>
        <Linear
          id={ids.id('wood')}
          stops={[
            [0, shade(wood, 0.1)],
            [1, shade(wood, -0.2)],
          ]}
        />
        <Linear
          id={ids.id('panel')}
          from={[0, 0]}
          to={[1, 0]}
          stops={[
            [0, shade(panel, -0.06)],
            [0.5, shade(panel, 0.05)],
            [1, shade(panel, -0.08)],
          ]}
        />
        <Linear
          id={ids.id('stone')}
          stops={[
            [0, shade(stone, 0.25)],
            [1, shade(stone, -0.08)],
          ]}
        />
        <Linear
          id={ids.id('hole')}
          stops={[
            [0, shade(hole, -0.25)],
            [1, hole],
          ]}
        />
        <Linear
          id={ids.id('dome')}
          from={[0.15, 0]}
          to={[0.85, 1]}
          stops={[
            [0, mix(brass, p.pale, 0.7)],
            [0.45, brass],
            [1, mix(brass, p.ink, 0.45)],
          ]}
        />
        <Linear
          id={ids.id('bell-base')}
          stops={[
            [0, shade(wood, 0.25)],
            [1, shade(wood, -0.3)],
          ]}
        />
        <Linear
          id={ids.id('pot')}
          from={[0, 0]}
          to={[1, 0]}
          stops={[
            [0, shade(pot, 0.12)],
            [1, shade(pot, -0.2)],
          ]}
        />
        <Radial
          id={ids.id('lamp')}
          stops={[
            [0, p.warm, dark ? 0.55 : 0.4],
            [1, p.warm, 0],
          ]}
        />
        <Radial
          id={ids.id('pool')}
          stops={[
            [0, p.warm, dark ? 0.35 : 0.22],
            [1, p.warm, 0],
          ]}
        />
        <Glow id={ids.id('glow')} blur={3} />
        <Glow id={ids.id('soft')} blur={6} strength={1} />
      </defs>

      {/* The back wall's panelling, behind the cabinet. */}
      <path
        d={roundRect(CABINET.x - 46, 52, cabinetW + 92, TOP - 52, 10)}
        fill={ids.url('panel')}
        opacity={dark ? 0.75 : 0.6}
      />
      <g stroke={shade(panel, -0.25)} strokeOpacity={0.3} strokeWidth={2}>
        {Array.from({ length: 15 }, (_, k) => (
          <line
            key={k}
            x1={n(CABINET.x - 46 + ((cabinetW + 92) * (k + 1)) / 16)}
            y1={60}
            x2={n(CABINET.x - 46 + ((cabinetW + 92) * (k + 1)) / 16)}
            y2={TOP}
          />
        ))}
      </g>

      {/* The clocks, in a row above the cabinet. */}
      {hours.map((h, i) => (
        <Clock
          key={i}
          x={n(CABINET.x + cabinetW * (0.2 + i * 0.3))}
          y={110}
          hours={h}
          p={p}
          ring={shade(wood, dark ? 0.1 : -0.05)}
        />
      ))}

      {/* The cabinet of pigeonholes, and what each holds. */}
      <path
        d={roundRect(CABINET.x, CABINET.y, cabinetW, cabinetH, 6)}
        fill={ids.url('wood')}
        {...rim(p.glow, 1.5, 0.4)}
      />
      {holes.map((h, i) => {
        const col = i % CABINET.cols;
        const row = Math.floor(i / CABINET.cols);
        const x = CABINET.x + CABINET.frame + col * CABINET.cell;
        const y = CABINET.y + CABINET.frame + row * CABINET.high;
        return (
          <g key={i}>
            <path
              d={roundRect(x + 4, y + 4, CABINET.cell - 8, CABINET.high - 8, 3)}
              fill={ids.url('hole')}
            />
            {h.letter ? (
              <g>
                <path
                  d={`M${x + 12} ${y + CABINET.high - 6}L${x + 16} ${y + 26}H${x + CABINET.cell - 14}L${x + CABINET.cell - 10} ${y + CABINET.high - 6}Z`}
                  fill={mix(p.pale, p.warm, 0.12)}
                  opacity={0.92}
                />
                <path
                  d={`M${x + 16} ${y + 26}L${x + CABINET.cell / 2 + 1} ${y + 36}L${x + CABINET.cell - 14} ${y + 26}`}
                  fill="none"
                  stroke={p.ink}
                  strokeOpacity={0.25}
                  strokeWidth={1.2}
                />
              </g>
            ) : null}
            <circle cx={x + CABINET.cell / 2} cy={y + 9} r={2.2} fill={brass} />
          </g>
        );
      })}

      {/* The keys, each on its hook, placed there so it swings about it. */}
      {holes.map((h, i) => {
        if (!h.key) return null;
        const col = i % CABINET.cols;
        const row = Math.floor(i / CABINET.cols);
        const x =
          CABINET.x + CABINET.frame + col * CABINET.cell + CABINET.cell / 2;
        const y = CABINET.y + CABINET.frame + row * CABINET.high + 9;
        // Nearest the bell, at the bottom left, swings first.
        const delay = n(
          FIRST + KEY_STEP * (col + (CABINET.rows - 1 - row) / 2)
        );
        return (
          <g key={i} transform={`translate(${n(x)} ${y})`}>
            <g
              className="front-desk-swing"
              style={{ animationDelay: `${delay}s` }}
            >
              <Key tag={tags[h.tag]} p={p} />
            </g>
          </g>
        );
      })}

      {/* The lamps' light on the wall and the desk. */}
      {LAMPS.map(({ x, drop }, i) => (
        <circle
          key={x}
          cx={x}
          cy={drop + 40}
          r={140}
          fill={ids.url('lamp')}
          className="bxs-pulse"
          style={{ animationDelay: `${n(i * 1.3)}s` }}
        />
      ))}

      {/* The plant at the desk's end, in its pot. */}
      <g>
        {leaves.map(({ deg, len }, i) => (
          <path
            key={i}
            d={leaf(PLANT, 540, deg, len, 15)}
            fill={i % 2 ? leafColor : shade(leafColor, -0.12)}
            stroke={shade(leafColor, -0.4)}
            strokeOpacity={0.5}
            strokeWidth={1.2}
          />
        ))}
        <ellipse
          cx={PLANT}
          cy={FLOOR + 2}
          rx={66}
          ry={8}
          fill={p.ink}
          opacity={0.16}
        />
        <path
          d={`M${PLANT - 50} 528H${PLANT + 50}L${PLANT + 38} ${FLOOR}Q${PLANT} ${FLOOR + 6} ${PLANT - 38} ${FLOOR}Z`}
          fill={ids.url('pot')}
          {...rim(p.glow, 1.5, 0.45)}
        />
        <path
          d={`M${PLANT - 54} 520H${PLANT + 54}V534H${PLANT - 54}Z`}
          fill={shade(pot, -0.1)}
          {...rim(p.glow, 1.2, 0.4)}
        />
      </g>

      {/* The floor, and the desk: its front's panels and its stone top. */}
      <rect
        y={FLOOR}
        width={W}
        height={H - FLOOR}
        fill={shade(wood, dark ? -0.15 : 0.35)}
      />
      <path
        d={`M0 ${FLOOR}H${W}`}
        stroke={p.ink}
        strokeOpacity={0.12}
        strokeWidth={3}
      />
      <ellipse
        cx={DESK.x + DESK.width / 2}
        cy={FLOOR + 4}
        rx={DESK.width / 2 + 30}
        ry={10}
        fill={p.ink}
        opacity={0.14}
      />
      <rect
        x={DESK.x + 10}
        y={TOP + 18}
        width={DESK.width - 20}
        height={FLOOR - TOP - 18}
        fill={ids.url('wood')}
      />
      <g
        fill="none"
        stroke={shade(wood, -0.4)}
        strokeOpacity={0.35}
        strokeWidth={2}
      >
        {Array.from({ length: 5 }, (_, k) => {
          const w = (DESK.width - 60) / 5;
          const x = DESK.x + 30 + k * w;
          return (
            <path
              key={k}
              d={roundRect(x + 8, TOP + 44, w - 16, FLOOR - TOP - 70, 6)}
            />
          );
        })}
      </g>
      <g stroke={shade(wood, 0.3)} strokeOpacity={0.3} strokeWidth={2}>
        {Array.from({ length: 5 }, (_, k) => {
          const w = (DESK.width - 60) / 5;
          const x = DESK.x + 30 + k * w;
          return (
            <path
              key={k}
              d={`M${n(x + 10)} ${TOP + 46}H${n(x + w - 10)}M${n(x + 10)} ${TOP + 46}V${FLOOR - 28}`}
            />
          );
        })}
      </g>
      {/* A brass key on the desk's front, the hotel's sign. */}
      <g
        transform={`translate(${DESK.x + DESK.width / 2} ${n((TOP + FLOOR) / 2 + 8)})`}
      >
        <circle r={34} fill={shade(wood, -0.15)} {...rim(brass, 2.5, 0.85)} />
        <circle cx={-12} r={9} fill="none" stroke={brass} strokeWidth={4} />
        <path
          d="M-3 0H20M14 0V8M20 0V10"
          fill="none"
          stroke={brass}
          strokeWidth={4}
          strokeLinecap="round"
        />
      </g>
      <rect
        y={FLOOR - 12}
        x={DESK.x + 10}
        width={DESK.width - 20}
        height={12}
        fill={p.ink}
        opacity={0.12}
      />
      <path
        d={roundRect(DESK.x - 12, TOP, DESK.width + 24, 22, 8)}
        fill={ids.url('stone')}
        {...rim(p.glow, 2, 0.55)}
      />
      <path
        d={`M${DESK.x + 4} ${TOP + 6}H${DESK.x + DESK.width - 4}`}
        stroke={p.pale}
        strokeOpacity={0.5}
        strokeWidth={2}
        strokeLinecap="round"
      />

      {/* The lamps' pool of light on the desk's top. */}
      <ellipse
        cx={BELL.x}
        cy={TOP + 2}
        rx={230}
        ry={20}
        fill={ids.url('pool')}
      />

      {/* The guest book, open, with a pen across it. */}
      <g>
        <path
          d={`M594 ${TOP}L606 ${TOP - 30}H700L712 ${TOP}Z`}
          fill={shade(wood, -0.25)}
        />
        <path
          d={`M600 ${TOP - 3}L611 ${TOP - 29}H652V${TOP - 3}Z`}
          fill={mix(p.pale, p.warm, 0.1)}
          {...rim(shade(wood, -0.3), 1, 0.5)}
        />
        <path
          d={`M654 ${TOP - 3}V${TOP - 29}H695L706 ${TOP - 3}Z`}
          fill={mix(p.pale, p.warm, 0.05)}
          {...rim(shade(wood, -0.3), 1, 0.5)}
        />
        <path
          d={
            [0, 1, 2, 3]
              .map(k => `M${616 - k * 2} ${TOP - 23 + k * 5}H${646}`)
              .join('') +
            [0, 1, 2, 3]
              .map(k => `M${660} ${TOP - 23 + k * 5}H${690 + k * 2}`)
              .join('')
          }
          stroke={p.ink}
          strokeOpacity={0.28}
          strokeWidth={1.4}
        />
        <path
          d={`M666 ${TOP - 8}L716 ${TOP - 26}`}
          stroke={p.ink}
          strokeOpacity={0.75}
          strokeWidth={4}
          strokeLinecap="round"
        />
        <path
          d={`M711 ${TOP - 24}L716 ${TOP - 26}`}
          stroke={brass}
          strokeWidth={4}
          strokeLinecap="round"
        />
      </g>

      {/* A small vase of flowers at the desk's far end. */}
      <g>
        <path
          d={`M984 ${TOP}Q974 ${TOP - 20} 982 ${TOP - 44}H1006Q1014 ${TOP - 20} 1004 ${TOP}Z`}
          fill={mix(p.glow, p.pale, 0.35)}
          {...rim(p.glow, 1.5, 0.6)}
        />
        <path
          d={`M990 ${TOP - 42}Q982 ${TOP - 80} 968 ${TOP - 96}M994 ${TOP - 42}Q996 ${TOP - 90} 994 ${TOP - 112}M998 ${TOP - 42}Q1010 ${TOP - 76} 1024 ${TOP - 90}`}
          fill="none"
          stroke={leafColor}
          strokeWidth={3}
          strokeLinecap="round"
        />
        {[
          [968, TOP - 96],
          [994, TOP - 112],
          [1024, TOP - 90],
        ].map(([x, y], i) => (
          <g key={i}>
            {[0, 72, 144, 216, 288].map(a => (
              <circle
                key={a}
                cx={n(x + cos(rad(a)) * 6)}
                cy={n(y + sin(rad(a)) * 6)}
                r={5.5}
                fill={i === 1 ? p.warm : mix(p.glow, p.pale, 0.2)}
              />
            ))}
            <circle cx={x} cy={y} r={3.5} fill={i === 1 ? p.glow : p.warm} />
          </g>
        ))}
      </g>

      {/* The pendant lamps, hanging over the bell. */}
      {LAMPS.map(({ x, drop }) => (
        <g key={x}>
          <line
            x1={x}
            y1={0}
            x2={x}
            y2={drop - 34}
            stroke={dark ? p.pale : p.ink}
            strokeOpacity={dark ? 0.35 : 0.55}
            strokeWidth={2}
          />
          <path
            d={`M${x - 26} ${drop}Q${x - 24} ${drop - 34} ${x} ${drop - 34}Q${x + 24} ${drop - 34} ${x + 26} ${drop}Z`}
            fill={brass}
            {...rim(shade(brass, -0.4), 1.5, 0.6)}
          />
          <ellipse
            cx={x}
            cy={drop}
            rx={18}
            ry={5}
            fill={mix(p.warm, p.pale, 0.6)}
          />
          <g filter={ids.url('soft')}>
            <ellipse
              cx={x}
              cy={drop + 2}
              rx={12}
              ry={4}
              fill={p.pale}
              opacity={0.9}
            />
          </g>
        </g>
      ))}

      {/* The bell: rings of sound, then the bell itself, its dome shaking on its base. */}
      <g transform={`translate(${BELL.x} ${n(BELL.base - BELL.dome / 2)})`}>
        {[0, 1, 2].map(k => (
          <g
            key={k}
            className="front-desk-ring"
            style={{ animationDelay: `${n(0.14 + k * 0.16)}s` }}
            opacity={0}
          >
            <path
              d={`M${-64 - k * 22} ${-34 - k * 10}Q${-80 - k * 26} ${-7 - k * 5} ${-64 - k * 22} 20M${64 + k * 22} ${-34 - k * 10}Q${80 + k * 26} ${-7 - k * 5} ${64 + k * 22} 20`}
              fill="none"
              stroke={p.glow}
              strokeWidth={4}
              strokeLinecap="round"
            />
          </g>
        ))}
      </g>
      <ellipse
        cx={BELL.x}
        cy={TOP + 1}
        rx={BELL.r + 22}
        ry={7}
        fill={p.ink}
        opacity={0.2}
      />
      <g transform={`translate(${BELL.x} ${BELL.base})`}>
        {/* The base it stands on, which stays put while the bell rings. */}
        <path
          d={roundRect(-BELL.r - 16, 0, (BELL.r + 16) * 2, 16, 7)}
          fill={ids.url('bell-base')}
          {...rim(p.glow, 1.5, 0.5)}
        />
        <g className="front-desk-shake">
          {/* The button on top, which the trick presses. */}
          <g className="front-desk-press">
            <path
              d={`M-4 ${-BELL.dome - 16}V${-BELL.dome + 2}H4V${-BELL.dome - 16}Z`}
              fill={shade(brass, -0.25)}
            />
            <ellipse
              cx={0}
              cy={-BELL.dome - 18}
              rx={14}
              ry={7}
              fill={ids.url('dome')}
              {...rim(p.glow, 1.5, 0.7)}
            />
          </g>
          {/* The dome. */}
          <path
            d={`M${-BELL.r} 0C${-BELL.r} ${n(-BELL.dome * 0.75)} ${n(-BELL.r * 0.55)} ${-BELL.dome} 0 ${-BELL.dome}C${n(BELL.r * 0.55)} ${-BELL.dome} ${BELL.r} ${n(-BELL.dome * 0.75)} ${BELL.r} 0Z`}
            fill={ids.url('dome')}
            {...rim(p.glow, 2.5, 0.75)}
          />
          <path
            d={`M${-BELL.r - 4} 0H${BELL.r + 4}`}
            stroke={mix(brass, p.ink, 0.35)}
            strokeWidth={5}
            strokeLinecap="round"
          />
          <path
            d={`M${n(-BELL.r * 0.62)} -12Q${n(-BELL.r * 0.62)} ${n(-BELL.dome * 0.7)} ${n(-BELL.r * 0.18)} ${n(-BELL.dome * 0.9)}`}
            fill="none"
            stroke={p.pale}
            strokeOpacity={0.8}
            strokeWidth={6}
            strokeLinecap="round"
          />
        </g>
      </g>

      {/* Sparkles round the bell. */}
      <g filter={ids.url('glow')}>
        <Sparkle
          x={BELL.x - 92}
          y={bellTop + 4}
          size={10}
          color={p.warm}
          className="bxs-twinkle"
          delay={0.4}
        />
        <Sparkle
          x={BELL.x + 88}
          y={bellTop - 18}
          size={8}
          color={p.glow}
          className="bxs-twinkle"
          delay={1.6}
        />
        <Sparkle
          x={BELL.x + 60}
          y={bellTop - 54}
          size={6}
          color={p.warm}
          className="bxs-twinkle"
          delay={2.5}
        />
      </g>
    </SceneFrame>
  );
}
