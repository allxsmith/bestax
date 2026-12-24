// The leaderboard: the demo's traders over four spans, with made-up figures,
// and the signed-in person's own, worked out from their account.
import { START, record, totalAgo, type Account } from './account.ts';
import { chancesAgo, costs } from './engine.ts';
import { OVER, type Market } from './markets.ts';
import { PEOPLE } from './people.ts';
import { between, seeded } from '../blocks/live-data';

export type Span = 'today' | 'week' | 'month' | 'all';
export type Measure = 'profit' | 'volume' | 'accuracy';

export const SPANS: Record<Span, { label: string; days: number }> = {
  today: { label: 'Today', days: 1 },
  week: { label: 'Week', days: 7 },
  month: { label: 'Month', days: 30 },
  all: { label: 'All time', days: Infinity },
};

export interface Figures {
  /** Cents. */
  profit: number;
  /** Cents. */
  volume: number;
  trades: number;
  /** The share of closed trades that paid, from 0 to 1. */
  accuracy: number;
}

/** What each trader's week, month and all of it are of the span after it. */
const PARTS: [Span, number][] = [
  ['month', 0.3],
  ['week', 0.32],
  ['today', 0.22],
];

/** The traders' figures, by span, in the order of PEOPLE. */
const FIGURES: Record<Span, Figures>[] = PEOPLE.map((_, who) => {
  const next = seeded(who * 131 + 17);
  const all: Figures = {
    profit: Math.round(between(next, 900_000, 1_050_000) * 0.86 ** who),
    volume: Math.round(between(next, 9_000_000, 16_000_000) * 0.9 ** who),
    trades: Math.round(between(next, 420, 900)),
    accuracy: between(next, 0.56, 0.78),
  };
  const spans = { all } as Record<Span, Figures>;
  let last = all;
  for (const [span, part] of PARTS) {
    const some = () => part * between(next, 0.7, 1.3);
    last = {
      profit: Math.round(last.profit * some()),
      volume: Math.round(last.volume * some()),
      trades: Math.max(1, Math.round(last.trades * some())),
      accuracy: Math.min(0.92, last.accuracy + between(next, -0.05, 0.07)),
    };
    spans[span] = last;
  }
  return spans;
});

export const figuresOf = (who: number, span: Span) => FIGURES[who][span];

/** An account's own figures, at the value it has now. */
export function ownFigures(
  account: Account,
  total: number,
  span: Span
): Figures & { closed: number } {
  const { days } = SPANS[span];
  const before = days >= account.joined ? START : totalAgo(account, days);
  // The trades of the last `days` days, whose first is today.
  const { right, closed, traded, trades } = record(account, days - 1);
  return {
    profit: total - before,
    volume: traded,
    trades,
    closed,
    accuracy: closed ? right / closed : 0,
  };
}

/** How many people the demo says trade here, the visitor included. */
export const TRADERS = 2412;

/**
 * Where a figure ranks. Among the ten named traders it's counted, and past
 * them the rest are spread evenly under the last one's figure, so a better
 * figure never ranks lower.
 */
export function rankOf(figure: number, named: number[]): number {
  const above = named.filter(value => value > figure).length;
  if (above < named.length) return above + 1;
  const least = Math.min(...named);
  const share = Math.max(0, Math.min(1, figure / least));
  const rest = TRADERS - named.length - 1;
  return named.length + 1 + Math.round((1 - share) ** 2 * rest);
}

export interface Call {
  who: number;
  market: Market;
  side: 'yes' | 'no';
  /** Cents a share. */
  price: number;
  shares: number;
  /** Cents. */
  profit: number;
}

/** The cheapest anyone could have bought a right answer this month. */
export function bestCall(who: number): Call {
  const calls = OVER.flatMap(market => {
    const side = market.result!.yes ? ('yes' as const) : ('no' as const);
    const from = market.result!.day + 1;
    return Array.from(
      { length: Math.min(30, market.opened) - from },
      (_, k) => ({
        market,
        side,
        price: costs(chancesAgo(market, from + k)[0], side),
      })
    );
  });
  const best = calls.reduce((a, b) => (b.price < a.price ? b : a));
  // A share pays a dollar, and this much of the month's profit came of it.
  const month = figuresOf(who, 'month').profit;
  const shares = Math.round((month * 0.4) / (100 - best.price) / 10) * 10;
  return { ...best, who, shares, profit: shares * (100 - best.price) };
}
