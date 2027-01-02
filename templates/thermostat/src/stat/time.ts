export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;

export const midnightOf = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate());

/** `date` and `days` more, whatever the clocks did in between. */
export const addDays = (date: Date, days: number) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);

/** The moment `minutes` after midnight falls on the day of `date`. */
export const atMinutes = (date: Date, minutes: number) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, minutes);

export const minutesOf = (date: Date) =>
  date.getHours() * 60 + date.getMinutes();

/** The last moment before another, for a stretch that stops short of it. */
export const justBefore = (date: Date) => new Date(date.getTime() - 1);

export const isSameDay = (a: Date, b: Date) =>
  a.toDateString() === b.toDateString();

/** Days from one date to another, by the calendar. */
export const daysBetween = (from: Date, to: Date) =>
  Math.round((midnightOf(to).getTime() - midnightOf(from).getTime()) / DAY);

/** A day's place in a week that starts on Monday. */
export const weekdayOf = (date: Date) => (date.getDay() + 6) % 7;

export const WEEKDAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];
