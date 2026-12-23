// What Oakfurrow lists: companies and one index, all invented, with the
// seeds their prices come from.
import type { Instrument } from '../blocks/market-data';

export interface Stock extends Instrument {
  sector: string;
  /** What the company does, in a line. */
  about: string;
  /** Every share together, as a page writes it. */
  cap: string;
  /** The price over a year's earnings, and the yearly dividend. */
  pe: string;
  dividend: string;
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

/** The index first, then the companies. */
export const LISTED: Stock[] = [INDEX, ...STOCKS];

export const stockOf = (symbol: string | undefined) =>
  LISTED.find(stock => stock.symbol === symbol);

/** A number of shares, to the four decimals they're kept to. */
export const writeShares = (shares: number) =>
  shares.toLocaleString('en-US', { maximumFractionDigits: 4 });
