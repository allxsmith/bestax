// What Tidewell's mock API keeps: the deals and the reps' forecast calls, in
// IndexedDB beside the auth kit's own database, so a deal added or a call
// changed survives a reload. The first read of each fills it from the seed.
import { openDB, type IDBPDatabase } from 'idb';
import { authConfig } from '../blocks/auth-kit';
import { REPS, makeDeals, type Deal } from '../data/seed';

export interface Call {
  commit: number;
  best: number;
  /** The weekday a rep sent their call, or null while it isn't in. */
  sent: string | null;
}

/** The calls the seed opens with: every rep's in but one. */
function seedCalls(): Record<string, Call> {
  const days = ['Mon', 'Mon', 'Tue', 'Mon', 'Tue', 'Wed', 'Tue', null, 'Wed'];
  return Object.fromEntries(
    REPS.map((rep, k) => [
      rep.id,
      { commit: rep.commit, best: rep.best, sent: days[k] },
    ])
  );
}

let opened: Promise<IDBPDatabase> | undefined;

function db() {
  opened ??= openDB(`${authConfig.appId}-data`, 1, {
    upgrade(database) {
      database.createObjectStore('kv');
    },
  });
  return opened;
}

async function read<T>(key: string, seed: () => T): Promise<T> {
  const stored = (await (await db()).get('kv', key)) as T | undefined;
  if (stored !== undefined) return stored;
  const value = seed();
  await write(key, value);
  return value;
}

async function write<T>(key: string, value: T) {
  await (await db()).put('kv', value, key);
}

// Reads a value and writes its change in one transaction, so two tabs
// changing it at once both land.
async function change<T>(key: string, seed: () => T, next: (value: T) => T) {
  const tx = (await db()).transaction('kv', 'readwrite');
  const stored = (await tx.store.get(key)) as T | undefined;
  await tx.store.put(next(stored ?? seed()), key);
  await tx.done;
}

export const store = {
  deals: () => read<Deal[]>('deals', makeDeals),
  addDeal: (deal: Deal) =>
    change<Deal[]>('deals', makeDeals, deals => [deal, ...deals]),
  calls: () => read<Record<string, Call>>('calls', seedCalls),
  saveCall: (rep: string, call: Call) =>
    change<Record<string, Call>>('calls', seedCalls, calls => ({
      ...calls,
      [rep]: call,
    })),
  /** When the team's call went to the board, or null before it has. */
  submitted: () => read<string | null>('submitted', () => null),
  saveSubmitted: (at: string | null) => write('submitted', at),
  /** Empties the store, so each read fills it from the seed again. */
  reset: async () => (await db()).clear('kv'),
};
