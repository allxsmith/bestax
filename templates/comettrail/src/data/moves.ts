// Demo dollars and coins that came in or went out, and the rules for both.
// Every address here is made up, and says so in its own words, so nobody can
// take one for the address of a real coin.
import { COINS, coinOf, type Coin } from './coins';
import { isToday } from './days';

/** The symbol of the demo dollars, beside the coins'. */
export const DDLR = 'DDLR';

export interface Move {
  id: string;
  kind: 'deposit' | 'withdrawal';
  /** A coin's symbol, or DDLR. */
  symbol: string;
  /** What came in, or what left with the fee in it. */
  amount: number;
  /** What sending it cost, in the same coin. */
  fee: number;
  /** What the amount was worth in demo dollars at the time. */
  worth: number;
  /** Where a withdrawal went. */
  to?: string;
  /** The day, as "2026-12-18". */
  when: string;
  /** For one the seed made, how many days back that is. */
  back?: number;
  /** The moment, for one made here, so a day's own keep their order. */
  at?: number;
}

/** What sending a coin costs, as a share of it. Demo dollars go free. */
export const SEND_FEE = 0.0025;
export const SEND_FEE_TEXT = '0.25%';

/** The most a day may send out, in demo dollars, before the fee. */
export const DAY_LIMIT = 5000;

/** The most that one pretend deposit of demo dollars brings. */
export const MOST_IN = 10000;

/** What a pretend deposit of each coin brings. */
export const ARRIVES: Record<string, number> = {
  BMTH: 50,
  FNNL: 0.2,
  SRRL: 300,
  MPTL: 5,
  PDLS: 5000,
  SLLT: 1000,
};

const start = ({ symbol }: Pick<Coin, 'symbol'>) =>
  `demo-${symbol.toLowerCase()}-`;

/** The demo account's own address for a coin. */
export const addressOf = (coin: Pick<Coin, 'symbol'>) =>
  `${start(coin)}casey-7k2m-not-real`;

/** The customer's other wallet, which a withdrawal can go to. */
export const otherWallet = (coin: Pick<Coin, 'symbol'>) =>
  `${start(coin)}drawer-3f8r-not-real`;

export const addressStart = start;

/** What's wrong with an address to send to, if anything. */
export function addressProblem(
  coin: Pick<Coin, 'symbol'>,
  address: string
): string | undefined {
  const text = address.trim();
  if (!text) return 'Enter an address.';
  if (!text.startsWith(start(coin)))
    return `Make one up that starts ${start(coin)}. A real address is never taken here.`;
  if (!/^[a-z0-9-]+$/.test(text) || text.length < start(coin).length + 4)
    return 'Add a few more letters and numbers after that.';
  if (text === addressOf(coin)) return 'That is this wallet’s own address.';
  return undefined;
}

export const DEMO_BANK = 'My demo bank account';

/** What has gone out today, in demo dollars. */
export const sentToday = (moves: Move[]) =>
  moves
    .filter(({ kind, when }) => kind === 'withdrawal' && isToday(when))
    .reduce((sum, { worth }) => sum + worth, 0);

/** How many of a coin the day's own moves brought, less what they sent. */
export const movedToday = (moves: Move[], symbol: string) =>
  moves
    .filter(move => isToday(move.when) && move.symbol === symbol)
    .reduce(
      (sum, { kind, amount }) => sum + (kind === 'deposit' ? amount : -amount),
      0
    );

/** What those coins were worth as they moved, demo dollars left out. */
export const movedWorthToday = (moves: Move[]) =>
  moves
    .filter(({ when, symbol }) => isToday(when) && symbol !== DDLR)
    .reduce(
      (sum, { kind, worth }) => sum + (kind === 'deposit' ? worth : -worth),
      0
    );

/** The coin an address in the browser asks for: "?coin=SRRL". */
export const askedCoin = (symbol: string | null) =>
  coinOf(symbol ?? undefined) ?? COINS[0];
