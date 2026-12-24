// The demo's calendar. It runs up to the visitor's own today, so nothing here
// is ever in the future. The market-data block's charts end on an invented
// day, so the charts take their times from here, and so do the orders, the
// cashback and the history.
import type { Candle, CandleSpan } from '../blocks/market-data';

const DAY_MS = 24 * 60 * 60 * 1000;

const two = (value: number) => String(value).padStart(2, '0');
const write = (day: Date) =>
  day.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

// Every function here asks for the time as it's called, so a page left open
// past midnight moves on to the new day. Noon is an hour every day has,
// wherever the clocks change.
function dayBack(back: number, now = new Date()) {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() - back, 12);
}

/** The last `count` days the market opened, oldest first: "Dec 18". */
export function marketDays(count: number): string[] {
  const now = new Date();
  return Array.from({ length: count }, (_, at) =>
    write(dayBack(count - 1 - at, now))
  );
}

/** The day `back` days ago: "Dec 18". */
export const daysBack = (back: number): string => write(dayBack(back));

/** The same day as a date to keep: "2026-12-18". */
export function dateBack(back: number): string {
  const day = dayBack(back);
  return `${day.getFullYear()}-${two(day.getMonth() + 1)}-${two(day.getDate())}`;
}

/** Whether a kept date is the visitor's today. */
export const isToday = (date: string) => date === dateBack(0);

/** A kept date as a page writes it, with its year once that's in doubt. */
export function writeDate(date: string): string {
  const day = new Date(`${date}T12:00`);
  const old = Date.now() - day.getTime() > 300 * DAY_MS;
  // Held together, so a narrow line never ends between "Dec" and "18".
  const short = write(day).replace(' ', '\u00a0');
  return old ? `${short}, ${day.getFullYear()}` : short;
}

/** Candles of a day each, dated up to today. */
export function onMarketDays(candles: Candle[]): Candle[] {
  const days = marketDays(candles.length);
  return candles.map((candle, at) => ({ ...candle, time: days[at] }));
}

/** The name of the time zone's clock at a moment: "EST", or "EDT" in summer. */
const zoneOf = (day: Date) =>
  day.toLocaleTimeString('en-US', { timeZoneName: 'short' }).split(' ').pop();

/**
 * Candles shorter than a day, each with the clock time it opened at, the last
 * one the one under way. Past a day's worth, each says its day too, since the
 * clock times come round again.
 */
export function onMarketTimes(
  candles: Candle[],
  { minutes }: CandleSpan
): Candle[] {
  const now = new Date();
  const today = now.getHours() * 60 + now.getMinutes();
  const latest = today - (today % minutes);
  const isLong = candles.length * minutes > 1440;
  const last = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    0,
    latest
  ).getTime();
  const times = candles.map((_, at) => {
    // In real time, so no candle opens in an hour the clocks skipped.
    const opened = new Date(last - (candles.length - 1 - at) * minutes * 6e4);
    const clock = opened
      .toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
      // Said the short way on the hour, with a space that lets a line wrap.
      .replace(':00', '')
      .replace(/\s/, ' ');
    return { opened, time: isLong ? `${write(opened)}, ${clock}` : clock };
  });
  // The clock says the same time twice where the clocks changed, so those
  // name their zone: "1 AM EDT", then "1 AM EST".
  const said = new Map<string, number>();
  for (const { time } of times) said.set(time, (said.get(time) ?? 0) + 1);
  return candles.map((candle, at) => {
    const { opened, time } = times[at];
    return {
      ...candle,
      time: said.get(time) === 1 ? time : `${time} ${zoneOf(opened)}`,
    };
  });
}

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
  const today = dayBack(0, now).getTime();
  const back = (day: Date) =>
    Math.max(0, Math.round((today - day.getTime()) / DAY_MS));
  return Array.from({ length: 12 }, (_, at) => {
    const month = now.getMonth() - 11 + at;
    const first = new Date(now.getFullYear(), month, 1, 12);
    return {
      name: first.toLocaleDateString('en-US', { month: 'short' }),
      first: back(first),
      last: back(new Date(now.getFullYear(), month + 1, 0, 12)),
    };
  });
}
