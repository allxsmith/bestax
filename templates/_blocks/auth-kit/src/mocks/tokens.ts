import { isoBase64URL } from '@simplewebauthn/server/helpers';
import { db, type TokenRecord, type UserRecord } from './db.ts';
import { hashCode } from './password.ts';

// Single-use secrets: a sign-in link, a password reset, an SSO round trip.
// The visitor gets the token; the store keeps only its hash, the purpose
// and when it expires.

type TokenFields = Omit<TokenRecord, 'id' | 'purpose' | 'expiresAt'>;

export async function issueToken(
  purpose: TokenRecord['purpose'],
  fields: TokenFields,
  ttlMs: number
) {
  const token = isoBase64URL.fromBuffer(
    crypto.getRandomValues(new Uint8Array(32))
  );
  // Hashed before the transaction opens: a transaction ends when it waits
  // on anything but itself, such as WebCrypto.
  const id = await hashCode(token);
  const database = await db();
  // Expired tokens go first, so the store doesn't grow with every link
  // nobody opened.
  const now = Date.now();
  const tx = database.transaction('tokens', 'readwrite');
  let cursor = await tx.store.openCursor();
  while (cursor) {
    if (cursor.value.expiresAt < now) await cursor.delete();
    cursor = await cursor.continue();
  }
  await tx.store.put({
    ...fields,
    id,
    purpose,
    expiresAt: now + ttlMs,
  });
  await tx.done;
  return token;
}

// The token's record if it is live and for `purpose`, without using it up:
// for a page that shows what the token is for before the visitor acts.
export async function peekToken(
  token: unknown,
  purpose: TokenRecord['purpose']
) {
  if (typeof token !== 'string' || !token) return undefined;
  const record = await (await db()).get('tokens', await hashCode(token));
  if (!record || record.purpose !== purpose || record.expiresAt < Date.now())
    return undefined;
  return record;
}

// The same, and the token is used up. The read and the delete share one
// transaction, so of two requests with the same token only one gets it.
export async function takeToken(
  token: unknown,
  purpose: TokenRecord['purpose']
) {
  if (typeof token !== 'string' || !token) return undefined;
  const id = await hashCode(token);
  const tx = (await db()).transaction('tokens', 'readwrite');
  const record = await tx.store.get(id);
  const live =
    record && record.purpose === purpose && record.expiresAt >= Date.now();
  if (live) await tx.store.delete(id);
  await tx.done;
  return live ? record : undefined;
}

// Changes a token as it is now, in one transaction, so two requests that
// each change part of it keep both changes. `patch` is the fields to set,
// or a function of the token as stored. False when the token is gone.
export async function updateToken(
  id: string,
  patch: Partial<TokenRecord> | ((latest: TokenRecord) => Partial<TokenRecord>)
) {
  const tx = (await db()).transaction('tokens', 'readwrite');
  const latest = await tx.store.get(id);
  if (latest)
    await tx.store.put({
      ...latest,
      ...(typeof patch === 'function' ? patch(latest) : patch),
    });
  await tx.done;
  return Boolean(latest);
}

// Takes a link sent to an account, and reads the account in the same
// transaction, so the account is as it was when the link was used: a
// password reset that lands a moment later ends the session it starts.
export async function takeTokenWithUser(
  token: unknown,
  purpose: TokenRecord['purpose']
) {
  if (typeof token !== 'string' || !token) return undefined;
  const id = await hashCode(token);
  const tx = (await db()).transaction(['tokens', 'users'], 'readwrite');
  const tokens = tx.objectStore('tokens');
  const record = await tokens.get(id);
  const live =
    record?.userId &&
    record.purpose === purpose &&
    record.expiresAt >= Date.now();
  let user: UserRecord | undefined;
  if (live) {
    await tokens.delete(id);
    user = await tx.objectStore('users').get(record.userId!);
  }
  await tx.done;
  return live && user ? { record, user } : undefined;
}

// Takes a single sign-on's state and code, and reads the account the code
// names, in one transaction, as takeTokenWithUser does for a link. Each is
// spent only if it's live and for its purpose, as takeToken spends one.
export async function takeSsoTokens(state: unknown, code: unknown) {
  if (typeof state !== 'string' || !state) return undefined;
  if (typeof code !== 'string' || !code) return undefined;
  const ids = await Promise.all([hashCode(state), hashCode(code)]);
  const tx = (await db()).transaction(['tokens', 'users'], 'readwrite');
  const tokens = tx.objectStore('tokens');
  const take = async (id: string, purpose: TokenRecord['purpose']) => {
    const record = await tokens.get(id);
    if (!record || record.purpose !== purpose) return undefined;
    if (record.expiresAt < Date.now()) return undefined;
    await tokens.delete(id);
    return record;
  };
  const stateRecord = await take(ids[0], 'sso-state');
  const codeRecord = await take(ids[1], 'sso-code');
  const user = codeRecord?.email
    ? await tx.objectStore('users').index('email').get(codeRecord.email)
    : undefined;
  await tx.done;
  return { state: stateRecord, code: codeRecord, user };
}

// Voids every link and code still out for `userId`, as a new password does,
// or only those for `purposes`.
export async function dropTokensOf(
  userId: string,
  purposes?: TokenRecord['purpose'][]
) {
  const tx = (await db()).transaction('tokens', 'readwrite');
  let cursor = await tx.store.openCursor();
  while (cursor) {
    const { userId: owner, purpose } = cursor.value;
    if (owner === userId && (!purposes || purposes.includes(purpose)))
      await cursor.delete();
    cursor = await cursor.continue();
  }
  await tx.done;
}
