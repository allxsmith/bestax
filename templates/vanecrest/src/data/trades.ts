// The demo's trades: the day's worth before the page was opened, and the ones
// the clock has brought since. A trade is always at a price the book offered
// at the time, so the feed, the chart and the book agree.
import { between, pick, seeded } from '../blocks/live-data';
import { chances, chancesAgo, costs, type Side } from './engine.ts';
import { MARKETS, OPEN, type Market } from './markets.ts';
import { PEOPLE } from './people.ts';

export interface Trade {
  id: string;
  market: Market;
  /** Which of the market's outcomes, by its place. */
  outcome: number;
  /** A place in PEOPLE. */
  who: number;
  verb: 'bought' | 'sold';
  side: Side;
  shares: number;
  /** Cents a share. */
  price: number;
  /** Dollars. */
  amount: number;
  minutes: number;
}

/** Milliseconds between the clock's ticks. */
export const TICK_MS = 3000;

const minutesOf = (ticks: number) => (ticks * TICK_MS) / 60_000;

/** A trade as a price for Yes: No bought at 39¢ is Yes sold at 61¢. */
export const asYes = ({ side, price }: Trade) =>
  side === 'yes' ? price : 100 - price;

function tradeAt(
  market: Market,
  outcome: number,
  chance: number,
  id: string,
  minutes: number,
  next: () => number,
  /** The price moved here, so this is the trade that moved it. */
  lead: boolean
): Trade {
  const side: Side = next() < 0.6 ? 'yes' : 'no';
  // Yes bought and No sold are both at the chance; the other two are at a
  // cent under it.
  const buys = lead ? side === 'yes' : next() < 0.75;
  const price = buys ? costs(chance, side) : costs(chance, side) - 1;
  const shares = Math.round(between(next, 2, 60)) * 5;
  return {
    id,
    market,
    outcome,
    who: Math.floor(next() * PEOPLE.length),
    verb: buys ? 'bought' : 'sold',
    side,
    shares,
    price,
    amount: (shares * price) / 100,
    minutes,
  };
}

const past = new Map<string, Trade[]>();
const PAST = 40;

/** The trades of the day before the page was opened, the newest first. */
function before(market: Market): Trade[] {
  let list = past.get(market.id);
  if (!list) {
    const next = seeded(market.outcomes[0].odds.seed * 7919);
    // Each outcome's newest trade is minutes old, at the price it has now.
    const first = 1 + (market.outcomes[0].odds.seed % 7);
    const newest = chances(market, 0).map((chance, outcome) => {
      const id = `${market.id}-n${outcome}`;
      return tradeAt(
        market,
        outcome,
        chance,
        id,
        first + outcome * 2,
        next,
        true
      );
    });
    let minutes = first + 2 * newest.length;
    const older = Array.from({ length: PAST }, (_, k) => {
      minutes += between(next, 3, 60) * (0.4 + k / PAST);
      const outcome = Math.floor(next() * market.outcomes.length);
      return { minutes, outcome, id: `${market.id}-p${k}` };
    })
      .filter(({ minutes: at }) => at < Math.min(1, market.opened) * 1440)
      .map(({ minutes: at, outcome, id }) => {
        const chance = chancesAgo(market, at / 1440)[outcome];
        return tradeAt(market, outcome, chance, id, at, next, false);
      });
    list = [...newest, ...older];
    past.set(market.id, list);
  }
  return list;
}

// Each market's trades since the page was opened, as far as the clock has been
// followed, the oldest first.
interface Since {
  upTo: number;
  trades: (Trade & { tick: number })[];
}
const since = new Map<string, Since>();

function sinceOpened(market: Market, tick: number): Since['trades'] {
  let read = since.get(market.id);
  if (!read) {
    read = { upTo: 0, trades: [] };
    since.set(market.id, read);
  }
  for (let t = read.upTo + 1; t <= tick; t++) {
    const was = chances(market, t - 1);
    const next = seeded(market.outcomes[0].odds.seed * 6101 + t);
    const now = chances(market, t);
    for (const [outcome, chance] of now.entries()) {
      // A price only moves because someone traded, so a move always has its
      // trade, and there are a few more besides.
      const lead = chance !== was[outcome];
      if (!lead && next() > 0.05 / now.length) continue;
      const id = `${market.id}-t${t}-${outcome}`;
      read.trades.push({
        ...tradeAt(market, outcome, chance, id, 0, next, lead),
        tick: t,
      });
    }
    read.upTo = t;
  }
  return read.trades;
}

/** A market's trades, the newest first. */
export function tradesOf(market: Market, tick: number): Trade[] {
  if (market.result) return [];
  const lag = minutesOf(tick);
  return [
    ...sinceOpened(market, tick)
      .filter(trade => trade.tick <= tick)
      .map(trade => ({ ...trade, minutes: minutesOf(tick - trade.tick) }))
      .reverse(),
    ...before(market).map(trade => ({
      ...trade,
      minutes: trade.minutes + lag,
    })),
  ];
}

/** Every open market's trades, the newest first. */
export const allTrades = (tick: number): Trade[] =>
  OPEN.flatMap(market => tradesOf(market, tick)).sort(
    (a, b) => a.minutes - b.minutes
  );

/** The price of Yes at an outcome's last trade, in cents. */
export function lastPrice(market: Market, outcome: number, tick: number) {
  const last = tradesOf(market, tick).find(trade => trade.outcome === outcome);
  return last ? asYes(last) : chances(market, tick)[outcome];
}

export interface Holder {
  who: number;
  side: Side;
  shares: number;
}

/** Who holds the most of an outcome. */
export function holdersOf(market: Market, outcome: number): Holder[] {
  const next = seeded(market.outcomes[outcome].odds.seed * 3301);
  return PEOPLE.map((_, who) => ({
    who,
    side: pick(next, ['yes', 'yes', 'no'] as const),
    shares: Math.round(between(next, 8, 180)) * 10,
  }))
    .sort((a, b) => b.shares - a.shares)
    .slice(0, 6);
}

/** What happened besides trades: a market opened or was settled. */
export interface News {
  id: string;
  market: Market;
  kind: 'opened' | 'resolved';
  minutes: number;
}

export const news = (): News[] =>
  MARKETS.flatMap(market => {
    const opened: News = {
      id: `${market.id}-opened`,
      market,
      kind: 'opened',
      minutes: market.opened * 1440,
    };
    if (!market.result) return [opened];
    return [
      opened,
      {
        id: `${market.id}-resolved`,
        market,
        kind: 'resolved',
        minutes: market.result.day * 1440,
      } satisfies News,
    ];
  });
