// What Oakfurrow's demo starts from: one invented customer's shares, trades
// and card. Shares are bought and sold a number of trading days back from
// today, at prices the charts show for those days: a new seed or price in
// stocks.ts means new ones here.
import { dateBack, daysBack, writeDate } from './days';

/** The latest day the market opened: today, or the Friday before a weekend. */
export const TODAY = daysBack(0);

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
  when: string;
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

/** What the account holds, as a page gets it. */
export interface BrokerState {
  /** Demo dollars not in shares: the buying power. */
  cash: number;
  holdings: Record<string, Holding>;
  /** The newest first. */
  trades: Trade[];
  watched: string[];
  frozen: boolean;
  /** What the card's rewards buy. */
  rewardsBuy: string;
}

/** A trade as the mock keeps it. */
interface KeptTrade extends Omit<Trade, 'when'> {
  /**
   * The seed's are a number of trading days back, so they stay at the prices
   * the charts show however long ago the demo was first opened. A visitor's
   * own have their date, "2026-12-18".
   */
  day: number | string;
}

/** What the mock keeps, and a visitor can change. */
export interface KeptState extends Omit<BrokerState, 'trades'> {
  trades: KeptTrade[];
}

/** The account with its trades dated, the newest first. */
export const dated = ({ trades, ...rest }: KeptState): BrokerState => ({
  ...rest,
  trades: trades
    .map(({ day, ...trade }) => ({
      trade,
      date: typeof day === 'number' ? dateBack(day) : day,
    }))
    .sort((a, b) => b.date.localeCompare(a.date))
    .map(({ trade, date }) => ({ ...trade, when: writeDate(date) })),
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
      day: 15,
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
  watched: ['OLSW', 'LRWY', 'TZBT'],
  frozen: false,
  rewardsBuy: 'BMDX',
});

export const CARD = { last4: '0001', rate: 1.5, spent: 918.4 };

export const REWARDS: Reward[] = [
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
