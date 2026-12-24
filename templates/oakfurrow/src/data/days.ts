// The invented market's calendar: the market-data block's, for a market that
// shuts at weekends, on Christmas Day and on New Year's Day. The charts take
// their dates from here, and so do the orders, the dividends and the tax year.
import {
  keepDate as keep,
  marketCalendar,
  todaysDate,
} from '../blocks/market-data';

export { todaysDate, writeDate } from '../blocks/market-data';

// Christmas Day and New Year's Day, as month and day.
const CLOSED = ['12-25', '01-01'];

const isOpen = (day: Date) =>
  ![0, 6].includes(day.getDay()) && !CLOSED.includes(keep(day).slice(5));

export const { daysBack, dateBack, onMarketDays, onMarketTimes } =
  marketCalendar({ isOpen });

/**
 * The year of the market's latest day. A trade made while it's shut is dated
 * by that day, so an old year stays this one until the market opens in the new.
 */
export const marketYear = () => Number(dateBack(0).slice(0, 4));

/**
 * The next `day` of a month after `after`, today when it's left out, or the
 * first day the market opens from there.
 */
export function nextOn(day: number, after = todaysDate()): string {
  const [year, month] = after.split('-').map(Number);
  for (let ahead = 0; ; ahead++) {
    const date = new Date(year, month - 1 + ahead, day, 12);
    while (!isOpen(date)) date.setDate(date.getDate() + 1);
    if (keep(date) > after) return keep(date);
  }
}

/** The last `count` dates `day` of a month came to, as `nextOn` counts it. */
export function lastOn(day: number, count: number): string[] {
  const [year, month] = todaysDate().split('-').map(Number);
  const dates: string[] = [];
  for (let back = 0; dates.length < count; back++) {
    const date = new Date(year, month - 1 - back, day, 12);
    while (!isOpen(date)) date.setDate(date.getDate() + 1);
    if (keep(date) <= todaysDate()) dates.push(keep(date));
  }
  return dates;
}

/** The last twelve whole months, the oldest first: "January". */
export function lastMonths(): string[] {
  const now = new Date();
  return Array.from({ length: 12 }, (_, index) =>
    new Date(
      now.getFullYear(),
      now.getMonth() - 12 + index,
      1
    ).toLocaleDateString('en-US', { month: 'long' })
  );
}
