// What an order comes to once the fee is on it: the same sums the ticket in
// the app does.
import { FEE } from './coins';

/** The fee as a page writes it: "0.10%". */
export const FEE_TEXT = `${(FEE * 100).toFixed(2)}%`;

/** `dollars` spent on a coin, fee included: the coins it buys, and the fee. */
export function buying(dollars: number, price: number) {
  const coins = dollars / (price * (1 + FEE));
  return { coins, worth: coins * price, fee: coins * price * FEE };
}

/** `dollars`' worth of a coin sold: the coins, the fee, and what's left. */
export function selling(dollars: number, price: number) {
  return {
    coins: dollars / price,
    fee: dollars * FEE,
    left: dollars * (1 - FEE),
  };
}
