import { HttpResponse } from 'msw/http';
import { authConfig } from '../config.ts';
import {
  db,
  type EventRecord,
  type OutboxRecord,
  type SessionMethod,
  type SessionRecord,
  type TokenRecord,
  type UserRecord,
} from './db.ts';
import { passkeyUser, rpID } from './rp.ts';

// What every handler shares: errors, cookies, sessions, the outbox and the
// activity log. msw keeps a mocked Set-Cookie in its own store and hands it
// back as `cookies`, so the handlers read like a real server's, and that
// store works in a third-party frame too, where document.cookie would not.

export const SESSION_COOKIE = 'sid';
export const SIGN_UP_COOKIE = 'signup';
export const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7;
export const SIGN_UP_TTL_MS = 1000 * 60 * 30;
export const CHALLENGE_TTL_MS = 1000 * 60 * 5;

export function fail(status: number, code: string, message: string) {
  return HttpResponse.json({ error: { code, message } }, { status });
}

// The request's JSON body, or an empty object for a body that isn't one.
export async function body(request: Request) {
  const value: unknown = await request.json().catch(() => ({}));
  return (value && typeof value === 'object' ? value : {}) as Record<
    string,
    unknown
  >;
}

export function isEmail(value: unknown): value is string {
  return typeof value === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export const text = (value: unknown) =>
  typeof value === 'string' ? value.trim() : '';

// Cookies are host-only: no Domain attribute, so a demo on a subdomain keeps
// its session to itself, apart from the site's other subdomains.
export function cookie(name: string, value: string, maxAgeMs: number) {
  return `${name}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${Math.floor(maxAgeMs / 1000)}`;
}

export const clearCookie = (name: string) => cookie(name, '', 0);

export function publicUser(user: UserRecord) {
  return { id: user.id, email: user.email, name: user.name, role: user.role };
}

export async function startSession(
  user: UserRecord,
  method: SessionMethod,
  request: Request,
  // Links of these kinds stop working as the session starts.
  ending: TokenRecord['purpose'][] = []
) {
  const now = Date.now();
  const session: SessionRecord = {
    id: crypto.randomUUID(),
    userId: user.id,
    credentialsVersion: user.credentialsVersion ?? 0,
    method,
    userAgent: request.headers.get('user-agent') ?? navigator.userAgent,
    createdAt: now,
    lastSeenAt: now,
    expiresAt: now + SESSION_TTL_MS,
  };
  // The session is written only if the account is still as the sign-in
  // read it, checked in the same transaction: a reset that landed meanwhile
  // makes this sign-in fail, rather than succeed with a session that the
  // next request refuses.
  // Ending the links in the same transaction means a recovery can't finish
  // between the session starting and its links going.
  const tx = (await db()).transaction(
    ['users', 'sessions', 'tokens'],
    'readwrite'
  );
  const stored = await tx.objectStore('users').get(user.id);
  const current =
    stored &&
    (stored.credentialsVersion ?? 0) === (user.credentialsVersion ?? 0);
  if (current) {
    await tx.objectStore('sessions').put(session);
    if (ending.length) {
      let cursor = await tx.objectStore('tokens').openCursor();
      while (cursor) {
        if (
          cursor.value.userId === user.id &&
          ending.includes(cursor.value.purpose)
        )
          await cursor.delete();
        cursor = await cursor.continue();
      }
    }
  }
  await tx.done;
  return current ? session : null;
}

// The answer to a sign-in whose account changed under it.
export const staleSignIn = () =>
  fail(
    409,
    'account_changed',
    'Your account changed while you were signing in. Sign in again.'
  );

// How long a session lasts with no activity, the app's idleTimeoutMinutes,
// or null for no limit. A navigation is activity (GET /api/session), and so
// is the keep-alive the pages send while someone is using them.
export function idleLimitMs() {
  const minutes = authConfig.idleTimeoutMinutes;
  return minutes === false || !(minutes > 0) ? null : minutes * 60 * 1000;
}

// Whether a session still stands: not past its end, and not idle for the
// whole limit. A request on a session that doesn't answers as signed out.
export function sessionLive(
  session: SessionRecord | undefined,
  now = Date.now()
): session is SessionRecord {
  if (!session || session.expiresAt < now) return false;
  const idle = idleLimitMs();
  return idle === null || now - session.lastSeenAt < idle;
}

// The time a session has left with no activity, from now, or null with no
// limit.
export function idleMsLeft(session: SessionRecord, now = Date.now()) {
  const idle = idleLimitMs();
  return idle === null ? null : Math.max(0, session.lastSeenAt + idle - now);
}

// Whether the cookie's session ended for want of activity, rather than
// being signed out, reset or run out, so the pages say the right thing.
export async function wentIdle(cookies: Record<string, string>) {
  const id = cookies[SESSION_COOKIE];
  const session = id ? await (await db()).get('sessions', id) : undefined;
  const now = Date.now();
  return Boolean(
    session && session.expiresAt >= now && !sessionLive(session, now)
  );
}

// Where a session that ended because its account was taken off the team
// leaves a note, by the session's id: when that session would have expired,
// after which there's nothing left to explain.
export const removedKey = (sessionId: string) => `removed-session:${sessionId}`;

// Whether the cookie's session ended that way, so the pages say the right
// thing.
export async function wasRemoved(cookies: Record<string, string>) {
  const id = cookies[SESSION_COOKIE];
  const note = id && (await (await db()).get('meta', removedKey(id)));
  return Boolean(note && (note.value as number) > Date.now());
}

// Counts activity on a session that still stands, checked in the same
// transaction, so a session signed out or reset in another tab meanwhile
// isn't written back. Resolves to the session as touched, or null.
export async function touchSession(id: string) {
  const tx = (await db()).transaction('sessions', 'readwrite');
  const stored = await tx.store.get(id);
  const touched = sessionLive(stored)
    ? { ...stored, lastSeenAt: Date.now() }
    : null;
  if (touched) await tx.store.put(touched);
  await tx.done;
  return touched;
}

export async function currentSession(cookies: Record<string, string>) {
  const id = cookies[SESSION_COOKIE];
  if (!id) return null;
  const database = await db();
  const session = await database.get('sessions', id);
  if (!sessionLive(session)) return null;
  const user = await database.get('users', session.userId);
  // A session from before the password was reset ends with the reset, even
  // one a sign-in that was already under way wrote afterwards.
  if (
    !user ||
    (session.credentialsVersion ?? 0) !== (user.credentialsVersion ?? 0)
  )
    return null;
  return { session, user };
}

// The account's passkeys as the browser's WebAuthn signals want them, so a
// signed-in browser can drop any passkey the API no longer accepts.
export async function passkeyState(user: UserRecord, rpID: string) {
  const credentials = await (
    await db()
  ).getAllFromIndex('credentials', 'userId', user.id);
  return {
    rpID,
    userID: user.webauthnUserId,
    credentialIDs: credentials.map(credential => credential.id),
    name: passkeyUser(user.email),
    displayName: user.name,
  };
}

// Starts a session for `user` and answers with it, as every way of signing
// in does: the user, the account's passkeys for the browser's signals, and
// the session cookie, with `extra` fields for the caller.
export async function signedIn(
  user: UserRecord,
  method: SessionMethod,
  request: Request,
  detail?: string,
  extra: Record<string, unknown> = {}
) {
  // Signing in proves the owner still has a way in, so an account recovery
  // someone else started stops here.
  const session = await startSession(user, method, request, [
    'recovery',
    'recovery-cancel',
  ]);
  if (!session) return staleSignIn();
  await logEvent(user, 'Signed in', request, detail);
  return HttpResponse.json(
    {
      ...extra,
      user: publicUser(user),
      passkeys: await passkeyState(user, rpID()),
    },
    {
      headers: {
        'Set-Cookie': cookie(SESSION_COOKIE, session.id, SESSION_TTL_MS),
      },
    }
  );
}

const SEND_AGAIN_AFTER_MS = 1000 * 30;

// Whether an email of this kind may go to `to` now: at most one a
// half-minute. The check and the claim share one transaction, so requests
// at the same moment can't all pass it. A request that may not send issues
// nothing either, and answers the same.
export async function maySend(kind: string, to: string) {
  const key = `sent:${kind}:${to}`;
  const tx = (await db()).transaction('meta', 'readwrite');
  const last = (await tx.store.get(key))?.value;
  const may =
    typeof last !== 'number' || Date.now() - last >= SEND_AGAIN_AFTER_MS;
  if (may) await tx.store.put({ key, value: Date.now() });
  await tx.done;
  return may;
}

// "Sends" an email or a text: the demo inbox shows it.
export async function send(message: Omit<OutboxRecord, 'id' | 'sentAt'>) {
  await (await db()).add('outbox', { ...message, sentAt: Date.now() });
}

export async function logEvent(
  user: UserRecord,
  type: string,
  request: Request,
  detail?: string
) {
  const event: EventRecord = {
    userId: user.id,
    type,
    detail,
    userAgent: request.headers.get('user-agent') ?? navigator.userAgent,
    at: Date.now(),
  };
  await (await db()).add('events', event);
}
