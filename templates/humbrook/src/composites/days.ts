// Days as Humbrook writes them. A day in an address is its date, 2027-01-08,
// as whoever is reading has it on their wall.

/** The date a moment falls on in a time zone, as 2027-01-08. */
export const dayOf = (at: number, timeZone: string) =>
  new Intl.DateTimeFormat('en-CA', { dateStyle: 'short', timeZone }).format(at);

/** A calendar's day, which is at midnight in the browser's own time zone. */
export const toDate = (day: string) => {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(year, month - 1, date);
};

/** The other way: the date a calendar's day stands for. */
export const fromDate = (date: Date) =>
  [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');

/** "Friday, January 8", from the date in an address. */
export const longDay = (day: string) =>
  new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  }).format(toDate(day));

/** "January 8", for a line about a message. */
export const dayName = (at: number, timeZone: string) =>
  new Intl.DateTimeFormat('en-US', {
    month: 'long',
    day: 'numeric',
    timeZone,
  }).format(at);

/**
 * A moment as this browser's own clock would have it, were it on the wall of
 * a place, for a part that only writes times where the browser is.
 */
export const asLocal = (at: number, timeZone: string) =>
  new Date(
    new Date(at).toLocaleString('en-US', { timeZone, hourCycle: 'h23' })
  ).getTime();
