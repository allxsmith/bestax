// What the mock API keeps: the whole of the family’s portal, in IndexedDB
// beside the auth kit's own database, so a change survives a reload. The
// first read fills it from the seed.
import { openDB, type IDBPDatabase } from 'idb';
import { authConfig } from '../blocks/auth-kit';
import { makePortal, type Portal } from '../data/seed';

let opened: Promise<IDBPDatabase> | undefined;

const db = () =>
  (opened ??= openDB(`${authConfig.appId}-data`, 1, {
    upgrade(database) {
      database.createObjectStore('kv');
    },
  }));

export async function readPortal(): Promise<Portal> {
  const kept = (await (await db()).get('kv', 'portal')) as Portal | undefined;
  return kept ?? makePortal();
}

/**
 * Changes the portal in one transaction, so two changes at once both land.
 * What `change` returns is handed back.
 */
export async function changePortal<T>(
  change: (portal: Portal) => T
): Promise<T> {
  const tx = (await db()).transaction('kv', 'readwrite');
  const portal =
    ((await tx.store.get('portal')) as Portal | undefined) ?? makePortal();
  const result = change(portal);
  await tx.store.put(portal, 'portal');
  await tx.done;
  return result;
}

export const resetPortal = async () => (await db()).clear('kv');
