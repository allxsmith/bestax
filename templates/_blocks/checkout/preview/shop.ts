import {
  createDemoInbox,
  createMockOrders,
  orderReceipt,
} from './blocks/checkout';
import { createCartStore } from './blocks/store-kit';

// An invented tea shop. Every name, price and code is made up.
export const cart = createCartStore('checkout-preview-cart');
export const inbox = createDemoInbox('checkout-preview-inbox', {
  onReset: () => {
    orders.clear();
    cart.clear();
    fillCart();
  },
});

export const orders = createMockOrders({
  key: 'checkout-preview-orders',
  prefix: 'TK',
  first: 1042,
  receipt: order =>
    orderReceipt(order, {
      store: 'Tinker & Kettle',
      note: order.data?.spot
        ? `We'll leave it: ${order.data.spot}.`
        : undefined,
    }),
  send: inbox.send,
});

export function fillCart() {
  cart.add({
    id: 'smoke',
    productId: 'smoke',
    name: 'Harbor Smoke',
    price: 1800,
    details: ['Black tea, 100 g tin'],
    data: { color: '#7a4a2b' },
  });
  cart.add({
    id: 'meadow',
    productId: 'meadow',
    name: 'Meadow Green',
    price: 2200,
    quantity: 2,
    details: ['Green tea, 100 g tin'],
    data: { color: '#5c8a55' },
  });
}
