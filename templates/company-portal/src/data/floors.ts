/**
 * The three floors, as data: rooms, desks and the walls between them, on a
 * plan 26 squares wide and 17.5 deep. Change a room or a desk here and the
 * drawing, the list and the search all follow.
 */
export const WIDE = 26;
export const DEEP = 17.5;

export type FloorId = 'works' | 'studio' | 'office';

/** What a room is for, which says what stands in it. */
export type RoomKind =
  | 'desks'
  | 'dispatch'
  | 'front'
  | 'glaze'
  | 'kilns'
  | 'kitchen'
  | 'meeting'
  | 'quiet'
  | 'shelves';

/** The plan's edges: the two back walls, and the two open sides in front. */
export type Edge = 'back' | 'left' | 'front' | 'side';

export interface Room {
  /** The floor's id and its own, such as `studio/celadon`. */
  id: string;
  name: string;
  kind: RoomKind;
  x: number;
  y: number;
  w: number;
  d: number;
  /** The color of its tiles underfoot. */
  color: string;
  /** How many it seats. A room with seats can be booked. */
  seats?: number;
  about: string;
  /** What's on there, where it has no bookings to say so. */
  note?: string;
  /**
   * Where its name stands: outside the building, on one of its four edges and
   * so many squares along. So a name never covers a person or a table.
   */
  tag: [edge: Edge, at: number];
}

export interface Desk {
  id: string;
  /** The name on it: `B2`. */
  name: string;
  x: number;
  y: number;
  /** What's near it, for choosing one from a list. */
  near: string;
}

/** A low wall, a square at a time, with gaps to walk through. */
export interface Wall {
  from: [x: number, y: number];
  along: 'x' | 'y';
  length: number;
  doors?: number[];
}

/** Someone who is at work, and not at a desk. */
export interface Standing {
  who: string;
  x: number;
  y: number;
  /** How high they sit, if they do. */
  z?: number;
}

export interface Floor {
  id: FloorId;
  name: string;
  about: string;
  rooms: Room[];
  desks: Desk[];
  walls: Wall[];
  standing: Standing[];
  plants: [x: number, y: number, size: number][];
}

const TILE = {
  celadon: '#b9dcc6',
  cobalt: '#a9bfe3',
  oxblood: '#dba59c',
  amber: '#f3d48c',
  lilac: '#cfc5e0',
  sea: '#bcd3d6',
  sand: '#ecdcc2',
  brick: '#e3b9a0',
};

const desksIn = (
  floor: FloorId,
  rows: [letter: string, x: number, y: number, step: number, near: string[]][]
): Desk[] =>
  rows.flatMap(([letter, x, y, step, near]) =>
    near.map((place, index) => ({
      id: `${floor}/${letter}${index + 1}`,
      name: `${letter}${index + 1}`,
      x: x + index * step,
      y,
      near: place,
    }))
  );

export const FLOORS: Floor[] = [
  {
    id: 'works',
    name: 'Works',
    about: 'Kilns, glazing, drying and dispatch, on the ground floor',
    rooms: [
      {
        id: 'works/kilns',
        name: 'Kiln hall',
        kind: 'kilns',
        x: 0,
        y: 0,
        w: 12,
        d: 9,
        color: TILE.brick,
        about: 'Three kilns. Ear defenders by the door',
        note: 'Kiln two opens at 2',
        tag: ['left', 5],
      },
      {
        id: 'works/glaze',
        name: 'Glaze room',
        kind: 'glaze',
        x: 12,
        y: 0,
        w: 7,
        d: 9,
        color: TILE.celadon,
        about: 'Vats, a spray booth and good light',
        note: 'Aprons on',
        tag: ['back', 13.5],
      },
      {
        id: 'works/press',
        name: 'Press room',
        kind: 'meeting',
        x: 19,
        y: 0,
        w: 7,
        d: 5.5,
        color: TILE.amber,
        seats: 8,
        about: 'Eight seats and a screen, next to the noise',
        tag: ['back', 20.6],
      },
      {
        id: 'works/office',
        name: 'Works office',
        kind: 'desks',
        x: 19,
        y: 5.5,
        w: 7,
        d: 5.5,
        color: TILE.sand,
        about: 'Four desks and the kettle',
        tag: ['side', 8],
      },
      {
        id: 'works/drying',
        name: 'Drying racks',
        kind: 'shelves',
        x: 0,
        y: 9,
        w: 11,
        d: 8.5,
        color: TILE.lilac,
        about: 'Three days, and no touching',
        note: 'Full until Thursday',
        tag: ['front', 5],
      },
      {
        id: 'works/dispatch',
        name: 'Dispatch',
        kind: 'dispatch',
        x: 11,
        y: 9,
        w: 8,
        d: 8.5,
        color: TILE.sea,
        about: 'Two loading bays',
        note: 'Next truck at 11:15',
        tag: ['front', 14.6],
      },
      {
        id: 'works/canteen',
        name: 'Canteen',
        kind: 'kitchen',
        x: 19,
        y: 11,
        w: 7,
        d: 6.5,
        color: TILE.oxblood,
        about: 'Hot food until 2',
        note: 'Lentil stew from noon',
        tag: ['side', 14.2],
      },
    ],
    desks: desksIn('works', [
      ['W', 19.9, 6, 3, ['By the kettle', 'With the yard view']],
      ['V', 19.9, 8.4, 3, ['Next to the door', 'With the yard view']],
    ]),
    walls: [
      { from: [11.9, 0], along: 'y', length: 9, doors: [6] },
      { from: [18.9, 0], along: 'y', length: 17, doors: [3, 9, 14] },
      { from: [19, 5.4], along: 'x', length: 7, doors: [2] },
      { from: [0, 8.9], along: 'x', length: 19, doors: [5, 15] },
      { from: [10.9, 9], along: 'y', length: 8, doors: [4] },
      { from: [19, 10.9], along: 'x', length: 7, doors: [5] },
    ],
    standing: [
      { who: 'odette-farrow', x: 4.6, y: 6.2 },
      { who: 'yusuf-kader', x: 14.2, y: 5.4 },
      { who: 'ines-corrigan', x: 15.6, y: 12.6 },
    ],
    plants: [
      [25.3, 6.2, 1],
      [25.3, 16.7, 1.2],
      [18.2, 0.8, 1],
    ],
  },
  {
    id: 'studio',
    name: 'Studio',
    about: 'Desks, meeting rooms and the tile library, one flight up',
    rooms: [
      {
        id: 'studio/studio',
        name: 'Studio',
        kind: 'desks',
        x: 0,
        y: 0,
        w: 15,
        d: 11,
        color: TILE.sand,
        about: 'Fifteen desks under the north windows',
        tag: ['left', 9.6],
      },
      {
        id: 'studio/celadon',
        name: 'Celadon',
        kind: 'meeting',
        x: 15,
        y: 0,
        w: 6,
        d: 5.5,
        color: TILE.celadon,
        seats: 6,
        about: 'Six seats. Screen, whiteboard, a window that opens',
        tag: ['back', 15.9],
      },
      {
        id: 'studio/cobalt',
        name: 'Cobalt',
        kind: 'meeting',
        x: 21,
        y: 0,
        w: 5,
        d: 5.5,
        color: TILE.cobalt,
        seats: 4,
        about: 'Four seats. A projector that no longer hums',
        tag: ['back', 21.6],
      },
      {
        id: 'studio/oxblood',
        name: 'Oxblood',
        kind: 'meeting',
        x: 15,
        y: 5.5,
        w: 11,
        d: 5.5,
        color: TILE.oxblood,
        seats: 12,
        about: 'Twelve seats and the long table',
        tag: ['side', 8],
      },
      {
        id: 'studio/kitchen',
        name: 'Kitchen',
        kind: 'kitchen',
        x: 0,
        y: 11,
        w: 9,
        d: 6.5,
        color: TILE.amber,
        about: 'Coffee, and whatever the kilns baked',
        note: 'Kiln bread at 11',
        tag: ['front', 4.5],
      },
      {
        id: 'studio/library',
        name: 'Tile library',
        kind: 'shelves',
        x: 9,
        y: 11,
        w: 8,
        d: 6.5,
        color: TILE.lilac,
        about: 'One of everything since 1926',
        note: 'Open',
        tag: ['front', 13],
      },
      {
        id: 'studio/quiet',
        name: 'Quiet room',
        kind: 'quiet',
        x: 17,
        y: 11,
        w: 9,
        d: 6.5,
        color: TILE.sea,
        about: 'Sofas and no calls',
        note: 'Three seats free',
        tag: ['side', 14.2],
      },
    ],
    desks: desksIn('studio', [
      [
        'A',
        1.3,
        1.7,
        2.75,
        [
          'In the window corner',
          'By the window',
          'Between Esme and Ramona',
          'By the window',
          'Next to Celadon',
        ],
      ],
      [
        'B',
        1.3,
        4.8,
        2.75,
        [
          'By the window',
          'In the middle',
          'In the middle',
          'In the middle',
          'By the meeting rooms',
        ],
      ],
      [
        'C',
        1.3,
        7.9,
        2.75,
        [
          'Near the kitchen',
          'Near the kitchen',
          'Near the kitchen',
          'By the tile library',
          'By the meeting rooms',
        ],
      ],
    ]),
    walls: [
      { from: [0, 10.9], along: 'x', length: 26, doors: [4, 5, 12, 19] },
      { from: [14.9, 0], along: 'y', length: 11, doors: [4, 9] },
      { from: [15, 5.4], along: 'x', length: 11, doors: [4] },
      { from: [20.9, 0], along: 'y', length: 5 },
      { from: [8.9, 11], along: 'y', length: 6, doors: [4] },
      { from: [16.9, 11], along: 'y', length: 6, doors: [3] },
    ],
    standing: [{ who: 'halina-crowther', x: 23.7, y: 12.6, z: 0.5 }],
    plants: [
      [14.3, 0.7, 1.2],
      [14.3, 10.3, 1.2],
      [0.6, 10.3, 1.1],
      [25.3, 6.2, 1.1],
      [8.3, 16.8, 1.2],
      [20.3, 0.7, 0.9],
      [22.1, 11.9, 1.3],
      [25.2, 16.7, 1.2],
    ],
  },
  {
    id: 'office',
    name: 'Office',
    about: 'The front desk, money, sales and the showroom, at the top',
    rooms: [
      {
        id: 'office/desks',
        name: 'Money and contracts',
        kind: 'desks',
        x: 0,
        y: 0,
        w: 11,
        d: 11,
        color: TILE.sand,
        about: 'Nine desks and the safe',
        tag: ['left', 9.6],
      },
      {
        id: 'office/copper',
        name: 'Copper',
        kind: 'meeting',
        x: 11,
        y: 0,
        w: 9,
        d: 5.5,
        color: TILE.oxblood,
        seats: 10,
        about: 'Ten seats and the good chairs',
        tag: ['back', 14.6],
      },
      {
        id: 'office/ivory',
        name: 'Ivory',
        kind: 'meeting',
        x: 20,
        y: 0,
        w: 6,
        d: 5.5,
        color: TILE.celadon,
        seats: 4,
        about: 'Four seats, for hard conversations and easy ones',
        tag: ['back', 21.4],
      },
      {
        id: 'office/sales',
        name: 'Sales',
        kind: 'desks',
        x: 11,
        y: 5.5,
        w: 15,
        d: 5.5,
        color: TILE.cobalt,
        about: 'Five desks and a bell for big orders',
        tag: ['side', 8],
      },
      {
        id: 'office/front',
        name: 'Front desk',
        kind: 'front',
        x: 0,
        y: 11,
        w: 9,
        d: 6.5,
        color: TILE.amber,
        about: 'Visitors, parcels and umbrellas',
        note: 'Two visitors due',
        tag: ['front', 4.5],
      },
      {
        id: 'office/showroom',
        name: 'Showroom',
        kind: 'shelves',
        x: 9,
        y: 11,
        w: 8,
        d: 6.5,
        color: TILE.lilac,
        about: 'This year’s ranges, in good light',
        note: 'Open until 5',
        tag: ['front', 13],
      },
      {
        id: 'office/lounge',
        name: 'Roof lounge',
        kind: 'quiet',
        x: 17,
        y: 11,
        w: 9,
        d: 6.5,
        color: TILE.sea,
        about: 'Sofas, and the best view of the yard',
        note: 'Four seats free',
        tag: ['side', 14.2],
      },
    ],
    desks: desksIn('office', [
      [
        'D',
        1.3,
        1.7,
        3,
        ['In the window corner', 'By the window', 'Next to Copper'],
      ],
      ['E', 1.3, 4.8, 3, ['By the window', 'In the middle', 'By the door']],
      [
        'F',
        1.3,
        7.9,
        3,
        ['By the window', 'In the middle', 'Near the front desk'],
      ],
      [
        'S',
        12,
        7.4,
        2.75,
        [
          'Next to the door',
          'By the bell',
          'In the middle',
          'In the middle',
          'By the window',
        ],
      ],
    ]),
    walls: [
      { from: [0, 10.9], along: 'x', length: 26, doors: [4, 12, 20] },
      { from: [10.9, 0], along: 'y', length: 11, doors: [3, 9] },
      { from: [11, 5.4], along: 'x', length: 15, doors: [4, 11] },
      { from: [19.9, 0], along: 'y', length: 5 },
      { from: [8.9, 11], along: 'y', length: 6, doors: [4] },
      { from: [16.9, 11], along: 'y', length: 6, doors: [3] },
    ],
    standing: [
      { who: 'cyril-banfield', x: 3, y: 12.4 },
      { who: 'greta-holm', x: 15.9, y: 13.2 },
    ],
    plants: [
      [10.2, 0.7, 1.2],
      [0.6, 10.3, 1.1],
      [25.3, 10, 1],
      [8.3, 16.8, 1.2],
      [22.1, 11.9, 1.3],
      [25.2, 16.7, 1.2],
    ],
  },
];

export const floorOf = (id?: string | null) =>
  FLOORS.find(floor => floor.id === id);
/** The floor a room or a desk is on. */
export const floorWith = (id: string) => floorOf(id.split('/')[0])!;
export const ROOMS = FLOORS.flatMap(floor => floor.rooms);
export const DESKS = FLOORS.flatMap(floor => floor.desks);
export const roomOf = (id?: string | null) =>
  ROOMS.find(room => room.id === id);
export const deskOf = (id?: string | null) =>
  DESKS.find(desk => desk.id === id);
