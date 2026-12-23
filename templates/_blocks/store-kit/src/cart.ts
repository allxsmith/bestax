/**
 * The cart, as a plain store that works outside React too. It is kept in
 * the browser's localStorage under a key of the template's, so it survives
 * a reload and every open tab shows the same cart, and it lives in memory
 * where storage is blocked. Nothing here knows how a line is drawn: a line
 * holds what was picked, and the page draws its picture from that.
 */

/** One line of the cart: a product as it was picked, and how many. */
export interface CartLine {
  /**
   * What makes this line its own: the product with everything picked, such
   * as `overshirt:clay:m`. Adding the same id again raises its quantity.
   */
  id: string;
  /** The product, whatever was picked. */
  productId: string;
  name: string;
  /** The price of one, in the currency's smallest unit. */
  price: number;
  quantity: number;
  /** What was picked, a line each, such as `Clay · M`. */
  details?: string[];
  /** The most of this line one order takes, such as what is left in stock. */
  max?: number;
  /**
   * Anything the page needs to draw the line again after a reload, such as
   * the color's value. Strings only, since it is saved as JSON.
   */
  data?: Record<string, string>;
  /**
   * When the line went in, in milliseconds. The cart sets it, so a line taken
   * out and added again can be told from the one that was there before.
   */
  addedAt?: number;
}

export interface CartState {
  lines: CartLine[];
  /** A promo code the buyer entered, as typed. What it is worth is the template's to say. */
  promo?: string;
}

export interface CartStore {
  /** The cart now. The same object until the cart changes. */
  getState: () => CartState;
  /** The cart a server renders: empty, since the server has no storage. */
  getServerState: () => CartState;
  /** Call `listener` on each change, here or in another tab. Returns the function that stops it. */
  subscribe: (listener: () => void) => () => void;
  /** Add a line, or raise the quantity of the line with its id. */
  add: (
    line: Omit<CartLine, 'quantity' | 'addedAt'> & { quantity?: number }
  ) => void;
  /** Set a line's quantity, held between one and its most. Zero or less removes it. */
  setQuantity: (id: string, quantity: number) => void;
  remove: (id: string) => void;
  /** Keep a promo code, or with nothing, drop it. */
  setPromo: (code?: string) => void;
  /** Empty the cart, as a placed order does. */
  clear: () => void;
}

/** The most of one line a cart takes when the line names no `max`. */
export const MAX_QUANTITY = 99;

const EMPTY: CartState = { lines: [] };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isAmount = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0;

/** A quantity as a cart holds it: a whole number from one to the line's most. */
const clamp = (quantity: number, max = MAX_QUANTITY) =>
  Number.isFinite(quantity)
    ? Math.min(Math.max(Math.trunc(quantity), 1), Math.max(max, 1))
    : 1;

/** A saved line, if it is one: storage holds whatever was last written there. */
function readLine(value: unknown): CartLine | null {
  if (!isRecord(value)) return null;
  const { id, productId, name, price, quantity, details, max, data, addedAt } =
    value;
  if (typeof id !== 'string' || typeof productId !== 'string') return null;
  if (typeof name !== 'string' || !isAmount(price)) return null;
  if (typeof quantity !== 'number' || !Number.isFinite(quantity)) return null;
  if (quantity < 1) return null;
  const line: CartLine = { id, productId, name, price, quantity: 1 };
  if (isAmount(max) && max >= 1) line.max = max;
  line.quantity = clamp(quantity, line.max);
  if (Array.isArray(details))
    line.details = details.filter(each => typeof each === 'string');
  if (isRecord(data))
    line.data = Object.fromEntries(
      Object.entries(data).filter(
        (entry): entry is [string, string] => typeof entry[1] === 'string'
      )
    );
  if (isAmount(addedAt)) line.addedAt = addedAt;
  return line;
}

/** What a saved string holds, as a cart: anything else in it is dropped. */
export function parseCart(raw: string | null): CartState {
  if (!raw) return EMPTY;
  let saved: unknown;
  try {
    saved = JSON.parse(raw);
  } catch {
    return EMPTY;
  }
  if (!isRecord(saved) || !Array.isArray(saved.lines)) return EMPTY;
  const seen = new Set<string>();
  const lines: CartLine[] = [];
  for (const each of saved.lines) {
    const line = readLine(each);
    if (!line || seen.has(line.id)) continue;
    seen.add(line.id);
    lines.push(line);
  }
  const state: CartState = { lines };
  if (typeof saved.promo === 'string' && saved.promo) state.promo = saved.promo;
  return state;
}

/** How many things are in the cart, counting each line's quantity. */
export const cartCount = (state: CartState) =>
  state.lines.reduce((sum, line) => sum + line.quantity, 0);

/** What the lines come to, before shipping, tax or a promo. */
export const cartSubtotal = (state: CartState) =>
  state.lines.reduce((sum, line) => sum + line.price * line.quantity, 0);

export interface CartTotalsOptions {
  /** What shipping costs. Left out, the sums have no shipping in them. */
  shipping?: number;
  /** A subtotal from which shipping is free. */
  freeShippingOver?: number;
  /**
   * The promo codes that work, each with the percent it takes off the
   * subtotal. Codes match whatever their case.
   */
  promos?: Record<string, number>;
}

export interface CartTotals {
  count: number;
  subtotal: number;
  /** The cart's promo code as the template lists it, when it is one that works. */
  promo?: string;
  /** What the promo takes off. */
  discount: number;
  /** What shipping comes to, 0 when it is free. Absent when the template named no shipping. */
  shipping?: number;
  total: number;
}

/** A cart's sums, for the summary beside it and for the checkout after it. */
export function cartTotals(
  state: CartState,
  { shipping, freeShippingOver, promos = {} }: CartTotalsOptions = {}
): CartTotals {
  const subtotal = cartSubtotal(state);
  const typed = state.promo?.trim().toLowerCase();
  const promo = typed
    ? Object.keys(promos).find(code => code.toLowerCase() === typed)
    : undefined;
  const percent = promo ? Math.min(Math.max(promos[promo], 0), 100) : 0;
  const discount = Math.round((subtotal * percent) / 100);
  // An empty cart ships nothing. A cart of free things still ships.
  const free =
    state.lines.length === 0 ||
    (freeShippingOver !== undefined && subtotal >= freeShippingOver);
  const charged = shipping === undefined ? undefined : free ? 0 : shipping;
  return {
    count: cartCount(state),
    subtotal,
    promo,
    discount,
    shipping: charged,
    total: subtotal - discount + (charged ?? 0),
  };
}

/**
 * A cart kept under `key` in localStorage. Make one for the template, in a
 * module of its own, and hand it to every block that shows the cart.
 */
export function createCartStore(key: string): CartStore {
  // `raw` is the string `state` was read from or written as, so a read that
  // finds it unchanged hands back the same object. `unsaved` marks a cart
  // storage refused, so a later read of storage doesn't undo it.
  let state = EMPTY;
  let raw: string | null = null;
  let unsaved = false;
  const listeners = new Set<() => void>();

  const read = () => {
    if (unsaved || typeof window === 'undefined') return;
    let found: string | null;
    try {
      found = localStorage.getItem(key);
    } catch {
      // A browser can block storage, in a private window or an embedded
      // preview, so the cart lives in memory until the page reloads.
      return;
    }
    if (found === raw) return;
    raw = found;
    state = parseCart(found);
  };

  const write = (next: CartState) => {
    state = next;
    raw = JSON.stringify(next);
    try {
      localStorage.setItem(key, raw);
      unsaved = false;
    } catch {
      // Storage is blocked or full: the cart still works, in memory.
      unsaved = true;
    }
    for (const listener of listeners) listener();
  };

  const onStorage = (event: StorageEvent) => {
    // Another tab changed the cart, or cleared storage (a null key).
    if (event.key !== key && event.key !== null) return;
    const before = state;
    unsaved = false;
    read();
    if (state !== before) for (const listener of listeners) listener();
  };

  // A change starts from what storage holds now, so one made in another tab
  // a moment ago, whose event this tab has yet to hear, isn't written over.
  // Whoever subscribes hears of what the reread found, since the storage
  // event that follows it will find nothing new to tell them.
  const current = () => {
    const before = state;
    read();
    if (state !== before) for (const listener of listeners) listener();
    return state;
  };

  const getState = () => {
    // While something subscribes, the storage event keeps `state` current.
    if (listeners.size === 0) read();
    return state;
  };

  return {
    getState,
    getServerState: () => EMPTY,
    subscribe(listener) {
      if (listeners.size === 0 && typeof window !== 'undefined') {
        read();
        window.addEventListener('storage', onStorage);
      }
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0 && typeof window !== 'undefined')
          window.removeEventListener('storage', onStorage);
      };
    },
    add({ quantity = 1, ...line }) {
      const now = current();
      const held = now.lines.find(each => each.id === line.id);
      // Through the same check a saved line gets, so the cart never holds a
      // line a reload would drop. A price with a fraction is rounded to the
      // unit, and a line already held keeps its most unless a new one is given.
      const next = readLine({
        ...held,
        ...line,
        price: Math.round(line.price),
        max: line.max ?? held?.max,
        quantity: (held?.quantity ?? 0) + quantity,
        // Never the one it was handed, which an order's line still has.
        addedAt: held ? held.addedAt : Date.now(),
      });
      if (!next) return;
      write({
        ...now,
        lines: held
          ? now.lines.map(each => (each === held ? next : each))
          : [...now.lines, next],
      });
    },
    setQuantity(id, quantity) {
      const now = current();
      if (!now.lines.some(each => each.id === id)) return;
      const lines =
        quantity < 1
          ? now.lines.filter(each => each.id !== id)
          : now.lines.map(each =>
              each.id === id
                ? { ...each, quantity: clamp(quantity, each.max) }
                : each
            );
      write({ ...now, lines });
    },
    remove(id) {
      const now = current();
      if (!now.lines.some(each => each.id === id)) return;
      write({
        ...now,
        lines: now.lines.filter(each => each.id !== id),
      });
    },
    setPromo(code) {
      const now = current();
      const promo = code?.trim() || undefined;
      if (promo === now.promo) return;
      write(promo ? { lines: now.lines, promo } : { lines: now.lines });
    },
    clear() {
      write(EMPTY);
    },
  };
}
