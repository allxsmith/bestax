// An account: a list of what happened to it, and everything a page shows
// worked out from that list and the market's prices. The cash, what is held,
// what it cost and the value on any day are never written down, so they can't
// disagree. Money is in cents and shares have two decimals.
import { chances, chancesAgo, costs, worth, type Side } from './engine.ts';
import { TOPIC_IDS, marketOf, type Market } from './markets.ts';

export type Action = 'buy' | 'sell';

export interface Entry {
  id: string;
  kind: Action | 'claim';
  market: string;
  outcome: string;
  side: Side;
  shares: number;
  /** What it cost, or what it paid. */
  cents: number;
  /** Days before the page was opened: 0 for today. */
  day: number;
}

/** An order that waits for its price. */
export interface OpenOrder {
  id: string;
  action: Action;
  market: string;
  outcome: string;
  side: Side;
  /** Cents a share. */
  limit: number;
  shares: number;
  /** What a buy has set aside. 0 for a sale, which sets its shares aside. */
  cents: number;
}

export interface Account {
  /** Days since it was opened. */
  joined: number;
  entries: Entry[];
  orders: OpenOrder[];
  watched: string[];
  /** What the person has written, by market. */
  comments: { market: string; text: string }[];
}

/** The play money an account opens with, in cents. */
export const START = 100_000;

export interface Position {
  key: string;
  market: Market;
  /** Which of the market's outcomes, by its place. */
  outcome: number;
  side: Side;
  shares: number;
  /** Shares an open sale has set aside. */
  held: number;
  cost: number;
  /** Cents a share it is counted at. */
  now: number;
  value: number;
  gain: number;
}

const keyOf = (market: string, outcome: string, side: Side) =>
  `${market}/${outcome}/${side}`;

const twoDecimals = (value: number) => Math.round(value * 100) / 100;

/** What the entries leave in cash, before any open order. */
const cashAfter = (entries: Entry[]) =>
  entries.reduce(
    (sum, { kind, cents }) => sum + (kind === 'buy' ? -cents : cents),
    START
  );

const setAside = (orders: OpenOrder[]) =>
  orders.reduce((sum, { cents }) => sum + cents, 0);

/** The cash that is free to trade: an open buy has its sum set aside. */
export const cashOf = ({ entries, orders }: Account) =>
  cashAfter(entries) - setAside(orders);

/** What the entries leave held, at the chances `at` gives. */
function holdings(
  entries: Entry[],
  orders: OpenOrder[],
  at: (market: Market) => number[]
): Position[] {
  const held = new Map<
    string,
    { entry: Entry; shares: number; cost: number }
  >();
  for (const entry of entries) {
    const key = keyOf(entry.market, entry.outcome, entry.side);
    const was = held.get(key) ?? { entry, shares: 0, cost: 0 };
    if (entry.kind === 'buy') {
      held.set(key, {
        entry,
        shares: twoDecimals(was.shares + entry.shares),
        cost: was.cost + entry.cents,
      });
      continue;
    }
    const left = twoDecimals(was.shares - entry.shares);
    if (left <= 0) {
      held.delete(key);
    } else {
      // A sale takes its part of what the shares cost.
      const cost = Math.round((was.cost * left) / was.shares);
      held.set(key, { entry, shares: left, cost });
    }
  }
  return [...held].flatMap(([key, { entry, shares, cost }]) => {
    const market = marketOf(entry.market);
    const outcome =
      market?.outcomes.findIndex(({ id }) => id === entry.outcome) ?? -1;
    if (!market || outcome < 0) return [];
    const now = worth(at(market)[outcome], entry.side);
    const value = Math.round(shares * now);
    const waiting = orders
      .filter(
        order =>
          order.action === 'sell' &&
          keyOf(order.market, order.outcome, order.side) === key
      )
      .reduce((sum, order) => sum + order.shares, 0);
    return [
      {
        key,
        market,
        outcome,
        side: entry.side,
        shares,
        held: twoDecimals(waiting),
        cost,
        now,
        value,
        gain: value - cost,
      },
    ];
  });
}

export interface Summary {
  /** Everything: the cash, what is set aside, what is held and what is won. */
  total: number;
  cash: number;
  setAside: number;
  /** What the open positions are worth. */
  inPositions: number;
  /** What a claim would pay. */
  toClaim: number;
  /** Open positions, the largest first. */
  positions: Position[];
  /** Positions in markets that are over, won or lost. */
  settled: Position[];
}

const valueOf = (list: Position[]) =>
  list.reduce((sum, { value }) => sum + value, 0);

export function summary(account: Account, tick: number): Summary {
  const all = holdings(account.entries, account.orders, market =>
    chances(market, tick)
  ).sort((a, b) => b.value - a.value);
  const positions = all.filter(({ market }) => !market.result);
  const settled = all.filter(({ market }) => market.result);
  const cash = cashOf(account);
  const aside = setAside(account.orders);
  const inPositions = valueOf(positions);
  const toClaim = valueOf(settled);
  return {
    total: cash + aside + inPositions + toClaim,
    cash,
    setAside: aside,
    inPositions,
    toClaim,
    positions,
    settled,
  };
}

/** What the account was worth `days` ago. */
export function totalAgo(account: Account, days: number): number {
  const entries = account.entries.filter(({ day }) => day >= days);
  const then = holdings(entries, [], market => chancesAgo(market, days));
  return cashAfter(entries) + valueOf(then);
}

/** Where the money in positions sits, the largest topic first. */
export const byTopic = (positions: Position[]) =>
  TOPIC_IDS.map(topic => ({
    topic,
    cents: valueOf(positions.filter(({ market }) => market.topic === topic)),
  }))
    .filter(({ cents }) => cents > 0)
    .sort((a, b) => b.cents - a.cents);

/** An account's trades: how many, what they came to, and how many paid. */
export function record({ entries }: Account, days = Infinity) {
  let right = 0;
  let closed = 0;
  let traded = 0;
  let trades = 0;
  const costOf = new Map<string, { shares: number; cost: number }>();
  for (const entry of entries) {
    const { kind, shares, cents, day } = entry;
    const key = keyOf(entry.market, entry.outcome, entry.side);
    const was = costOf.get(key) ?? { shares: 0, cost: 0 };
    const counts = day <= days;
    if (kind !== 'claim' && counts) {
      traded += cents;
      trades++;
    }
    if (kind === 'buy') {
      costOf.set(key, { shares: was.shares + shares, cost: was.cost + cents });
      continue;
    }
    const part = was.shares ? (was.cost * shares) / was.shares : 0;
    if (counts) {
      closed++;
      if (cents > part) right++;
    }
    costOf.set(key, { shares: was.shares - shares, cost: was.cost - part });
  }
  return { right, closed, traded, trades };
}

// ------------------------------------------------------- the demo's account

/** A trade the demo's account made: its price is the book's on that day. */
function made(
  id: number,
  kind: Action,
  market: string,
  outcome: string,
  side: Side,
  shares: number,
  day: number
): Entry {
  const found = marketOf(market) as Market;
  const index = found.outcomes.findIndex(option => option.id === outcome);
  const ask = costs(chancesAgo(found, day)[index], side);
  const price = kind === 'buy' ? ask : ask - 1;
  const cents = shares * price;
  return { id: `t${id}`, kind, market, outcome, side, shares, cents, day };
}

/** The account the demo's sign-in opens, a month in. */
export const demoAccount = (): Account => ({
  joined: 30,
  entries: [
    made(1, 'buy', 'port-wrenna-snow', 'yes', 'yes', 60, 30),
    made(2, 'buy', 'oddlow-comet', 'yes', 'yes', 95, 28),
    made(3, 'buy', 'hollin-2-balloon', 'yes', 'yes', 36, 25),
    made(4, 'buy', 'fenwhistle-cup', 'otters', 'yes', 100, 24),
    made(5, 'buy', 'fenwhistle-cup', 'gulls', 'yes', 310, 23),
    made(6, 'buy', 'brindlemoor-footbridge', 'yes', 'no', 220, 23),
    made(7, 'buy', 'brindlemoor-harbor-tree', 'yes', 'no', 240, 22),
    made(8, 'buy', 'cindergrotto-speedrun', 'yes', 'no', 100, 22),
    made(9, 'buy', 'lanternfall-best-picture', 'quiet-bells', 'yes', 100, 22),
    made(10, 'buy', 'harvest-regatta', 'yes', 'yes', 60, 21),
    made(11, 'buy', 'lanternfall-sellout', 'yes', 'yes', 76, 19),
    made(12, 'sell', 'port-wrenna-snow', 'yes', 'yes', 60, 16),
    made(13, 'buy', 'port-wrenna-snow', 'yes', 'yes', 110, 13),
    {
      id: 't14',
      kind: 'claim',
      market: 'brindlemoor-harbor-tree',
      outcome: 'yes',
      side: 'no',
      shares: 240,
      cents: 24_000,
      day: 10,
    },
    made(15, 'sell', 'fenwhistle-cup', 'otters', 'yes', 100, 9),
    made(16, 'sell', 'lanternfall-best-picture', 'quiet-bells', 'yes', 100, 8),
    made(17, 'buy', 'lanternfall-best-picture', 'salt-orchard', 'yes', 60, 7),
    made(18, 'buy', 'brindlemoor-library-levy', 'yes', 'yes', 150, 4),
    made(19, 'sell', 'lanternfall-best-picture', 'salt-orchard', 'yes', 60, 2),
  ],
  orders: [
    {
      id: 'o1',
      action: 'buy',
      market: 'port-wrenna-night-ferry',
      outcome: 'yes',
      side: 'yes',
      limit: 40,
      shares: 50,
      cents: 2000,
    },
    {
      id: 'o2',
      action: 'sell',
      market: 'lanternfall-sellout',
      outcome: 'yes',
      side: 'yes',
      limit: 90,
      shares: 30,
      cents: 0,
    },
  ],
  watched: ['port-wrenna-snow', 'oddlow-comet', 'saltreach-harbor-ice'],
  comments: [],
});

/**
 * An account as it is `days` later: all that happened is that much older. The
 * markets are always as many days old as they were, so no trade goes back
 * past the day its market opened.
 */
export const later = (account: Account, days: number): Account =>
  days <= 0
    ? account
    : {
        ...account,
        joined: account.joined + days,
        entries: account.entries.map(entry => ({
          ...entry,
          day: Math.min(
            entry.day + days,
            Math.max(entry.day, marketOf(entry.market)?.opened ?? Infinity)
          ),
        })),
      };

/** An account that has just been opened. */
export const newAccount = (): Account => ({
  joined: 0,
  entries: [],
  orders: [],
  watched: [],
  comments: [],
});
