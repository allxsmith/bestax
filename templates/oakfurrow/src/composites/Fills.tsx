// Fills the orders that wait, as the clock's prices reach theirs. The demo's
// clock runs in the page, so this does too: a server that knows its own
// prices fills them itself, and the page only hears of it.
import { useEffect, useRef } from 'react';
import { useRevalidator } from 'react-router';
import { useLive } from '../blocks/live-data';
import { quoteAt } from '../blocks/market-data';
import { money } from '../blocks/fintech-kit';
import { brokerApi, type WaitingOrder } from '../api';
import { isReached } from '../data/seed';
import { stockOf, writeShares } from '../data/stocks';

export function Fills({
  waiting,
  onFill,
}: {
  waiting: WaitingOrder[];
  /** Told of every order one price filled, together. */
  onFill: (text: string) => void;
}) {
  const { tick } = useLive();
  const { revalidate } = useRevalidator();
  // The tick each order was last asked for at, and Infinity until it's
  // answered: one that's refused is asked for again at the next price.
  const askedRef = useRef(new Map<string, number>());
  useEffect(() => {
    const asked = askedRef.current;
    const reached = waiting.flatMap(order => {
      const stock = stockOf(order.symbol);
      // Kept from before the app stopped listing it.
      if (!stock || (asked.get(order.id) ?? -1) >= tick) return [];
      const { price } = quoteAt(stock, tick);
      return isReached(order, price) ? [{ ...order, price }] : [];
    });
    if (!reached.length) return;
    for (const { id } of reached) asked.set(id, Infinity);
    void Promise.all(
      reached.map(({ id, price }) =>
        brokerApi.fill(id, price).then(
          () => true,
          // Canceled a moment before, or filled by another tab: the list says
          // so once it's read again.
          () => false
        )
      )
    ).then(async filled => {
      const done = reached.filter((_, at) => filled[at]);
      if (done.length) {
        onFill(
          done
            .map(
              ({ side, shares, symbol, price }) =>
                `An order reached its price: ${side === 'buy' ? 'bought' : 'sold'} ${writeShares(shares)} ${symbol} at ${money(price)}.`
            )
            .join(' ')
        );
      }
      await revalidate();
      reached.forEach(({ id }, at) => {
        // A reset brings the first orders back under the ids they had.
        asked.set(id, filled[at] ? -1 : tick);
      });
    });
  }, [waiting, tick, revalidate, onFill]);
  return null;
}
