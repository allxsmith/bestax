import { isoBase64URL } from '@simplewebauthn/server/helpers';
import type { DemoAccount } from '../api/demo.ts';
import type { MockDb, UserRecord } from './db.ts';
import { hashPassword } from './password.ts';

// The demo accounts: invented people, with passwords the page viewer shows
// so a visitor can sign in as each one. A reset puts them back.
export const DEMO_ACCOUNTS: (DemoAccount & { role: UserRecord['role'] })[] = [
  {
    email: 'avery.okonjo@example.com',
    name: 'Avery Okonjo',
    role: 'owner',
    password: 'lantern-harbor-42',
    about: 'Owns the workspace, so every page is open to them.',
  },
  {
    email: 'rosa.lindqvist@example.com',
    name: 'Rosa Lindqvist',
    role: 'member',
    password: 'quiet-meadow-17',
    about: 'A member, so the admin pages answer 403.',
  },
];

export function newUserHandle() {
  return isoBase64URL.fromBuffer(crypto.getRandomValues(new Uint8Array(32)));
}

export async function seedDemoAccounts(database: MockDb) {
  const now = Date.now();
  const users = await Promise.all(
    DEMO_ACCOUNTS.map(async account => {
      const { hash, salt } = await hashPassword(account.password);
      const user: UserRecord = {
        id: crypto.randomUUID(),
        email: account.email,
        name: account.name,
        role: account.role,
        webauthnUserId: newUserHandle(),
        passwordHash: hash,
        passwordSalt: salt,
        createdAt: now,
      };
      return user;
    })
  );
  const tx = database.transaction('users', 'readwrite');
  await Promise.all([...users.map(user => tx.store.put(user)), tx.done]);
}
