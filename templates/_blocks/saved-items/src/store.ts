// Where saved things are remembered. A store holds ids, tells its listeners
// when they change, and knows nothing of what the ids name. The one here
// keeps them in the browser; a site with accounts writes one of the same
// shape over its API.
import { useSyncExternalStore } from 'react';

export interface SavedStore {
  /** The saved ids, oldest first. The same array until they change. */
  get: () => readonly string[];
  /** Saves an id, or takes it off when it is saved already. */
  toggle: (id: string) => void;
  /** Takes every id off. */
  clear: () => void;
  /** Calls back after each change, and returns how to stop. */
  subscribe: (listener: () => void) => () => void;
}

/** The ids a stored string holds, or none when something else is there. */
function parse(held: string): string[] | undefined {
  try {
    const parsed: unknown = JSON.parse(held);
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === 'string')
      : undefined;
  } catch {
    return undefined;
  }
}

/**
 * A store in the browser's `localStorage` under `key`, which every tab of
 * the site shares. `initial` is what a first visit starts with, such as a
 * demo's saved jobs. Without storage it remembers for the page's life.
 */
export function createBrowserStore(
  key: string,
  initial: readonly string[] = []
): SavedStore {
  // `raw` is the string `ids` was read from or written as, so a read that
  // finds it unchanged keeps the same array. `unsaved` marks ids storage
  // refused, so a later read of it doesn't undo them.
  let ids: readonly string[] | undefined;
  let raw: string | null = null;
  let unsaved = false;
  const listeners = new Set<() => void>();
  const read = () => {
    if (unsaved) return;
    let found: string | null;
    try {
      found = window.localStorage.getItem(key);
    } catch {
      // No storage, as in a private window: kept in memory alone.
      return;
    }
    if (ids && found === raw) return;
    raw = found;
    // A key that was there and is gone was cleared, which is empty and not
    // a first visit.
    ids = (found === null ? undefined : parse(found)) ?? (ids ? [] : undefined);
  };
  const load = () => {
    if (!ids) read();
    return (ids ??= [...initial]);
  };
  const set = (next: readonly string[]) => {
    ids = next;
    raw = JSON.stringify(next);
    try {
      window.localStorage.setItem(key, raw);
      unsaved = false;
    } catch {
      unsaved = true;
    }
    listeners.forEach(listener => listener());
  };
  const onStorage = (event: StorageEvent) => {
    if (event.key !== key && event.key !== null) return;
    unsaved = false;
    read();
    listeners.forEach(listener => listener());
  };
  return {
    get: load,
    toggle: id => {
      // From what storage holds now, so a change another tab just made, whose
      // event has yet to reach this one, isn't written over.
      // Which way it goes is what the visitor saw.
      const was = load().includes(id);
      read();
      const others = load().filter(held => held !== id);
      set(was ? others : [...others, id]);
    },
    clear: () => set([]),
    subscribe: listener => {
      if (listeners.size === 0) {
        // Nothing was listening, so another tab may have saved since.
        read();
        window.addEventListener('storage', onStorage);
      }
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) {
          window.removeEventListener('storage', onStorage);
        }
      };
    },
  };
}

export interface Saved {
  ids: readonly string[];
  count: number;
  has: (id: string) => boolean;
  toggle: (id: string) => void;
  clear: () => void;
}

const NONE: readonly string[] = [];

/** A store's ids, which every component reading it follows. */
export function useSaved(store: SavedStore): Saved {
  const ids = useSyncExternalStore(store.subscribe, store.get, () => NONE);
  return {
    ids,
    count: ids.length,
    has: id => ids.includes(id),
    toggle: store.toggle,
    clear: store.clear,
  };
}
