// The market's calendar. It runs up to the visitor's own today, so nothing
// dated by it is ever in the future, while the candles in ./market end on an
// invented day. Every function asks for the time as it's called, so a page
// left open past midnight moves on to the new day.
import { wholeSteps, type Candle, type Span } from './market';

const DAY_MS = 24 * 60 * 60 * 1000;

const two = (value: number) => String(value).padStart(2, '0');
const write = (day: Date) =>
  day.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
/** The same, held together, so a narrow line never ends between "Dec" and "18". */
const writeHeld = (day: Date) => write(day).replace(' ', '\u00a0');

/** A day as a date to keep: "2026-12-18". */
export const keepDate = (day: Date): string =>
  `${day.getFullYear()}-${two(day.getMonth() + 1)}-${two(day.getDate())}`;

/** The visitor's today as a date to keep, whether or not the market is open. */
export const todaysDate = (): string => keepDate(new Date());

/** Whether a kept date is the visitor's today. */
export const isToday = (date: string): boolean => date === todaysDate();

/** A kept date as a page writes it, with its year once that's in doubt. */
export function writeDate(date: string): string {
  const day = new Date(`${date}T12:00`);
  const isFar = Math.abs(Date.now() - day.getTime()) > 300 * DAY_MS;
  const short = writeHeld(day);
  return isFar ? `${short}, ${day.getFullYear()}` : short;
}

/** The name of the time zone's clock at a moment: "EST", or "EDT" in summer. */
const zoneOf = (day: Date) =>
  day.toLocaleTimeString('en-US', { timeZoneName: 'short' }).split(' ').pop();

export interface MarketCalendar {
  /** The last `count` days the market opened, oldest first, for a chart: "Dec 18". */
  marketDays: (count: number) => string[];
  /** The day it opened `back` days before its latest, as `writeDate` writes one. */
  daysBack: (back: number) => string;
  /** The same day as a date to keep: "2026-12-18". */
  dateBack: (back: number) => string;
  /** Candles of a day each, dated by the days the market opened. */
  onMarketDays: (candles: Candle[]) => Candle[];
  /**
   * Candles shorter than a day, each with the clock time it opened at, the
   * last one the one under way. Past a day's worth, each says its day too,
   * since the clock times come round again.
   */
  onMarketTimes: (candles: Candle[], span: Span) => Candle[];
}

/**
 * The calendar of a market that opens on the days `isOpen` says, asked at noon
 * of each: every day when it's left out, as a market for coins does. It has to
 * say yes to some day, since the calendar looks back until it finds enough.
 */
export function marketCalendar({
  isOpen = () => true,
}: { isOpen?: (day: Date) => boolean } = {}): MarketCalendar {
  // The days it opened, the latest first, as far back as asked for so far.
  let open: Date[] = [];
  let today = '';
  let at = new Date();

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
      if (isOpen(new Date(at))) open.push(new Date(at));
      at.setDate(at.getDate() - 1);
    }
    return open.slice(0, count);
  }

  /** When each of `count` candles opened, the latest first. */
  function openings(count: number, minutes: number): Date[] {
    const now = new Date();
    const step = minutes * 60_000;
    const slot = (day: Date, minute: number) =>
      new Date(
        day.getFullYear(),
        day.getMonth(),
        day.getDate(),
        0,
        minute - (minute % minutes)
      );
    let back = 0;
    let [day] = lastOpen(1);
    let opened = slot(
      day,
      day.toDateString() === now.toDateString()
        ? now.getHours() * 60 + now.getMinutes()
        : 1439
    );
    const times: Date[] = [];
    while (times.length < count) {
      times.push(opened);
      // In real time, so no candle opens in an hour the clocks skipped.
      opened = new Date(opened.getTime() - step);
      if (opened.toDateString() === day.toDateString()) continue;
      // Into the day before, or past the days it was shut.
      const before = lastOpen(++back + 1)[back];
      if (opened.toDateString() !== before.toDateString())
        opened = slot(before, 1439);
      day = before;
    }
    return times;
  }

  const marketDays = (count: number) => lastOpen(count).map(write).reverse();

  return {
    marketDays,
    daysBack: back => writeHeld(lastOpen(back + 1)[back]),
    dateBack: back => keepDate(lastOpen(back + 1)[back]),
    onMarketDays(candles) {
      const days = marketDays(candles.length);
      return candles.map((candle, index) => ({ ...candle, time: days[index] }));
    },
    onMarketTimes(candles, span) {
      const minutes = wholeSteps(span.minutes);
      const isLong = candles.length * minutes > 1440;
      const times = openings(candles.length, minutes)
        .reverse()
        .map(opened => {
          const clock = opened
            .toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
            // Said the short way on the hour, with a space that lets a line wrap.
            .replace(':00', '')
            .replace(/\s/, ' ');
          return {
            opened,
            time: isLong ? `${write(opened)}, ${clock}` : clock,
          };
        });
      // The clock says the same time twice where the clocks changed, so those
      // name their zone: "1 AM EDT", then "1 AM EST".
      const said = new Map<string, number>();
      for (const { time } of times) said.set(time, (said.get(time) ?? 0) + 1);
      return candles.map((candle, index) => {
        const { opened, time } = times[index];
        return {
          ...candle,
          time: said.get(time) === 1 ? time : `${time} ${zoneOf(opened)}`,
        };
      });
    },
  };
}
