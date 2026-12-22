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
import {
  createCartStore,
  formatMoney,
  type CartLine,
} from './blocks/store-kit';
import { api } from './api';
import { SEED_ORDERS } from './data/orders';
import { findPiece, madeOf, type Piece } from './data/products';
import {
  cardInUse,
  giftCards,
  isGiftCard,
  issueCard,
  spendCard,
} from './gifts';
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

/** Keeps this many of a line back for a swap, or lets them go again. */
export const holdStock = (id: string, count: number) => {
  const counts = sold.get();
  sold.set({ ...counts, [id]: Math.max((counts[id] ?? 0) + count, 0) });
};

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

/** Puts an order's pieces in the bag again, those still in stock and at today's price. */
export const buyAgain = (order: Order) => {
  for (const line of order.lines) {
    const piece = findPiece(line.productId);
    const { color = '', size = '' } = line.data ?? {};
    const max = piece ? left(sold.get(), piece, color, size) : 0;
    if (piece && max > 0) bag.add({ ...line, price: piece.price, max });
  }
};

export const findOrder = orders.order;

/** The order with this number, if it was placed with this email. */
export function orderFor(id: string, email: string): Order | undefined {
  const order = findOrder(id.trim().toUpperCase());
  return order?.email.toLowerCase() === email.trim().toLowerCase()
    ? order
    : undefined;
}

/** The orders a signed-in shopper sees: the ones under their email address. */
export const ordersOf = (email: string): Order[] =>
  orders
    .orders()
    .filter(order => order.email.toLowerCase() === email.toLowerCase());

const stockProblem = (line: CartLine) => {
  if (isGiftCard(line)) return [];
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

/** Makes the card a gift line paid for, and emails it to whoever it is for. */
const sendCard = async (line: CartLine, from: string) => {
  const { to = '', name = '', note = '', on = '' } = line.data ?? {};
  const code = issueCard(line.price);
  await api
    .giftCard({
      to,
      subject: `${from} sent you a Hemlark gift card`,
      text: `For ${name}: ${formatMoney(line.price)} to spend at Hemlark. ${note ? `“${note}” ` : ''}Your code is ${code}. A real shop would send this on ${on}. This one is a demo, so it is here already and buys nothing real.`,
      link: '/gift-cards',
    })
    // The card is made and paid for whether or not its email goes.
    .catch(() => undefined);
};

/** Places an order: checks the stock, takes the payment, then takes what sold off the shelf. */
export const placeOrder: PlaceOrder = async draft => {
  const problems = draft.lines.flatMap(stockProblem);
  // The card may have been spent in another tab since the page was drawn.
  const code = draft.data?.giftCard ?? '';
  const credit = draft.totals.credit ?? 0;
  if (credit > (giftCards.get()[code] ?? 0)) {
    problems.push({
      message: 'That gift card has less on it now. Take it off and try again.',
    });
  }
  if (problems.length > 0) return { ok: false, problems };
  const result = await orders.placeOrder(draft);
  if (result.ok) {
    spendCard(code, credit);
    cardInUse.set('');
    const counts = { ...sold.get() };
    for (const line of draft.lines) {
      if (isGiftCard(line)) {
        void sendCard(line, draft.address.firstName);
        continue;
      }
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
