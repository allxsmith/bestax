// The demo's calendar: the market-data block's, for a market that never shuts,
// so the charts, the orders, the cashback and the history all run up to the
// visitor's own today.
import { marketCalendar } from '../blocks/market-data';

export { isToday, writeDate } from '../blocks/market-data';
export const { dateBack, onMarketDays, onMarketTimes } = marketCalendar();

const DAY_MS = 24 * 60 * 60 * 1000;

// An hour every day has, wherever the clocks change.
const noon = (year: number, month: number, day: number) =>
  new Date(year, month, day, 12);

export interface Month {
  /** "Jan". */
  name: string;
  /** How many days ago its first and its last day were. */
  first: number;
  last: number;
}

/** The last twelve months, this one so far included, the oldest first. */
export function lastMonths(): Month[] {
  const now = new Date();
  const today = noon(now.getFullYear(), now.getMonth(), now.getDate());
  const back = (day: Date) =>
    Math.max(0, Math.round((today.getTime() - day.getTime()) / DAY_MS));
  return Array.from({ length: 12 }, (_, at) => {
    const month = now.getMonth() - 11 + at;
    const first = noon(now.getFullYear(), month, 1);
    return {
      name: first.toLocaleDateString('en-US', { month: 'short' }),
      first: back(first),
      last: back(noon(now.getFullYear(), month + 1, 0)),
    };
  });
}
