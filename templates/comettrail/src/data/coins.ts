// The coins Comettrail lists, all invented, with the seeds their prices come
// from. Demo Dollar, DDLR, is what every price is in, and never moves.
import type { Instrument } from '../blocks/market-data';

export interface Coin extends Instrument {
  /** What every coin of it is worth together, as a page writes it. */
  cap: string;
  /** The hue of its mark, in degrees. */
  hue: number;
}

export const COINS: Coin[] = [
  {
    symbol: 'BMTH',
    name: 'Brightmoth',
    seed: 11,
    price: 4.562,
    decimals: 3,
    cap: '$2.41B',
    hue: 262,
  },
  {
    symbol: 'FNNL',
    name: 'Fennelcoin',
    seed: 23,
    price: 1286.4,
    decimals: 2,
    cap: '$18.7B',
    hue: 150,
  },
  {
    symbol: 'SRRL',
    name: 'Sorrel',
    seed: 37,
    price: 0.6431,
    decimals: 4,
    volatility: 0.009,
    cap: '$904M',
    hue: 12,
  },
  {
    symbol: 'MPTL',
    name: 'Moonpetal',
    seed: 41,
    price: 38.92,
    decimals: 2,
    cap: '$3.12B',
    hue: 300,
  },
  {
    symbol: 'PDLS',
    name: 'Puddlestone',
    seed: 53,
    price: 0.0384,
    decimals: 4,
    volatility: 0.011,
    cap: '$212M',
    hue: 200,
  },
  {
    symbol: 'SLLT',
    name: 'Saltlight',
    seed: 67,
    price: 0.2219,
    decimals: 4,
    volatility: 0.008,
    cap: '$377M',
    hue: 180,
  },
];

export const coinOf = (symbol: string | undefined) =>
  COINS.find(coin => coin.symbol === symbol);

/** The exchange's fee, as a share of what an order comes to. */
export const FEE = 0.001;
