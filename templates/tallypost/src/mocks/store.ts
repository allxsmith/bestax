// What Tallypost's mock API keeps: all the mail, in IndexedDB beside the auth
// kit's own database, so a change survives a reload. It never leaves the
// browser. The first read fills it from the seed.
import { openDB, type IDBPDatabase } from 'idb';
import { authConfig } from '../blocks/auth-kit';
import { START, TODAY, makeMail, type Mail } from '../data/seed';
import { addMinutes } from '../dates';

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

// Kept from the first read, since the demo's clock starts then.
export const readMail = () => changeMail(mail => mail);

export const resetMail = async () => (await db()).clear('kv');

/**
 * The demo's own time: 9:51 AM when it was first opened, running as the
 * visitor's clock does, and never past the end of its one day.
 */
export function clock({ started }: Mail) {
  const minutes = Math.max(0, Math.floor((Date.now() - started) / 60_000));
  const now = addMinutes(START, Math.min(minutes, 60 * 24));
  return now.startsWith(TODAY) ? now : `${TODAY}T23:59`;
}
