import type { Agent, Setup, Weekday } from './agents';

/** How the pages write a time, money and a day. */

export const at = (hours: number, minutes = 0) => hours * 60 + minutes;

/** `10:24` */
export const clock = (time: number) =>
  `${((Math.floor(time / 60) + 11) % 12) + 1}:${String(time % 60).padStart(2, '0')}`;

/** `10:24 AM` */
export const clockAm = (time: number) =>
  `${clock(time)} ${time >= 720 ? 'PM' : 'AM'}`;

/** `9 AM` */
export const hourAm = (hour: number) =>
  `${((hour + 11) % 12) + 1} ${hour >= 12 ? 'PM' : 'AM'}`;

const cents = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
});
const dollars = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

/** `$2,318.40` */
export const money = (value: number) => cents.format(value / 100);

/** `$40`, or `$40.50` when it isn't whole. */
export const moneyShort = (value: number) =>
  value % 100 ? money(value) : dollars.format(value / 100);

/** What someone typed as an amount, in cents, or null when it isn't one. */
export function readMoney(text: string): number | null {
  const plain = text.trim().replace(/^\$/, '').replace(/,/g, '');
  return /^\d{1,7}(\.\d{1,2})?$/.test(plain)
    ? Math.round(Number(plain) * 100)
    : null;
}

const dateOf = (day: string) => new Date(`${day}T12:00:00`);
const long = new Intl.DateTimeFormat('en-US', {
  weekday: 'long',
  month: 'long',
  day: 'numeric',
});
const short = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
});

/** `Tuesday, March 9` */
export const longDay = (day: string) => long.format(dateOf(day));
/** `Mar 9` */
export const shortDay = (day: string) => short.format(dateOf(day));
/** 2 for a Tuesday. */
export const dayOfWeek = (day: string) => dateOf(day).getDay();

const SMALL = [
  'no',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
];

/** `two`, and `12` past ten. */
export const count = (value: number) => SMALL[value] ?? String(value);

export const capital = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1);

/** `1 step`, `8 steps` */
export const many = (value: number, one: string, more = `${one}s`) =>
  `${value.toLocaleString('en-US')} ${value === 1 ? one : more}`;

/** `a, b and c` */
export const listed = (items: string[]) =>
  items.length < 2
    ? (items[0] ?? '')
    : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`;

export const WEEK: Weekday[] = [
  'Mon',
  'Tue',
  'Wed',
  'Thu',
  'Fri',
  'Sat',
  'Sun',
];
const PLURAL: Record<Weekday, string> = {
  Mon: 'Mondays',
  Tue: 'Tuesdays',
  Wed: 'Wednesdays',
  Thu: 'Thursdays',
  Fri: 'Fridays',
  Sat: 'Saturdays',
  Sun: 'Sundays',
};

function daysText(days: Weekday[]) {
  const sorted = WEEK.filter(day => days.includes(day));
  if (sorted.length === 7) return 'every day';
  if (sorted.join() === WEEK.slice(0, 5).join()) return 'weekdays';
  if (sorted.join() === 'Sat,Sun') return 'weekends';
  return sorted.length === 1 ? PLURAL[sorted[0]!] : listed(sorted);
}

const hourText = (time: number) =>
  time % 60 ? clock(time) : clock(time).replace(':00', '');

/** When an agent runs: `9 to 12, weekdays`. */
export function hoursText({ starts, stops, days }: Setup) {
  if (starts === null) return 'When there’s a request';
  if (starts === at(9) && stops === at(17)) return `All day, ${daysText(days)}`;
  return `${hourText(starts)}${stops === null ? '' : ` to ${hourText(stops)}`}, ${daysText(days)}`;
}

/** How far an agent goes without you: `Up to $50`. */
export function aloneText({
  setup,
  newRuns,
}: Pick<Agent, 'setup' | 'newRuns'>) {
  if (newRuns) return `Nothing for its first ${newRuns} runs`;
  const alone = setup.levers.filter(({ reach }) => reach === 'alone');
  return (
    alone.filter(lever => lever.alone).at(-1)?.alone ??
    alone.at(-1)?.name ??
    'Nothing. It always asks'
  );
}

const cell = (text: string) => `"${text.replaceAll('"', '""')}"`;

/** Rows as a file a spreadsheet opens. */
export const csv = (rows: string[][]) =>
  `${rows.map(row => row.map(cell).join(',')).join('\r\n')}\r\n`;
