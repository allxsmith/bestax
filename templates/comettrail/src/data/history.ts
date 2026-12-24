// Everything that moved in the account, from the orders that filled, the
// deposits and withdrawals, and the card's cashback, as one list.
import { formatPrice } from '../blocks/market-data';
import { money } from '../blocks/fintech-kit';
import type { Cashback, ExchangeState } from './seed';
import { FEE, coinOf, writeCoins } from './coins';
import { isToday } from './days';
import { DDLR } from './moves';

export type Kind = 'trade' | 'in' | 'out' | 'cashback';

export interface Entry {
  id: string;
  kind: Kind;
  icon: string;
  what: string;
  detail: string;
  /** Signed, with its unit: "+50 BMTH". */
  amount: string;
  isIn: boolean;
  status: string;
  /** The coin it's about, or DDLR. */
  symbol: string;
  when: string;
  at: number;
}

const write = (amount: number, symbol: string) =>
  symbol === DDLR ? money(amount) : `${writeCoins(amount)} ${symbol}`;

/** The newest first. */
export function historyOf(
  { orders, moves }: Pick<ExchangeState, 'orders' | 'moves'>,
  cashback: Cashback[]
): Entry[] {
  const trades = orders
    .filter(({ status }) => status === 'filled')
    .map(({ id, side, symbol, amount, price, when, at = 0 }): Entry => {
      const coin = coinOf(symbol);
      const paid = price * amount * (side === 'buy' ? 1 + FEE : 1 - FEE);
      return {
        id,
        kind: 'trade',
        icon: 'right-left',
        what: side === 'buy' ? 'Bought' : 'Sold',
        detail: `${writeCoins(amount)} ${symbol} at $${
          coin ? formatPrice(coin, price) : price
        }`,
        amount: `${side === 'buy' ? '−' : '+'}${money(paid)}`,
        isIn: side === 'sell',
        status: 'Filled',
        symbol,
        when,
        at,
      };
    });
  const moved = moves.map(
    ({ id, kind, symbol, amount, fee, to, when, at = 0 }): Entry => {
      const isIn = kind === 'deposit';
      const name = coinOf(symbol)?.name ?? 'Demo dollars';
      const cost = fee > 0 ? `, fee ${write(fee, symbol)}` : '';
      return {
        id,
        kind: isIn ? 'in' : 'out',
        icon: isIn ? 'arrow-down' : 'arrow-up',
        what: isIn ? 'Deposited' : 'Withdrew',
        detail: isIn ? name : `${name} to ${to}${cost}`,
        amount: `${isIn ? '+' : '−'}${write(amount, symbol)}`,
        isIn,
        // A withdrawal lands the day after it's sent.
        status: isIn || !isToday(when) ? 'Arrived' : 'On its way',
        symbol,
        when,
        at,
      };
    }
  );
  const back = cashback.map(
    ({ id, title, when, coins, symbol, spent }): Entry => ({
      id,
      kind: 'cashback',
      icon: 'coins',
      what: 'Cashback',
      detail: `${title}, ${money(spent)}`,
      amount: `+${coins} ${symbol}`,
      isIn: true,
      status: 'Arrived',
      symbol,
      when,
      at: 0,
    })
  );
  return [...moved, ...trades, ...back].sort(
    (a, b) => b.when.localeCompare(a.when) || b.at - a.at
  );
}

const cell = (text: string) =>
  // A cell that starts with a sign is quoted as words, so a spreadsheet
  // doesn't read it as a sum.
  `"${(/^[=+@-]/.test(text) ? `'${text}` : text).replace(/"/g, '""')}"`;

/** The list as a CSV file's text. */
export const historyCsv = (entries: Entry[]) =>
  [
    ['Day', 'What', 'Detail', 'Amount', 'Status'],
    ...entries.map(({ when, what, detail, amount, status }) => [
      when,
      what,
      detail,
      amount.replace('−', '-'),
      status,
    ]),
  ]
    .map(row => row.map(cell).join(','))
    .join('\r\n');
