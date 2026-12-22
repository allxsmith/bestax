// The demo account's past orders. Their dates count back from today, so the
// newest is always on its way and the oldest always at the mender.
import type { Order } from '../blocks/checkout';
import type { CartLine } from '../blocks/store-kit';
import { findPiece } from './products';
import {
  FREE_SHIPPING_OVER,
  STANDARD_SHIPPING,
  TAX_RATE,
  daysFrom,
  standardArrival,
  workingDaysFrom,
} from './store';

const line = (id: string, color: string, size: string): CartLine => {
  const piece = findPiece(id);
  if (!piece) throw new Error(`No piece called ${id}`);
  return {
    id: `${id}:${color}:${size}`,
    productId: id,
    name: piece.name,
    price: piece.price,
    quantity: 1,
    details: [`${color} · ${size}`],
    data: { color, size },
  };
};

function past(
  id: string,
  daysAgo: number,
  lines: CartLine[],
  data?: Record<string, string>
): Order {
  const placed = daysFrom(new Date(), -daysAgo);
  const subtotal = lines.reduce((sum, each) => sum + each.price, 0);
  const shipping = subtotal >= FREE_SHIPPING_OVER ? 0 : STANDARD_SHIPPING;
  const tax = Math.round(subtotal * TAX_RATE);
  return {
    id,
    placedAt: placed.toISOString(),
    email: 'demo@example.com',
    address: {
      firstName: 'Avery',
      lastName: 'Okonjo',
      street: '48 Tanner Street, Apt 3B',
      city: 'Juniper Flats',
      region: 'OR',
      postal: '97488',
      phone: '(555) 014-2290',
    },
    lines,
    totals: {
      count: lines.length,
      subtotal,
      discount: 0,
      shipping,
      tax,
      total: subtotal + shipping + tax,
    },
    shipping: {
      id: 'standard',
      label: 'Standard',
      arrives: standardArrival(placed),
    },
    payment: { lastFour: '0000' },
    data,
  };
}

/** The days since an order was placed that has shipped and lands on the next working day. */
function onTheRoad() {
  const now = new Date();
  let daysAgo = 1;
  while (workingDaysFrom(daysFrom(now, -daysAgo), 3) > now) daysAgo += 1;
  return daysAgo;
}

export const SEED_ORDERS: Order[] = [
  past('HL-24816', onTheRoad(), [
    line('fieldwork-overshirt', 'Clay', 'M'),
    line('brackenrib-crew-knit', 'Cream', 'S'),
    line('fisherman-beanie', 'Rust', 'One size'),
  ]),
  past('HL-23960', 17, [line('linen-day-dress', 'Sky', 'S')]),
  past('HL-22411', 288, [line('quarry-chore-jacket', 'Fern', 'L')], {
    repair: 'Torn pocket corner, being mended',
  }),
];
