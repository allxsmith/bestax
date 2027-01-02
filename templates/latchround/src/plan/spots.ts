import type { Room } from '../scanner.ts';

type Box = [x: number, y: number, width: number, height: number];

/** A door, in the middle of its opening. A flat one is in a wall that runs across. */
export interface Door {
  /** The room a scan comes from, or none for a way in from outside. */
  from?: string;
  to: string;
  x: number;
  y: number;
  isFlat: boolean;
}

export interface Layout {
  width: number;
  height: number;
  boxes: Map<string, Box>;
  doors: Door[];
}

/** Two rooms, and how far along the wall they share their door is. */
type Opening = [from: string, to: string, along?: number];

interface Drawing {
  width: number;
  height: number;
  boxes: Record<string, Box>;
  openings: Opening[];
}

/** The plan across a page. */
const WIDE: Drawing = {
  width: 1200,
  height: 650,
  boxes: {
    times: [0, 0, 210, 280],
    fares: [210, 0, 140, 280],
    help: [350, 0, 230, 280],
    signin: [580, 0, 170, 280],
    trips: [750, 0, 250, 146],
    files: [1000, 0, 200, 146],
    you: [750, 146, 170, 134],
    cards: [920, 146, 110, 134],
    back: [1030, 146, 170, 134],
    home: [0, 280, 1200, 92],
    pick: [0, 372, 220, 278],
    who: [220, 372, 210, 278],
    pay: [430, 372, 170, 278],
    done: [600, 372, 130, 278],
    screens: [760, 402, 200, 130],
    cargo: [960, 402, 240, 130],
    rota: [760, 532, 440, 118],
  },
  openings: [
    ['home', 'times'],
    ['home', 'fares'],
    ['home', 'help'],
    ['home', 'signin'],
    ['home', 'pick', 0.84],
    ['pick', 'who'],
    ['who', 'pay'],
    ['pay', 'done'],
    ['signin', 'trips'],
    ['trips', 'files'],
    ['trips', 'you', 0.87],
    ['you', 'cards', 0.84],
    ['cards', 'back', 0.84],
    ['screens', 'rota'],
    ['screens', 'cargo'],
  ],
};

/** The same rooms down a phone. */
const TALL: Drawing = {
  width: 360,
  height: 796,
  boxes: {
    trips: [0, 0, 190, 105],
    files: [190, 0, 170, 105],
    you: [0, 105, 130, 105],
    cards: [130, 105, 90, 105],
    back: [220, 105, 140, 105],
    signin: [0, 210, 150, 112],
    help: [150, 210, 210, 112],
    home: [0, 322, 360, 54],
    times: [0, 376, 200, 112],
    fares: [200, 376, 160, 112],
    pick: [0, 488, 120, 112],
    who: [120, 488, 120, 112],
    pay: [240, 488, 120, 112],
    done: [240, 600, 120, 112],
    screens: [0, 600, 120, 112],
    cargo: [120, 600, 120, 112],
    rota: [0, 712, 360, 84],
  },
  openings: [
    ['home', 'times'],
    ['home', 'fares'],
    ['home', 'help'],
    ['home', 'signin'],
    ['times', 'pick'],
    ['pick', 'who'],
    ['who', 'pay'],
    ['pay', 'done'],
    ['signin', 'you'],
    ['you', 'trips'],
    ['trips', 'files'],
    ['you', 'cards'],
    ['cards', 'back'],
    ['screens', 'rota'],
    ['screens', 'cargo'],
  ],
};

/** The rooms a visitor can walk straight into. */
const FROM_OUTSIDE = ['home', 'screens'];

/** Where a door goes in the wall two rooms share. */
function doorway(one: Box, two: Box, along: number) {
  const [left, right] = one[0] < two[0] ? [one, two] : [two, one];
  const [top, bottom] = one[1] < two[1] ? [one, two] : [two, one];
  if (left[0] + left[2] === right[0]) {
    const from = Math.max(one[1], two[1]);
    const to = Math.min(one[1] + one[3], two[1] + two[3]);
    return { x: right[0], y: from + (to - from) * along, isFlat: false };
  }
  const from = Math.max(one[0], two[0]);
  const to = Math.min(one[0] + one[2], two[0] + two[2]);
  return {
    x: from + (to - from) * along,
    y: bottom[1] || top[1],
    isFlat: true,
  };
}

/** Rooms it has no drawing for stand in rows, without doors. */
function inRows(rooms: Room[], isTall: boolean): Layout {
  const { width } = isTall ? TALL : WIDE;
  const across = isTall ? 2 : 4;
  const wide = width / across;
  const most = Math.max(...rooms.map(({ pages }) => pages.length));
  const tall = isTall
    ? 60 + Math.ceil(most / Math.floor((wide - 14) / 19)) * 19
    : 96 + Math.ceil(most / Math.floor((wide - 24) / 42)) * 42;
  return {
    width,
    height: Math.ceil(rooms.length / across) * tall,
    boxes: new Map(
      rooms.map(({ id }, at) => [
        id,
        [(at % across) * wide, Math.floor(at / across) * tall, wide, tall],
      ])
    ),
    doors: [],
  };
}

/** Finds every room a place on the plan, and the doors between them. */
export function layOut(rooms: Room[], isTall: boolean): Layout {
  const { width, height, boxes, openings } = isTall ? TALL : WIDE;
  const isKnown =
    rooms.length === Object.keys(boxes).length &&
    rooms.every(({ id }) => id in boxes);
  if (!isKnown) return inRows(rooms, isTall);
  return {
    width,
    height,
    boxes: new Map(Object.entries(boxes)),
    doors: [
      ...openings.map(([from, to, along = 0.76]) => ({
        from,
        to,
        ...doorway(boxes[from]!, boxes[to]!, along),
      })),
      ...FROM_OUTSIDE.map(to => {
        const [x, y, , high] = boxes[to]!;
        const along = high < 100 ? 0.5 : 0.76;
        return { to, x, y: y + high * along, isFlat: false };
      }),
    ],
  };
}
