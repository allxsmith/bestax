import type {
  Account,
  Ask,
  Grant,
  Holding,
  Move,
  Network,
  Person,
  WayBack,
} from './types.ts';

/*
 * The demo's purse, as it stands on Tuesday, January 12, 2027, at 14:20. The
 * coins, the networks, the sites, the people and every address are invented.
 */

const on = (month: number, day: number, hour = 12, minute = 0) =>
  new Date(month > 6 ? 2026 : 2027, month - 1, day, hour, minute);

const JUNO = 'lw-p3ra-7ngs-2kdw-v9xe-m4th';
const RENT = 'lw-h8cu-5jty-q2mz-6fbn-w3kd';
const SAVINGS = 'ms-t6vx-3gpe-9hqa-k2rj-d7yc';
const PRINT_SHOP = 'lw-e5wq-8rkb-h4xn-3tjd-z9pa';

export const networks: Network[] = [
  {
    id: 'lanternway',
    name: 'Lanternway',
    on: true,
    fee: { amount: '0.04', symbol: 'OATM' },
    answersIn: 0.3,
  },
  {
    id: 'marlstone',
    name: 'Marlstone',
    on: true,
    fee: { amount: '2', symbol: 'PBLT' },
    answersIn: 0.8,
  },
  {
    id: 'practice',
    name: 'Lanternway practice',
    on: false,
    isPractice: true,
    fee: { amount: '0.04', symbol: 'TRYM' },
    answersIn: 0.3,
  },
];

export const accounts: Account[] = [
  {
    id: 'everyday',
    name: 'Everyday',
    addresses: {
      lanternway: 'lw-k7m2-9xqd-4hvt-c8pz-r5wn',
      marlstone: 'ms-b4nf-6yhw-2qtc-m8ve-x3sg',
      practice: 'lp-c9jd-2wfz-7kqe-n5th-a4yr',
    },
  },
  { id: 'savings', name: 'Savings', addresses: { marlstone: SAVINGS } },
];

export const holdings: Record<string, Holding[]> = {
  everyday: [
    {
      coin: 'Oatmark',
      symbol: 'OATM',
      network: 'lanternway',
      amount: '1840',
      price: 1,
      change: 0,
    },
    {
      coin: 'Tansy',
      symbol: 'TNSY',
      network: 'lanternway',
      amount: '3.2',
      price: 412.5,
      change: 2.4,
    },
    {
      coin: 'Mosswick',
      symbol: 'MSWK',
      network: 'lanternway',
      amount: '260',
      price: 2.15,
      change: -1.1,
    },
    {
      coin: 'Pebblet',
      symbol: 'PBLT',
      network: 'marlstone',
      amount: '9000',
      price: 0.0312,
      change: 6,
    },
    {
      coin: 'Try Mark',
      symbol: 'TRYM',
      network: 'practice',
      amount: '250',
    },
  ],
  savings: [
    {
      coin: 'Pebblet',
      symbol: 'PBLT',
      network: 'marlstone',
      amount: '40000',
      price: 0.0312,
      change: 6,
    },
  ],
};

export const grants: Grant[] = [
  {
    id: 'gull',
    site: 'Gullmarket',
    origin: 'gullmarket.example',
    about: 'Swaps one coin for another',
    account: 'everyday',
    symbol: 'OATM',
    network: 'lanternway',
    limit: '500',
    uses: 4,
    lastUsed: on(1, 12, 11, 42),
  },
  {
    id: 'quay',
    site: 'Old Quay Auctions',
    origin: 'oldquay.example',
    about: 'Bids and bills',
    account: 'everyday',
    symbol: 'PBLT',
    network: 'marlstone',
    limit: 'none',
    uses: 1,
    lastUsed: on(11, 3, 17, 20),
  },
  {
    id: 'tide',
    site: 'Tidepool Games',
    origin: 'tidepool.example',
    about: 'Entry fees',
    account: 'everyday',
    symbol: 'MSWK',
    network: 'lanternway',
    limit: '60',
    until: on(2, 1),
    uses: 2,
    lastUsed: on(1, 11, 20, 18),
  },
  {
    id: 'fish',
    site: 'Lanternfish Letters',
    origin: 'lanternfish.example',
    about: 'Tips to writers',
    account: 'everyday',
    symbol: 'OATM',
    network: 'lanternway',
    limit: '20',
    every: 'month',
    uses: 1,
    lastUsed: on(12, 28, 8, 40),
  },
];

export const asks: Ask[] = [
  {
    id: 'gull-tansy',
    grant: {
      site: 'Gullmarket',
      origin: 'gullmarket.example',
      about: 'Swaps one coin for another',
      account: 'everyday',
      symbol: 'TNSY',
      network: 'lanternway',
      limit: 'none',
    },
    why: 'To swap it while you’re away',
    known: on(8, 19),
  },
];

export const people: Person[] = [
  {
    id: 'juno',
    name: 'Juno Tillery',
    address: JUNO,
    network: 'lanternway',
    sent: 3,
  },
  {
    id: 'rent',
    name: 'Marrow Lane Rent',
    address: RENT,
    network: 'lanternway',
    sent: 11,
  },
  {
    id: 'savings',
    name: 'Savings, my own',
    address: SAVINGS,
    network: 'marlstone',
    sent: 1,
  },
];

type Record_ = [
  at: Date,
  by: Move['by'],
  who: string,
  amount: string,
  symbol: string,
  note?: string,
];

/** Below zero, it left. */
const RECORDS: Record_[] = [
  [on(1, 12, 11, 42), 'site', 'Gullmarket', '-40', 'OATM'],
  [on(1, 12, 9, 5), 'other', JUNO, '62', 'OATM', 'For the concert'],
  [on(1, 11, 20, 18), 'site', 'Tidepool Games', '-12', 'MSWK'],
  [on(1, 11, 13, 30), 'you', RENT, '-410', 'OATM'],
  [on(1, 9, 16, 2), 'site', 'Gullmarket', '-75', 'OATM'],
  [on(1, 9, 16, 2), 'site', 'Gullmarket', '0.18', 'TNSY', 'Came back as Tansy'],
  [on(1, 5, 10, 14), 'site', 'Gullmarket', '-120', 'OATM'],
  [
    on(1, 5, 10, 14),
    'site',
    'Gullmarket',
    '55.8',
    'MSWK',
    'Came back as Mosswick',
  ],
  [on(12, 30, 21, 6), 'site', 'Tidepool Games', '-6', 'MSWK'],
  [on(12, 28, 8, 40), 'site', 'Lanternfish Letters', '-5', 'OATM'],
  [on(12, 23, 9, 0), 'other', PRINT_SHOP, '1250', 'OATM', 'December’s work'],
  [on(12, 18, 19, 47), 'site', 'Gullmarket', '-60', 'OATM'],
  [on(12, 11, 13, 30), 'you', RENT, '-410', 'OATM'],
  [on(12, 6, 22, 11), 'you', JUNO, '-34', 'OATM', 'Dinner'],
  [on(11, 24, 9, 0), 'other', PRINT_SHOP, '1250', 'OATM', 'November’s work'],
  [on(11, 21, 18, 25), 'you', JUNO, '-18.5', 'OATM', 'Train home'],
  [on(11, 11, 13, 30), 'you', RENT, '-410', 'OATM'],
  [on(11, 3, 17, 20), 'site', 'Old Quay Auctions', '-1500', 'PBLT'],
];

export const moves: Record<string, Move[]> = {
  everyday: RECORDS.map(([at, by, who, amount, symbol, note], index) => ({
    id: `m${RECORDS.length - index}`,
    at,
    way: amount.startsWith('-') ? 'out' : 'in',
    amount: amount.replace('-', ''),
    symbol,
    network: symbol === 'PBLT' ? 'marlstone' : 'lanternway',
    with: who,
    by,
    state: 'settled',
    note,
  })),
  savings: [
    {
      id: 's1',
      at: on(10, 30, 8, 15),
      way: 'in',
      amount: '40000',
      symbol: 'PBLT',
      network: 'marlstone',
      with: 'ms-b4nf-6yhw-2qtc-m8ve-x3sg',
      by: 'other',
      state: 'settled',
      note: 'For a rainy day',
    },
  ],
};

export const waysBack: WayBack[] = [
  {
    id: 'tablet',
    kind: 'device',
    words: 'Casey’s tablet',
    ready: true,
    checkedAt: on(1, 4),
  },
  {
    id: 'friends',
    kind: 'people',
    words: 'Any 2 of Juno, Perrin and Odette',
    ready: true,
    checkedAt: on(10, 17),
  },
  {
    id: 'paper',
    kind: 'words',
    words:
      'A real wallet’s words would be made and shown by the code you plug in, never by this page',
    ready: false,
    status: 'Not in the demo',
  },
];
