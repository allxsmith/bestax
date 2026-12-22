// What can still be spent: the balance, less what open orders hold.
import { FEE } from './coins';
import type { ExchangeState } from './seed';

type Funds = Pick<ExchangeState, 'cash' | 'coins' | 'orders'>;

const openOrders = ({ orders }: Funds) =>
  orders.filter(({ status }) => status === 'open');

/** Demo dollars no open buy is holding. */
export const freeCash = (funds: Funds) =>
  openOrders(funds)
    .filter(({ side }) => side === 'buy')
    .reduce(
      (left, { price, amount }) => left - price * amount * (1 + FEE),
      funds.cash
    );

/** Coins no open sell is holding. */
export const freeCoins = (funds: Funds, symbol: string) =>
  openOrders(funds)
    .filter(order => order.side === 'sell' && order.symbol === symbol)
    .reduce((left, { amount }) => left - amount, funds.coins[symbol] ?? 0);
