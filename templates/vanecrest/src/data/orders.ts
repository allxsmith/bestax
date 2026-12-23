// What an order does, worked out the same way twice: by the ticket, to show
// it before anyone presses Buy, and by the mock API, to do it. Both are given
// the same tick of the clock, so what the ticket says is what happens.
import {
  bookOf,
  buying,
  chances,
  depth,
  selling,
  type Fill,
  type Side,
} from './engine.ts';
import {
  cashOf,
  summary,
  type Account,
  type Action,
  type OpenOrder,
} from './account.ts';
import { marketOf, type Market } from './markets.ts';

export interface OrderRequest {
  action: Action;
  market: string;
  outcome: string;
  side: Side;
  /** Cents to spend on a buy, or shares to sell. */
  amount: number;
  /** Cents a share, for an order that waits for its price. */
  limit?: number;
  /** The clock's tick the price is from. */
  tick: number;
}

/** The smallest order, in cents, and the smallest sale, in shares. */
const LEAST = { cents: 100, shares: 0.01 };

/** The price a limit order is judged by, or none that can be. */
export const limitProblem = (limit: number) =>
  Number.isInteger(limit) && limit >= 1 && limit <= 99
    ? undefined
    : 'A price is a whole number of cents, from 1¢ to 99¢.';

const dollars = (cents: number) =>
  (cents / 100).toLocaleString('en-US', { style: 'currency', currency: 'USD' });

export interface Quote {
  /** Why it can't be placed. The rest is missing with it. */
  problem?: string;
  /** It fills now, like this. */
  fill?: Fill;
  /** It waits for its price: the shares it is for, and the cents set aside. */
  waits?: { shares: number; cents: number };
}

const bookAt = (market: Market, outcome: number, side: Side, tick: number) =>
  bookOf(market.outcomes[outcome], chances(market, tick)[outcome], tick, side);

/** The shares of one side of an outcome that are free to sell. */
export function sellable(
  account: Account,
  { market, outcome, side }: Pick<OrderRequest, 'market' | 'outcome' | 'side'>
): number {
  const key = `${market}/${outcome}/${side}`;
  const held = summary(account, 0).positions.find(p => p.key === key);
  return held ? Math.round((held.shares - held.held) * 100) / 100 : 0;
}

/** What an order would do. Without an account, only what the book says. */
export function quote(account: Account | null, order: OrderRequest): Quote {
  const { action, side, amount, limit, tick } = order;
  const market = marketOf(order.market);
  const outcome =
    market?.outcomes.findIndex(({ id }) => id === order.outcome) ?? -1;
  if (!market || outcome < 0) return { problem: "That market isn't here." };
  if (market.result) return { problem: 'Trading in this market is closed.' };
  const badPrice = limit === undefined ? undefined : limitProblem(limit);
  if (badPrice) return { problem: badPrice };
  const book = bookAt(market, outcome, side, tick);
  const name = side === 'yes' ? 'Yes' : 'No';

  if (action === 'buy') {
    const cents = Math.round(amount);
    if (!(cents >= LEAST.cents)) {
      return { problem: 'The smallest order is $1.00.' };
    }
    const cash = account ? cashOf(account) : Infinity;
    if (cents > cash) {
      return {
        problem: `That's more than your play balance of ${dollars(cash)}.`,
      };
    }
    const fill = buying(book, cents, limit);
    if (fill.whole) return { fill };
    if (limit !== undefined) {
      const shares = Math.floor((cents * 100) / limit) / 100;
      return { waits: { shares, cents } };
    }
    return {
      problem: `The book has ${dollars(depth(book))} of ${name} right now. Try less, or a limit order.`,
    };
  }

  const shares = Math.round(amount * 100) / 100;
  if (!(shares >= LEAST.shares)) return { problem: 'Give a number of shares.' };
  const free = account ? sellable(account, order) : 0;
  if (shares > free) {
    return {
      problem: free
        ? `You have ${free} ${name} shares free to sell.`
        : `You hold no ${name} shares here to sell.`,
    };
  }
  const fill = selling(book, shares, limit);
  if (fill.whole) return { fill };
  if (limit !== undefined) return { waits: { shares, cents: 0 } };
  return {
    problem: 'The book wants fewer than that right now. Try less.',
  };
}

/** What an open order would do at a tick, or nothing if it still waits. */
export function crossing(order: OpenOrder, tick: number): Fill | undefined {
  const market = marketOf(order.market);
  const outcome =
    market?.outcomes.findIndex(({ id }) => id === order.outcome) ?? -1;
  if (!market || market.result || outcome < 0) return undefined;
  const book = bookAt(market, outcome, order.side, tick);
  const fill =
    order.action === 'buy'
      ? buying(book, order.cents, order.limit)
      : selling(book, order.shares, order.limit);
  return fill.whole ? fill : undefined;
}
