/**
 * The store kit: what the store blocks share, and nothing a visitor sees on
 * its own. Money written out (`formatMoney`), a price with its sale
 * (`Price`), what a product and a variant are, and the cart: a store kept in
 * the browser (`createCartStore`) with the hook that reads it (`useCart`).
 */
import { useMemo, useSyncExternalStore } from 'react';
import { Span, Strong } from '@allxsmith/bestax-bulma';
import {
  cartCount,
  cartSubtotal,
  type CartState,
  type CartStore,
} from './cart';
import { formatMoney, type MoneyOptions } from './money';

export {
  MAX_QUANTITY,
  cartCount,
  cartSubtotal,
  cartTotals,
  createCartStore,
  parseCart,
  type CartLine,
  type CartState,
  type CartStore,
  type CartTotals,
  type CartTotalsOptions,
} from './cart';
export { formatMoney, type MoneyOptions } from './money';
export type { Product, ProductColor, Variant } from './types';

/** The cart as a component reads it: its lines, with the two sums every page shows. */
export interface Cart extends CartState {
  /** How many things are in it, counting each line's quantity. */
  count: number;
  /** What its lines come to, in the currency's smallest unit. */
  subtotal: number;
}

/** The cart in `store`, read again whenever it changes, here or in another tab. */
export function useCart(store: CartStore): Cart {
  const state = useSyncExternalStore(
    store.subscribe,
    store.getState,
    store.getServerState
  );
  return useMemo(
    () => ({
      ...state,
      count: cartCount(state),
      subtotal: cartSubtotal(state),
    }),
    [state]
  );
}

/** The words a price says to a screen reader, for another language. */
export interface PriceLabels {
  /** Before a sale price, such as "Now". */
  now?: string;
  /** Before the price it replaced, such as "Was". */
  was?: string;
}

/**
 * A price. With `was`, the price is a sale's: it turns to the danger color
 * beside the old one, struck through, and a screen reader hears which is
 * which.
 */
export function Price({
  amount,
  was,
  size,
  money,
  labels,
}: {
  /** The price, in the currency's smallest unit. */
  amount: number;
  /** The price before a sale. One no higher than `amount` is no sale, and is left out. */
  was?: number;
  /** `large` for a product's own page. */
  size?: 'large';
  /** The currency and how to write it. */
  money?: MoneyOptions;
  labels?: PriceLabels;
}) {
  const sale = was !== undefined && was > amount;
  return (
    <Span
      textWeight="semibold"
      textSize={size === 'large' ? '4' : undefined}
      style={{ whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}
    >
      {sale ? (
        <>
          <Span visibility="sr-only">{labels?.now ?? 'Now'} </Span>
          <Span textColor="danger" colorShade="on-scheme">
            {formatMoney(amount, money)}
          </Span>{' '}
          <Span visibility="sr-only">{labels?.was ?? 'Was'} </Span>
          <Span
            textWeight="normal"
            textColor="grey"
            textSize={size === 'large' ? '6' : '7'}
          >
            <s>{formatMoney(was, money)}</s>
          </Span>
        </>
      ) : (
        <Strong>{formatMoney(amount, money)}</Strong>
      )}
    </Span>
  );
}
