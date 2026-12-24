// What Comettrail's demo starts from: one invented customer's coins, orders
// and card, with their days counted back from the visitor's today. What
// filled did so at a price that day's chart shows: a new seed or price in
// coins.ts means new ones here.
import type { CardNumber, TravelNotice } from '../blocks/card-dialogs';
import { dateBack } from './days';
import { DDLR, DEMO_BANK, otherWallet, type Move } from './moves';

/**
 * How many days back the seed puts something. The mock dates it again each
 * time it reads the data, so it stays on the day of the chart its price came
 * from, however long ago the demo was first opened.
 */
const ago = (back: number) => ({ back, when: dateBack(back) });

export type Side = 'buy' | 'sell';

export interface Order {
  id: string;
  symbol: string;
  side: Side;
  type: 'Limit' | 'Market';
  /** The price asked for, or the one it filled at. */
  price: number;
  amount: number;
  status: 'open' | 'filled' | 'canceled';
  /** The day it was placed, or filled: "2026-12-18". */
  when: string;
  /** For one the seed made, how many days back that is. */
  back?: number;
  /** The moment, for one made here, so a day's own keep their order. */
  at?: number;
}

export interface Cashback {
  id: string;
  title: string;
  /** The day it was paid back: "2026-12-18". */
  when: string;
  spent: number;
  /** The coins it paid back, at the day's price. */
  coins: number;
  symbol: string;
}

export interface CardLimits {
  monthly: number;
  perPurchase: number;
  cashDay: number;
  /** Kinds of shop it turns down. Comettrail's card has none. */
  blocked: string[];
}

/** The highest a month or a purchase may go, in demo dollars. */
export const MOST = 5000;
/** The highest a day of cash may go, and what turning cash on starts it at. */
export const CASH = { most: 500, start: 200 };

export type Place = 'online' | 'abroad' | 'cash';

/** The reasons for a new card, in the replacement dialog's shape. */
export const REASONS = [
  {
    id: 'lost',
    title: "It's lost or stolen",
    description: 'A new number, and the old one stops now',
    newNumber: true,
  },
  {
    id: 'damaged',
    title: "It's damaged",
    description: 'The same number on a new card',
    newNumber: false,
  },
] as const;

export const SPEEDS = [
  { id: 'post', title: 'By post', description: '5 to 7 days, free' },
  { id: 'courier', title: 'By courier', description: '2 days, free as well' },
] as const;

/** What the mock keeps and a visitor can change. */
export interface ExchangeState {
  /** Demo dollars, held for open buys included. */
  cash: number;
  /** Coins by symbol, held for open sells included. */
  coins: Record<string, number>;
  /** The newest first. */
  orders: Order[];
  /** What came in and what went out. */
  moves: Move[];
  watched: string[];
  frozen: boolean;
  /** Its last four digits. A card that's lost gets new ones. */
  last4: string;
  limits: CardLimits;
  /** Where it works. Cash is a limit instead: 0 a day is off. */
  works: { online: boolean; abroad: boolean };
  /** The new card on its way, once one has been asked for. */
  replacement?: { last4: string; arrives: string; isNewNumber: boolean };
  /** Where its holder is going, and when. One at a time, and gone once it's over. */
  travel?: TravelNotice;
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
      ...ago(0),
    },
    {
      id: 'o5',
      symbol: 'SRRL',
      side: 'sell',
      type: 'Limit',
      price: 0.698,
      amount: 1500,
      status: 'open',
      ...ago(1),
    },
    {
      id: 'o4',
      symbol: 'MPTL',
      side: 'buy',
      type: 'Market',
      price: 40.75,
      amount: 18,
      status: 'filled',
      ...ago(4),
    },
    {
      id: 'o3',
      symbol: 'PDLS',
      side: 'sell',
      type: 'Market',
      price: 0.0378,
      amount: 9000,
      status: 'filled',
      ...ago(7),
    },
    {
      id: 'o2',
      symbol: 'FNNL',
      side: 'buy',
      type: 'Limit',
      price: 1190,
      amount: 0.5,
      status: 'canceled',
      ...ago(12),
    },
    {
      id: 'o1',
      symbol: 'BMTH',
      side: 'buy',
      type: 'Market',
      price: 4.48,
      amount: 840,
      status: 'filled',
      ...ago(18),
    },
  ],
  moves: [
    {
      id: 'm9',
      kind: 'withdrawal',
      symbol: DDLR,
      amount: 250,
      fee: 0,
      worth: 250,
      to: DEMO_BANK,
      ...ago(2),
    },
    {
      id: 'm8',
      kind: 'deposit',
      symbol: 'SRRL',
      amount: 1200,
      fee: 0,
      worth: 760,
      ...ago(6),
    },
    {
      id: 'm7',
      kind: 'withdrawal',
      symbol: 'SLLT',
      amount: 400,
      fee: 1,
      worth: 88,
      to: otherWallet({ symbol: 'SLLT' }),
      ...ago(10),
    },
    {
      id: 'm6',
      kind: 'deposit',
      symbol: DDLR,
      amount: 1500,
      fee: 0,
      worth: 1500,
      ...ago(14),
    },
    {
      id: 'm5',
      kind: 'deposit',
      symbol: 'FNNL',
      amount: 1.25,
      fee: 0,
      worth: 1450,
      ...ago(19),
    },
    {
      id: 'm4',
      kind: 'deposit',
      symbol: DDLR,
      amount: 6000,
      fee: 0,
      worth: 6000,
      ...ago(20),
    },
    {
      id: 'm3',
      kind: 'deposit',
      symbol: 'SRRL',
      amount: 3000,
      fee: 0,
      worth: 1880,
      ...ago(34),
    },
    {
      id: 'm2',
      kind: 'deposit',
      symbol: 'PDLS',
      amount: 9000,
      fee: 0,
      worth: 320,
      ...ago(37),
    },
    {
      id: 'm1',
      kind: 'deposit',
      symbol: 'SLLT',
      amount: 400,
      fee: 0,
      worth: 90,
      ...ago(41),
    },
  ],
  watched: ['BMTH', 'SRRL'],
  frozen: false,
  last4: '0001',
  limits: { monthly: 2000, perPurchase: 500, cashDay: 200, blocked: [] },
  works: { online: true, abroad: false },
  cashbackIn: 'BMTH',
});

export const CARD = { rate: 2, spent: 642.15 };

/** The virtual card, on the demo's own numbers. No replacement card takes it. */
export const VIRTUAL: CardNumber = {
  number: '0000 0000 0000 0900',
  expiry: '08/30',
  code: '000',
};

/** Dated each time it's asked for, so a page left open keeps up. */
export const cashback = (): Cashback[] => [
  {
    id: 'c1',
    title: 'Marrow & Vine Market',
    when: dateBack(1),
    spent: 64.18,
    coins: 0.281,
    symbol: 'BMTH',
  },
  {
    id: 'c2',
    title: 'Bellows Cinema',
    when: dateBack(3),
    spent: 28,
    coins: 0.124,
    symbol: 'BMTH',
  },
  {
    id: 'c3',
    title: 'Tinplate Coffee',
    when: dateBack(5),
    spent: 5.4,
    coins: 0.0026,
    symbol: 'MPTL',
  },
  {
    id: 'c4',
    title: 'Northwick Power & Light',
    when: dateBack(8),
    spent: 92.6,
    coins: 2.77,
    symbol: 'SRRL',
  },
];
