// The invented market's calendar. The market-data block counts every day, as
// a market for coins does, and this one shuts at weekends and on Christmas
// Day, so its charts take their dates from here.
import type { Candle } from '../blocks/market-data';

const CLOSED = ['Dec 25'];
/** The demo's own today, as in seed.ts: Dec 31, a Thursday. */
const LAST = Date.UTC(2026, 11, 31);
const DAY_MS = 24 * 60 * 60 * 1000;

const write = (day: Date) =>
  day.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });

// The days the market opened, the latest first, as far back as asked for.
const open: string[] = [];
let looked = 0;

/** The last `count` days the market opened, oldest first: "Dec 31" ends them. */
export function marketDays(count: number): string[] {
  while (open.length < count) {
    const day = new Date(LAST - looked++ * DAY_MS);
    const name = write(day);
    const isWeekend = [0, 6].includes(day.getUTCDay());
    if (!isWeekend && !CLOSED.includes(name)) open.push(name);
  }
  return open.slice(0, count).reverse();
}

/** Candles of a day each, dated by the days the market opened. */
export function onMarketDays(candles: Candle[]): Candle[] {
  const days = marketDays(candles.length);
  return candles.map((candle, at) => ({ ...candle, time: days[at] }));
}
