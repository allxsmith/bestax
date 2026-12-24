// What Tallypost's mock API keeps: all the mail, in IndexedDB beside the auth
// kit's own database, so a change survives a reload. It never leaves the
// browser. The first read fills it from the seed, and starts the demo's clock.
import { openDB, type IDBPDatabase } from 'idb';
import { authConfig } from '../blocks/auth-kit';
import { makeMail, type Mail } from '../data/seed';

let opened: Promise<IDBPDatabase> | undefined;

const db = () =>
  (opened ??= openDB(`${authConfig.appId}-data`, 1, {
    upgrade(database) {
      database.createObjectStore('kv');
    },
  }));

/**
 * Changes the mail in one transaction, so two changes at once both land. What
 * `change` returns is handed back.
 */
export async function changeMail<T>(change: (mail: Mail) => T): Promise<T> {
  const tx = (await db()).transaction('kv', 'readwrite');
  const mail = ((await tx.store.get('mail')) as Mail | undefined) ?? makeMail();
  const result = change(mail);
  await tx.store.put(mail, 'mail');
  await tx.done;
  return result;
}

export const resetMail = async () => (await db()).clear('kv');
