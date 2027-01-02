import { now } from './clock.ts';
import type { Slot } from './visits/types.ts';

export const dollars = (amount: number) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
  }).format(amount);

const DAY = 24 * 60 * 60 * 1000;
const midnight = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate());
const daysAway = (date: Date) =>
  Math.round((+midnight(date) - +midnight(now())) / DAY);

const weekday = (date: Date) =>
  date.toLocaleDateString('en-US', { weekday: 'long' });
const monthDay = (date: Date) =>
  date.toLocaleDateString('en-US', { month: 'long', day: 'numeric' });

/** "Today", "Tomorrow", or the day's own name. */
export const dayName = (date: Date) =>
  ['Today', 'Tomorrow'][daysAway(date)] ?? weekday(date);

/** The line under it: the weekday too, where the name doesn't say it. */
export const dayLine = (date: Date) =>
  daysAway(date) < 2 ? `${weekday(date)}, ${monthDay(date)}` : monthDay(date);

/** "today", "tomorrow", or "on Monday, March 15", inside a sentence. */
export const onDay = (date: Date) =>
  daysAway(date) < 2
    ? dayName(date).toLowerCase()
    : `on ${weekday(date)}, ${monthDay(date)}`;

export const clockTime = (date: Date) =>
  date
    .toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
    .replace(/ [AP]M$/u, '');

const half = (date: Date) => (date.getHours() < 12 ? 'AM' : 'PM');
const hour = (date: Date) =>
  date.getMinutes() ? clockTime(date) : String(date.getHours() % 12 || 12);

/** "3 to 5 PM", "10 to noon", "11 AM to 1 PM", kept on one line. */
export const between = (slot: Slot) => range(slot).replaceAll(' ', '\u00a0');

function range({ start, end }: Slot) {
  if (end.getHours() === 12 && !end.getMinutes())
    return `${hour(start)} to noon`;
  const isSame = half(start) === half(end);
  return `${hour(start)}${isSame ? '' : ` ${half(start)}`} to ${hour(end)} ${half(end)}`;
}

const WORDS = ['no', 'one', 'two', 'three', 'four', 'five'];
export const inWords = (count: number) => WORDS[count] ?? String(count);

/** "a dripping faucet and a cold radiator" */
export const listed = (names: string[]) =>
  new Intl.ListFormat('en-US').format(
    names.map((name, index) =>
      index ? name[0].toLowerCase() + name.slice(1) : name
    )
  );

/** The times by day, in order. */
export function byDay(slots: Slot[]) {
  const days = new Map<number, Slot[]>();
  for (const slot of slots) {
    const day = +midnight(slot.start);
    days.set(day, [...(days.get(day) ?? []), slot]);
  }
  return [...days].map(([day, each]) => ({ day: new Date(day), slots: each }));
}
