// What Oakfurrow's demo starts from: one invented customer's shares, trades
// and card. Shares are bought and sold a number of trading days back from
// today, at prices the charts show for those days: a new seed or price in
// stocks.ts means new ones here.
import type { CardNumber, TravelNotice } from '../blocks/card-dialogs';
import {
  dateBack,
  daysBack,
  lastOn,
  nextOn,
  marketYear,
  todaysDate,
  writeDate,
} from './days';
import type { PlanId } from './plans';

export type Side = 'buy' | 'sell';

export interface Holding {
  shares: number;
  /** What the shares cost, all together. */
  cost: number;
}

export interface Trade {
  id: string;
  symbol: string;
  side: Side;
  shares: number;
  price: number;
  /** On a sale, what the shares sold had cost. */
  cost?: number;
  when: string;
  /** The same day as a date: "2026-12-18". */
  date: string;
}

/** Stocks and funds a customer keeps an eye on, under a name of theirs. */
export interface Watchlist {
  id: string;
  name: string;
  symbols: string[];
}

/** An order that waits until the price gets where the customer set it. */
export interface WaitingOrder {
  id: string;
  symbol: string;
  side: Side;
  shares: number;
  /** A buy fills at this or less, and a sale at this or more. */
  limit: number;
  /** The price when it was placed. */
  from: number;
  when: string;
  date: string;
}

/** Demo dollars moved between the account and the customer's bank. */
export interface Transfer {
  id: string;
  way: 'in' | 'out';
  amount: number;
  /** Moved by the monthly transfer. */
  isMonthly?: boolean;
  when: string;
  date: string;
}

/** The dollars that move in each month, and the date they next do. */
export interface Monthly {
  amount: number;
  /** The day of the month it's set for. */
  day: number;
  next: string;
}

export interface Reward {
  id: string;
  title: string;
  when: string;
  spent: number;
  /** The share the reward bought, at the day's price. */
  shares: number;
  symbol: string;
}

/** What the card can be told to turn down. */
export const KINDS = [
  { id: 'travel', name: 'Flights and hotels' },
  { id: 'abroad', name: 'Other countries' },
  { id: 'online', name: 'Online shops' },
  { id: 'restaurants', name: 'Restaurants' },
  { id: 'cash', name: 'Cash machines' },
] as const;

/** The card itself: its number, its limits, and a new one if it's coming. */
export interface CardState {
  last4: string;
  /** In whole dollars, and the kinds of purchase it turns down. */
  limits: {
    monthly: number;
    perPurchase: number;
    blocked: (typeof KINDS)[number]['id'][];
  };
  /** The new card ordered last, and the day it was: "2026-12-18". */
  replacement: { last4: string; date: string } | null;
  /** The trip it's told of. An account an older build saved has none. */
  travel?: TravelNotice;
}

/** What the account holds, as a page gets it. */
export interface BrokerState {
  /** Demo dollars not in shares: the buying power. */
  cash: number;
  holdings: Record<string, Holding>;
  /** The newest first. */
  trades: Trade[];
  plan: PlanId;
  lists: Watchlist[];
  /** The newest first. What a buy may cost is set aside, and a sale's shares. */
  waiting: WaitingOrder[];
  /** The newest first. */
  transfers: Transfer[];
  monthly: Monthly | null;
  /** The year the demo was first opened in: the ones before it are invented. */
  since: number;
  frozen: boolean;
  card: CardState;
  /** The demo's first account, with a past. One a visitor opens has none. */
  hasPast: boolean;
  /** What the card's rewards buy. */
  rewardsBuy: string;
}

/** Something with a day, as the mock keeps it. */
type Kept<T extends { when: string; date: string }> = Omit<
  T,
  'when' | 'date'
> & {
  /**
   * The seed's are a number of trading days back, so they stay at the prices
   * the charts show however long ago the demo was first opened. A visitor's
   * own have their date, "2026-12-18", and so does what the tax page counts:
   * a year that's over doesn't change.
   */
  day: number | string;
};

/** What the mock keeps, and a visitor can change. */
export interface KeptState extends Omit<
  BrokerState,
  'trades' | 'waiting' | 'transfers'
> {
  trades: Kept<Trade>[];
  waiting: Kept<WaitingOrder>[];
  transfers: Kept<Transfer>[];
}

/** The same things with their days written, the newest first. */
const written = <T extends { when: string; date: string }>(kept: Kept<T>[]) =>
  kept
    .map(({ day, ...rest }) => ({
      rest,
      date: typeof day === 'number' ? dateBack(day) : day,
    }))
    .sort((a, b) => b.date.localeCompare(a.date))
    .map(
      ({ rest, date }) =>
        ({ ...rest, date, when: writeDate(date) }) as unknown as T
    );

/** The account as a page gets it. */
export const dated = ({
  trades,
  waiting,
  transfers,
  ...rest
}: KeptState): BrokerState => ({
  ...rest,
  trades: written<Trade>(trades),
  waiting: written<WaitingOrder>(waiting),
  transfers: written<Transfer>(transfers),
});

export const seedState = (): KeptState => ({
  cash: 8412.5,
  holdings: {
    BMDX: { shares: 6.4, cost: 2480.1 },
    HRWG: { shares: 12.5, cost: 2222 },
    SNML: { shares: 40, cost: 1840 },
    LRWY: { shares: 18, cost: 1354.5 },
  },
  trades: [
    {
      id: 't5',
      symbol: 'HRWG',
      side: 'buy',
      shares: 2.5,
      price: 174.4,
      day: 3,
    },
    {
      id: 't4',
      symbol: 'SNML',
      side: 'buy',
      shares: 40,
      price: 46,
      day: 8,
    },
    {
      id: 't3',
      symbol: 'PLQF',
      side: 'sell',
      shares: 30,
      price: 25.4,
      cost: 816,
      day: dateBack(15),
    },
    {
      id: 't2',
      symbol: 'LRWY',
      side: 'buy',
      shares: 18,
      price: 75.25,
      day: 25,
    },
    {
      id: 't1',
      symbol: 'HRWG',
      side: 'buy',
      shares: 10,
      price: 178.6,
      day: 33,
    },
  ],
  plan: 'grove',
  lists: [
    { id: 'l1', name: 'Watching', symbols: ['OLSW', 'LRWY', 'TZBT'] },
    { id: 'l2', name: 'Food and rail', symbols: ['LRWY', 'PLQF', 'OFGT'] },
    { id: 'l3', name: 'Quiet ones', symbols: ['OFKL', 'OFQB'] },
  ],
  waiting: [
    {
      id: 'w2',
      symbol: 'SNML',
      side: 'buy',
      shares: 10,
      limit: 43.5,
      from: 46.3,
      day: 1,
    },
    {
      id: 'w1',
      symbol: 'LRWY',
      side: 'sell',
      shares: 8,
      limit: 76,
      from: 71,
      day: 4,
    },
  ],
  transfers: [
    { id: 'm4', way: 'in', amount: 300, day: dateBack(1) },
    { id: 'm3', way: 'in', amount: 250, isMonthly: true, day: lastOn(5, 2)[0] },
    { id: 'm2', way: 'out', amount: 120, day: dateBack(24) },
    { id: 'm1', way: 'in', amount: 250, isMonthly: true, day: lastOn(5, 2)[1] },
  ],
  monthly: { amount: 250, day: 5, next: nextOn(5) },
  since: marketYear(),
  frozen: false,
  card: { ...newCard(), limits: { ...newCard().limits, blocked: ['abroad'] } },
  hasPast: true,
  rewardsBuy: 'BMDX',
});

/** The customer's own bank, the gallery's invented one. */
export const BANK = 'Thistlebrook ••0003';

export const CARD = { last4: '0001', rate: 1.5, spent: 918.4 };

/**
 * The virtual card, on the demo's own numbers. It's frozen and limited with
 * the main card, and keeps its number when that one is replaced: a new card's
 * number is four on from the last, and never this one.
 */
export const VIRTUAL: CardNumber = {
  number: '0000 0000 0000 0700',
  expiry: '08/30',
  code: '000',
};

/** Whether a card ordered on `date` can still be in the mail, a week on. */
export const isOnItsWay = (date: string) =>
  Date.parse(todaysDate()) - Date.parse(date) <= 7 * 24 * 60 * 60 * 1000;

/** The most a month's limit, or a purchase's, may be. */
export const MOST = 5000;

/** The card as it comes. */
const newCard = (): CardState => ({
  last4: CARD.last4,
  limits: { monthly: 2000, perPurchase: 500, blocked: [] },
  replacement: null,
});

export const rewards = (): Reward[] => [
  {
    id: 'r1',
    title: 'Marrow & Vine Market',
    when: daysBack(1),
    spent: 64.18,
    shares: 0.0023,
    symbol: 'BMDX',
  },
  {
    id: 'r2',
    title: 'Thornbury Books',
    when: daysBack(3),
    spent: 38.5,
    shares: 0.0014,
    symbol: 'BMDX',
  },
  {
    id: 'r3',
    title: 'Northwick Power & Light',
    when: daysBack(5),
    spent: 92.6,
    shares: 0.0035,
    symbol: 'BMDX',
  },
  {
    id: 'r4',
    title: 'Tinplate Coffee',
    when: daysBack(7),
    spent: 5.4,
    shares: 0.0018,
    symbol: 'SNML',
  },
];

/** A new account, opened from the site. */
export const openedState = ({
  plan,
  deposit,
  rewardsBuy,
}: Pick<BrokerState, 'plan' | 'rewardsBuy'> & {
  deposit: number;
}): KeptState => ({
  cash: deposit,
  holdings: {},
  trades: [],
  plan,
  lists: [{ id: 'l1', name: 'Watching', symbols: [] }],
  waiting: [],
  transfers: deposit
    ? [{ id: 'm1', way: 'in', amount: deposit, day: todaysDate() }]
    : [],
  monthly: null,
  since: marketYear(),
  frozen: false,
  card: newCard(),
  hasPast: false,
  rewardsBuy,
});

/** What an account's waiting orders are read from, kept or written. */
type Waiting = Pick<BrokerState, 'cash' | 'holdings'> & {
  waiting: Omit<WaitingOrder, 'when' | 'date'>[];
};

/** What's left to buy with, once waiting buys have set theirs aside. */
export const buyingPower = ({ cash, waiting }: Waiting) =>
  Math.round(
    waiting.reduce(
      (left, { side, shares, limit }) =>
        side === 'buy' ? left - Math.round(shares * limit * 100) / 100 : left,
      cash
    ) * 100
  ) / 100;

/** The shares held that no waiting sale has set aside. */
export const freeShares = ({ holdings, waiting }: Waiting, symbol: string) =>
  Math.round(
    waiting.reduce(
      (left, order) =>
        order.side === 'sell' && order.symbol === symbol
          ? left - order.shares
          : left,
      holdings[symbol]?.shares ?? 0
    ) * 1e4
  ) / 1e4;

/** Whether a waiting order fills at `price`. */
export const isReached = (
  { side, limit }: Pick<WaitingOrder, 'side' | 'limit'>,
  price: number
) => (side === 'buy' ? price <= limit : price >= limit);
