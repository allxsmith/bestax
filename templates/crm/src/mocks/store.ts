// What Cairnway's mock API keeps: the whole book of business, in IndexedDB
// beside the auth kit's own database, so a change survives a reload. The
// first read fills it from the seed.
import { openDB, type IDBPDatabase } from 'idb';
import { authConfig } from '../blocks/auth-kit';
import { makeCrm, type Crm } from '../data/seed';

let opened: Promise<IDBPDatabase> | undefined;

const db = () =>
  (opened ??= openDB(`${authConfig.appId}-data`, 1, {
    upgrade(database) {
      database.createObjectStore('kv');
    },
  }));

export async function readCrm(): Promise<Crm> {
  const kept = (await (await db()).get('kv', 'crm')) as Crm | undefined;
  return kept ?? makeCrm();
}

/**
 * Changes the book in one transaction, so two changes at once both land.
 * What `change` returns is handed back.
 */
export async function changeCrm<T>(change: (crm: Crm) => T): Promise<T> {
  const tx = (await db()).transaction('kv', 'readwrite');
  const crm = ((await tx.store.get('crm')) as Crm | undefined) ?? makeCrm();
  const result = change(crm);
  await tx.store.put(crm, 'crm');
  await tx.done;
  return result;
}

export const resetCrm = async () => (await db()).clear('kv');
