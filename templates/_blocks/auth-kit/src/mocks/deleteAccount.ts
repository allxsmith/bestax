import type { IDBPTransaction } from 'idb';
import { holdKey, type EmailHold, type MockApiSchema } from './db.ts';

// Taking an account away, whoever asks: its owner in the security center, or
// an owner of the team on the team page.

// Every store an account leaves something in, for the transaction.
export const ACCOUNT_STORES = [
  'users',
  'credentials',
  'sessions',
  'tokens',
  'events',
  'challenges',
  'invitations',
  'meta',
] as const;

// Deletes the account and everything the API keeps for it, inside the
// caller's transaction, which has already checked that it may go. Its emails
// stay in the outbox: they were sent. The invitations it sent go with it,
// since nobody is left to answer for them.
export async function deleteAccount(
  tx: IDBPTransaction<
    MockApiSchema,
    (typeof ACCOUNT_STORES)[number][],
    'readwrite'
  >,
  userId: string
) {
  await tx.objectStore('users').delete(userId);
  for (const name of ['credentials', 'sessions', 'events'] as const) {
    const store = tx.objectStore(name);
    for (const key of await store.index('userId').getAllKeys(userId))
      await store.delete(key);
  }
  for (const name of ['tokens', 'challenges'] as const) {
    let cursor = await tx.objectStore(name).openCursor();
    while (cursor) {
      if (cursor.value.userId === userId) await cursor.delete();
      cursor = await cursor.continue();
    }
  }
  const invitations = tx.objectStore('invitations');
  for (const invitation of await invitations.getAll())
    if (invitation.invitedBy === userId)
      await invitations.delete(invitation.id);
  // Its lock counts, and the old addresses held for its undo links.
  const meta = tx.objectStore('meta');
  await meta.delete(`password-failures:account:${userId}`);
  await meta.delete(`mfa-failures:${userId}`);
  let cursor = await meta.openCursor(
    IDBKeyRange.bound(holdKey(''), holdKey('\uffff'))
  );
  while (cursor) {
    if ((cursor.value.value as EmailHold).userId === userId)
      await cursor.delete();
    cursor = await cursor.continue();
  }
}
