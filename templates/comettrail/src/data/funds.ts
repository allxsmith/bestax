// What can still be spent: the balance, less what open orders hold.
import { FEE, wholeCoins } from './coins';
import { isToday } from './days';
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
  wholeCoins(
    openOrders(funds)
      .filter(order => order.side === 'sell' && order.symbol === symbol)
      .reduce((left, { amount }) => left - amount, funds.coins[symbol] ?? 0)
  );

/**
 * What the day's own orders put into coins, less what they took out. The rest
 * of a day's change is what the coins themselves did.
 */
export const spentToday = ({ orders }: Funds) =>
  orders
    .filter(({ status, when }) => status === 'filled' && isToday(when))
    .reduce(
      (sum, { side, price, amount }) =>
        sum + price * amount * (side === 'buy' ? 1 + FEE : FEE - 1),
      0
    );

/** How many of a coin the day's own orders added. */
export const boughtToday = ({ orders }: Funds, symbol: string) =>
  orders
    .filter(
      order =>
        order.status === 'filled' &&
        isToday(order.when) &&
        order.symbol === symbol
    )
    .reduce(
      (sum, { side, amount }) => sum + (side === 'buy' ? amount : -amount),
      0
    );
