// What the shop keeps in this browser: the bag, the saved pieces, the orders
// placed, what those took out of stock, and the reviews written here.
import {
  createMockOrders,
  orderReceipt,
  type Order,
  type PlaceOrder,
} from './blocks/checkout';
import type { Review } from './blocks/reviews';
import { createBrowserStore } from './blocks/saved-items';
import { createCartStore, type CartLine } from './blocks/store-kit';
import { api } from './api';
import { SEED_ORDERS } from './data/orders';
import { findPiece, madeOf, type Piece } from './data/products';
import { createKept, useKept } from './list';

export const bag = createCartStore('hemlark-bag');

/** Saved pieces, by id. The demo starts with three, so the page has something on it. */
export const savedPieces = createBrowserStore('hemlark-saved', [
  'brackenrib-crew-knit',
  'longmere-wool-coat',
  'pleated-midi-skirt',
]);

/** What a bag line is of: the piece, its color and its size. */
export const lineId = (id: string, color: string, size: string) =>
  `${id}:${color}:${size}`;

/** How many of each line have sold here, by `lineId`. */
const sold = createKept<Record<string, number>>('hemlark-sold', held =>
  typeof held === 'object' && held !== null
    ? Object.fromEntries(
        Object.entries(held).filter(
          (entry): entry is [string, number] => typeof entry[1] === 'number'
        )
      )
    : {}
);

const left = (
  counts: Record<string, number>,
  piece: Piece,
  color: string,
  size: string
) =>
  Math.max(
    madeOf(piece, color, size) - (counts[lineId(piece.id, color, size)] ?? 0),
    0
  );

/** How many are left of a piece in a color and a size, less what was ordered here. */
export function useStock() {
  const counts = useKept(sold);
  return (piece: Piece, color: string, size: string) =>
    left(counts, piece, color, size);
}

/** Whether any size of a piece is left, in one color or in all of them. */
export function useInStock() {
  const stock = useStock();
  return (piece: Piece, color?: string) =>
    piece.colors
      .filter(each => color === undefined || each.name === color)
      .some(each =>
        piece.sizes.some(size => stock(piece, each.name, size) > 0)
      );
}

const FEW = 3;

/** Whether a piece is running out: some are left, but only a few of any size. */
export function useRunningLow() {
  const stock = useStock();
  return (piece: Piece) => {
    const counts = piece.colors.flatMap(({ name }) =>
      piece.sizes.map(size => stock(piece, name, size))
    );
    const most = Math.max(...counts);
    return most > 0 && most <= FEW;
  };
}

const orders = createMockOrders({
  key: 'hemlark-orders',
  prefix: 'HL',
  seed: SEED_ORDERS,
  receipt: order =>
    orderReceipt(order, { store: 'Hemlark', link: `/order/${order.id}` }),
  send: api.receipt,
});

export const findOrder = orders.order;

/** The orders a signed-in shopper sees: the ones under their email address. */
export const ordersOf = (email: string): Order[] =>
  orders
    .orders()
    .filter(order => order.email.toLowerCase() === email.toLowerCase());

const stockProblem = (line: CartLine) => {
  const piece = findPiece(line.productId);
  const { color = '', size = '' } = line.data ?? {};
  const count = piece ? left(sold.get(), piece, color, size) : 0;
  if (count >= line.quantity) return [];
  const what = `${line.name} in ${color}, ${size}`;
  return [
    {
      message: count
        ? `Only ${String(count)} left of the ${what}. Go back to your bag to change it.`
        : `The ${what} has sold out. Go back to your bag to take it off.`,
    },
  ];
};

/** Places an order: checks the stock, takes the payment, then takes what sold off the shelf. */
export const placeOrder: PlaceOrder = async draft => {
  const problems = draft.lines.flatMap(stockProblem);
  if (problems.length > 0) return { ok: false, problems };
  const result = await orders.placeOrder(draft);
  if (result.ok) {
    const counts = { ...sold.get() };
    for (const line of draft.lines) {
      counts[line.id] = (counts[line.id] ?? 0) + line.quantity;
    }
    sold.set(counts);
  }
  return result;
};

export interface OwnReview extends Review {
  piece: string;
  /** How they said it fits: 0 small, 1 true to size, 2 large. */
  fit?: number;
}

/** The reviews written in this browser, the newest first. */
export const ownReviews = createKept<OwnReview[]>('hemlark-reviews', held =>
  Array.isArray(held)
    ? (held as (Partial<OwnReview> | null)[]).filter(
        (each): each is OwnReview =>
          typeof each?.piece === 'string' &&
          typeof each.title === 'string' &&
          typeof each.text === 'string' &&
          typeof each.date === 'string' &&
          typeof each.stars === 'number'
      )
    : []
);
