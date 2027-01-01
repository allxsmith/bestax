import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { WebAuthnCredential } from '@simplewebauthn/server';
import { authConfig } from '../config.ts';
import type { Role } from '../api/auth.ts';
import { hashPassword, verifyPassword } from './password.ts';
import { DEMO_ACCOUNTS, demoUsers, demoInvitations } from './seed.ts';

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
  // When the password was last set, for the security center.
  passwordChangedAt?: number;
  // Goes up each time the password is reset, so a session started with
  // the account as it was before stops working.
  credentialsVersion?: number;
  // The domain of the organization whose single sign-on made the account,
  // which signs in there rather than with a password of its own.
  sso?: string;
  // Two-factor, once it's on: the authenticator app's secret (base32), the
  // last step a code was used at, so each code works once, a phone for a
  // backup text, and the hashes of the recovery codes not yet used.
  mfaEnabledAt?: number;
  totpSecret?: string;
  totpLastStep?: number;
  phone?: string;
  recoveryCodes?: string[];
  // A secret being set up, until a code from it confirms the app has it.
  pendingTotpSecret?: string;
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

export type SessionMethod =
  'password' | 'passkey' | 'magic-link' | 'sso' | 'sign-up' | 'demo';

export interface SessionRecord {
  id: string;
  userId: string;
  // The account's credentialsVersion when the sign-in was checked.
  credentialsVersion: number;
  method: SessionMethod;
  userAgent: string;
  createdAt: number;
  lastSeenAt: number;
  expiresAt: number;
  // When this session last confirmed it was the owner (step-up), for the
  // security center's sensitive changes.
  steppedUpAt?: number;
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
  // A sign-up an invitation started: the invitation, and its link's hash as
  // it was when accepted. The account is made only while that link is still
  // the invitation's, and takes the role the invitation has then.
  invitation?: { id: string; tokenHash: string };
  createdAt: number;
}

// An invitation to the team, from when it's sent until it's accepted,
// declined, revoked or past its week. It is for one address, and one
// address has at most one. Like a token, it keeps only its link's hash,
// which a resend replaces, so the link sent before stops working.
export interface InvitationRecord {
  id: string;
  tokenHash: string;
  email: string;
  role: Role;
  // Who sent it, and their name as it was, for an inviter since deleted.
  invitedBy: string;
  invitedByName: string;
  // What they wrote to go with it.
  note?: string;
  createdAt: number;
  sentAt: number;
  expiresAt: number;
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

// A single-use secret the API emailed or handed out: a sign-in link, a
// password reset, an SSO round trip, a link that lifts a password lock, a
// code that confirms a new email and the link that undoes it. Keyed by the
// token's SHA-256, so the store never holds a token that works.
export interface TokenRecord {
  id: string;
  purpose:
    | 'magic-link'
    | 'reset-password'
    | 'sso-state'
    | 'sso-code'
    | 'mfa'
    | 'recovery'
    | 'recovery-cancel'
    | 'unlock'
    | 'email-change'
    | 'email-undo';
  userId?: string;
  // The address a link is for: a new email being confirmed, or the old one
  // an undo puts back.
  email?: string;
  next?: string;
  // An email change's: the session that asked for it, the only one that
  // can confirm it.
  sessionId?: string;
  // A code sent with it (a text during two-factor, an email during
  // recovery), by hash, with the tries spent on it.
  codeHash?: string;
  attempts?: number;
  // A second-factor sign-in's: the account's credentials version when its
  // password or link was checked, which the session it starts carries.
  credentialsVersion?: number;
  // Account recovery: when the code checked out, and when the hold ends.
  verifiedAt?: number;
  readyAt?: number;
  // Another token's id: an SSO code names the sign-in it was issued for,
  // a recovery's cancel link names the recovery, and the reset an undo
  // hands out names the undo.
  ref?: string;
  // Two-factor: how the first step signed in, for the session it becomes.
  method?: SessionMethod;
  expiresAt: number;
}

export interface MockApiSchema extends DBSchema {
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
  tokens: { key: string; value: TokenRecord };
  invitations: {
    key: string;
    value: InvitationRecord;
    indexes: { email: string; tokenHash: string };
  };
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
  | 'tokens'
  | 'invitations'
  | 'meta';

export const STORES: StoreName[] = [
  'users',
  'credentials',
  'sessions',
  'challenges',
  'signUps',
  'outbox',
  'events',
  'tokens',
  'invitations',
  'meta',
];

export const dbName = () => `${authConfig.appId}-mock-api`;

let dbPromise: Promise<MockDb> | undefined;

// The database, opened once, with the demo accounts in it. Each version
// adds what it needs to the one before, so a visitor's data from an older
// version of the app carries over.
export function db() {
  dbPromise ??= openDB<MockApiSchema>(dbName(), 3, {
    // A newer version of the app, opened in another tab, can only upgrade
    // the database once this tab lets go of it, so this tab reloads into
    // the newer version.
    blocking() {
      location.reload();
    },
    // An older tab that doesn't let go holds this one back until it closes.
    blocked() {
      console.warn(
        `Close the other tabs of ${authConfig.appName} to finish updating it.`
      );
    },
    upgrade(database, oldVersion) {
      if (oldVersion < 1) createFirstStores(database);
      if (oldVersion < 2) {
        database.createObjectStore('tokens', { keyPath: 'id' });
      }
      if (oldVersion < 3) {
        const invitations = database.createObjectStore('invitations', {
          keyPath: 'id',
        });
        // One invitation an address, which the index holds the store to.
        invitations.createIndex('email', 'email', { unique: true });
        invitations.createIndex('tokenHash', 'tokenHash', { unique: true });
      }
    },
  }).then(async database => {
    // The move goes first, so the seed finds the owner at the new address
    // and doesn't add a second one.
    await moveDemoOwner(database);
    await renameDemoOwner(database);
    await seedOnce(database);
    return database;
  });
  return dbPromise;
}

function createFirstStores(database: IDBPDatabase<MockApiSchema>) {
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
}

// Hashing the demo passwords takes a moment, so it happens before the
// transaction, which can't wait on WebCrypto. The accounts and the marker
// then go in together, after the marker is checked again, so two tabs
// opening at once seed once, and an interrupted seed leaves nothing half
// done. An account whose email is already there is left as it is, so a
// database an older build seeded part of still opens.
async function seedOnce(database: MockDb) {
  if (await database.get('meta', 'seeded')) return;
  const users = await demoUsers();
  const invited = await demoInvitations(users[0]);
  const tx = database.transaction(
    ['users', 'invitations', 'meta'],
    'readwrite'
  );
  const store = tx.objectStore('users');
  if (!(await tx.objectStore('meta').get('seeded'))) {
    for (const user of users)
      if (!(await store.index('email').getKey(user.email)))
        await store.put(user);
    // The owner's own record, and not one an older build seeded, sent these.
    if (await store.get(users[0].id))
      for (const invitation of invited)
        await tx.objectStore('invitations').put(invitation);
    await tx.objectStore('meta').put({ key: 'seeded', value: Date.now() });
  }
  await tx.done;
}

// The demo owner's first address and password were long. A database seeded
// with them gets the short ones the sign-in page now offers, once: the
// address if nobody has the new one, and the password only if it is still
// the seeded one, so a visitor's own change stands.
const FIRST_OWNER = {
  email: 'avery.okonjo@example.com',
  password: 'lantern-harbor-42',
};
const OWNER_MOVED = 'demo-owner-moved';

async function moveDemoOwner(database: MockDb) {
  if (await database.get('meta', OWNER_MOVED)) return;
  const now = DEMO_ACCOUNTS[0];
  const old = await database.getFromIndex('users', 'email', FIRST_OWNER.email);
  // Hashing can't happen inside the transaction, which won't wait on
  // WebCrypto.
  const seeded =
    old?.passwordHash &&
    old.passwordSalt &&
    (await verifyPassword(
      FIRST_OWNER.password,
      old.passwordHash,
      old.passwordSalt
    ))
      ? await hashPassword(now.password)
      : undefined;
  const tx = database.transaction(['users', 'meta'], 'readwrite');
  const users = tx.objectStore('users');
  const meta = tx.objectStore('meta');
  const user = old && (await users.get(old.id));
  if (
    !(await meta.get(OWNER_MOVED)) &&
    user?.email === FIRST_OWNER.email &&
    !(await users.index('email').getKey(now.email)) &&
    !(await holderOf(meta, now.email))
  ) {
    user.email = now.email;
    if (seeded && user.passwordHash === old?.passwordHash) {
      user.passwordHash = seeded.hash;
      user.passwordSalt = seeded.salt;
    }
    await users.put(user);
  }
  await meta.put({ key: OWNER_MOVED, value: Date.now() });
  await tx.done;
}

// The demo owner's first name was the one in that address. A database seeded
// with it gets the name the demo has now, once, on the account and on the
// invitations it sent, and only where it is still exactly the seeded one, so
// a name the visitor chose stands. The marker is apart from the move's, which
// a browser that already has the short address holds.
const FIRST_OWNER_NAME = FIRST_OWNER.email
  .split('@')[0]
  .split('.')
  .map(part => part[0].toUpperCase() + part.slice(1))
  .join(' ');
const OWNER_RENAMED = 'demo-owner-renamed';

async function renameDemoOwner(database: MockDb) {
  if (await database.get('meta', OWNER_RENAMED)) return;
  const { name } = DEMO_ACCOUNTS[0];
  const tx = database.transaction(
    ['users', 'invitations', 'meta'],
    'readwrite'
  );
  const users = tx.objectStore('users');
  const invitations = tx.objectStore('invitations');
  const meta = tx.objectStore('meta');
  if (!(await meta.get(OWNER_RENAMED))) {
    for (const user of await users.getAll())
      if (user.name === FIRST_OWNER_NAME) await users.put({ ...user, name });
    for (const invitation of await invitations.getAll())
      if (invitation.invitedByName === FIRST_OWNER_NAME)
        await invitations.put({ ...invitation, invitedByName: name });
    await meta.put({ key: OWNER_RENAMED, value: Date.now() });
  }
  await tx.done;
}

// While an email change can be undone, the old address is held for the
// account it came from: sign-up, single sign-on and other accounts' email
// changes treat it as taken, so nobody can claim it and break the undo. A
// hold lives in `meta`, by address, until the undo link would expire.
export const holdKey = (email: string) => `email-hold:${email}`;

export interface EmailHold {
  userId: string;
  until: number;
}

// The account holding `email`, if a hold on it is still live. Pass the
// `meta` store of the transaction that acts on the answer.
export async function holderOf(
  meta: { get(key: string): Promise<{ value: unknown } | undefined> },
  email: string
) {
  const hold = (await meta.get(holdKey(email)))?.value as EmailHold | undefined;
  return hold && hold.until > Date.now() ? hold.userId : undefined;
}

// Adds an account unless its email already has one, or is held for one,
// checking and adding in one transaction, so two sign-ups (or a sign-up and
// a first single sign-on) finishing at once for one email can't both pass
// the check. Returns the account that holds the email, if it exists, and
// whether it's the one just added.
export async function addUserOnce(user: UserRecord) {
  const tx = (await db()).transaction(['users', 'meta'], 'readwrite');
  const users = tx.objectStore('users');
  const existing = await users.index('email').get(user.email);
  const held = await holderOf(tx.objectStore('meta'), user.email);
  if (!existing && !held) await users.add(user);
  await tx.done;
  return existing || held
    ? { user: existing, created: false }
    : { user, created: true };
}

// Whether an account with role `by` may invite someone as `role`: an owner
// as anything, an admin as a member or an admin, a member as nothing.
export const mayGrant = (by: Role | undefined, role: Role) =>
  by === 'owner' || (by === 'admin' && role !== 'owner');

// Makes the account an invitation is for, and spends the invitation, in one
// transaction: the invitation is read, checked and deleted where the
// account is added, so a link works once however many sign-ups it started,
// and a revoke, a resend or a decline that landed first leaves no account.
// The account takes the role the invitation has now. `taken` when the
// address has an account or is held for one, as addUserOnce says it.
export async function addInvitedUser(
  user: Omit<UserRecord, 'role'>,
  invitation: { id: string; tokenHash: string }
) {
  const tx = (await db()).transaction(
    ['users', 'meta', 'invitations'],
    'readwrite'
  );
  const users = tx.objectStore('users');
  const invitations = tx.objectStore('invitations');
  const stored = await invitations.get(invitation.id);
  // Whoever sent it must still be able to: an invitation from an account
  // that has since been demoted or deleted grants nothing.
  const inviter = stored && (await users.get(stored.invitedBy));
  const live =
    stored &&
    stored.tokenHash === invitation.tokenHash &&
    stored.email === user.email &&
    stored.expiresAt >= Date.now() &&
    mayGrant(inviter?.role, stored.role);
  const taken =
    Boolean(await users.index('email').getKey(user.email)) ||
    Boolean(await holderOf(tx.objectStore('meta'), user.email));
  let created: UserRecord | undefined;
  if (live && !taken) {
    created = { ...user, role: stored.role };
    await users.add(created);
    await invitations.delete(stored.id);
  }
  await tx.done;
  if (created) return { user: created, invitation: stored! };
  return { refused: live ? ('taken' as const) : ('invitation' as const) };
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
