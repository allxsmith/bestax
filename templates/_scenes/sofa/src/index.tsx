/**
 * Sofa: one upholstered sofa as a product's pictures, for a furniture
 * store's product page. Its kinds are the sofa's sizes (a three-seat sofa, a
 * loveseat, a corner sofa with a chaise, an armchair), each from the front,
 * in a living room and as a dimensions drawing, then three pictures every
 * size shares: the sofa from the side, its arm and seat close up, and a
 * swatch of its fabric.
 *
 * The palette is the product's options. Its `body` is the fabric, lit to
 * shaded, and its `warm` is the wood of the legs, so a page that hands the
 * scene a palette built from the fabric and the legs a visitor picked gets
 * every picture redrawn in them. Its `glow` is the lamplight in the room,
 * and its `field` the studio backdrop and the room's wall. The dimensions
 * drawing has measuring lines and no numbers: the page writes those.
 *
 * The seed lays the loops of the weave, the leaves of the plant, the stars
 * in the window and the grain of the wood sample.
 */
import {
  Linear,
  Radial,
  SceneFrame,
  Stars,
  between,
  kindOf,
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
  type SceneIds,
  type SceneProps,
} from '../scene-kit';

const W = 600;
const H = 450;

/** Each kind, with what its picture shows, as block.json's `kinds` has them. */
const KINDS = {
  'sofa-front':
    'A three-seat sofa on tapered wooden legs, seen from the front.',
  'sofa-room':
    'A three-seat sofa in a living room, with a floor lamp, a side table with a plant, a window and a framed picture.',
  'sofa-dimensions':
    'A three-seat sofa from the front, with measuring lines along its width, its height and its seat height.',
  'loveseat-front':
    'A two-seat sofa on tapered wooden legs, seen from the front.',
  'loveseat-room':
    'A two-seat sofa in a living room, with a floor lamp, a side table with a plant, a window and a framed picture.',
  'loveseat-dimensions':
    'A two-seat sofa from the front, with measuring lines along its width, its height and its seat height.',
  'corner-front':
    'A corner sofa with a chaise at one end, on tapered wooden legs, seen from the front.',
  'corner-room':
    'A corner sofa with a chaise in a living room, with a floor lamp, a side table with a plant, a window and a framed picture.',
  'corner-dimensions':
    'A corner sofa with a chaise from the front, with measuring lines along its width, its height and its seat height.',
  'armchair-front': 'An armchair on tapered wooden legs, seen from the front.',
  'armchair-room':
    'An armchair in a living room, with a floor lamp, a side table with a plant, a window and a framed picture.',
  'armchair-dimensions':
    'An armchair from the front, with measuring lines along its width, its height and its seat height.',
  side: 'A sofa on tapered wooden legs, seen from the side.',
  detail: 'The arm, the seat cushions and a front leg of a sofa, close up.',
  fabric:
    'A swatch of upholstery fabric with a turned-up corner, beside a sample of the wood of the legs.',
} as const;

/** A kind of the sofa scene: a size and a view, or a view every size shares. */
export type SofaKind = keyof typeof KINDS;

export interface SofaProps extends SceneProps {
  kind?: SofaKind;
}

type Size = 'sofa' | 'loveseat' | 'corner' | 'armchair';
type View = 'front' | 'room' | 'dimensions' | 'side' | 'detail' | 'fabric';

/** A size's seats, how wide each is, and how wide its chaise is. */
const SIZES: Record<Size, { seats: number; seat: number; chaise: number }> = {
  sofa: { seats: 3, seat: 118, chaise: 0 },
  loveseat: { seats: 2, seat: 118, chaise: 0 },
  corner: { seats: 3, seat: 118, chaise: 150 },
  armchair: { seats: 1, seat: 150, chaise: 0 },
};

/** How wide an arm is, how tall the sofa stands, and how high its seat is. */
const ARM = 56;
const TALL = 250;
const SEAT_HIGH = 120;

/** The side view's sofa, front to back. */
const DEEP = 420;

/** The night in the room's window, in every dark palette, and the sky by day. */
const NIGHT = ['#0b1430', '#1c2c5c'] as const;
const SKY = ['#cfe4f4', '#eef6fb'] as const;

/** A leaf, the hill outside, and the boards of the floor, before the palette tints them. */
const LEAF = '#6f9a64';
const HILL = '#b9d3a8';
const BOARDS = '#b98d5a';

/** The size and the view a kind shows; the shared views show the three-seat sofa. */
function shows(kind: SofaKind): { size: Size; view: View } {
  const [first, second] = kind.split('-');
  return second === undefined
    ? { size: 'sofa', view: first as View }
    : { size: first as Size, view: second as View };
}

/** A sofa's width from the front, arm to arm. */
const widthOf = (size: Size): number =>
  2 * ARM + SIZES[size].seats * SIZES[size].seat + SIZES[size].chaise;

/** What every piece of the sofa is painted with. */
interface Paint {
  ids: SceneIds;
  p: Palette;
  /** The thin outline round the back, the arms and anything that meets the field. */
  edge: string;
  /** The wood of the legs. */
  wood: string;
}

/**
 * The fabric's fills: `lit` top to bottom and `side` across for a rolled arm,
 * `deep` for a face turned from the light, the sheen, the shading that rounds
 * an arm, and the weave, a tile of loops the seed lays.
 */
function Fabric({ ids, p, seed }: { ids: SceneIds; p: Palette; seed: number }) {
  const [lit, tone, deep] = p.body;
  // A loop of the weave catches the light or sits in shadow, in the fabric's
  // own color, so it reads on a pale fabric and a deep one alike.
  const raised = shade(lit, 0.4);
  const sunk = shade(deep, -0.45);
  const loops = scatter(
    subSeed(seed, 1),
    22,
    { x: 2.5, y: 2.5, width: 35, height: 31 },
    { r: [0.8, 1.7], spacing: 5 }
  );
  return (
    <>
      <Linear
        id={ids.id('lit')}
        stops={[
          [0, lit],
          [0.55, tone],
          [1, deep],
        ]}
      />
      <Linear
        id={ids.id('side')}
        to={[1, 0]}
        stops={[
          [0, deep],
          [0.35, tone],
          [1, lit],
        ]}
      />
      <Linear
        id={ids.id('deep')}
        stops={[
          [0, tone],
          [1, shade(deep, -0.12)],
        ]}
      />
      <Radial
        id={ids.id('sheen')}
        cx={0.45}
        cy={0.3}
        r={0.65}
        stops={[
          [0, p.pale, 0.16],
          [1, p.pale, 0],
        ]}
      />
      <Linear
        id={ids.id('roll')}
        to={[1, 0]}
        stops={[
          [0, p.ink, 0.18],
          [0.5, p.pale, p.dark ? 0.04 : 0.12],
          [1, p.ink, 0.2],
        ]}
      />
      <pattern
        id={ids.id('weave')}
        width={40}
        height={36}
        patternUnits="userSpaceOnUse"
      >
        {loops.map((loop, i) => (
          <circle
            key={i}
            cx={loop.x}
            cy={loop.y}
            r={loop.r}
            fill="none"
            stroke={loop.tint < 0.68 ? raised : sunk}
            strokeOpacity={loop.tint < 0.68 ? 0.3 : 0.2}
            strokeWidth={0.8}
          />
        ))}
      </pattern>
    </>
  );
}

/**
 * A piece of upholstery: its fill, the weave and the sheen over it, a piping
 * line just inside its edge, and an outline where it meets the field.
 */
function Pad({
  paint,
  x,
  y,
  width,
  height,
  r,
  fill = 'lit',
  edged = false,
  piping = true,
}: {
  paint: Paint;
  x: number;
  y: number;
  width: number;
  height: number;
  r: number;
  fill?: 'lit' | 'side' | 'deep';
  edged?: boolean;
  piping?: boolean;
}) {
  const { ids, p, edge } = paint;
  const box = { x, y, width, height, rx: r };
  return (
    <g>
      <rect {...box} fill={ids.url(fill)} />
      <rect {...box} fill={ids.url('weave')} />
      <rect {...box} fill={ids.url('sheen')} />
      {piping ? (
        <rect
          x={x + 1.5}
          y={y + 1.5}
          width={width - 3}
          height={height - 3}
          rx={Math.max(0, r - 1.5)}
          fill="none"
          stroke={p.ink}
          strokeOpacity={0.16}
          strokeWidth={1.5}
        />
      ) : null}
      {edged ? <rect {...box} fill="none" {...rim(edge, 1.8, 0.55)} /> : null}
    </g>
  );
}

/** A tapered leg, its top at (x, y), with a lit side. */
function Leg({
  paint,
  x,
  y,
  height = 26,
}: {
  paint: Paint;
  x: number;
  y: number;
  height?: number;
}) {
  const foot = y + height;
  return (
    <g>
      <path
        d={`M${x} ${y}H${x + 14}L${x + 11} ${foot}H${x + 3}Z`}
        fill={paint.wood}
      />
      <path
        d={`M${x} ${y}H${x + 5}L${x + 4} ${foot}H${x + 3}Z`}
        fill={paint.p.pale}
        opacity={0.2}
      />
    </g>
  );
}

/**
 * The sofa from the front, its floor at y = 0 and its left arm's outer edge
 * at x = 0: the back and its cushions, the seats with a lit top over their
 * front face, a chaise at the right end of a corner sofa, the plinth, the
 * rolled arms and the legs.
 */
function Front({ paint, size }: { paint: Paint; size: Size }) {
  const { ids, p } = paint;
  const { seats, seat, chaise } = SIZES[size];
  const total = widthOf(size);
  const inner = total - 2 * ARM;
  const each = Array.from({ length: seats }, (_, i) => ARM + i * seat);
  const end = ARM + seats * seat;
  return (
    <g>
      <Pad
        paint={paint}
        x={ARM - 16}
        y={-TALL}
        width={inner + 32}
        height={198}
        r={30}
        fill="deep"
        edged
        piping={false}
      />
      {each.map(x => (
        <Pad
          key={x}
          paint={paint}
          x={x + 4}
          y={-236}
          width={seat - 8}
          height={140}
          r={24}
        />
      ))}
      {chaise > 0 ? (
        <Pad
          paint={paint}
          x={end + 4}
          y={-232}
          width={chaise - 8}
          height={60}
          r={22}
          fill="deep"
        />
      ) : null}
      {each.map(x => (
        <g key={x}>
          <Pad
            paint={paint}
            x={x + 3}
            y={-SEAT_HIGH}
            width={seat - 6}
            height={26}
            r={10}
            piping={false}
          />
          <Pad
            paint={paint}
            x={x + 2}
            y={-104}
            width={seat - 4}
            height={52}
            r={12}
            fill="deep"
          />
        </g>
      ))}
      {chaise > 0 ? (
        <g>
          <Pad
            paint={paint}
            x={end + 3}
            y={-172}
            width={chaise - 6}
            height={76}
            r={14}
            piping={false}
          />
          <Pad
            paint={paint}
            x={end + 1}
            y={-98}
            width={chaise - 2}
            height={58}
            r={12}
            fill="deep"
          />
        </g>
      ) : null}
      <rect
        x={ARM - 6}
        y={-56}
        width={inner + 12}
        height={30}
        rx={6}
        fill={ids.url('deep')}
      />
      <rect
        x={ARM - 6}
        y={-56}
        width={inner + 12}
        height={30}
        rx={6}
        fill={p.ink}
        opacity={0.14}
      />
      {[0, total - ARM].map(x => (
        <g key={x}>
          <Pad
            paint={paint}
            x={x}
            y={-176}
            width={ARM}
            height={150}
            r={26}
            fill="side"
            edged
          />
          <rect
            x={x}
            y={-176}
            width={ARM}
            height={150}
            rx={26}
            fill={ids.url('roll')}
            opacity={0.6}
          />
        </g>
      ))}
      <Leg paint={paint} x={8} y={-26} />
      <Leg paint={paint} x={total - 22} y={-26} />
      {total > 400 ? (
        <Leg paint={paint} x={Math.round(total / 2 - 7)} y={-26} />
      ) : null}
    </g>
  );
}

/** The sofa from the side: the back leaning away, the seat, and the arm across it. */
function Side({ paint }: { paint: Paint }) {
  const { p } = paint;
  return (
    <g>
      <g transform="rotate(-9 70 -140)">
        <Pad
          paint={paint}
          x={30}
          y={-268}
          width={86}
          height={200}
          r={34}
          fill="deep"
          edged
        />
      </g>
      <Pad
        paint={paint}
        x={44}
        y={-128}
        width={330}
        height={60}
        r={22}
        piping={false}
      />
      <Pad
        paint={paint}
        x={40}
        y={-178}
        width={340}
        height={152}
        r={30}
        edged
      />
      <rect
        x={40}
        y={-178}
        width={340}
        height={22}
        rx={11}
        fill={p.pale}
        opacity={0.12}
      />
      <rect
        x={56}
        y={-40}
        width={308}
        height={14}
        rx={4}
        fill={p.ink}
        opacity={0.16}
      />
      <Leg paint={paint} x={54} y={-26} />
      <Leg paint={paint} x={352} y={-26} />
    </g>
  );
}

/**
 * The studio a product stands in: the field, a soft light high in the
 * middle, and a floor that darkens toward the front.
 */
function Studio({ ids, p }: { ids: SceneIds; p: Palette }) {
  const floor = p.dark ? p.ink : mix(p.field[2], p.ink, 0.12);
  return (
    <g>
      <defs>
        <Linear
          id={ids.id('field')}
          stops={[
            [0, p.field[0]],
            [0.6, p.field[1]],
            [1, p.field[2]],
          ]}
        />
        <Radial
          id={ids.id('light')}
          cy={0.38}
          r={0.55}
          stops={[
            [0, p.pale, p.dark ? 0.08 : 0.7],
            [1, p.pale, 0],
          ]}
        />
        <Linear
          id={ids.id('floor')}
          stops={[
            [0, floor, 0],
            [0.18, floor, p.dark ? 0.22 : 0.5],
            [1, floor, p.dark ? 0.3 : 0.65],
          ]}
        />
      </defs>
      <rect width={W} height={H} fill={ids.url('field')} />
      <rect width={W} height={H} fill={ids.url('light')} />
      <rect y={318} width={W} height={H - 318} fill={ids.url('floor')} />
    </g>
  );
}

/** The soft shadow under something standing at (cx, cy), `rx` to each side. */
function Shadow({
  ids,
  cx,
  cy,
  rx,
  ry = 12,
}: {
  ids: SceneIds;
  cx: number;
  cy: number;
  rx: number;
  ry?: number;
}) {
  return (
    <ellipse
      cx={n(cx)}
      cy={n(cy)}
      rx={n(rx)}
      ry={n(ry)}
      fill={ids.url('shadow')}
    />
  );
}

/**
 * The measuring lines of the dimensions drawing, round a sofa whose left
 * edge is at `left` and whose floor is at `floor`, drawn at `scale`: its
 * width below, its height on the right and its seat height on the left, each
 * a line between two ticks.
 */
function Measures({
  p,
  left,
  right,
  floor,
  scale,
}: {
  p: Palette;
  left: number;
  right: number;
  floor: number;
  scale: number;
}) {
  const top = n(floor - TALL * scale);
  const seat = n(floor - SEAT_HIGH * scale);
  const below = floor + 34;
  const beside = n(right + 22);
  const before = n(left - 22);
  const [l, r] = [n(left), n(right)];
  return (
    <path
      d={
        `M${l} ${below}H${r}M${l} ${below - 7}V${below + 7}M${r} ${below - 7}V${below + 7}` +
        `M${beside} ${top}V${floor}M${n(beside - 7)} ${top}H${n(beside + 7)}M${n(beside - 7)} ${floor}H${n(beside + 7)}` +
        `M${before} ${seat}V${floor}M${n(before - 7)} ${seat}H${n(before + 7)}M${n(before - 7)} ${floor}H${n(before + 7)}`
      }
      fill="none"
      stroke={
        p.dark ? mix(p.pale, p.field[1], 0.3) : mix(p.ink, p.field[1], 0.3)
      }
      strokeWidth={1.6}
      strokeLinecap="round"
    />
  );
}

/** The swatch: a card of the fabric with a corner turned up, and a sample of the wood. */
function Swatch({ paint, seed }: { paint: Paint; seed: number }) {
  const { p, edge, wood } = paint;
  const next = random(subSeed(seed, 4));
  const grain = [13, 26].map(y => {
    const dip = n(between(next, -7, -3));
    const lift = n(between(next, 2, 6));
    return `M8 ${y}q${n(between(next, 26, 36))} ${dip} 76 ${lift}`;
  });
  return (
    <g>
      <g transform="rotate(-6 300 225)">
        <Pad
          paint={paint}
          x={130}
          y={90}
          width={340}
          height={260}
          r={14}
          edged
          piping={false}
        />
        <path
          d="M470 286V336Q470 350 456 350H400Z"
          fill={shade(p.body[0], 0.18)}
          {...rim(edge, 1.2, 0.5)}
        />
        <path
          d="M146 108H454"
          fill="none"
          stroke={p.pale}
          strokeOpacity={0.34}
          strokeWidth={1.4}
          strokeDasharray="5 5"
        />
      </g>
      <g transform="translate(408 300) rotate(8)">
        <rect width={92} height={40} rx={6} fill={wood} />
        <rect width={92} height={40} rx={6} fill={p.pale} opacity={0.14} />
        <path
          d={grain.join('')}
          fill="none"
          stroke={p.ink}
          strokeOpacity={0.18}
          strokeWidth={1.2}
          strokeLinecap="round"
        />
      </g>
    </g>
  );
}

/** The glass of the room's window. */
const GLASS = { x: 86, y: 66, width: 130, height: 124 };

/**
 * The living room behind and round the sofa: the wall, a window with the
 * night or the day in it, a framed picture, the floor and a rug, a side
 * table with a plant, and a floor lamp with its light. A still picture's
 * stars hold too, where another scene on the page brings the rules that would
 * move them.
 */
function Room({
  paint,
  seed,
  still,
}: {
  paint: Paint;
  seed: number;
  still: boolean;
}) {
  const { ids, p, wood } = paint;
  const trim = shade(p.field[1], p.dark ? 0.1 : -0.1);
  const boards = mix(p.field[2], BOARDS, p.dark ? 0.16 : 0.5);
  const rug = mix(p.field[1], p.pale, p.dark ? 0.16 : 0.45);
  const stand = p.dark
    ? mix(p.field[2], p.pale, 0.3)
    : mix(p.ink, p.field[2], 0.15);
  const lampShade = mix(p.pale, p.glow, p.dark ? 0.4 : 0.14);
  const paper = p.dark ? shade(p.field[2], 0.08) : mix(p.field[1], p.pale, 0.7);
  const leaf = mix(LEAF, p.field[1], p.dark ? 0.15 : 0);
  const next = random(subSeed(seed, 2));
  const leaves = [
    [-26, -40],
    [-8, -58],
    [12, -50],
    [28, -34],
    [2, -30],
  ].map(([dx, dy]) => {
    const x = dx + between(next, -4, 4);
    const y = dy + between(next, -5, 5);
    return `M92 286Q${n(92 + x * 0.4)} ${n(286 + y * 0.6)} ${n(92 + x)} ${n(286 + y)}`;
  });
  const hill = [
    n(between(next, 136, 146)),
    n(between(next, 148, 156)),
    n(between(next, 142, 150)),
  ];
  return (
    <g>
      <defs>
        <Linear
          id={ids.id('wall')}
          stops={[
            [0, p.field[0]],
            [0.6, p.field[1]],
            [1, p.field[2]],
          ]}
        />
        <Linear
          id={ids.id('boards')}
          stops={[
            [0, boards],
            [1, shade(boards, -0.14)],
          ]}
        />
        <Linear
          id={ids.id('sky')}
          stops={
            p.dark
              ? [
                  [0, NIGHT[0]],
                  [1, NIGHT[1]],
                ]
              : [
                  [0, SKY[0]],
                  [1, SKY[1]],
                ]
          }
        />
        <Radial
          id={ids.id('lamp')}
          stops={[
            [0, p.glow, p.dark ? 0.5 : 0.28],
            [1, p.glow, 0],
          ]}
        />
      </defs>
      <rect width={W} height={H} fill={ids.url('wall')} />

      {/* The window: its frame, the glass, and what is outside. */}
      <rect x={78} y={58} width={146} height={140} rx={12} fill={trim} />
      <rect {...GLASS} rx={8} fill={ids.url('sky')} />
      {p.dark ? (
        <g>
          <Stars
            seed={subSeed(seed, 3)}
            count={12}
            box={{ x: 92, y: 72, width: 118, height: 112 }}
            palette={p}
            twinkle={!still}
            options={{ r: [0.6, 1.5], spacing: 12 }}
          />
          <circle cx={182} cy={96} r={12} fill={p.pale} />
          <circle cx={188} cy={92} r={11} fill={NIGHT[0]} />
        </g>
      ) : (
        <path
          d={`M86 160Q130 ${hill[0]} 170 ${hill[1]}T216 ${hill[2]}V182Q216 190 208 190H94Q86 190 86 182Z`}
          fill={HILL}
          opacity={0.75}
        />
      )}
      <path
        d="M151 66V190M86 128H216"
        fill="none"
        stroke={trim}
        strokeWidth={5}
      />

      {/* The framed picture, in the fabric's color. */}
      <rect
        x={282}
        y={82}
        width={104}
        height={76}
        rx={4}
        fill={paper}
        stroke={trim}
        strokeWidth={5}
      />
      <circle cx={318} cy={118} r={18} fill={mix(p.body[1], paper, 0.35)} />
      <path
        d="M300 146Q336 116 370 146Z"
        fill={shade(p.body[1], -0.2)}
        opacity={0.7}
      />

      {/* The floor, its skirting line, and the rug. */}
      <rect y={352} width={W} height={H - 352} fill={ids.url('boards')} />
      <rect y={350} width={W} height={5} fill={shade(p.field[2], -0.12)} />
      <ellipse cx={318} cy={398} rx={236} ry={30} fill={rug} opacity={0.88} />

      {/* The lamp's light on the wall. */}
      <circle cx={506} cy={150} r={150} fill={ids.url('lamp')} />

      {/* The side table, its pot and the plant. */}
      <path d="M86 318H98L100 380H84Z" fill={shade(wood, -0.22)} />
      <rect
        x={44}
        y={312}
        width={96}
        height={9}
        rx={3}
        fill={shade(wood, -0.15)}
      />
      <ellipse cx={92} cy={312} rx={48} ry={10} fill={wood} />
      {leaves.map(d => (
        <path
          key={d}
          d={d}
          fill="none"
          stroke={leaf}
          strokeWidth={7}
          strokeLinecap="round"
        />
      ))}
      <path
        d="M78 312Q76 286 92 280Q108 286 106 312Z"
        fill={mix(p.field[2], p.body[1], p.dark ? 0.5 : 0.3)}
      />

      {/* The floor lamp: three legs, its shade, and the light it throws down. */}
      <path
        d="M506 160L470 382M506 160L540 382M506 160L508 384"
        fill="none"
        stroke={stand}
        strokeWidth={4}
        strokeLinecap="round"
      />
      <path
        d="M456 160H556L600 352H412Z"
        fill={p.glow}
        opacity={p.dark ? 0.08 : 0.05}
      />
      <path d="M470 94H542L556 160H456Z" fill={lampShade} />
      <path
        d="M470 94H542L556 160H456Z"
        fill="none"
        {...rim(p.glow, 1.6, p.dark ? 0.7 : 0.35)}
      />
    </g>
  );
}

export function Sofa(props: SofaProps) {
  const kind = kindOf(KINDS, props.kind);
  const { seed = 1, label = KINDS[kind] } = props;
  const ids = useSceneIds('sofa', props.idPrefix);
  const p = paletteFor(props, 'sunlit');
  const { size, view } = shows(kind);
  const paint: Paint = {
    ids,
    p,
    edge: shade(p.body[0], p.dark ? 0.45 : 0.35),
    wood: p.warm,
  };

  // Where the sofa stands: how large it is drawn, its left edge and its
  // floor. The close-up is the front view grown until an arm and a seat
  // fill the frame.
  const width = view === 'side' ? DEEP : widthOf(size);
  const scale = n(
    view === 'detail'
      ? 1.95
      : view === 'side'
        ? 1.15
        : view === 'room'
          ? Math.min(0.78, 380 / width)
          : view === 'dimensions'
            ? Math.min(1, 400 / width)
            : Math.min(1.12, 500 / width)
  );
  const centre = view === 'room' ? 318 : 300;
  const left = view === 'detail' ? 44 : n(centre - (width * scale) / 2);
  const floor =
    view === 'detail'
      ? 440
      : view === 'room'
        ? 386
        : view === 'dimensions'
          ? 356
          : 372;
  const shadow =
    view === 'fabric'
      ? { cx: 300, cy: 392, rx: 190 }
      : {
          cx: left + (width * scale) / 2,
          cy: floor,
          rx: (width * scale) / 2 + 22,
        };

  return (
    <SceneFrame {...props} name="sofa" width={W} height={H} label={label}>
      <defs>
        <Fabric ids={ids} p={p} seed={seed} />
        <Radial
          id={ids.id('shadow')}
          stops={[
            [0, p.ink, p.dark ? 0.6 : 0.3],
            [0.6, p.ink, p.dark ? 0.3 : 0.14],
            [1, p.ink, 0],
          ]}
        />
      </defs>
      {view === 'room' ? (
        <Room paint={paint} seed={seed} still={props.still ?? false} />
      ) : (
        <Studio ids={ids} p={p} />
      )}
      <Shadow ids={ids} {...shadow} />
      {view === 'fabric' ? (
        <Swatch paint={paint} seed={seed} />
      ) : (
        <g transform={`translate(${left} ${floor}) scale(${scale})`}>
          {view === 'side' ? (
            <Side paint={paint} />
          ) : (
            <Front paint={paint} size={size} />
          )}
        </g>
      )}
      {view === 'dimensions' ? (
        <Measures
          p={p}
          left={left}
          right={left + width * scale}
          floor={floor}
          scale={scale}
        />
      ) : null}
    </SceneFrame>
  );
}
