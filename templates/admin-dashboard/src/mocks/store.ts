// What Mossgate's mock API keeps: the customers, notes and settings,
// in IndexedDB beside the auth kit's own database, so a change survives a
// reload. The first read of each fills it from the seed.
import { openDB, type IDBPDatabase } from 'idb';
import { authConfig } from '../blocks/auth-kit';
import { makeCustomers, type Customer, type Plan } from '../data/seed';

export interface Settings {
  name: string;
  address: string;
  timeZone: string;
  currency: string;
  alerts: Record<'payments' | 'signups' | 'weekly' | 'downtime', boolean>;
}

const DEFAULT_SETTINGS: Settings = {
  name: 'Mossgate',
  address: 'mossgate.example',
  timeZone: 'America/Toronto',
  currency: 'USD',
  alerts: { payments: true, signups: true, weekly: false, downtime: true },
};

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

export const store = {
  customers: () => read<Customer[]>('customers', () => makeCustomers()),
  saveCustomers: (list: Customer[]) => write('customers', list),
  notes: () => read<Record<string, string>>('notes', () => ({})),
  saveNotes: (notes: Record<string, string>) => write('notes', notes),
  settings: () => read<Settings>('settings', () => DEFAULT_SETTINGS),
  saveSettings: (settings: Settings) => write('settings', settings),
  /** Empties the store, so each read fills it from the seed again. */
  reset: async () => (await db()).clear('kv'),
};

export type { Customer, Plan };
