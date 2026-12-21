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

function read(key: string): string[] | undefined {
  try {
    const held = window.localStorage.getItem(key);
    if (held === null) return undefined;
    const parsed: unknown = JSON.parse(held);
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === 'string')
      : undefined;
  } catch {
    // No storage, as in a private window, or something else under the key.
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
  let ids: readonly string[] | undefined;
  const listeners = new Set<() => void>();
  const load = () => (ids ??= read(key) ?? [...initial]);
  const set = (next: readonly string[]) => {
    ids = next;
    try {
      window.localStorage.setItem(key, JSON.stringify(next));
    } catch {
      // Kept in memory alone.
    }
    listeners.forEach(listener => listener());
  };
  const onStorage = (event: StorageEvent) => {
    if (event.key !== key && event.key !== null) return;
    // Another tab changed it. A key that is gone was cleared there, which
    // is empty and not a first visit.
    ids = read(key) ?? [];
    listeners.forEach(listener => listener());
  };
  return {
    get: load,
    toggle: id => {
      const now = load();
      set(now.includes(id) ? now.filter(held => held !== id) : [...now, id]);
    },
    clear: () => set([]),
    subscribe: listener => {
      if (listeners.size === 0) {
        // Nothing was listening, so another tab may have saved since.
        ids = read(key) ?? ids;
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
