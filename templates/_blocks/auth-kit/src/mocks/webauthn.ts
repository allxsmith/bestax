import type { VerifiedRegistrationResponse } from '@simplewebauthn/server';
import { db, type ChallengeRecord, type CredentialRecord } from './db.ts';
import { CHALLENGE_TTL_MS } from './http.ts';

// The challenge store and the passkey record, shared by sign-up, sign-in and
// the security pages.

export async function saveChallenge(
  challenge: string,
  purpose: ChallengeRecord['purpose'],
  owner: Pick<ChallengeRecord, 'userId' | 'signUpId'> = {}
) {
  const database = await db();
  // Expired challenges go first, so the store doesn't grow with every
  // sign-in page someone opened and left.
  const now = Date.now();
  const tx = database.transaction('challenges', 'readwrite');
  let cursor = await tx.store.openCursor();
  while (cursor) {
    if (cursor.value.expiresAt < now) await cursor.delete();
    cursor = await cursor.continue();
  }
  await tx.store.put({
    challenge,
    purpose,
    ...owner,
    expiresAt: now + CHALLENGE_TTL_MS,
  });
  await tx.done;
}

// Takes a challenge out of the store: it can be used once, before it
// expires, for the purpose it was issued for. The read and the delete share
// one transaction, so of two responses to one challenge only one gets it.
export async function takeChallenge(
  challenge: string,
  purpose: ChallengeRecord['purpose']
) {
  const tx = (await db()).transaction('challenges', 'readwrite');
  const record = await tx.store.get(challenge);
  if (record) await tx.store.delete(challenge);
  await tx.done;
  if (!record || record.purpose !== purpose || record.expiresAt < Date.now()) {
    return undefined;
  }
  return record;
}

export function credentialRecord(
  userId: string,
  info: NonNullable<VerifiedRegistrationResponse['registrationInfo']>,
  name: string
): CredentialRecord {
  const { credential, credentialDeviceType, credentialBackedUp, aaguid } = info;
  return {
    id: credential.id,
    userId,
    publicKey: credential.publicKey,
    counter: credential.counter,
    transports: credential.transports,
    deviceType: credentialDeviceType,
    backedUp: credentialBackedUp,
    aaguid,
    name,
    createdAt: Date.now(),
  };
}

// Records a passkey's use, on the record as it is now: one removed while it
// was being checked stays removed, and one renamed keeps its new name.
// Resolves to whether it's still there.
export async function recordPasskeyUse(id: string, counter: number) {
  const tx = (await db()).transaction('credentials', 'readwrite');
  const stored = await tx.store.get(id);
  if (stored)
    await tx.store.put({ ...stored, counter, lastUsedAt: Date.now() });
  await tx.done;
  return Boolean(stored);
}

// A name for a new passkey, from the browser it was made in, which the
// security page lets the owner change.
export function passkeyName(userAgent: string | null) {
  const ua = userAgent ?? '';
  const browser = /Edg\//.test(ua)
    ? 'Edge'
    : /Firefox\//.test(ua)
      ? 'Firefox'
      : /Chrome\//.test(ua)
        ? 'Chrome'
        : /Safari\//.test(ua)
          ? 'Safari'
          : 'a browser';
  const os = /Android/.test(ua)
    ? 'Android'
    : /iPhone|iPad/.test(ua)
      ? 'iOS'
      : /Mac OS X/.test(ua)
        ? 'macOS'
        : /Windows/.test(ua)
          ? 'Windows'
          : /Linux/.test(ua)
            ? 'Linux'
            : '';
  return os ? `Passkey from ${browser} on ${os}` : `Passkey from ${browser}`;
}
