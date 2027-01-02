// A time in both workshops, and days beside the visit's own.
import { timeIn } from '../blocks/scripted-team';
import { CORROW, SALTERN } from '../data/zones';
import { dayOf, longDay } from './days';

const DAY = 86_400_000;

export const inCorrow = (at: number) => timeIn(at, CORROW);
export const inSaltern = (at: number) => timeIn(at, SALTERN);

/** The day before or after one written as 2027-01-12, by so many. */
export const daysFrom = (day: string, by: number) =>
  dayOf(Date.parse(`${day}T12:00:00Z`) + by * DAY, 'UTC');

/** "Today", "Tomorrow", "Thursday" within the week, or "Monday, January 25". */
export function dayBeside(day: string, today: string) {
  if (day === today) return 'Today';
  if (day === daysFrom(today, 1)) return 'Tomorrow';
  if (day === daysFrom(today, -1)) return 'Yesterday';
  return day > today && day < daysFrom(today, 7)
    ? longDay(day).split(',')[0]
    : longDay(day);
}

/** "Thu 14", for a narrow place. */
export const shortDay = (day: string) =>
  new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  })
    .formatToParts(Date.parse(`${day}T12:00:00Z`))
    .filter(({ type }) => type !== 'literal')
    .sort((a, b) => (a.type === 'weekday' ? -1 : b.type === 'weekday' ? 1 : 0))
    .map(({ value }) => value)
    .join(' ');

/** "45 minutes", "1 hour", "2 hours and 30 minutes". */
export function lengthOf(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return [
    hours && `${hours} ${hours === 1 ? 'hour' : 'hours'}`,
    (rest || !hours) && `${rest} ${rest === 1 ? 'minute' : 'minutes'}`,
  ]
    .filter(Boolean)
    .join(' and ');
}

/** The same inside a sentence: "today", "on Thursday". */
export function onDay(day: string, today: string) {
  const beside = dayBeside(day, today);
  return ['Today', 'Tomorrow', 'Yesterday'].includes(beside)
    ? beside.toLowerCase()
    : `on ${beside}`;
}
