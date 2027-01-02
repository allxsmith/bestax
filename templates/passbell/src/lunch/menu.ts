// What's sold, what each thing may come with, and where it's cooked. Prices
// are in cents, so a sum never rounds.

export type StationId = 'grill' | 'fryer' | 'cold' | 'drinks';

export interface Station {
  id: StationId;
  name: string;
  /** How many things it can make at once. Each is a ring of the dial. */
  spots: number;
}

export const STATIONS: readonly Station[] = [
  { id: 'grill', name: 'Grill', spots: 3 },
  { id: 'fryer', name: 'Fryer', spots: 2 },
  { id: 'cold', name: 'Cold', spots: 1 },
  { id: 'drinks', name: 'Drinks', spots: 1 },
];

export interface Extra {
  name: string;
  cents: number;
}

export interface Item {
  id: string;
  name: string;
  /** More than one of them. */
  many: string;
  cents: number;
  station: StationId;
  /** How long it takes, however many of it go on together. */
  minutes: number;
  group: string;
  breads?: readonly string[];
  adds?: readonly Extra[];
  without?: readonly string[];
}

const BREADS = ['White', 'Brown', 'No gluten'] as const;
const TOMATO: Extra = { name: 'Tomato', cents: 100 };
const CHEESE: Extra = { name: 'Cheese', cents: 100 };
const PICKLES: Extra = { name: 'Pickles', cents: 50 };

export const GROUPS = ['Mains', 'Sides', 'Drinks', 'Sweet'] as const;

export const MENU: readonly Item[] = [
  {
    id: 'cheese',
    name: 'Grilled cheese',
    many: 'Grilled cheeses',
    cents: 850,
    station: 'grill',
    minutes: 5,
    group: 'Mains',
    breads: BREADS,
    adds: [TOMATO, { name: 'Ham', cents: 150 }, PICKLES],
    without: ['Butter'],
  },
  {
    id: 'fish',
    name: 'Fish sandwich',
    many: 'Fish sandwiches',
    cents: 1150,
    station: 'grill',
    minutes: 6,
    group: 'Mains',
    breads: BREADS,
    adds: [CHEESE, TOMATO],
    without: ['Pickles', 'Sauce'],
  },
  {
    id: 'chicken',
    name: 'Chicken plate',
    many: 'Chicken plates',
    cents: 1400,
    station: 'grill',
    minutes: 10,
    group: 'Mains',
    adds: [{ name: 'More chicken', cents: 400 }],
    without: ['Gravy', 'Greens'],
  },
  {
    id: 'bean',
    name: 'Bean burger',
    many: 'Bean burgers',
    cents: 1050,
    station: 'grill',
    minutes: 7,
    group: 'Mains',
    breads: BREADS,
    adds: [CHEESE, TOMATO, PICKLES],
    without: ['Onion'],
  },
  {
    id: 'fries',
    name: 'Fries',
    many: 'Fries',
    cents: 400,
    station: 'fryer',
    minutes: 4,
    group: 'Sides',
    without: ['Salt'],
  },
  {
    id: 'rings',
    name: 'Onion rings',
    many: 'Onion rings',
    cents: 450,
    station: 'fryer',
    minutes: 4,
    group: 'Sides',
    without: ['Salt'],
  },
  {
    id: 'slaw',
    name: 'Slaw',
    many: 'Slaws',
    cents: 300,
    station: 'cold',
    minutes: 2,
    group: 'Sides',
  },
  {
    id: 'tomato',
    name: 'Tomato salad',
    many: 'Tomato salads',
    cents: 650,
    station: 'cold',
    minutes: 3,
    group: 'Sides',
    without: ['Onion', 'Dressing'],
  },
  {
    id: 'lemon',
    name: 'Lemonade',
    many: 'Lemonades',
    cents: 350,
    station: 'drinks',
    minutes: 1,
    group: 'Drinks',
    without: ['Ice'],
  },
  {
    id: 'tea',
    name: 'Iced tea',
    many: 'Iced teas',
    cents: 300,
    station: 'drinks',
    minutes: 1,
    group: 'Drinks',
    without: ['Ice', 'Sugar'],
  },
  {
    id: 'coffee',
    name: 'Coffee',
    many: 'Coffees',
    cents: 275,
    station: 'drinks',
    minutes: 2,
    group: 'Drinks',
    without: ['Milk'],
  },
  {
    id: 'pie',
    name: 'Cherry pie',
    many: 'Cherry pies',
    cents: 500,
    station: 'cold',
    minutes: 2,
    group: 'Sweet',
    adds: [{ name: 'Cream', cents: 75 }],
  },
];

const BY_ID = new Map(MENU.map(item => [item.id, item]));
export const isItem = (id: string) => BY_ID.has(id);
export const itemOf = (id: string) => BY_ID.get(id)!;
export const stationOf = (id: StationId) =>
  STATIONS.find(station => station.id === id)!;

/** One line of an order: the same thing, made the same way, so many times. */
export interface Line {
  id: string;
  item: string;
  count: number;
  /** Only when it isn't the first one offered. */
  bread?: string;
  adds: readonly string[];
  without: readonly string[];
  note: string;
}

/** A key that opens its choices first, since most people have one to make. */
export const asksFirst = ({ breads, adds }: Item) => Boolean(breads ?? adds);

/** What one of a line costs, with what was added. */
export const eachCents = (line: Pick<Line, 'item' | 'adds'>) => {
  const { cents, adds = [] } = itemOf(line.item);
  return adds
    .filter(({ name }) => line.adds.includes(name))
    .reduce((sum, add) => sum + add.cents, cents);
};
export const lineCents = (line: Line) => line.count * eachCents(line);
export const sumOf = (lines: readonly Line[]) =>
  lines.reduce((sum, line) => sum + lineCents(line), 0);

/** Whether two lines are the same thing made the same way. */
export const isSame = (one: Line, other: Line) => {
  const way = ({ item, bread = '', adds, without, note }: Line) =>
    JSON.stringify([item, bread, [...adds].sort(), [...without].sort(), note]);
  return way(one) === way(other);
};
