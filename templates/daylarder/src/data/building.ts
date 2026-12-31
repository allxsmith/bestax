/**
 * The building, its circuits and its clock. All of it is invented, and so is
 * the moment the dashboard stands at: Thursday, June 18, 2026, 16:30.
 */

/** Half hours in a day. */
export const HALF_HOURS = 48;

/** How many whole days are kept before today. */
export const PAST_DAYS = 28;

/** The half hour that starts now, 16:30, and so the first still to come. */
export const NOW = 33;

/** The size of the battery, and what it never goes under, in kWh. */
export const CAPACITY = 120;
export const RESERVE = 12;

/** What the grid pays for a kWh, in dollars. */
export const SELL_PRICE = 0.08;

/** The half hours power costs more in, 17:00 to 21:00. */
export const PEAK = { from: 34, to: 42 };

/** What a kWh costs in a half hour, in dollars. */
export const priceAt = (half: number) =>
  half >= PEAK.from && half < PEAK.to ? 0.39 : 0.26;

export const CIRCUIT_IDS = [
  'bread-ovens',
  'cold-store',
  'pottery-kiln',
  'joinery-shop',
  'cafe',
  'lights-and-air',
  'van-chargers',
] as const;

export type CircuitId = (typeof CIRCUIT_IDS)[number];

export const CIRCUITS: Record<CircuitId, string> = {
  'bread-ovens': 'Bread ovens',
  'cold-store': 'Cold store',
  'pottery-kiln': 'Pottery kiln',
  'joinery-shop': 'Joinery shop',
  cafe: 'Café',
  'lights-and-air': 'Lights and air',
  'van-chargers': 'Van chargers',
};

export const isCircuit = (id: string | undefined): id is CircuitId =>
  CIRCUIT_IDS.some(circuit => circuit === id);

export interface CircuitGroup {
  id: string;
  name: string;
  circuits: readonly CircuitId[];
}

export const WHOLE: CircuitGroup = {
  id: 'all',
  name: 'Whole building',
  circuits: CIRCUIT_IDS,
};

/** What the overview can be narrowed to. */
export const GROUPS: CircuitGroup[] = [
  WHOLE,
  { id: 'bakery', name: 'Bakery', circuits: ['bread-ovens', 'cold-store'] },
  {
    id: 'workshops',
    name: 'Workshops',
    circuits: ['pottery-kiln', 'joinery-shop'],
  },
  { id: 'cafe', name: 'Café', circuits: ['cafe'] },
  { id: 'lights', name: 'Lights and air', circuits: ['lights-and-air'] },
  { id: 'vans', name: 'Van chargers', circuits: ['van-chargers'] },
];

/* A day is a count from today: 0 is today, -1 yesterday. */

const DAY = 86_400_000;
const TODAY = Date.UTC(2026, 5, 18);

const dateOf = (day: number) => new Date(TODAY + day * DAY);

/** 0 for a Sunday, to 6 for a Saturday. */
export const weekdayOf = (day: number) => dateOf(day).getUTCDay();

const writer = (options: Intl.DateTimeFormatOptions) => {
  const format = new Intl.DateTimeFormat('en-US', {
    ...options,
    timeZone: 'UTC',
  });
  return (day: number) => format.format(dateOf(day));
};

/** `Tue, Jun 16` */
export const shortDay = writer({
  weekday: 'short',
  month: 'short',
  day: 'numeric',
});
/** `Tuesday, June 16` */
export const longDay = writer({
  weekday: 'long',
  month: 'long',
  day: 'numeric',
});
/** `Jun 16` */
export const dateOnly = writer({ month: 'short', day: 'numeric' });
/** `Tue` */
export const weekdayOnly = writer({ weekday: 'short' });

/** The day as the address holds it, `2026-06-16`. */
export const dayToAddress = (day: number) =>
  dateOf(day).toISOString().slice(0, 10);

/** The day an address names, or null where it names none that is kept. */
export function dayFromAddress(text: string | null, oldest = -PAST_DAYS) {
  for (let day = oldest; day <= 0; day += 1)
    if (dayToAddress(day) === text) return day;
  return null;
}

const two = (value: number) => String(value).padStart(2, '0');

/** When a half hour starts, `06:30`. */
export const clock = (half: number) =>
  `${two(Math.floor((half % HALF_HOURS) / 2))}:${half % 2 ? '30' : '00'}`;

/** When an hour starts, `06:00`. */
export const hourClock = (hour: number) => `${two(hour % 24)}:00`;

/** Minutes past midnight as a time, `06:10`. */
export const minuteClock = (minutes: number) =>
  `${two(Math.floor(minutes / 60))}:${two(minutes % 60)}`;
