// What the visitor keeps, in this browser: saved homes, saved searches, the
// tour booked last and the valuation asked for last. A site with a backend
// reads and writes these through its API instead.
import { useSyncExternalStore } from 'react';
import { createBrowserStore } from './blocks/saved-items';

/** Saved homes, by id. The demo starts with four, so the saved page has something on it. */
export const savedHomes = createBrowserStore('gableway-saved', [
  '14-tidemark-lane',
  '3-bramble-close',
  '7-kilnworks-row',
  '31-orchard-hill-road',
]);

export interface ValueStore<T> {
  get: () => T;
  set: (next: T) => void;
  subscribe: (listener: () => void) => () => void;
}

/**
 * A value kept in `localStorage` under `key`, starting from `initial`. What
 * it reads back goes through `read`, which gives nothing for a value that
 * doesn't fit. It follows a change another tab makes.
 */
function createValueStore<T>(
  key: string,
  initial: T,
  read: (held: unknown) => T | undefined
): ValueStore<T> {
  let value: T | undefined;
  // Whether storage holds what `value` does.
  let kept = true;
  const listeners = new Set<() => void>();
  const load = (): T => {
    try {
      const held = window.localStorage.getItem(key);
      return (held === null ? undefined : read(JSON.parse(held))) ?? initial;
    } catch {
      return initial;
    }
  };
  const follow = (event: StorageEvent) => {
    if (event.key !== null && event.key !== key) return;
    value = undefined;
    listeners.forEach(listener => listener());
  };
  return {
    get: () => (value ??= load()),
    set: next => {
      value = next;
      try {
        window.localStorage.setItem(key, JSON.stringify(next));
        kept = true;
      } catch {
        // Kept for the page's life alone.
        kept = false;
      }
      listeners.forEach(listener => listener());
    },
    subscribe: listener => {
      if (listeners.size === 0) {
        window.addEventListener('storage', follow);
        // Another tab may have written while no page here was listening.
        if (kept) value = undefined;
      }
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) window.removeEventListener('storage', follow);
      };
    },
  };
}

export function useValue<T>(store: ValueStore<T>) {
  return useSyncExternalStore(store.subscribe, store.get, store.get);
}

/** Whether `held` is an object whose `keys` are all strings. */
const hasText = <K extends string>(
  held: unknown,
  keys: readonly K[]
): held is Record<K, string> =>
  typeof held === 'object' &&
  held !== null &&
  keys.every(key => typeof (held as Record<K, unknown>)[key] === 'string');

export interface HomeSearch {
  id: string;
  title: string;
  /** The filters with it, in words. */
  detail: string;
  /** Whether new homes are sent by email. */
  alerts: boolean;
  /** The search's address, to run it again. */
  href: string;
}

const address = (filters: object, rest = '') =>
  `/homes?${rest}filters=${encodeURIComponent(JSON.stringify(filters))}`;

export const searches = createValueStore<readonly HomeSearch[]>(
  'gableway-searches',
  [
    {
      id: 'old-harbor',
      title: 'Houses in Old Harbor',
      detail: '$400k to $750k · 2+ beds · garden',
      alerts: true,
      href: address(
        { price: [400, 750], beds: '2', extras: ['Garden'] },
        'where=Old+Harbor&'
      ),
    },
    {
      id: 'by-the-river',
      title: 'Condos by the river',
      detail: 'Lantern Quay · up to $450k',
      alerts: false,
      href: address(
        { price: [300, 450], type: ['Condo'] },
        'where=Lantern+Quay&'
      ),
    },
  ],
  held =>
    Array.isArray(held)
      ? (held as unknown[]).filter(
          (entry): entry is HomeSearch =>
            hasText(entry, ['id', 'title', 'detail', 'href']) &&
            typeof (entry as { alerts?: unknown }).alerts === 'boolean'
        )
      : undefined
);

export interface TourBooking {
  id: string;
  /** The home's id. */
  home: string;
  /** Its day, `YYYY-MM-DD`. */
  day: string;
  /** Its start, `HH:MM`. */
  time: string;
  how: string;
  email: string;
}

export const tour = createValueStore<TourBooking | null>(
  'gableway-tour',
  null,
  held =>
    hasText(held, ['id', 'home', 'day', 'time', 'how', 'email'])
      ? (held as TourBooking)
      : undefined
);

export interface Valuation {
  address: string;
  email: string;
}

export const valuation = createValueStore<Valuation | null>(
  'gableway-valuation',
  null,
  held => (hasText(held, ['address', 'email']) ? held : undefined)
);
