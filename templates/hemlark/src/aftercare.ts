// What happens to a piece after it arrives: the returns and the repairs
// started here, kept in this browser. A real store keeps them on its server.
import { amountDue, type Order } from './blocks/checkout';
import type { CartLine } from './blocks/store-kit';
import { TAX_RATE, daysFrom } from './data/store';
import { isGiftCard } from './gifts';
import { createKept } from './list';

export interface ReturnLine {
  /** The order's line, by its id. */
  line: string;
  why: string;
  /** The line sent in its place, by `lineId`. Left out, it is refunded. */
  swap?: string;
}

export interface Return {
  id: string;
  order: string;
  startedAt: string;
  lines: ReturnLine[];
  /** What comes back, in cents. */
  refund: number;
  refundTo: 'card' | 'credit';
  send: 'label' | 'code';
}

export interface Repair {
  id: string;
  bookedAt: string;
  email: string;
  /** What it is, with its color and size where they are known. */
  piece: string;
  what: string;
  text: string;
  look: 'hide' | 'show';
  address: string;
}

const listOf =
  <T>(...keys: (keyof T)[]) =>
  (held: unknown): T[] =>
    Array.isArray(held)
      ? (held as (T | null)[]).filter(
          (each): each is T =>
            each !== null && keys.every(key => Boolean(each?.[key]))
        )
      : [];

export const returns = createKept(
  'hemlark-returns',
  listOf<Return>('id', 'order', 'startedAt', 'lines')
);
/** The demo account's repair, booked yesterday. */
const BOOKED: Repair[] = [
  {
    id: 'M-3106',
    bookedAt: daysFrom(new Date(), -1).toISOString(),
    email: 'demo@example.com',
    piece: 'Everyday Heavy Tee, Ink · M',
    what: 'Seam',
    text: 'The left side seam has opened. About two inches.',
    look: 'hide',
    address: '48 Tanner Street, Apt 3B, Juniper Flats, OR 97488',
  },
];

export const repairs = createKept<Repair[]>('hemlark-repairs', held =>
  Array.isArray(held)
    ? listOf<Repair>('id', 'bookedAt', 'email', 'piece')(held)
    : BOOKED
);

/** The next number after the ones there are: `R-5082`, then `R-5083`. */
export const nextId = (
  prefix: string,
  first: number,
  held: readonly { id: string }[]
) =>
  `${prefix}-${String(
    held.reduce(
      (top, each) => Math.max(top, Number(each.id.split('-').pop()) || 0),
      first - 1
    ) + 1
  )}`;

/** The lines of an order that can go back: a gift card can't. */
export const returnable = (order: Order) =>
  order.lines.filter(line => !isGiftCard(line));

/** What a line cost once its share of the discount is off, and the tax on that. */
export function paidFor(order: Order, line: CartLine) {
  const full = line.price * line.quantity;
  const { subtotal, discount } = order.totals;
  const goods = Math.round(full * (subtotal ? 1 - discount / subtotal : 1));
  return { goods, tax: Math.round(goods * TAX_RATE) };
}

/** Where a refund goes: no more to the card than it paid, and the rest as store credit. */
export function splitRefund(
  order: Order,
  refund: number,
  refundTo: Return['refundTo']
) {
  const card =
    refundTo === 'card' ? Math.min(refund, amountDue(order.totals)) : 0;
  return { card, credit: refund - card };
}
