/**
 * A stand-in for the store's server: it takes an order, declines the test
 * card that declines, keeps what was placed in the browser, and writes the
 * receipt the store would have sent. A real store replaces `placeOrder` with
 * a request, and needs nothing else here.
 */
import { formatMoney, type MoneyOptions } from '../store-kit';
import { formatCardNumber, TEST_CARDS } from '../test-card-field';
import {
  amountDue,
  type CheckoutDraft,
  type Order,
  type PlaceOrder,
} from './types';

/** A message for the page viewer's inbox, before it's numbered and dated. */
export interface OutgoingMessage {
  channel: 'email' | 'sms';
  to: string;
  subject: string;
  text: string;
  /** A path in the app, which the inbox opens. */
  link?: string;
}

const read = (key: string): unknown[] | undefined => {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
    return Array.isArray(saved) ? saved : [];
  } catch (error) {
    // Storage holding something else is an empty list. Storage that is
    // blocked is none at all, and what was kept in memory stands.
    return error instanceof SyntaxError ? [] : undefined;
  }
};

interface MockOrderMeta {
  /** Bumped on every `clear()` so in-flight orders from before a reset are dropped. */
  epoch: number;
  /** Highest order number ever issued, so numbers never repeat after `clear()`. */
  lastId: number;
}

/** A tiny metadata record shared across tabs (or held in memory if storage is blocked). */
function createMeta(key: string, initialLastId: number) {
  let memory: MockOrderMeta = { epoch: 0, lastId: initialLastId };
  let unsaved = false;
  const get = (): MockOrderMeta => {
    if (!unsaved) {
      try {
        const raw = localStorage.getItem(key);
        if (raw) {
          const parsed: unknown = JSON.parse(raw);
          if (
            typeof parsed === 'object' &&
            parsed !== null &&
            typeof (parsed as MockOrderMeta).epoch === 'number' &&
            typeof (parsed as MockOrderMeta).lastId === 'number'
          ) {
            memory = parsed as MockOrderMeta;
          }
        }
      } catch {
        // Storage blocked or malformed; keep in-memory copy.
      }
    }
    return memory;
  };
  const set = (next: MockOrderMeta) => {
    memory = next;
    try {
      localStorage.setItem(key, JSON.stringify(next));
      unsaved = false;
    } catch {
      unsaved = true;
    }
  };
  return { get, set };
}

/** A list kept in the browser, or for the visit where storage is blocked. */
function createList<T>(key: string, isOne: (value: unknown) => value is T) {
  let memory: T[] = [];
  let unsaved = false;
  const all = (): T[] => {
    const saved = unsaved ? undefined : read(key);
    if (saved) memory = saved.filter(isOne);
    return memory;
  };
  const write = (next: T[]) => {
    memory = next;
    try {
      localStorage.setItem(key, JSON.stringify(next));
      unsaved = false;
    } catch {
      unsaved = true;
    }
  };
  return { all, write };
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const isOrder = (value: unknown): value is Order =>
  isRecord(value) &&
  typeof value.id === 'string' &&
  typeof value.placedAt === 'string' &&
  typeof value.email === 'string' &&
  Array.isArray(value.lines) &&
  isRecord(value.address) &&
  isRecord(value.totals) &&
  isRecord(value.payment);

/** The receipt a store sends for an order, as the page viewer's inbox shows it. */
export function orderReceipt(
  order: Order,
  {
    store,
    link,
    note,
    money,
  }: {
    /** The store's name. */
    store: string;
    /** The order's page. */
    link?: string;
    /** A line of the store's own, such as the delivery day. */
    note?: string;
    money?: MoneyOptions;
  }
): OutgoingMessage {
  const write = (amount: number) =>
    formatMoney(amount, { ...money, cents: 'always' });
  const lines = order.lines.map(line => {
    const picked = line.details?.length ? ` (${line.details.join(', ')})` : '';
    return `${line.quantity} × ${line.name}${picked}, ${write(line.price * line.quantity)}`;
  });
  const { address, totals, payment } = order;
  return {
    channel: 'email',
    to: order.email,
    subject: `Your ${store} order ${order.id}`,
    text: [
      `Thank you, ${address.firstName}. Your order is in: ${lines.join('; ')}.`,
      ...(totals.extras ?? []).map(
        ({ label, amount }) => `${label}: ${write(amount)}.`
      ),
      `Total ${write(totals.total)}.`,
      ...(totals.credit ? [`Already covered: ${write(totals.credit)}.`] : []),
      ...(payment.lastFour
        ? [
            `${write(amountDue(totals))} on the test card ending ${payment.lastFour}.`,
          ]
        : []),
      `Delivering to ${address.street}, ${address.city}, ${address.region} ${address.postal}.`,
      ...(note ? [note] : []),
      'This is a demo, so nothing was charged and nothing ships.',
    ].join(' '),
    ...(link ? { link } : {}),
  };
}

export interface MockOrdersOptions {
  /** Where the orders are kept in localStorage. */
  key: string;
  /** Starts each order's number: `HL` gives `HL-24817`. */
  prefix: string;
  /** The first order's number. */
  first?: number;
  /** Orders that are there from the start, such as a demo account's past ones. */
  seed?: Order[];
  /** Writes the message for an order (`orderReceipt`). */
  receipt?: (order: Order) => OutgoingMessage;
  /** Sends it: a demo inbox's `send`, or the auth kit's outbox. */
  send?: (message: OutgoingMessage) => void | Promise<void>;
  /** How long the server seems to take, in milliseconds. */
  delay?: number;
}

/** The orders placed in this browser, and the `placeOrder` that takes one. */
export function createMockOrders({
  key,
  prefix,
  first = 24817,
  seed = [],
  receipt,
  send,
  delay = 700,
}: MockOrdersOptions) {
  const list = createList(key, isOrder);
  const meta = createMeta(`${key}:meta`, first - 1);
  const orders = () =>
    [...list.all(), ...seed].sort((a, b) =>
      b.placedAt.localeCompare(a.placedAt)
    );

  const placeOrder: PlaceOrder = async (draft: CheckoutDraft) => {
    const startEpoch = meta.get().epoch;
    await new Promise(resolve => setTimeout(resolve, delay));
    const currentMeta = meta.get();
    if (currentMeta.epoch !== startEpoch) {
      return {
        ok: false,
        problems: [
          {
            message: 'The demo was reset before this order finished.',
          },
        ],
      };
    }
    const { payment, shipping, letter: _letter, ...rest } = draft;
    if (payment.outcome === 'declined') {
      const good = TEST_CARDS.find(card => card.outcome === 'approved');
      return {
        ok: false,
        problems: [
          {
            field: 'cardNumber',
            message: 'That test card was declined.',
            detail: `The number ending ${payment.lastFour} always declines here. Try ${formatCardNumber(good?.number ?? '')} to see an order go through.`,
          },
        ],
      };
    }
    const highestOrder = orders().reduce(
      (top, each) => Math.max(top, Number(each.id.split('-').pop()) || 0),
      currentMeta.lastId
    );
    const nextId = highestOrder + 1;
    meta.set({ epoch: currentMeta.epoch, lastId: nextId });
    const order: Order = {
      ...rest,
      id: `${prefix}-${nextId}`,
      placedAt: new Date().toISOString(),
      ...(shipping
        ? {
            shipping: {
              id: shipping.id,
              label: shipping.label,
              arrives: shipping.arrives,
            },
          }
        : {}),
      payment: payment.lastFour ? { lastFour: payment.lastFour } : {},
    };
    list.write([order, ...list.all()]);
    try {
      if (receipt) await send?.(receipt(order));
    } catch {
      // The order stands without its receipt, as it would in a real store.
    }
    return { ok: true, order };
  };

  return {
    placeOrder,
    /** Every order, the newest first. */
    orders,
    /** One order, by its number. */
    order: (id: string) => orders().find(each => each.id === id),
    /** Forget the orders placed here. The `seed` ones stay. */
    clear: () => {
      const currentMeta = meta.get();
      const highestOrder = orders().reduce(
        (top, each) => Math.max(top, Number(each.id.split('-').pop()) || 0),
        currentMeta.lastId
      );
      list.write([]);
      meta.set({ epoch: currentMeta.epoch + 1, lastId: highestOrder });
    },
  };
}

interface InboxMessage extends OutgoingMessage {
  id: number;
  sentAt: number;
}

const isMessage = (value: unknown): value is InboxMessage =>
  isRecord(value) &&
  typeof value.id === 'number' &&
  typeof value.sentAt === 'number' &&
  typeof value.to === 'string' &&
  typeof value.subject === 'string' &&
  typeof value.text === 'string';

/**
 * The page viewer's inbox for a store with no accounts. `start()` answers
 * the viewer's demo paths in this page, and `send` puts a message there. A
 * template that holds the auth kit has a mock that answers them already, so
 * it sends to that one instead and never starts this.
 */
export function createDemoInbox(
  key: string,
  {
    onReset,
  }: {
    /** Called when the visitor resets the demo from the viewer: clear the orders and the cart here. */
    onReset?: () => void;
  } = {}
) {
  const list = createList(key, isMessage);
  let started = false;

  const answer = (method: string, path: string): unknown => {
    if (method === 'POST') {
      if (path !== '/api/demo/reset') return undefined;
      list.write([]);
      onReset?.();
      return { ok: true };
    }
    if (method !== 'GET') return undefined;
    if (path === '/api/demo/health') return { ok: true };
    if (path === '/api/demo/accounts') return { accounts: [] };
    if (path === '/api/demo/outbox') return { messages: list.all() };
    if (path === '/api/session') return { user: null };
    return undefined;
  };

  return {
    send(message: OutgoingMessage) {
      const now = list.all();
      // From the clock, so ids keep rising after a reset empties the list:
      // the viewer counts as new only what is past the last it saw.
      const id = Math.max(Date.now(), (now[0]?.id ?? 0) + 1);
      list.write([{ ...message, id, sentAt: Date.now() }, ...now]);
    },
    start() {
      if (started || typeof window === 'undefined') return;
      started = true;
      const real = window.fetch;
      window.fetch = (input, init) => {
        const request = input instanceof Request ? input : undefined;
        const url = new URL(
          request?.url ?? String(input),
          window.location.href
        );
        const method = (init?.method ?? request?.method ?? 'GET').toUpperCase();
        const found =
          url.origin === window.location.origin
            ? answer(method, url.pathname)
            : undefined;
        return found === undefined
          ? real.call(window, input, init)
          : Promise.resolve(Response.json(found));
      };
    },
  };
}
