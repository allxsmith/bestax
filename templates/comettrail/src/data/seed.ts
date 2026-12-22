// What Comettrail's demo starts from: one invented customer's coins, orders
// and card, on the demo's own "today", the last day of
// the market-data block's invented year, where its charts end. What filled did
// so at a price that day's chart shows: a new seed or price in coins.ts means
// new ones here.
export const TODAY = 'Dec 31';

export type Side = 'buy' | 'sell';

export interface Order {
  id: string;
  symbol: string;
  side: Side;
  type: 'Limit' | 'Market';
  /** The price asked for, or the one it filled at. */
  price: number;
  amount: number;
  status: 'open' | 'filled' | 'cancelled';
  when: string;
}

export interface Cashback {
  id: string;
  title: string;
  when: string;
  spent: number;
  /** The coins it paid back, at the day's price. */
  coins: number;
  symbol: string;
}

/** What the mock keeps and a visitor can change. */
export interface ExchangeState {
  /** Demo dollars, held for open buys included. */
  cash: number;
  /** Coins by symbol, held for open sells included. */
  coins: Record<string, number>;
  /** The newest first. */
  orders: Order[];
  watched: string[];
  frozen: boolean;
  /** The coin the card pays back in. */
  cashbackIn: string;
}

export const seedState = (): ExchangeState => ({
  cash: 2418,
  coins: { BMTH: 840, FNNL: 1.25, SRRL: 4200, MPTL: 18 },
  orders: [
    {
      id: 'o6',
      symbol: 'BMTH',
      side: 'buy',
      type: 'Limit',
      price: 4.31,
      amount: 250,
      status: 'open',
      when: TODAY,
    },
    {
      id: 'o5',
      symbol: 'SRRL',
      side: 'sell',
      type: 'Limit',
      price: 0.698,
      amount: 1500,
      status: 'open',
      when: 'Dec 30',
    },
    {
      id: 'o4',
      symbol: 'MPTL',
      side: 'buy',
      type: 'Market',
      price: 40.75,
      amount: 18,
      status: 'filled',
      when: 'Dec 27',
    },
    {
      id: 'o3',
      symbol: 'PDLS',
      side: 'sell',
      type: 'Market',
      price: 0.0378,
      amount: 9000,
      status: 'filled',
      when: 'Dec 24',
    },
    {
      id: 'o2',
      symbol: 'FNNL',
      side: 'buy',
      type: 'Limit',
      price: 1190,
      amount: 0.5,
      status: 'cancelled',
      when: 'Dec 19',
    },
    {
      id: 'o1',
      symbol: 'BMTH',
      side: 'buy',
      type: 'Market',
      price: 4.48,
      amount: 840,
      status: 'filled',
      when: 'Dec 13',
    },
  ],
  watched: ['BMTH', 'SRRL'],
  frozen: false,
  cashbackIn: 'BMTH',
});

export const CARD = { last4: '0001', rate: 2, spent: 642.15 };

export const CASHBACK: Cashback[] = [
  {
    id: 'c1',
    title: 'Marrow & Vine Market',
    when: 'Dec 30',
    spent: 64.18,
    coins: 0.281,
    symbol: 'BMTH',
  },
  {
    id: 'c2',
    title: 'Bellows Cinema',
    when: 'Dec 28',
    spent: 28,
    coins: 0.124,
    symbol: 'BMTH',
  },
  {
    id: 'c3',
    title: 'Tinplate Coffee',
    when: 'Dec 26',
    spent: 5.4,
    coins: 0.0026,
    symbol: 'MPTL',
  },
  {
    id: 'c4',
    title: 'Northwick Power & Light',
    when: 'Dec 23',
    spent: 92.6,
    coins: 2.77,
    symbol: 'SRRL',
  },
];
