/**
 * Team room: one person of a team on a call, each in a room that says who
 * they are, for a call's tiles. Six kinds, by the `kind` prop: a workbench
 * (the default), a kitchen, a train seat, a garden shed, a studio and a
 * meeting room. Nobody has a face to read: hair, hat, clothes and room tell
 * them apart, down to a phone's tile. The person sits in the middle of an
 * eight to five frame with nothing that matters near its edges, so an upright
 * tile at fit="cover" keeps them whole.
 *
 * They breathe all the time, and `pose` has them lean in, nod or hold a hand
 * up, shifting over so a narrow tile still shows the hand. A nod dips twice
 * and comes back up, so to nod again, go back to `rest` first. A still
 * picture, or one under reduced motion, holds the pose. The scene never says
 * who is speaking: that belongs to the tile round it.
 *
 * On a dark palette it's evening: lamps are lit in the palette's warm accent,
 * and the whole room takes their color. The seed picks the colors of the
 * small things, the hills outside, and when each breath starts.
 */
import type { ReactNode } from 'react';
import {
  Linear,
  Radial,
  SceneFrame,
  Stars,
  between,
  cos,
  kindOf,
  mix,
  n,
  paletteFor,
  rad,
  random,
  sin,
  smooth,
  subSeed,
  useSceneIds,
  type Palette,
  type Point,
  type SceneIds,
  type SceneProps,
} from '../scene-kit';
import {
  Person,
  personMotion,
  personTone,
  roomTone,
  type PersonName,
  type Pose,
  type Tone,
} from '../people-kit';

const W = 640;
const H = 400;

/** What each kind shows, its default label, in block.json's order. */
const KINDS = {
  workbench:
    'A person in goggles and an apron at a workbench, with a wheel, a bike frame and hand tools on the pegboard behind them.',
  kitchen:
    'A person with curly hair and a cardigan at a kitchen table, with a window, a kettle and shelves of jars and mugs behind them.',
  train:
    'A person in headphones and a scarf in a train seat, with hills outside the wide window behind them.',
  shed: 'A person in a knitted hat in a garden shed, with a string of lights, a small window, potted plants and hand tools behind them.',
  studio:
    'A person with chin-length hair at a studio desk, with a pinboard of sketches, a desk lamp and paint jars behind them.',
  meeting:
    'A person in a headscarf and a blazer at a meeting table, with a chart on a whiteboard, a clock and a tall plant behind them.',
} as const;

export type TeamRoomKind = keyof typeof KINDS;

export interface TeamRoomProps extends SceneProps {
  kind?: TeamRoomKind;
  /** What they do: sit, lean in, nod twice, or hold a hand up. */
  pose?: Pose;
}

/** Who sits in each room. */
const WHO: Record<TeamRoomKind, PersonName> = {
  workbench: 'goggles',
  kitchen: 'curls',
  train: 'headphones',
  shed: 'beanie',
  studio: 'bob',
  meeting: 'headscarf',
};

/**
 * How bright each room is after dark. The shed is the dimmest, since its
 * boards are close to its person's skin.
 */
const LEVEL: Record<TeamRoomKind, number> = {
  workbench: 0.5,
  kitchen: 0.52,
  train: 0.5,
  shed: 0.42,
  studio: 0.5,
  meeting: 0.5,
};

/** The wall behind each room, top to bottom. */
const WALL: Record<TeamRoomKind, [string, string]> = {
  workbench: ['#efe1c8', '#e4d0b0'],
  kitchen: ['#fbeedd', '#f6dfc4'],
  train: ['#dfe7e4', '#c9d5d3'],
  shed: ['#c9a87e', '#b08c62'],
  studio: ['#eee9f0', '#e2dbe4'],
  meeting: ['#e3ecea', '#d3dfdc'],
};

const TEAL = '#1c7f78';
const RUST = '#c0614a';
const AMBER = '#eda326';
const MUSTARD = '#d9a441';
const APRICOT = '#e58a5b';
const BLUE = '#5a6fa8';
const LEAF = '#4f9a74';
const LEAF_DEEP = '#3a7f60';
const CLAY = '#c97b52';
const WOOD = '#b9855a';
const WOOD_DEEP = '#9a6d43';
const STEEL = '#4c5f69';
const IRON = '#38464d';
const DULL = '#8a979b';
const PAPER = '#fffdf6';
const CREAM = '#f3e6d0';
const SLATE = '#33434c';

/** The colors the small things come in, in an order the seed turns. */
const PAINTS = [TEAL, RUST, MUSTARD, BLUE, APRICOT, LEAF];

/** What every part of a room paints with. */
interface Room {
  p: Palette;
  ids: SceneIds;
  seed: number;
  /** A color in the room's light. */
  tone: Tone;
  /** The `at`th small thing's color, in the room's light. */
  paint: (at: number) => string;
}

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

const range = (count: number) => Array.from({ length: count }, (_, at) => at);

/** Hills across a window, `depth` of the way down it, from their own seed. */
function hills(seed: number, box: Box, depth: number, rise: number): string {
  const { x, y, w, h } = box;
  const next = random(seed);
  const top: Point[] = range(6).map(at => [
    n(x + (w * at) / 5),
    n(y + h * (depth - between(next, 0, rise))),
  ]);
  return `${smooth(top)}L${x + w} ${y + h}L${x} ${y + h}Z`;
}

/** What a window looks out on: a sky, a sun or a moon and two rows of hills. */
function Outside({
  room: { p, ids, seed },
  box,
  sun,
}: {
  room: Room;
  box: Box;
  sun: { x: number; y: number; r: number };
}) {
  const { x, y, w, h } = box;
  return (
    <>
      <rect x={x} y={y} width={w} height={h} fill={ids.url('sky')} />
      {p.dark && (
        <Stars
          seed={subSeed(seed, 4)}
          count={w > 300 ? 16 : 7}
          box={{ x, y, width: w, height: n(h * 0.5) }}
          palette={p}
          options={{ r: [0.8, 1.7], spacing: 12 }}
        />
      )}
      <circle
        cx={sun.x}
        cy={sun.y}
        r={sun.r}
        fill={p.dark ? mix(p.pale, p.warm, 0.35) : '#ffd68a'}
      />
      <path
        d={hills(subSeed(seed, 5), box, 0.72, 0.22)}
        fill={p.dark ? mix(p.field[2], LEAF_DEEP, 0.4) : '#a9cfb0'}
      />
      <path
        d={hills(subSeed(seed, 6), box, 0.9, 0.14)}
        fill={p.dark ? mix(p.field[1], LEAF_DEEP, 0.28) : '#84b992'}
      />
    </>
  );
}

/** A small window with a frame and four panes. */
function Window({ room, x, y, w, h }: Box & { room: Room }) {
  const { ids, tone } = room;
  return (
    <>
      <rect
        x={x - 8}
        y={y - 8}
        width={w + 16}
        height={h + 16}
        rx={8}
        fill={tone(PAPER)}
      />
      <clipPath id={ids.id('glass')}>
        <rect x={x} y={y} width={w} height={h} rx={3} />
      </clipPath>
      <g clipPath={ids.url('glass')}>
        <Outside
          room={room}
          box={{ x, y, w, h }}
          sun={{ x: n(x + w * 0.74), y: n(y + h * 0.26), r: 11 }}
        />
      </g>
      <path
        d={`M${x + w / 2} ${y}V${y + h}M${x} ${y + h / 2}H${x + w}`}
        stroke={tone(PAPER)}
        strokeWidth={6}
      />
    </>
  );
}

const FRONDS = [
  [-26, -52],
  [-12, -70],
  [4, -78],
  [20, -64],
  [32, -44],
] as const;

/** A plant in a clay pot, standing on (x, y). */
function Plant({
  room: { tone },
  x,
  y,
  size,
}: {
  room: Room;
  x: number;
  y: number;
  size: number;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      {FRONDS.map(([a, b], at) => (
        <path
          key={a}
          d={
            `M0 -32C${n(a * 0.2)} ${n(b * 0.6 - 32)} ${n(a * 0.6)} ${n(b * 0.9 - 32)} ${a} ${b - 32}` +
            `C${n(a * 1.1 + 8)} ${n(b * 0.6 - 32)} ${n(a * 0.6 + 8)} ${n(b * 0.2 - 32)} 0 -32Z`
          }
          fill={tone(at % 2 ? LEAF : LEAF_DEEP)}
        />
      ))}
      <path d="M-20 -36H20L15 0H-15Z" fill={tone(CLAY)} />
      <rect
        x={-23}
        y={-40}
        width={46}
        height={10}
        rx={3}
        fill={tone('#b56a44')}
      />
    </g>
  );
}

/** Lamplight falling round (x, y), after dark only. */
function Light({
  room: { p, ids },
  x,
  y,
  r,
}: {
  room: Room;
  x: number;
  y: number;
  r: number;
}) {
  return p.dark ? <circle cx={x} cy={y} r={r} fill={ids.url('lamp')} /> : null;
}

/** The wheel on the workbench's pegboard. */
function Wheel({ room: { tone } }: { room: Room }) {
  const [x, y, r] = [116, 128, 56];
  const spokes = [0, 30, 60, 90, 120, 150].map(degrees => {
    const dx = r * cos(rad(degrees));
    const dy = r * sin(rad(degrees));
    return `M${n(x - dx)} ${n(y - dy)}L${n(x + dx)} ${n(y + dy)}`;
  });
  return (
    <>
      <path d={spokes.join('')} stroke={tone(DULL)} strokeWidth={1.4} />
      <circle
        cx={x}
        cy={y}
        r={r}
        fill="none"
        stroke={tone(IRON)}
        strokeWidth={7}
      />
      <circle cx={x} cy={y} r={5} fill={tone(IRON)} />
    </>
  );
}

function Workbench({ room }: { room: Room }) {
  const { tone, paint } = room;
  return (
    <>
      <rect
        x={30}
        y={34}
        width={580}
        height={196}
        rx={10}
        fill={tone('#d3b283')}
      />
      <path
        d={range(5)
          .map(row => `M56 ${56 + row * 38}H584`)
          .join('')}
        stroke={tone('#b8935f')}
        strokeWidth={5}
        strokeLinecap="round"
        strokeDasharray="0 33"
      />
      <Light room={room} x={320} y={10} r={300} />
      <Wheel room={room} />
      <g stroke={tone(STEEL)} strokeWidth={9} strokeLinecap="round" fill="none">
        <path d="M212 66V138M426 64V150" />
        <path d="M203 58a10 10 0 1 1 18 0M417 52v10h18v-10" strokeWidth={6} />
      </g>
      <path d="M456 60h34l-8 16h-18zM466 76h14v70h-14z" fill={paint(1)} />
      <path
        d="M498 196L538 110L556 196ZM538 110H594L556 196M590 92L604 146"
        fill="none"
        stroke={tone(TEAL)}
        strokeWidth={11}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M526 100h26"
        stroke={tone(IRON)}
        strokeWidth={9}
        strokeLinecap="round"
      />
    </>
  );
}

function Kitchen({ room }: { room: Room }) {
  const { p, tone, paint } = room;
  return (
    <>
      <Light room={room} x={250} y={60} r={300} />
      <Window room={room} x={52} y={54} w={136} h={130} />
      {[86, 172].map(y => (
        <rect
          key={y}
          x={396}
          y={y}
          width={216}
          height={11}
          rx={4}
          fill={tone(WOOD)}
        />
      ))}
      {[44, 34, 50, 38, 46].map((h, at) => (
        <g key={h}>
          <rect
            x={408 + at * 39}
            y={86 - h}
            width={28}
            height={h}
            rx={6}
            fill={paint(at)}
          />
          <rect
            x={411 + at * 39}
            y={80 - h}
            width={22}
            height={8}
            rx={3}
            fill={tone(CREAM)}
          />
        </g>
      ))}
      {[414, 462, 510, 558].map((x, at) => (
        <g key={x}>
          <path
            d={`M${x} 142h32v18a12 12 0 0 1 -12 12h-8a12 12 0 0 1 -12 -12z`}
            fill={paint(at + 2)}
          />
          <path
            d={`M${x + 32} 148a8 8 0 0 1 0 14`}
            fill="none"
            stroke={paint(at + 2)}
            strokeWidth={4}
          />
        </g>
      ))}
      <path d="M250 0V26" stroke={tone(STEEL)} strokeWidth={3} />
      <path
        d="M222 52C224 34 236 26 250 26S276 34 278 52Z"
        fill={p.dark ? p.warm : TEAL}
      />
      <rect y={268} width={W} height={14} fill={tone(CREAM)} />
      <rect y={282} width={W} height={118} fill={tone('#7fa8a0')} />
      <path d="M112 268v-34q0 -20 24 -20t24 20v34z" fill={tone(STEEL)} />
      <path
        d="M160 236l22 -12"
        stroke={tone(STEEL)}
        strokeWidth={9}
        strokeLinecap="round"
      />
      <path
        d="M118 214q18 -26 36 0"
        fill="none"
        stroke={tone(STEEL)}
        strokeWidth={6}
      />
      <Plant room={room} x={504} y={268} size={0.8} />
    </>
  );
}

function Train({ room }: { room: Room }) {
  const { p, ids, tone, paint } = room;
  const box = { x: 44, y: 60, w: 552, h: 168 };
  return (
    <>
      <rect
        x={34}
        y={50}
        width={572}
        height={188}
        rx={26}
        fill={tone('#8fa3a6')}
      />
      <clipPath id={ids.id('glass')}>
        <rect x={box.x} y={box.y} width={box.w} height={box.h} rx={18} />
      </clipPath>
      <g clipPath={ids.url('glass')}>
        <Outside room={room} box={box} sun={{ x: 128, y: 102, r: 17 }} />
        <path
          d="M44 84C130 100 170 100 210 80S420 104 470 80S560 92 596 88"
          fill="none"
          stroke={p.dark ? mix(p.field[2], p.pale, 0.2) : '#7b8f92'}
          strokeWidth={2.5}
        />
      </g>
      <path
        d="M210 60V228M470 60V228"
        stroke={tone('#8fa3a6')}
        strokeWidth={8}
      />
      <Light room={room} x={320} y={0} r={270} />
      <rect y={14} width={W} height={16} fill={tone('#a9b9b9')} />
      <rect x={404} y={-4} width={104} height={22} rx={6} fill={paint(1)} />
      <rect x={96} y={-6} width={84} height={24} rx={6} fill={paint(2)} />
      <path
        d="M176 400V174Q176 122 230 118H410Q464 122 464 174V400Z"
        fill={tone('#1b6e74')}
      />
      <path
        d="M236 118H404V170Q404 184 390 184H250Q236 184 236 170Z"
        fill={tone(CREAM)}
      />
      <path
        d="M500 400V250Q500 224 526 222H640V400ZM0 222H114Q140 224 140 250V400H0Z"
        fill={tone('#17595f')}
      />
    </>
  );
}

function Shed({ room }: { room: Room }) {
  const { p, tone } = room;
  return (
    <>
      <path
        d={range(8)
          .map(at => `M${70 + at * 72} 0V400`)
          .join('')}
        stroke={tone('#93714b')}
        strokeWidth={3}
        opacity={0.75}
      />
      <Light room={room} x={320} y={20} r={340} />
      <Window room={room} x={60} y={66} w={124} h={116} />
      <path
        d="M40 60C60 30 90 50 96 74M190 60C176 40 160 52 160 78"
        fill="none"
        stroke={tone(LEAF_DEEP)}
        strokeWidth={7}
        strokeLinecap="round"
      />
      <path
        d="M0 22C110 54 210 54 320 22S530 54 640 22"
        fill="none"
        stroke={tone('#4d3d2b')}
        strokeWidth={3}
      />
      {[60, 124, 188, 252, 388, 452, 516, 580].map((x, at) => (
        <g key={x}>
          <Light room={room} x={x} y={50} r={34} />
          <circle
            cx={x}
            cy={at % 4 === 0 || at % 4 === 3 ? 46 : 52}
            r={7}
            fill={p.dark ? p.warm : '#fff0c4'}
          />
        </g>
      ))}
      <rect
        x={454}
        y={150}
        width={186}
        height={11}
        rx={3}
        fill={tone('#6f5335')}
      />
      {[474, 528, 582].map((x, at) => (
        <g key={x}>
          <path d={`M${x} 118h36l-5 32h-26z`} fill={tone(CLAY)} />
          <circle cx={x + 10} cy={110} r={11} fill={tone(LEAF)} />
          <circle cx={x + 26} cy={108} r={12} fill={tone(LEAF_DEEP)} />
          {at === 1 && <circle cx={x + 18} cy={96} r={8} fill={tone(AMBER)} />}
        </g>
      ))}
      <path
        d="M480 176V230M562 176V226"
        stroke={tone('#5a4630')}
        strokeWidth={6}
      />
      <path d="M468 230h24l-4 34q-8 10 -16 0z" fill={tone(DULL)} />
      <path
        d="M544 226h36M546 224v26M562 226v26M578 226v26"
        stroke={tone(DULL)}
        strokeWidth={6}
        strokeLinecap="round"
      />
    </>
  );
}

function Studio({ room }: { room: Room }) {
  const { p, tone, paint } = room;
  return (
    <>
      <Light room={room} x={455} y={90} r={260} />
      <rect
        x={40}
        y={42}
        width={290}
        height={180}
        rx={8}
        fill={tone('#d8b98d')}
        stroke={tone('#a98558')}
        strokeWidth={7}
      />
      <g transform="rotate(-3 110 110)">
        <rect x={62} y={64} width={98} height={76} fill={tone(PAPER)} />
        <g
          stroke={tone(TEAL)}
          strokeWidth={4}
          fill="none"
          strokeLinejoin="round"
        >
          <circle cx={84} cy={116} r={12} />
          <circle cx={138} cy={116} r={12} />
          <path d="M84 116L98 92H124L138 116M98 92L108 116H124" />
        </g>
      </g>
      {range(4).map(at => (
        <rect
          key={at}
          x={180 + at * 30}
          y={62 + (at % 2) * 7}
          width={24}
          height={42}
          rx={3}
          fill={paint(at)}
        />
      ))}
      <rect x={66} y={156} width={66} height={48} fill={tone('#f2d6c2')} />
      <rect x={180} y={124} width={50} height={70} fill={tone(PAPER)} />
      <path
        d="M190 140h30M190 152h30M190 164h18"
        stroke={tone(DULL)}
        strokeWidth={4}
      />
      <rect
        x={420}
        y={190}
        width={190}
        height={11}
        rx={3}
        fill={tone('#8a6a8c')}
      />
      {range(3).map(at => (
        <g key={at}>
          <rect
            x={432 + at * 40}
            y={150}
            width={34}
            height={40}
            rx={4}
            fill={tone('#cfd6d6')}
          />
          <rect
            x={432 + at * 40}
            y={162}
            width={34}
            height={16}
            fill={paint(at + 1)}
          />
        </g>
      ))}
      <Plant room={room} x={582} y={190} size={0.7} />
      <path
        d="M548 118V60L494 34L466 72"
        fill="none"
        stroke={tone(SLATE)}
        strokeWidth={7}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M444 92L462 58L494 80Z" fill={p.dark ? p.warm : AMBER} />
    </>
  );
}

function Meeting({ room }: { room: Room }) {
  const { tone, paint } = room;
  return (
    <>
      <Light room={room} x={320} y={0} r={320} />
      <rect
        x={44}
        y={40}
        width={250}
        height={150}
        rx={10}
        fill={tone(PAPER)}
        stroke={tone('#93a6a6')}
        strokeWidth={6}
      />
      {[38, 58, 74].map((h, at) => (
        <rect
          key={h}
          x={74 + at * 34}
          y={166 - h}
          width={24}
          height={h}
          rx={3}
          fill={tone(TEAL)}
        />
      ))}
      <path
        d="M74 72H170"
        stroke={tone(DULL)}
        strokeWidth={6}
        strokeLinecap="round"
      />
      <rect x={190} y={66} width={80} height={34} rx={4} fill={paint(2)} />
      <circle
        cx={428}
        cy={84}
        r={34}
        fill={tone(PAPER)}
        stroke={tone(SLATE)}
        strokeWidth={6}
      />
      <path
        d="M428 84L413 75M428 84L451 90"
        stroke={tone(SLATE)}
        strokeWidth={5}
        strokeLinecap="round"
      />
      <rect x={503} width={137} height={290} fill={tone('#c3d8d6')} />
      <path
        d="M520 150L590 40M540 190L625 60"
        stroke={tone(PAPER)}
        strokeWidth={6}
        opacity={0.5}
      />
      <path d="M500 0V290" stroke={tone('#93a6a6')} strokeWidth={6} />
      <Plant room={room} x={566} y={300} size={1.2} />
      <path
        d="M206 400V230Q206 206 230 204H410Q434 206 434 230V400Z"
        fill={tone(STEEL)}
      />
    </>
  );
}

/** Each room behind its person. */
const BEHIND: Record<TeamRoomKind, (props: { room: Room }) => ReactNode> = {
  workbench: Workbench,
  kitchen: Kitchen,
  train: Train,
  shed: Shed,
  studio: Studio,
  meeting: Meeting,
};

/**
 * How far a table runs past the frame's bottom, so the person behind it never
 * shows as a hairline there at a size that rounds to part of a pixel.
 */
const PAST = 12;

/** A table across the front, its top edge round `y`. */
const Table = ({ y, top, side }: { y: number; top: string; side: string }) => (
  <>
    <rect y={y} width={W} height={H - y + PAST} fill={side} />
    <rect y={y - 6} width={W} height={13} fill={top} />
  </>
);

/** What stands between the person and us. */
const FRONT: Record<TeamRoomKind, (room: Room) => ReactNode> = {
  workbench: ({ tone }) => (
    <>
      <path
        d="M92 340v-30h64v30zM76 306h34v16H76zM150 306h30v16h-30z"
        fill={tone('#50606a')}
      />
      <path
        d="M168 314h26"
        stroke={tone(SLATE)}
        strokeWidth={6}
        strokeLinecap="round"
      />
      <path d="M430 341l8 -34h64l8 34z" fill={tone(PAPER)} />
      <path d="M448 318h40M446 328h30" stroke={tone(TEAL)} strokeWidth={4} />
      <Table y={346} top={tone(WOOD)} side={tone(WOOD_DEEP)} />
    </>
  ),
  kitchen: ({ tone }) => (
    <>
      <path
        d="M446 312h42v24a14 14 0 0 1 -14 12h-14a14 14 0 0 1 -14 -12z"
        fill={tone(PAPER)}
      />
      <path
        d="M488 318a10 10 0 0 1 0 18"
        fill="none"
        stroke={tone(PAPER)}
        strokeWidth={6}
      />
      <Table y={352} top={tone('#c08c5e')} side={tone('#a5744a')} />
    </>
  ),
  train: ({ tone, paint }) => (
    <>
      <rect x={160} y={318} width={26} height={38} rx={5} fill={tone(CREAM)} />
      <rect x={157} y={314} width={32} height={8} rx={3} fill={paint(1)} />
      <Table y={360} top={tone('#a9b9b9')} side={tone('#8fa3a6')} />
    </>
  ),
  shed: ({ tone }) => (
    <>
      <path
        d="M490 298c0 -26 34 -20 34 -44"
        fill="none"
        stroke={tone(RUST)}
        strokeWidth={5}
      />
      <path
        d="M506 298c4 -14 34 -10 40 -28"
        fill="none"
        stroke={tone(AMBER)}
        strokeWidth={5}
      />
      <rect x={432} y={298} width={92} height={48} rx={7} fill={tone(SLATE)} />
      <rect
        x={444}
        y={310}
        width={34}
        height={20}
        rx={3}
        fill={tone('#9fd2d4')}
      />
      <Table y={350} top={tone('#8a6844')} side={tone('#6f5335')} />
    </>
  ),
  studio: ({ tone, paint }) => (
    <>
      <path
        d="M140 306l-8 -34M152 306v-42M162 306l10 -32"
        stroke={tone(MUSTARD)}
        strokeWidth={6}
        strokeLinecap="round"
      />
      <path d="M128 346l5 -40h36l5 40z" fill={tone(BLUE)} />
      {range(3).map(at => (
        <rect
          key={at}
          x={450 + at * 24}
          y={322 + at * 3}
          width={42}
          height={16}
          rx={3}
          fill={paint(at)}
        />
      ))}
      <Table y={350} top={tone('#e0cfb8')} side={tone('#cdb9a0')} />
    </>
  ),
  meeting: ({ tone }) => (
    <>
      <path
        d="M0 412V360C160 336 480 336 640 360V412Z"
        fill={tone('#a5744a')}
      />
      <path
        d="M0 362C160 338 480 338 640 362"
        stroke={tone('#c08c5e')}
        strokeWidth={8}
        fill="none"
      />
      <rect
        x={450}
        y={318}
        width={70}
        height={30}
        rx={4}
        fill={tone(PAPER)}
        transform="rotate(4 480 330)"
      />
      <path d="M140 304h26v42h-26z" fill={tone('#9fd2d4')} />
    </>
  ),
};

export function TeamRoom({ pose = 'rest', ...props }: TeamRoomProps) {
  const kind = kindOf(KINDS, props.kind);
  const { seed = 1, label = KINDS[kind] } = props;
  const ids = useSceneIds('team-room', props.idPrefix);
  const p = paletteFor(props, 'day');
  const tone = roomTone(p, LEVEL[kind]);
  const next = random(subSeed(seed, 1));
  const turn = Math.floor(next() * PAINTS.length);
  const breath = n(-between(next, 0, 4.8));
  const room: Room = {
    p,
    ids,
    seed,
    tone,
    paint: at => tone(PAINTS[(at + turn) % PAINTS.length]),
  };
  const [top, bottom] = WALL[kind];
  const Behind = BEHIND[kind];
  return (
    <SceneFrame
      {...props}
      name="team-room"
      width={W}
      height={H}
      label={label}
      motion={personMotion('team-room')}
    >
      <defs>
        <Linear
          id={ids.id('room')}
          stops={[
            [0, tone(top)],
            [1, tone(bottom)],
          ]}
        />
        <Linear
          id={ids.id('sky')}
          stops={
            p.dark
              ? [
                  [0, p.field[1]],
                  [1, mix(p.field[2], p.glow, 0.18)],
                ]
              : [
                  [0, '#b9dcea'],
                  [1, '#fdeccb'],
                ]
          }
        />
        <Radial
          id={ids.id('lamp')}
          stops={[
            [0, p.warm, 0.5],
            [0.45, p.warm, 0.2],
            [1, p.warm, 0],
          ]}
        />
      </defs>
      <rect width={W} height={H} fill={ids.url('room')} />
      <Behind room={room} />
      <g transform="translate(320 160)">
        <Person
          who={WHO[kind]}
          tone={personTone(p)}
          ids={ids}
          scene="team-room"
          pose={pose}
          breath={breath}
        />
      </g>
      {FRONT[kind](room)}
    </SceneFrame>
  );
}
