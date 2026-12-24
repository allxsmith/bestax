// What Oakfurrow's demo starts from: one invented customer's shares, trades
// and card, on the demo's own "today", the last day of
// the market-data block's invented year, where its charts end. Shares are
// bought and sold on the days data/days.ts has the market open, at prices each
// day's chart shows: a new seed or price in stocks.ts means new ones here.
export const TODAY = 'Dec 31';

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

/** What the mock keeps and a visitor can change. */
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

export const seedState = (): BrokerState => ({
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
      when: 'Dec 28',
    },
    {
      id: 't4',
      symbol: 'SNML',
      side: 'buy',
      shares: 40,
      price: 46,
      when: 'Dec 18',
    },
    {
      id: 't3',
      symbol: 'PLQF',
      side: 'sell',
      shares: 30,
      price: 25.4,
      when: 'Dec 9',
    },
    {
      id: 't2',
      symbol: 'LRWY',
      side: 'buy',
      shares: 18,
      price: 75.25,
      when: 'Nov 25',
    },
    {
      id: 't1',
      symbol: 'HRWG',
      side: 'buy',
      shares: 10,
      price: 178.6,
      when: 'Nov 13',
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
    when: 'Dec 30',
    spent: 64.18,
    shares: 0.0023,
    symbol: 'BMDX',
  },
  {
    id: 'r2',
    title: 'Thornbury Books',
    when: 'Dec 28',
    spent: 38.5,
    shares: 0.0014,
    symbol: 'BMDX',
  },
  {
    id: 'r3',
    title: 'Northwick Power & Light',
    when: 'Dec 23',
    spent: 92.6,
    shares: 0.0035,
    symbol: 'BMDX',
  },
  {
    id: 'r4',
    title: 'Tinplate Coffee',
    when: 'Dec 21',
    spent: 5.4,
    shares: 0.0018,
    symbol: 'SNML',
  },
];
