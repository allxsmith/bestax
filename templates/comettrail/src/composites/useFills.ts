// Fills open orders as the clock takes a price to their limit, as a real
// exchange's own engine would.
import { useEffect, useRef } from 'react';
import { useRevalidator } from 'react-router';
import { useLive } from '../blocks/live-data';
import { priceAt } from '../blocks/market-data';
import { exchangeApi, type Order } from '../api';
import { coinOf } from '../data/coins';

export function useFills(orders: Order[]) {
  const { tick } = useLive();
  const { revalidate } = useRevalidator();
  // The orders a fill is on its way for, so none is asked for twice.
  const askedRef = useRef(new Set<string>());
  useEffect(() => {
    const open = orders.filter(({ status }) => status === 'open');
    for (const id of askedRef.current) {
      if (!open.some(order => order.id === id)) askedRef.current.delete(id);
    }
    for (const { id, symbol, side, price } of open) {
      const coin = coinOf(symbol);
      if (!coin || askedRef.current.has(id)) continue;
      const now = priceAt(coin, tick);
      if (side === 'buy' ? now > price : now < price) continue;
      askedRef.current.add(id);
      exchangeApi.fill(id).then(revalidate, () => askedRef.current.delete(id));
    }
  }, [orders, tick, revalidate]);
}
