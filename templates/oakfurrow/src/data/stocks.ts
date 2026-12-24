// What Oakfurrow lists: companies, the index of them all and five more funds,
// all invented, with the seeds their prices come from.
import type { Instrument } from '../blocks/market-data';

/** What a page says of a fund, in the same words for each. */
export interface Fund {
  kind: 'Stocks' | 'Bonds' | 'Mixed';
  /** What it holds, in a line. */
  holds: string;
  /** What it takes in a year, in percent of what is in it. */
  cost: number;
  /** How much it swings, 1 (a little) to 5 (a lot). */
  swings: 1 | 2 | 3 | 4 | 5;
  /** What it's made of, in percent. */
  parts: [name: string, share: number][];
}

export interface Stock extends Instrument {
  sector: string;
  /** What the company does, in a line. */
  about: string;
  /** Every share together, as a page writes it. */
  cap: string;
  /** The price over a year's earnings, and the yearly dividend. */
  pe: string;
  dividend: string;
  /** On a fund alone. */
  fund?: Fund;
}

/** The market the others are drawn against. */
export const INDEX: Stock = {
  symbol: 'BMDX',
  name: 'Broad Market Demo Index',
  seed: 23,
  price: 412.08,
  decimals: 2,
  volatility: 0.0025,
  sector: 'Whole market',
  about: 'A made-up fund that holds a little of every company listed here.',
  cap: '$1.90T',
  pe: '22.6',
  dividend: '1.3%',
  fund: {
    kind: 'Stocks',
    holds: 'A little of every company listed here',
    cost: 0.03,
    swings: 3,
    parts: [
      ['Software', 28],
      ['Robotics', 22],
      ['Energy', 17],
      ['Rail', 14],
      ['Food', 12],
      ['Health', 7],
    ],
  },
};

export const STOCKS: Stock[] = [
  {
    symbol: 'HRWG',
    name: 'Harrowgate Robotics',
    seed: 21,
    price: 184.22,
    decimals: 2,
    volatility: 0.004,
    sector: 'Robotics',
    about: 'Builds arms and carts that sort parcels in warehouses.',
    cap: '$41.2B',
    pe: '31.4',
    dividend: '0.6%',
  },
  {
    symbol: 'SNML',
    name: 'Sunmill Energy',
    seed: 34,
    price: 46.08,
    decimals: 2,
    volatility: 0.004,
    sector: 'Energy',
    about: 'Runs solar farms and the batteries beside them.',
    cap: '$12.8B',
    pe: '18.2',
    dividend: '2.4%',
  },
  {
    symbol: 'LRWY',
    name: 'Larchway Rail',
    seed: 16,
    price: 71.5,
    decimals: 2,
    volatility: 0.003,
    sector: 'Rail',
    about: 'Carries grain, timber and passengers between small towns.',
    cap: '$9.4B',
    pe: '15.7',
    dividend: '3.1%',
  },
  {
    symbol: 'PLQF',
    name: 'Pell & Quarry Foods',
    seed: 26,
    price: 28.14,
    decimals: 2,
    volatility: 0.003,
    sector: 'Food',
    about: 'Makes crackers, soups and a well-known mustard.',
    cap: '$6.1B',
    pe: '19.9',
    dividend: '2.8%',
  },
  {
    symbol: 'OLSW',
    name: 'Orchid Lane Software',
    seed: 19,
    price: 312.9,
    decimals: 2,
    volatility: 0.005,
    sector: 'Software',
    about: 'Sells scheduling software to clinics and salons.',
    cap: '$88.0B',
    pe: '44.0',
    dividend: 'None',
  },
  {
    symbol: 'TZBT',
    name: 'Teasel Biotech',
    seed: 42,
    price: 9.87,
    decimals: 2,
    volatility: 0.008,
    sector: 'Health',
    about: 'Studies plant enzymes, and has yet to sell one.',
    cap: '$1.2B',
    pe: 'None yet',
    dividend: 'None',
  },
];

/** The index, which is a fund too, then the rest. */
export const FUNDS: (Stock & { fund: Fund })[] = [
  { ...INDEX, fund: INDEX.fund! },
  {
    symbol: 'OFHR',
    name: 'Hedgerow Small Company',
    seed: 4,
    price: 58.36,
    decimals: 2,
    volatility: 0.0034,
    sector: 'Small companies',
    about: 'A made-up fund of the smallest companies listed here.',
    cap: '$310M',
    pe: '27.1',
    dividend: '0.9%',
    fund: {
      kind: 'Stocks',
      holds: 'Small companies still finding their feet',
      cost: 0.12,
      swings: 5,
      parts: [
        ['Food', 38],
        ['Rail', 34],
        ['Health', 28],
      ],
    },
  },
  {
    symbol: 'OFGT',
    name: 'Grain & Track',
    seed: 20,
    price: 94.1,
    decimals: 2,
    volatility: 0.0028,
    sector: 'Food and rail',
    about: 'A made-up fund of food makers and the railway that serves them.',
    cap: '$540M',
    pe: '17.4',
    dividend: '2.9%',
    fund: {
      kind: 'Stocks',
      holds: 'Food makers, and the trains that carry it',
      cost: 0.15,
      swings: 4,
      parts: [
        ['Food', 55],
        ['Rail', 45],
      ],
    },
  },
  {
    symbol: 'OFLN',
    name: 'Lanternfield Energy',
    seed: 10,
    price: 37.72,
    decimals: 2,
    volatility: 0.0036,
    sector: 'Energy',
    about: 'A made-up fund for the sun, the wind and what stores them.',
    cap: '$220M',
    pe: '18.9',
    dividend: '1.9%',
    fund: {
      kind: 'Stocks',
      holds: 'Sun, wind and the batteries between',
      cost: 0.18,
      swings: 5,
      parts: [
        ['Energy', 82],
        ['Robotics', 18],
      ],
    },
  },
  {
    symbol: 'OFKL',
    name: 'Even Keel',
    seed: 21,
    price: 121.45,
    decimals: 2,
    volatility: 0.0014,
    sector: 'Stocks and bonds',
    about: 'A made-up fund that mixes the whole market with town bonds.',
    cap: '$1.4B',
    pe: '22.6',
    dividend: '2.2%',
    fund: {
      kind: 'Mixed',
      holds: 'Six parts stocks to four parts bonds',
      cost: 0.08,
      swings: 2,
      parts: [
        ['Whole market', 60],
        ['Town bonds', 40],
      ],
    },
  },
  {
    symbol: 'OFQB',
    name: 'Quiet Bond',
    seed: 9,
    price: 50.18,
    decimals: 2,
    volatility: 0.0004,
    sector: 'Bonds',
    about: 'A made-up fund of loans to invented towns.',
    cap: '$2.1B',
    pe: 'None',
    dividend: '3.4%',
    fund: {
      kind: 'Bonds',
      holds: 'Loans to towns that do not exist',
      cost: 0.05,
      swings: 1,
      parts: [
        ['Water works', 44],
        ['Schools', 33],
        ['Roads', 23],
      ],
    },
  },
];

/** The index first, then the companies, then the other funds. */
export const LISTED: Stock[] = [INDEX, ...STOCKS, ...FUNDS.slice(1)];

export const stockOf = (symbol: string | undefined) =>
  LISTED.find(stock => stock.symbol === symbol);

/** A number of shares, to the four decimals they're kept to. */
export const writeShares = (shares: number) =>
  shares.toLocaleString('en-US', { maximumFractionDigits: 4 });

/** What a fund costs a year: "0.03%". */
export const writeCost = (cost: number) => `${cost.toFixed(2)}%`;
