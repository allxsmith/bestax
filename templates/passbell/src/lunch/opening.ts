// Lunch at Duckett's Yard, as the demo opens on it: a Wednesday at 12:24. The
// people, the tables and every figure are invented.
import { type Line } from './menu';
import { orderDue, type Order } from './schedule';

export const PLACE = 'Duckett’s Yard Lunch Room';
export const DAY = 'Wednesday';
const at = (hour: number, minute: number) => hour * 60 + minute;
export const NOON = at(12, 0);
export const OPENS_AT = at(12, 24);
/** How many tables there are. */
export const TABLES = 10;

let made = 0;
const line = (item: string, count = 1, way: Partial<Line> = {}): Line => {
  made += 1;
  return {
    id: `first-${made}`,
    item,
    count,
    adds: [],
    without: [],
    note: '',
    ...way,
  };
};

/** Someone with a bill: a table, or an order to go. */
export interface Tab {
  id: string;
  /** What its address calls it, such as `table-7` or `bea`. */
  place: string;
  name: string;
  people: number;
  /** What's rung up and not yet sent. */
  draft: readonly Line[];
  discount: string;
  wantsToPay: boolean;
  split?: Split;
}

/** How a bill is being shared. */
export interface Split {
  isEven: boolean;
  /** Who had each thing, by line and by which of them, or nobody for all. */
  whose: Readonly<Record<string, number>>;
}

const tab = (
  id: string,
  place: string,
  name: string,
  people: number,
  more: Partial<Tab> = {}
): Tab => ({
  id,
  place,
  name,
  people,
  draft: [],
  discount: 'none',
  wantsToPay: false,
  ...more,
});

export const FIRST_TABS: readonly Tab[] = [
  tab('t3', 'table-3', 'Table 3', 3, { wantsToPay: true }),
  tab('t10', 'table-10', 'Table 10', 2, { wantsToPay: true }),
  tab('t6', 'table-6', 'Table 6', 1),
  tab('bea', 'bea', 'To go, Bea', 1),
  tab('t2', 'table-2', 'Table 2', 2),
  tab('t9', 'table-9', 'Table 9', 2),
  tab('omar', 'omar', 'To go, Omar', 1),
  tab('t4', 'table-4', 'Table 4', 2),
  tab('t7', 'table-7', 'Table 7', 3, {
    draft: [
      line('fish'),
      line('fish', 1, { without: ['Pickles'] }),
      line('cheese', 1, { adds: ['Tomato'] }),
      line('fries', 2),
      line('slaw'),
      line('lemon', 3),
    ],
  }),
];

const first = (
  no: number,
  of: string,
  sent: number,
  lines: readonly Line[]
) => {
  const { id, name } = FIRST_TABS.find(each => each.id === of)!;
  return { no, tab: id, name, sentAt: at(12, sent), lines };
};

/** Served already, and not yet paid for. */
const served = (order: ReturnType<typeof first>, due: number): Order => {
  const placed = orderDue(order, at(12, due), [], OPENS_AT);
  return {
    ...placed,
    servedAt: placed.due,
    jobs: placed.jobs.map(job => ({ ...job, isOn: true, isDone: true })),
  };
};

const ORDERS: Order[] = [
  served(
    first(59, 't3', 0, [
      line('fish'),
      line('cheese', 1, { adds: ['Pickles'] }),
      line('fries'),
      line('coffee'),
    ]),
    13
  ),
  served(
    first(60, 't10', 2, [
      line('chicken', 2),
      line('tomato'),
      line('tea'),
      line('lemon'),
    ]),
    17
  ),
];

const promise = (order: ReturnType<typeof first>, due: number) => {
  const placed = orderDue(order, at(12, due), ORDERS, OPENS_AT);
  ORDERS.push(placed);
};
// Table 6's fish is done, and its fries went on late.
const late = orderDue(
  first(61, 't6', 5, [line('fish'), line('fries')]),
  at(12, 22),
  [],
  OPENS_AT
);
ORDERS.push({
  ...late,
  due: at(12, 25),
  jobs: late.jobs.map(job =>
    job.item === 'fish'
      ? { ...job, isDone: true }
      : { ...job, from: at(12, 21), to: at(12, 25) }
  ),
});
promise(
  first(62, 'bea', 11, [line('chicken'), line('slaw'), line('lemon', 2)]),
  25
);
promise(
  first(63, 't2', 13, [
    line('cheese'),
    line('cheese', 1, { without: ['Butter'] }),
    line('rings'),
    line('tomato'),
  ]),
  28
);
promise(
  first(64, 't9', 15, [line('fish', 2), line('fries', 2), line('slaw', 2)]),
  33
);
promise(
  first(65, 'omar', 18, [line('chicken', 3), line('rings'), line('tea')]),
  36
);
promise(
  first(66, 't4', 21, [
    line('bean'),
    line('cheese'),
    line('fries'),
    line('slaw'),
    line('coffee', 2),
  ]),
  41
);
export const FIRST_ORDERS: readonly Order[] = ORDERS;

/** How many are left of what's running out. Anything else there's plenty of. */
export const FIRST_LEFT: Readonly<Record<string, number>> = {
  chicken: 4,
  pie: 0,
};

/** What came in before the demo opens, by the hour. */
export const EARLIER_HOURS: readonly { hour: number; cents: number }[] = [
  { hour: 8, cents: 14_250 },
  { hour: 9, cents: 19_825 },
  { hour: 10, cents: 17_600 },
  { hour: 11, cents: 28_475 },
  { hour: 12, cents: 23_140 },
];
/** How much of it was cash. */
export const EARLIER_CASH = 41_235;
export const EARLIER_SOLD: Readonly<Record<string, number>> = {
  fish: 21,
  fries: 19,
  cheese: 14,
  lemon: 13,
  chicken: 11,
  coffee: 9,
  slaw: 8,
  rings: 7,
  tea: 6,
  bean: 5,
  tomato: 4,
  pie: 4,
};
/** How long food took, by the quarter hour it came out in. */
export const EARLIER_WAITS: readonly {
  quarter: number;
  orders: number;
  minutes: number;
}[] = [
  { quarter: at(11, 0), orders: 4, minutes: 36 },
  { quarter: at(11, 15), orders: 5, minutes: 45 },
  { quarter: at(11, 30), orders: 5, minutes: 55 },
  { quarter: at(11, 45), orders: 6, minutes: 72 },
  { quarter: at(12, 0), orders: 6, minutes: 90 },
  { quarter: at(12, 15), orders: 3, minutes: 51 },
];

/** Money given back, by whoever had the till. */
export interface GivenBack {
  id: string;
  what: string;
  why: string;
  cents: number;
  at: number;
  how: How;
}
export type How = 'cash' | 'card';
export const FIRST_GIVEN_BACK: readonly GivenBack[] = [
  {
    id: 'first',
    what: 'One fish sandwich, Table 3',
    why: 'Came out cold.',
    cents: 1150,
    at: at(11, 40),
    how: 'cash',
  },
];

/** What the drawer opened with, and when. */
export const FLOAT = 15_000;
export const FLOAT_AT = at(7, 40);
/** A count somebody has made and not saved yet. */
export const FIRST_COUNT: Readonly<Record<string, number>> = {
  twenty: 18,
  ten: 9,
  five: 11,
  one: 32,
  quarter: 40,
  dime: 12,
  nickel: 11,
  penny: 10,
};

export const DISCOUNTS: readonly {
  id: string;
  name: string;
  text: string;
  percent: number;
}[] = [
  { id: 'none', name: 'No discount', text: 'The whole price.', percent: 0 },
  {
    id: 'neighbors',
    name: 'Neighbors',
    text: '10% off, for the shops on the yard.',
    percent: 10,
  },
  {
    id: 'sorry',
    name: 'We kept you waiting',
    text: '20% off, when the food was late.',
    percent: 20,
  },
  {
    id: 'staff',
    name: 'Staff lunch',
    text: '50% off, one a shift.',
    percent: 50,
  },
];
