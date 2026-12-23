// What Mossgate's mock API keeps: the customers, notes, settings and team,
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

export type TeamRole = 'Owner' | 'Admin' | 'Support' | 'Billing' | 'Viewer';

export interface Member {
  name: string;
  email: string;
  role: TeamRole;
  /** Minutes since they were last seen, or null for an invite not yet taken. */
  lastSeen: number | null;
}

const DEFAULT_SETTINGS: Settings = {
  name: 'Mossgate',
  address: 'mossgate.example',
  timeZone: 'America/Toronto',
  currency: 'USD',
  alerts: { payments: true, signups: true, weekly: false, downtime: true },
};

const DEFAULT_TEAM: Member[] = [
  {
    name: 'Casey Miller',
    email: 'demo@example.com',
    role: 'Owner',
    lastSeen: 0,
  },
  {
    name: 'Priya Raman',
    email: 'priya.raman@example.com',
    role: 'Admin',
    lastSeen: 12,
  },
  {
    name: 'Amara Diallo',
    email: 'amara.diallo@example.com',
    role: 'Support',
    lastSeen: 130,
  },
  {
    name: 'Hana Kobayashi',
    email: 'hana.kobayashi@example.com',
    role: 'Billing',
    lastSeen: 1500,
  },
  {
    name: 'Felix Hartmann',
    email: 'felix.hartmann@example.com',
    role: 'Viewer',
    lastSeen: null,
  },
];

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
  // The one owner is the demo's and nothing here changes who that is, so the
  // name and address come from the seed, over the ones a browser kept from an
  // older demo.
  team: async () => {
    const { name, email } = DEFAULT_TEAM[0];
    const team = await read<Member[]>('team', () => DEFAULT_TEAM);
    return team.map(m => (m.role === 'Owner' ? { ...m, name, email } : m));
  },
  saveTeam: (team: Member[]) => write('team', team),
  /** Empties the store, so each read fills it from the seed again. */
  reset: async () => (await db()).clear('kv'),
};

export type { Customer, Plan };
