// The two workshops' clocks, and a moment from what a clock on a wall says.
// Times are planned in Corrow's, where the visitor sits.
export const CORROW = 'America/New_York';
export const SALTERN = 'America/Los_Angeles';

/** What a clock in a time zone shows, as if it were UTC's. */
function wallAt(at: number, timeZone: string) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
  }).formatToParts(at);
  const part = (type: string) =>
    Number(parts.find(one => one.type === type)?.value);
  return Date.UTC(
    part('year'),
    part('month') - 1,
    part('day'),
    part('hour'),
    part('minute')
  );
}

/** The moment a clock in a time zone shows `minutes` past midnight on a day, 2027-01-12. */
export function momentOf(day: string, minutes: number, timeZone = CORROW) {
  const [year, month, date] = day.split('-').map(Number);
  const wall = Date.UTC(year, month - 1, date, 0, minutes);
  return wall - (wallAt(wall, timeZone) - wall);
}

/** Minutes past midnight on a clock in a time zone. */
export const minutesAt = (at: number, timeZone = CORROW) => {
  const wall = new Date(wallAt(at, timeZone));
  return wall.getUTCHours() * 60 + wall.getUTCMinutes();
};

/**
 * The same hands of the clock in the browser's own time, for a calendar that
 * draws in it.
 */
export const asLocal = (at: number, timeZone: string) => {
  const wall = new Date(wallAt(at, timeZone));
  return new Date(
    wall.getUTCFullYear(),
    wall.getUTCMonth(),
    wall.getUTCDate(),
    wall.getUTCHours(),
    wall.getUTCMinutes()
  );
};
