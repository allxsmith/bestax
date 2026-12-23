// The league's calendar, worked out from the day the page is opened, so the
// demo never goes stale: every date on the site is so many days from this
// weekend's Saturday. A real league reads its dates from its schedule.

const DAY = 24 * 60 * 60 * 1000;

function startOfDay(date: Date) {
  const day = new Date(date);
  day.setHours(0, 0, 0, 0);
  return day;
}

/** Today, at midnight by the visitor's own clock. */
export const today = () => startOfDay(new Date());

/** A day so many days after another. */
export function addDays(date: Date, days: number) {
  const day = new Date(date);
  day.setDate(day.getDate() + days);
  return day;
}

/**
 * This weekend's Saturday: today on a Saturday, yesterday on a Sunday, and
 * the coming one on any other day.
 */
export function thisSaturday() {
  const now = today();
  const weekday = now.getDay();
  return addDays(now, weekday === 0 ? -1 : 6 - weekday);
}

/** A day counted from this weekend's Saturday: 1 is its Sunday, -7 last Saturday. */
export const day = (offset: number) => addDays(thisSaturday(), offset);

/** How many days from today a day is: 0 today, 1 tomorrow, -1 yesterday. */
export const daysAway = (date: Date) =>
  Math.round((startOfDay(date).getTime() - today().getTime()) / DAY);

const format = (date: Date, options: Intl.DateTimeFormatOptions) =>
  date.toLocaleDateString('en-US', options);

/** "Saturday, December 19" */
export const longDay = (date: Date) =>
  format(date, { weekday: 'long', month: 'long', day: 'numeric' });

/** "Sat, Dec 19" */
export const shortDay = (date: Date) =>
  format(date, { weekday: 'short', month: 'short', day: 'numeric' });

/** "Dec 19" */
export const monthDay = (date: Date) =>
  format(date, { month: 'short', day: 'numeric' });

/** "December 19" */
export const fullMonthDay = (date: Date) =>
  format(date, { month: 'long', day: 'numeric' });

/** "Saturday" */
export const weekday = (date: Date) => format(date, { weekday: 'long' });

/** "Sat" */
export const shortWeekday = (date: Date) => format(date, { weekday: 'short' });

/** "DEC" */
export const monthTag = (date: Date) =>
  format(date, { month: 'short' }).toUpperCase();

/** "December 19 and 20", or "November 30 and December 1" across a month's end. */
export function dayPair(first: Date, second: Date) {
  return first.getMonth() === second.getMonth()
    ? `${fullMonthDay(first)} and ${second.getDate()}`
    : `${fullMonthDay(first)} and ${fullMonthDay(second)}`;
}

/** "December 27 to 29", or "December 30 to January 1". */
export function daySpan(first: Date, last: Date) {
  return first.getMonth() === last.getMonth()
    ? `${fullMonthDay(first)} to ${last.getDate()}`
    : `${fullMonthDay(first)} to ${fullMonthDay(last)}`;
}

/** "27–29", or "30–1" across a month's end, for a date tile. */
export const dateTile = (first: Date, last: Date) =>
  first.getTime() === last.getTime()
    ? `${first.getDate()}`
    : `${first.getDate()}–${last.getDate()}`;

/** "Today", "Tomorrow", "In 11 days" or "12 days ago". */
export function fromToday(date: Date) {
  const days = daysAway(date);
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  if (days === -1) return 'Yesterday';
  return days > 0 ? `In ${days} days` : `${-days} days ago`;
}

/**
 * The season a day falls in, which starts in September: "2026–27". `next`
 * gives the one after it.
 */
export function seasonOf(date: Date, next = false) {
  const start =
    date.getFullYear() - (date.getMonth() < 7 ? 1 : 0) + (next ? 1 : 0);
  return `${start}–${String((start + 1) % 100).padStart(2, '0')}`;
}

/** The year a season starts in, for the birth years its age groups take. */
export const seasonStart = (date: Date, next = false) =>
  date.getFullYear() - (date.getMonth() < 7 ? 1 : 0) + (next ? 1 : 0);

/** A date as a date field holds it, "2016-05-14", and back. */
export const toField = (date: Date) =>
  `${String(date.getFullYear()).padStart(4, '0')}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

/** The `format` that shows a DateInput's day as `MM/DD/YYYY`, in `en-US`. */
export const DAY_FORMAT: Intl.DateTimeFormatOptions = {
  month: '2-digit',
  day: '2-digit',
  year: 'numeric',
};

/**
 * A day from what's typed, `05/14/2016` or `05142016`, or from `2016-05-14`,
 * as a browser fills one in and a registration keeps it. Null when it's none
 * of them, or no such day.
 */
export function parseDay(value: string): Date | null {
  const us = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$|^(\d{2})(\d{2})(\d{4})$/.exec(
    value.trim()
  );
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  const parts = us
    ? [us[3] ?? us[6], us[1] ?? us[4], us[2] ?? us[5]]
    : iso?.slice(1);
  if (!parts) return null;
  const [year, month, date] = parts.map(Number);
  // Set apart, since new Date() reads the years 0 to 99 as 1900 to 1999, and
  // a phone's own field passes through them as a year is typed.
  const day = new Date(2000, 0, 1);
  day.setFullYear(year, month - 1, date);
  return day.getMonth() === month - 1 && day.getDate() === date ? day : null;
}
