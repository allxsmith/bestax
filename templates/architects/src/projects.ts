/**
 * Everything the practice has built, in the order it stands on the street.
 * Every size is in feet. A new building is an entry here and its front, in
 * drawings/fronts.tsx.
 */

/** A room from above. `x` runs along the front, and `y` from the back to it. */
export interface Room {
  name: string;
  x: number;
  y: number;
  w: number;
  d: number;
  /** Under the name. Without one it's the room's size, and '' is no line. */
  note?: string;
  /** Outside, or there before. */
  is?: 'outside' | 'before';
}

/** A gap in a wall, `long` feet from `x`, `y`, across the plan or down it. */
export interface Opening {
  x: number;
  y: number;
  long: number;
  isDown?: boolean;
}

export interface Plan {
  /** When the plan isn't the whole building, what it is. */
  of?: string;
  rooms: Room[];
  doors: Opening[];
  windows: Opening[];
  /** How far along the front you come in. */
  way: number;
  /** Where people are standing, from above. */
  people: [number, number][];
}

export interface Project {
  /** Its address, and the key of its drawings. */
  id: string;
  name: string;
  /** A few words, for the street. */
  what: string;
  /** What kind of work it was. The homes set the price of a square foot. */
  kind: 'home' | 'public';
  /** The front, as drawn. */
  wide: number;
  high: number;
  deep: number;
  client: string;
  /** In dollars. */
  cost: number;
  /** What the practice said it would cost. */
  said: number;
  months: number;
  /** Square feet of floor. The homes need it. */
  area?: number;
  opened: string;
  /** The year, or what the street says until there is one. */
  year: string;
  isBeingBuilt?: boolean;
  /** The first line of its story, large, and then the rest. */
  lead: string;
  story: string;
  wrong: string;
  quote?: { text: string; by: string };
  plan: Plan;
  /** What to see in the drawing cut down the middle, if it has one. */
  cut?: string;
}

export const PROJECTS: Project[] = [
  {
    id: 'reedmace-house',
    name: 'Reedmace House',
    what: 'A house for two and a dog',
    kind: 'home',
    wide: 40,
    high: 24,
    deep: 30,
    client: 'Two teachers',
    cost: 414_000,
    said: 405_000,
    months: 19,
    area: 1480,
    opened: 'October 2019',
    year: '2019',
    lead: 'They had a lovely view of the marsh, and a garage in front of it.',
    story:
      'So the garage went, and the roof climbs toward the water. The kitchen and the sitting room are one tall space, and you sleep up where the roof is highest. The low part is for painting, and its yard is out of the wind.',
    wrong:
      'We drew the dog’s door on the windy side. It blew open all winter, so we moved it to the yard and paid for that ourselves.',
    quote: {
      text: 'We eat supper facing the water now. The dog has the best seat.',
      by: 'Perpetua Lyle, who lives there',
    },
    plan: {
      rooms: [
        { name: 'Kitchen', x: 0, y: 0, w: 26, d: 14 },
        { name: 'Sitting', x: 0, y: 14, w: 16, d: 16 },
        { name: 'Hall', x: 16, y: 14, w: 10, d: 16 },
        { name: 'Yard', x: 26, y: 0, w: 14, d: 10, note: '', is: 'outside' },
        { name: 'Studio', x: 26, y: 10, w: 14, d: 20 },
      ],
      doors: [
        { x: 17, y: 30, long: 4 },
        { x: 19, y: 14, long: 4 },
        { x: 3, y: 14, long: 10 },
        { x: 16, y: 20, long: 5, isDown: true },
        { x: 26, y: 20, long: 4, isDown: true },
        { x: 30, y: 10, long: 4 },
      ],
      windows: [
        { x: 3, y: 30, long: 10 },
        { x: 30, y: 30, long: 6 },
        { x: 4, y: 0, long: 18 },
      ],
      way: 19,
      people: [
        [11, 9],
        [33, 23],
      ],
    },
    cut: 'The bed is up under the highest part of the roof, and looks over the kitchen to the marsh.',
  },
  {
    id: 'tern-street',
    name: 'Tern Street',
    what: 'Two new rooms',
    kind: 'home',
    wide: 16,
    high: 20,
    deep: 18,
    client: 'A family of four',
    cost: 126_000,
    said: 126_000,
    months: 11,
    area: 504,
    opened: 'March 2022',
    year: '2022',
    lead: 'Four people, one table, and nowhere to put it.',
    story:
      'The kitchen moved into a new room at the front, with a window as wide as the house. There’s a bedroom on top, set back a little so next door keeps its light. They lived there the whole time.',
    wrong:
      'The old wall had no footing under it. We found that on the second morning, and propped it for three weeks while the builder made one. We’d put money aside for a surprise, so the price held.',
    quote: {
      text: 'It’s sixteen feet wide and everybody’s in it, all the time.',
      by: 'Anselm Okoro, who lives there',
    },
    plan: {
      rooms: [
        {
          name: 'Old house',
          x: 0,
          y: 0,
          w: 16,
          d: 14,
          note: 'Still there',
          is: 'before',
        },
        { name: 'Kitchen', x: 0, y: 14, w: 16, d: 18 },
      ],
      doors: [
        { x: 5, y: 14, long: 6 },
        { x: 11, y: 32, long: 3.5 },
      ],
      windows: [
        { x: 1.5, y: 32, long: 8.5 },
        { x: 0, y: 17, long: 5, isDown: true },
      ],
      way: 12.8,
      people: [
        [6, 27],
        [11.5, 24.5],
      ],
    },
  },
  {
    id: 'saltmarsh-library',
    name: 'Saltmarsh Library',
    what: 'A town library',
    kind: 'public',
    wide: 80,
    high: 36,
    deep: 50,
    client: 'The town of Saltmarsh',
    cost: 2_900_000,
    said: 2_700_000,
    months: 26,
    opened: 'May 2023',
    year: '2023',
    lead: 'The old one was dark by three in winter. Everybody asked for the same thing: somewhere bright to sit.',
    story:
      'So the roof is four big windows, all facing north. They let the daylight in and keep the sun off the pages. The garden is cut into the back corner, where the wind can’t reach it.',
    wrong:
      'The ground was wetter than the tests said, so the floor had to go up 14 inches. That’s where the extra money went. We test in February now.',
    quote: {
      text: 'My dad comes every day and says it’s for the newspaper. It’s the window seat.',
      by: 'Wilhelmina Garth, who runs the library',
    },
    plan: {
      rooms: [
        { name: 'Quiet room', x: 0, y: 0, w: 22, d: 22 },
        { name: 'Workshop', x: 22, y: 0, w: 28, d: 22 },
        {
          name: 'Garden',
          x: 50,
          y: 0,
          w: 30,
          d: 28,
          note: 'Open to the sky',
          is: 'outside',
        },
        { name: 'Reading room', x: 0, y: 22, w: 50, d: 28 },
        { name: 'Hall', x: 50, y: 28, w: 14, d: 22, note: '' },
        { name: 'Children', x: 64, y: 28, w: 16, d: 22 },
      ],
      doors: [
        { x: 53, y: 50, long: 8 },
        { x: 50, y: 33, long: 8, isDown: true },
        { x: 64, y: 33, long: 8, isDown: true },
        { x: 8, y: 22, long: 7 },
        { x: 32, y: 22, long: 8 },
        { x: 50, y: 8, long: 9, isDown: true },
      ],
      windows: [
        { x: 3, y: 50, long: 10.4 },
        { x: 15.4, y: 50, long: 10.4 },
        { x: 27.8, y: 50, long: 10.4 },
        { x: 40, y: 50, long: 8 },
        { x: 67, y: 50, long: 10 },
      ],
      way: 57,
      people: [
        [14, 42],
        [30, 38],
        [58, 44],
        [72, 42],
        [36, 14],
      ],
    },
    cut: 'Light comes in high, from the north, so nobody reads in glare.',
  },
  {
    id: 'heron-tower',
    name: 'Heron Tower',
    what: 'A lookout',
    kind: 'public',
    wide: 14,
    high: 70,
    deep: 14,
    client: 'The marsh wardens',
    cost: 310_000,
    said: 325_000,
    months: 14,
    opened: 'April 2024',
    year: '2024',
    lead: 'You can’t see the herons from the path. You can from 56\u00a0feet up.',
    story:
      'The legs are steel, and lean in so the wind slides past. There are 84 steps, with a seat at every turn. At the top is one small wooden room with a window on each side and a shelf for your elbows.',
    wrong:
      'The herons started to nest the week we were due to build. We waited until August, and nobody complained.',
    quote: {
      text: 'People come down quieter than they went up.',
      by: 'Cuthbert Dray, a warden',
    },
    plan: {
      of: 'The room at the top, 56 feet up',
      rooms: [{ name: 'Lookout', x: 0, y: 0, w: 14, d: 14 }],
      doors: [{ x: 1, y: 14, long: 3 }],
      windows: [
        { x: 6, y: 14, long: 7 },
        { x: 1.5, y: 0, long: 11 },
        { x: 0, y: 2, long: 10, isDown: true },
        { x: 14, y: 2, long: 10, isDown: true },
      ],
      way: 2.5,
      people: [
        [11, 11],
        [4, 9],
      ],
    },
  },
  {
    id: 'the-boathouse',
    name: 'The Boathouse',
    what: 'A rowing club',
    kind: 'public',
    wide: 52,
    high: 26,
    deep: 48,
    client: 'Saltmarsh Rowing Club',
    cost: 940_000,
    said: 900_000,
    months: 17,
    opened: 'June 2025',
    year: '2025',
    lead: 'They kept the boats under a tarpaulin, and got changed in a van.',
    story:
      'The roof is one curve, like a hull the other way up, so there isn’t a post in the way. Three doors open at once, and a boat goes straight from its rack to the river. The changing rooms are behind, where it’s warm.',
    wrong:
      'The first paint on the doors peeled off in the salt by September. They’re bare oak now, which is what the club had asked for.',
    quote: {
      text: 'Nobody has hit a doorpost yet. We used to do it weekly.',
      by: 'Ottoline Birch, who coaches the juniors',
    },
    plan: {
      rooms: [
        { name: 'Changing', x: 0, y: 0, w: 20, d: 12 },
        { name: 'Tea', x: 20, y: 0, w: 12, d: 12 },
        { name: 'Repairs', x: 32, y: 0, w: 20, d: 12 },
        { name: 'Boats', x: 0, y: 12, w: 52, d: 36 },
      ],
      doors: [
        { x: 4, y: 48, long: 12 },
        { x: 20, y: 48, long: 12 },
        { x: 36, y: 48, long: 12 },
        { x: 8, y: 12, long: 4 },
        { x: 24, y: 12, long: 4 },
        { x: 39, y: 12, long: 6 },
      ],
      windows: [
        { x: 22, y: 0, long: 8 },
        { x: 36, y: 0, long: 12 },
      ],
      way: 26,
      people: [
        [9, 38],
        [26, 34],
        [44, 39],
      ],
    },
  },
  {
    id: 'oxbow-school',
    name: 'Oxbow School',
    what: 'Ten classrooms',
    kind: 'public',
    wide: 150,
    high: 30,
    deep: 66,
    client: 'The school board',
    cost: 6_800_000,
    said: 6_800_000,
    months: 31,
    opened: 'September 2021',
    year: '2021',
    lead: 'We asked the children first. They wanted to see who was coming.',
    story:
      'So every classroom has windows down to a five-year-old’s height, and the hall in the middle has one big one over the door. All ten rooms open off one wide corridor, which is where the wet lunchtimes happen.',
    wrong:
      'The corridor was loud. We went back in the first vacation and lined the ceiling with felt, and we draw that from the start now.',
    quote: {
      text: 'I can see my brother’s class. He doesn’t know.',
      by: 'Ferdie, who is six',
    },
    plan: {
      rooms: [
        ...[1, 2, 3, 4, 5, 6].map((room, index) => ({
          name: String(room),
          x: index * 25,
          y: 0,
          w: 25,
          d: 28,
          note: '',
        })),
        { name: 'Corridor', x: 0, y: 28, w: 150, d: 10, note: '' },
        { name: '7', x: 0, y: 38, w: 30, d: 28, note: '' },
        { name: '8', x: 30, y: 38, w: 30, d: 28, note: '' },
        { name: 'Hall', x: 60, y: 38, w: 24, d: 28, note: '' },
        { name: '9', x: 84, y: 38, w: 33, d: 28, note: '' },
        { name: '10', x: 117, y: 38, w: 33, d: 28, note: '' },
      ],
      doors: [
        { x: 67, y: 66, long: 10 },
        { x: 66, y: 38, long: 12 },
        ...[0, 1, 2, 3, 4, 5].map(each => ({
          x: each * 25 + 9,
          y: 28,
          long: 6,
        })),
        ...[12, 42, 97, 130].map(x => ({ x, y: 38, long: 6 })),
      ],
      windows: [
        ...[3, 16, 33, 46, 93, 106, 123, 136].map(x => ({
          x,
          y: 66,
          long: 11,
        })),
        ...[0, 1, 2, 3, 4, 5].map(each => ({
          x: each * 25 + 4,
          y: 0,
          long: 17,
        })),
      ],
      way: 72,
      people: [
        [15, 54],
        [45, 56],
        [72, 54],
        [101, 54],
        [135, 55],
        [38, 16],
        [88, 16],
      ],
    },
  },
  {
    id: 'kiln-row',
    name: 'Kiln Row',
    what: 'Nine homes',
    kind: 'home',
    wide: 162,
    high: 34,
    deep: 32,
    client: 'The Saltmarsh Housing Trust',
    cost: 2_180_000,
    said: 2_200_000,
    months: 28,
    area: 10_368,
    opened: 'February 2026',
    year: '2026',
    lead: 'Nine front doors, and nine families who already knew each other.',
    story:
      'They’re all the same house, so each one cost less to draw and less to build. What changes is the brick, which comes from three kilns, and the door, which each family picked. The round window is on the stairs.',
    wrong:
      'Somebody had to go without a back door for a month, when nine came and one was the wrong way round. Number 4 chose the biscuits.',
    quote: {
      text: 'I can tell who’s home by the round windows.',
      by: 'Idony Marsh, at number 7',
    },
    plan: {
      of: 'One of the nine',
      rooms: [
        { name: 'Sitting', x: 0, y: 0, w: 18, d: 16 },
        { name: 'Hall', x: 0, y: 16, w: 8, d: 16, note: '' },
        { name: 'Kitchen', x: 8, y: 16, w: 10, d: 16 },
      ],
      doors: [
        { x: 3, y: 32, long: 3.5 },
        { x: 8, y: 22, long: 3.5, isDown: true },
        { x: 2.5, y: 16, long: 3.5 },
        { x: 12, y: 0, long: 3.5 },
      ],
      windows: [
        { x: 9.5, y: 32, long: 6 },
        { x: 2, y: 0, long: 8 },
      ],
      way: 4.8,
      people: [
        [13, 27],
        [6, 11],
      ],
    },
  },
  {
    id: 'larkmoor-clinic',
    name: 'Larkmoor Clinic',
    what: 'Being built',
    kind: 'public',
    wide: 104,
    high: 26,
    deep: 44,
    client: 'Two doctors and a dentist',
    cost: 3_400_000,
    said: 3_300_000,
    months: 24,
    opened: 'September',
    year: 'Opens in September',
    isBeingBuilt: true,
    lead: 'Nobody wants to be there, so it should be quick and kind.',
    story:
      'You’ll park under the top floor, out of the rain, and see the desk from the door. The waiting room looks at trees, and no door to a doctor’s room opens onto it.',
    wrong:
      'Steel went up while we were waiting for it, so it’ll cost more than we said. We told them the same day. The next clinic buys its steel first.',
    plan: {
      rooms: [
        { name: 'Six rooms to be seen in', x: 0, y: 0, w: 70, d: 20, note: '' },
        {
          name: 'Parking',
          x: 70,
          y: 0,
          w: 34,
          d: 44,
          note: 'Under a roof',
          is: 'outside',
        },
        { name: 'Waiting', x: 0, y: 20, w: 42, d: 24 },
        { name: 'The desk', x: 42, y: 20, w: 28, d: 24 },
      ],
      doors: [
        { x: 52, y: 44, long: 8 },
        { x: 70, y: 28, long: 8, isDown: true },
        { x: 42, y: 27, long: 9, isDown: true },
        { x: 53, y: 20, long: 7 },
      ],
      windows: [
        { x: 4, y: 44, long: 32 },
        { x: 0, y: 25, long: 14, isDown: true },
      ],
      way: 56,
      people: [],
    },
  },
];

export const projectOf = (id: string | undefined) =>
  PROJECTS.find(each => each.id === id);

/** The one a visitor's own is stood beside. */
export const BESIDE = PROJECTS[0];

/** Feet of street before the first building, and between one and the next. */
const START = 24;
const GAP = 25;

/** Where each building stands on the street, in feet from its start. */
export const STREET = PROJECTS.map((project, index) => ({
  project,
  x:
    START +
    PROJECTS.slice(0, index).reduce((feet, { wide }) => feet + wide + GAP, 0),
}));

/** How long the street is, in feet. */
export const STREET_LONG =
  START + PROJECTS.reduce((feet, { wide }) => feet + wide + GAP, 0);
