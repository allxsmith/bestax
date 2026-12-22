// The market's sums, apart from React, so the pages and the mock API work
// from the same ones. A price is a whole number of cents, and four rules hold
// everywhere:
//
// - The chance of Yes is the price of a Yes share: 62% and 62¢ are one number.
// - Yes and No mirror each other. Someone who sells No at 38¢ is someone who
//   buys Yes at 62¢, so the No side of a book is the Yes side turned over.
// - A Yes share costs the chance and sells for a cent less. That cent is the
//   spread, so Yes and No bought together cost a cent over a dollar.
// - What a market's outcomes come to is always 100, however they move.
//
// The moves come from the market-data block, whose prices can rise without
// end. So its instrument here is an outcome's odds, which can, and the chance
// is worked out from them, which can't pass 100%.
import { between, seeded } from '../blocks/live-data';
import { candles, priceAt, type Instrument } from '../blocks/market-data';
import type { BookLevel } from '../blocks/order-book';
import { dateAndHour, dateAndTime, shortDate } from './dates.ts';

export type Side = 'yes' | 'no';

export interface Outcome {
  id: string;
  /** "Yes" for a market with one question, else what the outcome is. */
  name: string;
  /** Its initials, for its tile. */
  short: string;
  /** The odds the outcome moves by, against the market's others. */
  odds: Instrument;
}

/** What the sums need of a market. */
export interface Priced {
  outcomes: Outcome[];
  /** Days since it opened. */
  opened: number;
  /** For a market that is over: which outcome won, if any, and days ago. */
  result?: { yes: string | null; day: number };
}

/** Whole numbers that come to 100, in proportion to the weights, one at least. */
function shares(weights: number[]): number[] {
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  const exact = weights.map(weight => (weight / total) * 100);
  const whole = exact.map(value => Math.max(1, Math.floor(value)));
  let left = 100 - whole.reduce((sum, value) => sum + value, 0);
  // The cents over go to the largest remainders, and a cent short comes off
  // the largest outcome.
  const order = exact
    .map((value, index) => ({ index, rest: value - Math.floor(value) }))
    .sort((a, b) => b.rest - a.rest || a.index - b.index);
  for (let k = 0; left > 0; k = (k + 1) % order.length, left--) {
    whole[order[k].index]++;
  }
  while (left++ < 0) whole[whole.indexOf(Math.max(...whole))]--;
  return whole;
}

/** The chance of each outcome from its odds. */
function chancesFrom(odds: number[]): number[] {
  // One question has two sides, and its odds are against even money.
  if (odds.length === 1) return [shares([odds[0], 1])[0]];
  return shares(odds);
}

/** The chance of each of a market's outcomes, after `tick` ticks. */
export function chances(market: Priced, tick: number): number[] {
  const { outcomes, result } = market;
  if (result) return outcomes.map(({ id }) => (id === result.yes ? 100 : 0));
  return chancesFrom(outcomes.map(({ odds }) => priceAt(odds, tick)));
}

/** The chance of each outcome `days` ago, at the step of history it fell in. */
export function chancesAgo(market: Priced, days: number): number[] {
  const { outcomes, result } = market;
  if (result && days <= result.day) return chances(market, 0);
  const steps = Math.round((days - (result?.day ?? 0)) * 96);
  if (steps < 1) {
    return chancesFrom(outcomes.map(({ odds }) => odds.price));
  }
  return chancesFrom(
    outcomes.map(
      ({ odds }) =>
        // Whole days are the same steps, and far fewer to add up.
        candles(
          odds,
          steps % 96
            ? { count: steps, minutes: 15 }
            : { count: steps / 96, minutes: 1440 }
        )[0].open
    )
  );
}

/** How far each outcome moved since yesterday, in points. */
export function moved(market: Priced, tick: number): number[] {
  const before = chancesAgo(market, Math.min(1, market.opened));
  return chances(market, tick).map((now, index) => now - before[index]);
}

// ---------------------------------------------------------------- the chart

export type RangeId = '1D' | '1W' | '1M' | '3M' | 'All';

const RANGES: { id: RangeId; days: number; minutes: number }[] = [
  { id: '1D', days: 1, minutes: 15 },
  { id: '1W', days: 7, minutes: 120 },
  { id: '1M', days: 30, minutes: 360 },
  { id: '3M', days: 90, minutes: 1440 },
];

/** The ranges a market is old enough for, and all of it. */
export const rangesOf = ({ opened, result }: Priced): RangeId[] => [
  ...RANGES.filter(({ days }) => days < opened - (result?.day ?? 0)).map(
    ({ id }) => id
  ),
  'All',
];

export interface ChancePoint {
  /** When, as the axis writes it. */
  time: string;
  /** Each outcome's chance, by its id. */
  [outcome: string]: number | string;
}

/** Each outcome's chance over a range, oldest first, ending on what it is now. */
export function history(
  market: Priced,
  rangeId: RangeId,
  tick: number
): ChancePoint[] {
  const { outcomes, opened, result } = market;
  const over = result?.day ?? 0;
  const age = opened - over;
  const range = RANGES.find(({ id, days }) => id === rangeId && days < age) ??
    // All of it: in steps of a day, or finer where that is too few to draw.
    { days: age, minutes: age > 60 ? 1440 : age > 15 ? 360 : 60 };
  const count = Math.max(1, Math.round((range.days * 1440) / range.minutes));
  const write =
    range.minutes >= 1440
      ? shortDate
      : range.days <= 1
        ? dateAndTime
        : dateAndHour;
  const series = outcomes.map(({ odds }) =>
    candles(odds, { count, minutes: range.minutes })
  );
  const row = (days: number, values: number[]): ChancePoint => ({
    time: write(-days),
    ...Object.fromEntries(outcomes.map(({ id }, k) => [id, values[k]])),
  });
  const points = [
    row(over + range.days, chancesFrom(series.map(list => list[0].open))),
  ];
  for (let k = 0; k < count - 1; k++) {
    points.push(
      row(
        over + ((count - 1 - k) * range.minutes) / 1440,
        chancesFrom(series.map(list => list[k].close))
      )
    );
  }
  points.push(row(over, chances(market, tick)));
  return points;
}

// ------------------------------------------------------------ the order book

export interface MarketBook {
  /** What is for sale, the cheapest first. */
  asks: BookLevel[];
  /** What is wanted, the best price first. */
  bids: BookLevel[];
}

const LEVELS = 5;

/** The price a share of a side costs, in cents. */
export const costs = (chance: number, side: Side) =>
  side === 'yes' ? chance : 101 - chance;

/** What a share of a side is worth, in cents: what it is counted at. */
export const worth = (chance: number, side: Side) =>
  side === 'yes' ? chance : 100 - chance;

/**
 * The orders waiting on one side of an outcome. The Yes side is drawn from
 * the outcome's seed and the clock, and the No side is the same orders turned
 * over: an offer of Yes at 63¢ is a bid for No at 37¢.
 */
export function bookOf(
  outcome: Outcome,
  chance: number,
  tick: number,
  side: Side = 'yes'
): MarketBook {
  const next = seeded(outcome.odds.seed * 577 + Math.floor(tick / 2));
  // Sizes are worked out in dollars, so a long shot's book is as deep as an
  // even one's.
  const cheap = Math.max(4, Math.min(chance, 100 - chance));
  const levels = (first: number, step: 1 | -1) =>
    Array.from({ length: LEVELS }, (_, k) => ({
      price: first + step * k,
      size: Math.round((between(next, 180, 420) * (1 + k * 0.8) * 100) / cheap),
    })).filter(({ price }) => price >= 1 && price <= 99);
  const total = (list: { price: number; size: number }[]): BookLevel[] => {
    let sum = 0;
    return list.map(({ price, size }) => {
      sum += (price * size) / 100;
      return { price, size, total: Math.round(sum * 100) / 100 };
    });
  };
  const asks = levels(chance, 1);
  const bids = levels(chance - 1, -1);
  if (side === 'yes') return { asks: total(asks), bids: total(bids) };
  const turned = (list: { price: number; size: number }[]) =>
    total(list.map(({ price, size }) => ({ price: 100 - price, size })));
  return { asks: turned(bids), bids: turned(asks) };
}

// --------------------------------------------------------------- an order

/** What an order would do against a book. Money is in cents. */
export interface Fill {
  /** Shares, to two decimals. */
  shares: number;
  cents: number;
  /** The average price a share, in cents. */
  average: number;
  /** Whether the book holds enough for all of it. */
  whole: boolean;
}

const twoDecimals = (value: number) => Math.floor(value * 100 + 1e-6) / 100;

/**
 * The shares a sum buys, taking the cheapest first. With a `limit` none costs
 * more than it, and once its price has come it fills whole: what the book
 * can't sell is met at the limit itself, by a trader who takes the offer.
 */
export function buying(book: MarketBook, cents: number, limit?: number): Fill {
  let left = cents;
  let held = 0;
  for (const { price, size } of book.asks) {
    if (left <= 0 || price > (limit ?? 99)) break;
    const taken = Math.min(left, price * size);
    held += taken / price;
    left -= taken;
  }
  if (limit !== undefined && book.asks[0]?.price <= limit) {
    held += left / limit;
    left = 0;
  }
  const bought = twoDecimals(held);
  const spent = cents - Math.max(0, Math.round(left));
  return {
    shares: bought,
    cents: spent,
    average: bought ? spent / bought : 0,
    whole: left <= 0.5,
  };
}

/** What shares sell for, the best bid first, and none under `limit`. */
export function selling(
  book: MarketBook,
  shares: number,
  limit?: number
): Fill {
  let left = shares;
  let cents = 0;
  for (const { price, size } of book.bids) {
    if (left <= 0 || price < (limit ?? 1)) break;
    const taken = Math.min(left, size);
    cents += taken * price;
    left -= taken;
  }
  if (limit !== undefined && book.bids[0]?.price >= limit) {
    cents += left * limit;
    left = 0;
  }
  const sold = twoDecimals(shares - left);
  const got = Math.round(cents);
  return {
    shares: sold,
    cents: got,
    average: sold ? got / sold : 0,
    whole: left <= 0.004,
  };
}

/** The most a book can take in one buy, in cents. */
export const depth = (book: MarketBook) =>
  Math.floor(book.asks.reduce((sum, { price, size }) => sum + price * size, 0));
