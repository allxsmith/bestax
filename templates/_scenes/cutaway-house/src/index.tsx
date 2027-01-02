/**
 * Cutaway house: a house with its front wall off, so every room shows, for a
 * smart home's own front page. It draws what the house is doing and nothing
 * it's told twice: the hour sets the sky, and each room is as bright as its
 * lamps or the daylight makes it. A door, the blinds, the car, the oven and a
 * parcel on the step are props too, so one drawing shows now, last night and
 * what a routine would do.
 *
 * `view` frames the land, the house alone, a tall crop for a phone, one room,
 * or any box of the land. `ROOM_BOXES` and `HOUSE_VIEWS` give a page where
 * each room stands, to lay its own labels and buttons over the picture. At
 * rest the fire flickers and the stars twinkle. The seed places the stars and
 * picks the trees' greens.
 */
import type { ReactNode } from 'react';
import {
  Linear,
  Radial,
  SceneFrame,
  clamp,
  lerp,
  mix,
  n,
  paletteOf,
  pick,
  random,
  scatter,
  sin,
  subSeed,
  useSceneIds,
  type SceneIds,
  type SceneProps,
} from '../scene-kit';

const LABEL =
  'A house with its front wall off, among trees and low hills: a study in the attic, three rooms upstairs, three below and a garage beside them.';

/** What a picture of one room shows. */
const ROOM_LABELS = {
  study:
    'A study under the slopes of an attic, with a desk, a lamp and shelves.',
  bedroom: 'A bedroom with a double bed between two lamps.',
  bath: 'A bathroom with a bath, a basin and a mirror.',
  kids: 'A child’s room with bunk beds, a ladder and a table to play at.',
  living: 'A living room with a sofa, a tall lamp and a fireplace.',
  kitchen: 'A kitchen with a counter, an oven and a fridge.',
  hall: 'A hall with a flight of stairs and coats on a stand.',
  garage: 'A garage with a washing machine at the back.',
  porch: 'A porch with a lamp under its roof.',
} as const satisfies Record<HouseRoom, string>;

/** An x, a y, a width and a height on the land, which is 1440 by 560. */
export type HouseBox = readonly [
  x: number,
  y: number,
  width: number,
  height: number,
];

/**
 * Where each room stands. The study's is the box round its furniture, whose top
 * corners pass the attic's slopes.
 */
export const ROOM_BOXES = {
  study: [510, 148, 340, 92],
  bedroom: [430, 244, 180, 124],
  bath: [610, 244, 120, 124],
  kids: [730, 244, 200, 124],
  living: [430, 372, 210, 128],
  kitchen: [640, 372, 180, 128],
  hall: [820, 372, 110, 128],
  garage: [250, 392, 180, 108],
  porch: [936, 372, 110, 128],
} as const satisfies Record<string, HouseBox>;

export type HouseRoom = keyof typeof ROOM_BOXES;

/** The framings with a name of their own. */
export const HOUSE_VIEWS = {
  land: [0, 0, 1440, 560],
  house: [196, 70, 856, 490],
  tall: [222, -330, 796, 890],
} as const satisfies Record<string, HouseBox>;

export type HouseView = keyof typeof HOUSE_VIEWS;

export interface CutawayHouseProps extends SceneProps {
  /** The hour of the day, 0 to 24, parts of one included. It sets the sky. */
  hour?: number;
  /** How bright each room's lamps are, 0 to 1. A room left out is off. */
  lamps?: Partial<Record<HouseRoom, number>>;
  isGarageOpen?: boolean;
  isDoorOpen?: boolean;
  /** Whether the bedrooms' blinds are down. */
  areBlindsDown?: boolean;
  hasCar?: boolean;
  /** Whether a parcel waits on the step. */
  hasParcel?: boolean;
  isOvenOn?: boolean;
  isFireLit?: boolean;
  /** Rooms to draw a line around, such as the one a page is showing. */
  outlined?: readonly HouseRoom[];
  /** What the picture frames: a view by name, a room, or a box of the land. */
  view?: HouseView | HouseRoom | HouseBox;
}

/** An early evening with five rooms lit, the picture without any props. */
const EVENING: Partial<Record<HouseRoom, number>> = {
  kids: 0.75,
  living: 0.7,
  kitchen: 0.8,
  hall: 0.5,
  garage: 0.6,
};

const NIGHT = '#131034';
const WOOD = '#a8693f';
const WOOD_DARK = '#7c4a2d';
const STEEL = '#8b90a5';
const CORD = '#4a4470';
const SHADE_OFF = '#8d86a8';
const SHADE_LIT = '#fff0b8';
const RED = '#e4572e';
const GREEN = '#4f8f7c';
const CREAM = '#fbf7ef';
const LINE = '#ffd058';

const WALLS: Partial<Record<HouseRoom, string>> = {
  study: '#cdb5de',
  bedroom: '#aac3e8',
  bath: '#a7dcd8',
  kids: '#f6c9a2',
  living: '#eeab92',
  kitchen: '#c3d9a9',
  hall: '#edd79f',
  garage: '#c3c6d1',
};
const INDOORS = Object.keys(WALLS) as HouseRoom[];

/** Each lamp's shade, by where the light leaves it. */
const LAMPS: Record<HouseRoom, readonly (readonly [number, number])[]> = {
  study: [[630, 196]],
  bedroom: [
    [452, 322],
    [588, 322],
  ],
  bath: [[676, 292]],
  kids: [[838, 290]],
  living: [[458, 430]],
  kitchen: [
    [690, 412],
    [740, 412],
  ],
  hall: [[866, 416]],
  garage: [[340, 408]],
  porch: [[956, 420]],
};

interface Sky {
  top: string;
  low: string;
  far: string;
  near: string;
  /** How much daylight there is, 0 to 1. */
  day: number;
}

/** The sky through a day: the hour, then its colors, top to bottom. */
const SKIES: readonly (readonly [number, Sky])[] = (
  [
    [0, '#0e0c2b', '#2a2658', '#1d1a44', '#15123a', 0],
    [5.8, '#14123a', '#3b3570', '#26224f', '#1b1843', 0.05],
    [7.1, '#5a6bb0', '#f6b79a', '#7d7fae', '#4d5a86', 0.5],
    [9, '#8fc1ee', '#dcedf7', '#9dbfc9', '#6f9f92', 1],
    [15.5, '#82b6ea', '#e3eef2', '#9dbfc9', '#6f9f92', 1],
    [17.6, '#6f8fd0', '#ffd6a3', '#8d93b8', '#5f7c86', 0.8],
    [18.7, '#3f3f8f', '#ff9f7d', '#5b518d', '#3a3a6b', 0.35],
    [19.6, '#1b1848', '#56488a', '#2d2860', '#1f1b4a', 0.05],
    [24, '#0e0c2b', '#2a2658', '#1d1a44', '#15123a', 0],
  ] as const
).map(([hour, top, low, far, near, day]) => [
  hour,
  { top, low, far, near, day },
]);

function skyAt(hour: number): Sky {
  const at = clamp(hour, 0, 24);
  const next = Math.max(
    1,
    SKIES.findIndex(([from]) => from >= at)
  );
  const [from, a] = SKIES[next - 1];
  const [to, b] = SKIES[next];
  const t = (at - from) / (to - from);
  return {
    top: mix(a.top, b.top, t),
    low: mix(a.low, b.low, t),
    far: mix(a.far, b.far, t),
    near: mix(a.near, b.near, t),
    day: lerp(a.day, b.day, t),
  };
}

/** A palette's own sky, for a page that wants its colors over the hour's. */
function skyOf(palette: NonNullable<SceneProps['palette']>): Sky {
  const { field, body, dark } = paletteOf(palette);
  return {
    top: field[0],
    low: field[2],
    far: mix(field[2], body[1], dark ? 0.35 : 0.3),
    near: mix(field[1], body[2], dark ? 0.35 : 0.45),
    day: dark ? 0.1 : 1,
  };
}

const MOTION = [
  '.bxs-cutaway-house .cutaway-house-flame{animation:cutaway-house-flame 1.8s ease-in-out infinite;transform-box:fill-box;transform-origin:50% 100%}',
  '.bxs-cutaway-house .cutaway-house-lit{transition:opacity .25s ease-out}',
  '@keyframes cutaway-house-flame{0%,100%{transform:scale(1)}35%{transform:scale(.9,1.14)}70%{transform:scale(1.06,.9)}}',
].join('');

function R({
  at: [x, y, width, height],
  fill,
  round = 2,
}: {
  at: HouseBox;
  fill: string;
  round?: number;
}) {
  return (
    <rect
      x={n(x)}
      y={n(y)}
      width={n(width)}
      height={n(height)}
      rx={round}
      fill={fill}
    />
  );
}

function Window({
  at: [x, y, w, h],
  glass,
  isCovered = false,
}: {
  at: HouseBox;
  glass: string;
  isCovered?: boolean;
}) {
  return (
    <g>
      <R at={[x - 4, y - 4, w + 8, h + 8]} fill={CREAM} round={3} />
      <R at={[x, y, w, h]} fill={glass} round={1} />
      <path
        d={`M${x + w / 2} ${y}v${h}M${x} ${y + h / 2}h${w}`}
        stroke={CREAM}
        strokeWidth="3"
      />
      {isCovered && (
        <g>
          <R at={[x, y, w, h * 0.8]} fill="#efe6d6" round={1} />
          <path
            d={[0.2, 0.4, 0.6].map(k => `M${x} ${n(y + h * k)}h${w}`).join('')}
            stroke="#d3c7b2"
            strokeWidth="1.5"
          />
        </g>
      )}
    </g>
  );
}

function Study({ glass }: { glass: string }) {
  return (
    <g>
      <Window at={[720, 176, 40, 38]} glass={glass} />
      <R at={[600, 212, 92, 6]} fill={WOOD} />
      <R at={[606, 218, 5, 22]} fill={WOOD_DARK} />
      <R at={[682, 218, 5, 22]} fill={WOOD_DARK} />
      <R at={[640, 190, 34, 22]} fill="#2b2440" round={3} />
      <R at={[643, 193, 28, 16]} fill="#8fb7e8" round={1} />
      <R at={[570, 200, 26, 40]} fill={WOOD_DARK} />
      <R at={[573, 204, 20, 9]} fill={RED} round={1} />
      <R at={[573, 216, 20, 9]} fill="#f2b84b" round={1} />
      <R at={[573, 228, 20, 9]} fill={GREEN} round={1} />
      <R at={[706, 224, 20, 16]} fill="#d98c5f" round={3} />
      <path
        d="M716 224c-12-10-10-20-2-22 2 8 4 12 4 22 2-10 6-14 12-14 0 8-4 12-12 14z"
        fill="#4f9a6b"
      />
    </g>
  );
}

function Upstairs({
  glass,
  areBlindsDown,
}: {
  glass: string;
  areBlindsDown: boolean;
}) {
  return (
    <g>
      <Window at={[496, 264, 48, 42]} glass={glass} isCovered={areBlindsDown} />
      <R at={[470, 322, 100, 16]} fill={CREAM} round={6} />
      <R at={[466, 332, 108, 26]} fill="#5c6fb8" round={6} />
      <R at={[466, 356, 108, 6]} fill={WOOD_DARK} />
      <R at={[464, 308, 112, 16]} fill={WOOD_DARK} round={5} />
      <R at={[478, 316, 32, 12]} fill="#fff" round={5} />
      <R at={[530, 316, 32, 12]} fill="#fff" round={5} />
      <R at={[442, 344, 20, 24]} fill={WOOD} />
      <R at={[578, 344, 20, 24]} fill={WOOD} />

      <path d="M676 244v42M838 244v40" stroke={CORD} strokeWidth="2" />
      <R at={[624, 332, 70, 26]} fill="#fff" round={9} />
      <R at={[630, 356, 6, 10]} fill={STEEL} />
      <R at={[680, 356, 6, 10]} fill={STEEL} />
      <path
        d="M632 332v-26q0-8 8-8h6"
        stroke={STEEL}
        strokeWidth="4"
        fill="none"
      />
      <R at={[702, 330, 22, 8]} fill="#fff" round={3} />
      <R at={[708, 338, 10, 30]} fill="#dfe7ec" />
      <rect
        x="702"
        y="288"
        width="22"
        height="30"
        rx="11"
        fill="#e9f5f6"
        stroke={STEEL}
        strokeWidth="2"
      />

      <Window at={[862, 266, 44, 40]} glass={glass} isCovered={areBlindsDown} />
      <R at={[744, 300, 64, 6]} fill={WOOD} />
      <R at={[744, 340, 64, 20]} fill={RED} round={5} />
      <R at={[744, 332, 20, 10]} fill="#fff" round={4} />
      <R at={[744, 306, 5, 62]} fill={WOOD} />
      <R at={[803, 306, 5, 62]} fill={WOOD} />
      <R at={[749, 292, 54, 9]} fill={GREEN} round={4} />
      <path
        d="M814 300v68M826 300v68M814 314h12M814 328h12M814 342h12M814 356h12"
        stroke={WOOD}
        strokeWidth="3"
      />
      <R at={[852, 338, 62, 5]} fill={WOOD} />
      <R at={[856, 343, 5, 25]} fill={WOOD_DARK} />
      <R at={[906, 343, 5, 25]} fill={WOOD_DARK} />
      <path d="M868 338l10-22 10 22z" fill="#3e3a7a" />
      <circle cx="900" cy="331" r="7" fill="#f2b84b" />
    </g>
  );
}

/** What gives its own light, drawn over the dark of a room with its lamps off. */
function Burning({
  isOvenOn,
  isFireLit,
}: {
  isOvenOn: boolean;
  isFireLit: boolean;
}) {
  return (
    <g>
      {isFireLit && (
        <path className="cutaway-house-flame" d={FLAME} fill="#ffb347" />
      )}
      {isOvenOn && <R at={OVEN_GLASS} fill="#ffb347" round={2} />}
    </g>
  );
}

const FLAME = 'M613 480c6 6 6 14 0 18-6-4-6-12 0-18z';
const OVEN_GLASS = [741, 474, 24, 13] as const;

function Downstairs({ glass }: { glass: string }) {
  return (
    <g>
      <Window at={[490, 392, 56, 46]} glass={glass} />
      <R at={[480, 454, 96, 32]} fill="#3f7f78" round={8} />
      <R at={[474, 462, 14, 30]} fill="#35706a" round={6} />
      <R at={[568, 462, 14, 30]} fill="#35706a" round={6} />
      <R at={[492, 460, 34, 18]} fill="#56988f" round={5} />
      <R at={[530, 460, 34, 18]} fill="#56988f" round={5} />
      <R at={[455, 438, 4, 60]} fill="#5b4d6e" />
      <R at={[596, 436, 34, 64]} fill="#7a4f74" />
      <path d="M604 500v-24q9-14 18 0v24z" fill="#2b1f33" />
      <path d={FLAME} fill="#4a3550" />
      <R at={[592, 430, 42, 7]} fill={WOOD} />
      <rect
        x="604"
        y="398"
        width="20"
        height="24"
        rx="2"
        fill="#f2e6d0"
        stroke={WOOD_DARK}
        strokeWidth="2"
      />

      <R at={[648, 390, 24, 34]} fill="#6f9460" />
      <R at={[780, 384, 34, 116]} fill="#e9eef0" round={4} />
      <path
        d="M780 426h34M786 396v20M786 434v22"
        stroke="#9aa5ad"
        strokeWidth="2.5"
      />
      <R at={[646, 456, 130, 7]} fill={CREAM} />
      <R at={[648, 463, 126, 37]} fill="#6f9460" />
      <path d="M690 463v37M732 463v37" stroke="#587a4c" strokeWidth="2" />
      <R at={[737, 468, 32, 24]} fill="#2b2440" round={3} />
      <R at={OVEN_GLASS} fill="#4b4566" round={2} />
      <path d="M658 456q0-12 14-12t14 12z" fill={RED} />
      <path
        d="M690 372v32M740 372v32M866 372v38"
        stroke={CORD}
        strokeWidth="2"
      />

      <path
        d="M826 500v-16h14v-16h14v-16h14v-16h14v-16h14v-16h14v-16h12v16h-6v16h-14v16h-14v16h-14v16h-14v16h-14v16z"
        fill={WOOD}
      />
      <R at={[900, 446, 3, 54]} fill={WOOD_DARK} />
      <path d="M893 452h17M893 462h17" stroke={WOOD_DARK} strokeWidth="3" />
      <R at={[890, 456, 11, 24]} fill={RED} round={3} />
      <R at={[903, 460, 11, 22]} fill="#3e5fa8" round={3} />
    </g>
  );
}

function Garage({ hasCar }: { hasCar: boolean }) {
  return (
    <g>
      <R at={[374, 444, 44, 56]} fill="#fff" round={4} />
      <circle
        cx="396"
        cy="474"
        r="15"
        fill="#9fb9d8"
        stroke={STEEL}
        strokeWidth="4"
      />
      <R at={[380, 449, 18, 5]} fill="#c5cad6" />
      {hasCar && (
        <g>
          <path
            d="M276 484q0-14 12-16l10-16q3-5 9-5h24q6 0 10 5l9 16q10 2 10 14v4h-84z"
            fill="#3e5fa8"
          />
          <path
            d="M303 467l6-11q2-3 5-3h6v14zM325 453h7q4 0 6 3l6 11h-19z"
            fill="#cfe0f2"
          />
          <circle cx="296" cy="488" r="11" fill="#211c38" />
          <circle cx="342" cy="488" r="11" fill="#211c38" />
          <circle cx="296" cy="488" r="4" fill="#c5cad6" />
          <circle cx="342" cy="488" r="4" fill="#c5cad6" />
        </g>
      )}
    </g>
  );
}

function Tree({
  x,
  size,
  leaf,
  day,
}: {
  x: number;
  size: number;
  leaf: string;
  day: number;
}) {
  return (
    <g transform={`translate(${x} 500) scale(${size})`}>
      <rect
        x="-4"
        y="-70"
        width="8"
        height="72"
        fill={mix('#6b4a3a', NIGHT, 0.75 - day * 0.7)}
      />
      <path
        d="M0-150c34 0 50 30 42 54 14 12 4 44-20 44h-44c-24 0-34-32-20-44-8-24 8-54 42-54z"
        fill={mix(leaf, NIGHT, 0.68 - day * 0.66)}
      />
    </g>
  );
}

/** Where a tree stands and how big it is. The fourth is always in fall color. */
const TREES = [
  [90, 1.15],
  [186, 0.85],
  [1160, 0.7],
  [1268, 1.2],
  [1372, 0.9],
] as const;

/** A room's light: the dark over it, and each lamp's glow. */
function RoomLight({
  room,
  lamp,
  day,
  ids,
}: {
  room: HouseRoom;
  lamp: number;
  day: number;
  ids: SceneIds;
}) {
  const isStudy = room === 'study';
  const [x, y, width, height] = isStudy
    ? ([420, 100, 520, 140] as const)
    : ROOM_BOXES[room];
  const lit = lamp > 0 ? Math.min(1, 0.3 + lamp * 0.9) : 0;
  return (
    <g clipPath={ids.url(room)}>
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        fill={NIGHT}
        opacity={n((1 - Math.max(lit, day * 0.9)) * 0.8)}
      />
      {LAMPS[room].map(([cx, cy]) => (
        <circle
          key={cx}
          className="cutaway-house-lit"
          cx={cx}
          cy={cy}
          r={n(50 + 70 * lamp)}
          fill={ids.url('lamp')}
          opacity={lamp > 0 ? n(0.35 + lamp * 0.6) : 0}
        />
      ))}
      {LAMPS[room].map(([cx, cy]) => (
        <path
          key={cx}
          d={`M${cx - 7} ${cy - 8}h14l6 14h-26z`}
          fill={lamp > 0 ? SHADE_LIT : SHADE_OFF}
        />
      ))}
    </g>
  );
}

const isBox = (view: string | HouseBox): view is HouseBox =>
  typeof view !== 'string';
const isRoom = (view: string): view is HouseRoom => view in ROOM_BOXES;

/** The box a view frames. A room's leaves out the walls round it. */
function boxOf(view: HouseView | HouseRoom | HouseBox): HouseBox {
  if (isBox(view)) return view;
  if (!isRoom(view)) return HOUSE_VIEWS[view];
  const [x, y, width, height] = ROOM_BOXES[view];
  return [x + 3, y + 3, width - 6, height - 6];
}

const labelOf = (view: HouseView | HouseRoom | HouseBox) =>
  !isBox(view) && isRoom(view) ? ROOM_LABELS[view] : LABEL;

export function CutawayHouse(props: CutawayHouseProps) {
  const {
    seed = 1,
    palette,
    hour = 18.63,
    lamps = EVENING,
    isGarageOpen = true,
    isDoorOpen = false,
    areBlindsDown = false,
    hasCar = true,
    hasParcel = false,
    isOvenOn = true,
    isFireLit = true,
    outlined = [],
    view = 'land',
  } = props;
  const ids = useSceneIds('cutaway-house', props.idPrefix);
  const [left, top, width, height] = boxOf(view);
  const sky = palette ? skyOf(palette) : skyAt(hour);
  const { day } = sky;
  const glass = mix(sky.top, sky.low, 0.55);
  const dim = (color: string, dark: number, light: number) =>
    mix(color, NIGHT, dark - day * light);
  const shell = dim('#fbf3e6', 0.5, 0.48);
  const roof = dim('#5b4f8c', 0.45, 0.4);
  const path = dim('#e6d9c3', 0.6, 0.55);
  const shut = dim(GREEN, 0.3, 0.3);
  const next = random(subSeed(seed, 2));
  const leaves = TREES.map((_, at) =>
    at === 3 ? '#d98c4a' : pick(next, ['#5d9a63', '#79ad5f', '#4f9179'])
  );
  const stars =
    day < 0.4
      ? scatter(subSeed(seed, 1), 80, {
          x: 0,
          y: Math.min(0, top),
          width: 1440,
          height: 260 - Math.min(0, top),
        })
      : [];
  const isSunUp = palette ? day === 1 : hour > 6.6 && hour < 19.1;
  const across = palette ? 0.2 : (hour - 7) / 11.7;
  // Before 7 and after 18.7 it's on its way out from behind the hills, or in.
  const climb = sin(across * 3.14159265);
  const porch = lamps.porch ?? 0;

  const outline = (room: HouseRoom): ReactNode => {
    if (room === 'study')
      return (
        <path
          key={room}
          d="M444 239L680 110L916 239z"
          fill="none"
          stroke={LINE}
          strokeWidth="4"
          strokeLinejoin="round"
        />
      );
    const [x, y, w, h] = ROOM_BOXES[room];
    return (
      <rect
        key={room}
        x={x + 1}
        y={y + 1}
        width={w - 2}
        height={h - 2}
        rx="3"
        fill="none"
        stroke={LINE}
        strokeWidth="4"
      />
    );
  };

  return (
    <SceneFrame
      {...props}
      name="cutaway-house"
      width={width}
      height={height}
      label={props.label ?? labelOf(view)}
      motion={MOTION}
    >
      <defs>
        <Linear
          id={ids.id('sky')}
          stops={[
            [0, sky.top],
            [0.85, sky.low],
          ]}
        />
        <Radial
          id={ids.id('lamp')}
          stops={[
            [0, '#fff3c4'],
            [0.35, '#ffd873', 0.55],
            [1, '#ffc24d', 0],
          ]}
        />
        <clipPath id={ids.id('outside')}>
          <rect x="936" y="330" width="110" height="180" />
        </clipPath>
        <clipPath id={ids.id('study')}>
          <path d="M444 240L680 112L916 240z" />
        </clipPath>
        {INDOORS.filter(room => room !== 'study').map(room => {
          const [x, y, w, h] = ROOM_BOXES[room];
          return (
            <clipPath key={room} id={ids.id(room)}>
              <rect x={x} y={y} width={w} height={h} />
            </clipPath>
          );
        })}
      </defs>
      <g transform={`translate(${n(-left)} ${n(-top)})`}>
        <rect y="-600" width="1440" height="602" fill={sky.top} />
        <rect width="1440" height="560" fill={ids.url('sky')} />
        {stars.map(star => (
          <g key={`${star.x} ${star.y}`} opacity={n((0.4 - day) * 2)}>
            <circle
              className="bxs-twinkle"
              style={{ animationDelay: `${star.delay}s` }}
              cx={star.x}
              cy={star.y}
              r={star.r}
              fill="#fff"
              opacity={n(0.5 + star.tint / 2)}
            />
          </g>
        ))}
        {isSunUp ? (
          <circle
            cx={n(120 + across * 1200)}
            cy={n(330 - climb * (climb > 0 ? 260 : 1100))}
            r="30"
            fill="#fff1c0"
            opacity="0.95"
          />
        ) : (
          <g opacity={day > 0.2 ? 0.5 : 1}>
            <path
              d="M1181.42 70.05A26 26 0 1 1 1157.76 109.47A23 23 0 1 0 1181.42 70.05z"
              fill="#f4ecd2"
            />
          </g>
        )}
        <path
          d="M0 420Q180 330 380 392T760 372T1120 380T1440 340V560H0z"
          fill={sky.far}
        />
        <path
          d="M0 462Q240 400 480 446T960 436T1440 420V560H0z"
          fill={sky.near}
        />
        {TREES.map(([x, size], at) => (
          <Tree key={x} x={x} size={size} leaf={leaves[at]} day={day} />
        ))}
        <rect
          y="498"
          width="1440"
          height="62"
          fill={dim('#6ba06d', 0.72, 0.68)}
        />
        <path
          d="M930 500h120q60 0 90 60h-150q-10-36-60-40zM160 500h92v8q-60 10-100 52H20q50-52 140-60z"
          fill={path}
        />
        <path
          d="M1060 500v-26M1076 500v-26M1092 500v-26M1108 500v-26M1124 500v-26M1140 500v-26M1156 500v-26M1172 500v-26M1188 500v-26M1204 500v-26M1056 482h152"
          stroke={path}
          strokeWidth="5"
        />

        <path d="M244 500V398l12-12h178v114z" fill={shell} />
        <path d="M232 398l16-18h190v18z" fill={roof} />
        <rect x="424" y="236" width="512" height="264" fill={shell} />
        <rect x="556" y="96" width="34" height="62" fill={roof} />
        <path d="M392 246L680 88L968 246H936L680 106L424 246z" fill={roof} />
        <path d="M424 244L680 104L936 244z" fill={shell} />

        {INDOORS.map(room => {
          const [x, y, w, h] = ROOM_BOXES[room];
          return room === 'study' ? (
            <path key={room} d="M444 240L680 112L916 240z" fill={WALLS[room]} />
          ) : (
            <rect
              key={room}
              x={x}
              y={y}
              width={w}
              height={h}
              fill={WALLS[room]}
            />
          );
        })}
        <Study glass={glass} />
        <Upstairs glass={glass} areBlindsDown={areBlindsDown} />
        <Downstairs glass={glass} />
        <Garage hasCar={hasCar} />
        {INDOORS.map(room => (
          <RoomLight
            key={room}
            room={room}
            lamp={clamp(lamps[room] ?? 0, 0, 1)}
            day={day}
            ids={ids}
          />
        ))}
        <Burning isOvenOn={isOvenOn} isFireLit={isFireLit} />
        <path
          d="M424 240h512M424 370h512M610 240v130M730 240v130M640 370v130M820 370v130M430 388v112M424 500h512M244 500h186"
          stroke={shell}
          strokeWidth="6"
        />

        {isGarageOpen ? (
          <path
            d="M250 398h70"
            stroke={RED}
            strokeWidth="7"
            strokeLinecap="round"
          />
        ) : (
          <path
            d="M247 400v98"
            stroke={shut}
            strokeWidth="8"
            strokeLinecap="round"
          />
        )}
        {isDoorOpen ? (
          <path d="M934 424l26 8v66l-26-2z" fill={RED} />
        ) : (
          <path
            d="M933 424v74"
            stroke={shut}
            strokeWidth="8"
            strokeLinecap="round"
          />
        )}
        <path d="M934 400h64l-8-12h-56z" fill={roof} />
        <path d="M990 400v100" stroke={shell} strokeWidth="5" />
        <g clipPath={ids.url('outside')}>
          <circle
            className="cutaway-house-lit"
            cx="956"
            cy="416"
            r="80"
            fill={ids.url('lamp')}
            opacity={n(clamp(porch, 0, 1))}
          />
        </g>
        <path
          d="M950 402h12l4 12h-20z"
          fill={porch > 0 ? SHADE_LIT : SHADE_OFF}
        />
        {hasParcel && (
          <g>
            <rect x="956" y="482" width="24" height="18" fill="#c8925c" />
            <path d="M968 482v18" stroke="#8a5d38" strokeWidth="3" />
          </g>
        )}
        {outlined.map(outline)}
      </g>
    </SceneFrame>
  );
}
