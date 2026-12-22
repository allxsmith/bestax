// A demo's made-up data, kept in IndexedDB so a change a visitor makes
// (a card frozen, a limit moved) survives a reload, and put back by Reset.
import { openDB, type IDBPDatabase } from 'idb';

export interface DemoStore<T> {
  /** The data as it stands: the seed, the first time. */
  read: () => Promise<T>;
  /** Reads the data and writes its change in one transaction. */
  update: (change: (data: T) => T) => Promise<T>;
  /** Puts the seed back. */
  reset: () => Promise<T>;
}

const opened = new Map<string, Promise<IDBPDatabase>>();

function db(name: string) {
  let open = opened.get(name);
  if (!open) {
    open = openDB(name, 1, {
      upgrade(database) {
        database.createObjectStore('kv');
      },
    });
    opened.set(name, open);
  }
  return open;
}

/**
 * A value under `key` of the database `name`, starting as `seed()` gives
 * it. Name the database after the app, so two demos on one origin keep
 * apart.
 */
export function demoStore<T>(
  name: string,
  key: string,
  seed: () => T
): DemoStore<T> {
  const update = async (change: (data: T) => T) => {
    const tx = (await db(name)).transaction('kv', 'readwrite');
    const stored = (await tx.store.get(key)) as T | undefined;
    const next = change(stored === undefined ? seed() : stored);
    await tx.store.put(next, key);
    await tx.done;
    return next;
  };
  return {
    read: async () => {
      const stored = (await (await db(name)).get('kv', key)) as T | undefined;
      return stored === undefined ? update(data => data) : stored;
    },
    update,
    reset: () => update(() => seed()),
  };
}
