import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { WebAuthnCredential } from '@simplewebauthn/server';
import { authConfig } from '../config.ts';
import type { Role } from '../api/auth.ts';
import { seedDemoAccounts } from './seed.ts';

// The mock API's storage. Everything the "server" knows lives in IndexedDB,
// so accounts, passkeys and sessions survive a reload. Only the mock opens
// this database: the app talks to the API over fetch. Opening it from
// anywhere else first would create it with no stores, and the upgrade below
// would never run.

export interface UserRecord {
  id: string;
  email: string;
  name: string;
  role: Role;
  // The WebAuthn user handle, base64url. Random, never the email.
  webauthnUserId: string;
  passwordHash?: string;
  passwordSalt?: string;
  createdAt: number;
}

export interface CredentialRecord {
  // The credential ID, base64url.
  id: string;
  userId: string;
  publicKey: Uint8Array<ArrayBuffer>;
  counter: number;
  transports?: WebAuthnCredential['transports'];
  deviceType: 'singleDevice' | 'multiDevice';
  backedUp: boolean;
  aaguid: string;
  name: string;
  createdAt: number;
  lastUsedAt?: number;
}

export type SessionMethod = 'password' | 'passkey' | 'sign-up' | 'demo';

export interface SessionRecord {
  id: string;
  userId: string;
  method: SessionMethod;
  userAgent: string;
  createdAt: number;
  lastSeenAt: number;
  expiresAt: number;
}

// A WebAuthn challenge the API issued, keyed by the challenge itself, so a
// sign-in started before anyone is known can still be matched. Single use.
export interface ChallengeRecord {
  challenge: string;
  purpose: 'register' | 'sign-up' | 'authenticate';
  userId?: string;
  signUpId?: string;
  expiresAt: number;
}

// A sign-up in progress, from the details form until a passkey or password
// finishes it. Its id is in a cookie of its own.
export interface SignUpRecord {
  id: string;
  email: string;
  name: string;
  webauthnUserId: string;
  termsAcceptedAt: number;
  // The email already has an account. The visitor is told nothing different
  // here; the email says so instead, and no code ever matches.
  taken: boolean;
  codeHash?: string;
  codeExpiresAt: number;
  codeSentAt: number;
  attempts: number;
  verifiedAt?: number;
  createdAt: number;
}

// A message the API would have sent: what the demo inbox shows.
export interface OutboxRecord {
  id?: number;
  channel: 'email' | 'sms';
  to: string;
  subject: string;
  text: string;
  code?: string;
  link?: string;
  sentAt: number;
}

// The account's security activity log.
export interface EventRecord {
  id?: number;
  userId: string;
  type: string;
  detail?: string;
  userAgent: string;
  at: number;
}

interface MockApiSchema extends DBSchema {
  users: { key: string; value: UserRecord; indexes: { email: string } };
  credentials: {
    key: string;
    value: CredentialRecord;
    indexes: { userId: string };
  };
  sessions: {
    key: string;
    value: SessionRecord;
    indexes: { userId: string };
  };
  challenges: { key: string; value: ChallengeRecord };
  signUps: { key: string; value: SignUpRecord };
  outbox: { key: number; value: OutboxRecord; indexes: { to: string } };
  events: { key: number; value: EventRecord; indexes: { userId: string } };
  meta: { key: string; value: { key: string; value: unknown } };
}

export type MockDb = IDBPDatabase<MockApiSchema>;
export type StoreName =
  | 'users'
  | 'credentials'
  | 'sessions'
  | 'challenges'
  | 'signUps'
  | 'outbox'
  | 'events'
  | 'meta';

export const STORES: StoreName[] = [
  'users',
  'credentials',
  'sessions',
  'challenges',
  'signUps',
  'outbox',
  'events',
  'meta',
];

export const dbName = () => `${authConfig.appId}-mock-api`;

let dbPromise: Promise<MockDb> | undefined;

// The database, opened once, with the demo accounts in it.
export function db() {
  dbPromise ??= openDB<MockApiSchema>(dbName(), 1, {
    upgrade(database) {
      database
        .createObjectStore('users', { keyPath: 'id' })
        .createIndex('email', 'email', { unique: true });
      database
        .createObjectStore('credentials', { keyPath: 'id' })
        .createIndex('userId', 'userId');
      database
        .createObjectStore('sessions', { keyPath: 'id' })
        .createIndex('userId', 'userId');
      database.createObjectStore('challenges', { keyPath: 'challenge' });
      database.createObjectStore('signUps', { keyPath: 'id' });
      database
        .createObjectStore('outbox', { keyPath: 'id', autoIncrement: true })
        .createIndex('to', 'to');
      database
        .createObjectStore('events', { keyPath: 'id', autoIncrement: true })
        .createIndex('userId', 'userId');
      database.createObjectStore('meta', { keyPath: 'key' });
    },
  }).then(async database => {
    await seedOnce(database);
    return database;
  });
  return dbPromise;
}

// Hashing the demo passwords takes a moment, so it happens after the
// upgrade, whose transaction can't wait on WebCrypto.
async function seedOnce(database: MockDb) {
  if (await database.get('meta', 'seeded')) return;
  await seedDemoAccounts(database);
  await database.put('meta', { key: 'seeded', value: Date.now() });
}

// Empties every store and puts the demo accounts back.
export async function resetDb() {
  const database = await db();
  const tx = database.transaction(STORES, 'readwrite');
  await Promise.all([
    ...STORES.map(name => tx.objectStore(name).clear()),
    tx.done,
  ]);
  await seedOnce(database);
}
