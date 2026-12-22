// What Oakfurrow's demo starts from: one invented customer's shares, trades
// and card, on the demo's own "today", December 16, 2026.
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
    HRWG: { shares: 12.5, cost: 2068.75 },
    SNML: { shares: 40, cost: 1912 },
    LRWY: { shares: 18, cost: 1224.9 },
  },
  trades: [
    {
      id: 't5',
      symbol: 'HRWG',
      side: 'buy',
      shares: 2.5,
      price: 178.3,
      when: 'Dec 11',
    },
    {
      id: 't4',
      symbol: 'SNML',
      side: 'buy',
      shares: 40,
      price: 47.8,
      when: 'Dec 3',
    },
    {
      id: 't3',
      symbol: 'PLQF',
      side: 'sell',
      shares: 30,
      price: 27.65,
      when: 'Nov 24',
    },
    {
      id: 't2',
      symbol: 'LRWY',
      side: 'buy',
      shares: 18,
      price: 68.05,
      when: 'Nov 10',
    },
    {
      id: 't1',
      symbol: 'HRWG',
      side: 'buy',
      shares: 10,
      price: 162.3,
      when: 'Oct 29',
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
    when: 'Dec 15',
    spent: 64.18,
    shares: 0.0023,
    symbol: 'BMDX',
  },
  {
    id: 'r2',
    title: 'Thornbury Books',
    when: 'Dec 12',
    spent: 38.5,
    shares: 0.0014,
    symbol: 'BMDX',
  },
  {
    id: 'r3',
    title: 'Northwick Power & Light',
    when: 'Dec 8',
    spent: 92.6,
    shares: 0.0034,
    symbol: 'BMDX',
  },
  {
    id: 'r4',
    title: 'Tinplate Coffee',
    when: 'Dec 6',
    spent: 5.4,
    shares: 0.0018,
    symbol: 'SNML',
  },
];
