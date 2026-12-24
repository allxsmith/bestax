// The invented market's calendar. It runs up to the visitor's own today, so
// nothing here is ever in the future. The market-data block counts every day,
// as a market for coins does, and this one shuts at weekends, on Christmas Day
// and on New Year's Day, so its charts take their dates from here.
import type { Candle } from '../blocks/market-data';

const CLOSED = ['Dec 25', 'Jan 1'];

const write = (day: Date) =>
  day.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
const two = (value: number) => String(value).padStart(2, '0');

// The days the market opened, the latest first, as far back as asked for.
let open: Date[] = [];
let today = '';
let at = new Date();

const isOpen = (day: Date) =>
  ![0, 6].includes(day.getDay()) && !CLOSED.includes(write(day));

/** A day as a date to keep: "2026-12-18". */
const keep = (day: Date) =>
  `${day.getFullYear()}-${two(day.getMonth() + 1)}-${two(day.getDate())}`;

/** The last `count` days the market opened, the latest first. */
function lastOpen(count: number): Date[] {
  const now = new Date();
  // Counted again once a page left open has passed midnight.
  if (now.toDateString() !== today) {
    today = now.toDateString();
    open = [];
    // Noon, which every day has, wherever the clocks change.
    at = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12);
  }
  while (open.length < count) {
    if (isOpen(at)) open.push(new Date(at));
    at.setDate(at.getDate() - 1);
  }
  return open.slice(0, count);
}

/** The last `count` days the market opened, oldest first: "Dec 18". */
export const marketDays = (count: number): string[] =>
  lastOpen(count).map(write).reverse();

/** The day the market opened `back` days before its latest: "Dec 18". */
export const daysBack = (back: number): string => marketDays(back + 1)[0];

/** The same day as a date to keep: "2026-12-18". */
export const dateBack = (back: number): string =>
  keep(lastOpen(back + 1)[back]);

/**
 * The year of the market's latest day. A trade made while it's shut is dated
 * by that day, so an old year stays this one until the market opens in the new.
 */
export const marketYear = () => Number(dateBack(0).slice(0, 4));

/** Today, open or not, as a date to keep. */
export const todaysDate = () => keep(new Date());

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

/** A kept date as a page writes it, with its year once that's in doubt. */
export function writeDate(date: string): string {
  const day = new Date(`${date}T12:00`);
  const old = Date.now() - day.getTime() > 300 * 24 * 60 * 60 * 1000;
  return old ? `${write(day)}, ${day.getFullYear()}` : write(day);
}

/** Candles of a day each, dated by the days the market opened. */
export function onMarketDays(candles: Candle[]): Candle[] {
  const days = marketDays(candles.length);
  return candles.map((candle, index) => ({ ...candle, time: days[index] }));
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
