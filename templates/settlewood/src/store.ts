/**
 * The cart, the demo's orders and its inbox. Nothing here charges, books or
 * sends anything: orders and messages stay in the visitor's browser.
 */
import {
  createDemoInbox,
  createMockOrders,
  orderReceipt,
  type Order,
} from './blocks/checkout';
import { createCartStore, type CartLine } from './blocks/store-kit';
import { STORE, TAKE_AWAY, type Extra } from './data';
import { DEFAULT, fabricName, partsOf, priceOf, type Config } from './sofa';

/** An order placed before the visitor came, so the confirmation has a page to show. */
const PLACED: Order = {
  id: 'SW-2086',
  placedAt: '2026-12-18T16:20:00.000Z',
  email: 'mira.solberg@example.com',
  address: {
    firstName: 'Mira',
    lastName: 'Solberg',
    street: '48 Tanner Street, Apt 3B',
    city: 'Juniper Flats',
    region: 'OR',
    postal: '97488',
    phone: '(555) 014-2290',
  },
  lines: [
    {
      id: 'sofa:sofa:oat:oak',
      productId: 'sofa',
      name: 'The Settlewood Sofa',
      price: 239000,
      quantity: 1,
      details: partsOf(DEFAULT),
      data: { ...DEFAULT },
    },
  ],
  totals: {
    count: 1,
    subtotal: 239000,
    discount: 0,
    shipping: 0,
    tax: 19120,
    total: 258120,
  },
  shipping: { id: 'white-glove', label: 'White-glove delivery' },
  payment: { lastFour: '0000' },
  data: { delivery: 'Thursday, January 14, 8:00 AM to 10:00 AM' },
};

export const cart = createCartStore('settlewood-cart');

const receipt = (order: Order) =>
  orderReceipt(order, {
    store: STORE.name,
    link: `/order/${order.id}`,
    note: order.data?.delivery
      ? `We'll bring it on ${order.data.delivery}.`
      : undefined,
  });

export const inbox = createDemoInbox('settlewood-inbox', {
  onReset: () => {
    orders.clear();
    cart.clear();
    inbox.send(receipt(PLACED));
  },
});

export const orders = createMockOrders({
  key: 'settlewood-orders',
  prefix: 'SW',
  first: 2087,
  seed: [PLACED],
  receipt,
  send: inbox.send,
});

/** Whether there is a sofa in the cart, for the old one to leave as it comes. */
export const hasSofa = (lines: CartLine[]) =>
  lines.some(line => line.productId === 'sofa');

/** Answers the page viewer, with the sample order's receipt there on a first visit. */
export function startDemo() {
  inbox.start();
  // Taking the old sofa away is part of bringing a new one.
  const tidy = () => {
    const { lines } = cart.getState();
    if (lines.some(line => line.id === TAKE_AWAY.id) && !hasSofa(lines))
      setTakeAway(false);
  };
  cart.subscribe(tidy);
  tidy();
  try {
    if (localStorage.getItem('settlewood-visited')) return;
    localStorage.setItem('settlewood-visited', 'yes');
  } catch {
    // Storage is blocked, so each visit is a first one.
  }
  inbox.send(receipt(PLACED));
}

export function addSofa(config: Config, quantity = 1) {
  cart.add({
    id: `sofa:${config.size}:${config.fabric}:${config.legs}`,
    productId: 'sofa',
    name: 'The Settlewood Sofa',
    price: priceOf(config),
    quantity,
    max: 6,
    details: partsOf(config),
    data: { ...config },
  });
}

/** An extra in the cart. The ottoman is made in the fabric and legs picked. */
export function addExtra(extra: Extra, config: Config) {
  const matches = extra.color === undefined;
  cart.add({
    id: matches ? `${extra.id}:${config.fabric}:${config.legs}` : extra.id,
    productId: extra.id,
    name: extra.name,
    price: extra.price,
    details: matches
      ? [fabricName(config.fabric), partsOf(config)[2]]
      : [extra.note],
    data: matches ? { fabric: config.fabric, legs: config.legs } : undefined,
  });
}

export function setTakeAway(on: boolean) {
  if (!on) return cart.remove(TAKE_AWAY.id);
  if (cart.getState().lines.some(line => line.id === TAKE_AWAY.id)) return;
  cart.add({
    id: TAKE_AWAY.id,
    productId: TAKE_AWAY.id,
    name: TAKE_AWAY.name,
    price: TAKE_AWAY.price,
    max: 1,
    details: ['On the same visit'],
  });
}
