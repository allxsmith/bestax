// The salon's clock and calendar. The demo's day is the one the page is
// opened on, or the next Tuesday when that is a day the whole team isn't in,
// and its time stays at 11:20 AM, so there is always a morning behind the
// front desk and an afternoon ahead of it. Swap TODAY and NOW for the real
// date and time.

export const addDays = (day: Date, days: number) =>
  new Date(day.getFullYear(), day.getMonth(), day.getDate() + days);

/** A day as "2026-12-22", which is how the store keeps one. */
export const iso = (day: Date) =>
  [
    String(day.getFullYear()).padStart(4, '0'),
    String(day.getMonth() + 1).padStart(2, '0'),
    String(day.getDate()).padStart(2, '0'),
  ].join('-');

export const fromIso = (day: string) => {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(year, month - 1, date);
};

const demoDay = () => {
  let day = addDays(new Date(), 0);
  // Tuesday to Friday, when everyone works.
  while (day.getDay() < 2 || day.getDay() > 5) day = addDays(day, 1);
  return day;
};

export const TODAY = iso(demoDay());

/**
 * Times are half hours counted from midnight, so 18 is 9:00 AM and 30 is
 * 3:00 PM. The clock stands at 11:20 AM.
 */
export const NOW = 22 + 2 / 3;

/** The days the salon takes bookings for, today first. */
export const DAYS = Array.from({ length: 21 }, (_, k) =>
  iso(addDays(fromIso(TODAY), k))
);

const written = (options: Intl.DateTimeFormatOptions) => {
  const format = new Intl.DateTimeFormat('en-US', options);
  return (day: string) => format.format(fromIso(day));
};

/** "Tuesday, December 22" */
export const longDay = written({
  weekday: 'long',
  month: 'long',
  day: 'numeric',
});
/** "Tue, Dec 22" */
export const shortDay = written({
  weekday: 'short',
  month: 'short',
  day: 'numeric',
});
/** "Dec 22" */
export const monthDay = written({ month: 'short', day: 'numeric' });
export const weekday = written({ weekday: 'short' });
export const monthName = written({ month: 'long' });
export const dayNumber = (day: string) => fromIso(day).getDate();

export const WEEKDAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

/** "today", "tomorrow", or the short date. */
export const relativeDay = (day: string) =>
  day === TODAY ? 'today' : day === DAYS[1] ? 'tomorrow' : shortDay(day);

/** A half hour out of an address, or null when it isn't one. */
export const slotFrom = (text: string | null) => {
  const at = Number(text);
  return Number.isInteger(at) && at > 0 && at < 48 ? at : null;
};

/** "3:00 PM", or "3:00" with `short`. */
export const time = (at: number, short = false) => {
  const minutes = Math.round(at * 30);
  const hour = Math.floor(minutes / 60);
  const clock = `${((hour + 11) % 12) + 1}:${String(minutes % 60).padStart(2, '0')}`;
  return short ? clock : `${clock} ${hour < 12 ? 'AM' : 'PM'}`;
};

/** "3:00 to 4:00 PM", with the first AM or PM only where the two differ. */
export const span = (at: number, slots: number) =>
  `${time(at, at < 24 === at + slots < 24)} to ${time(at + slots)}`;

/** A slot as the Date a TimeGrid holds, and back. */
export const dateAt = (day: string, at: number) => {
  const date = fromIso(day);
  date.setHours(Math.floor(at / 2), (at % 2) * 30);
  return date;
};
export const slotOf = (date: Date) =>
  date.getHours() * 2 + Math.floor(date.getMinutes() / 30);

/** "60 minutes", "2 hours" */
export const lasts = (slots: number) =>
  slots === 4 ? '2 hours' : `${slots * 30} minutes`;
