import { http, HttpResponse } from 'msw/http';
import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
  type AuthenticationResponseJSON,
  type RegistrationResponseJSON,
} from '@simplewebauthn/server';
import { isoBase64URL } from '@simplewebauthn/server/helpers';
import { authConfig } from '../../config.ts';
import { db, type SessionRecord, type UserRecord } from '../db.ts';
import {
  body,
  currentSession,
  fail,
  logEvent,
  passkeyState,
  send,
  sessionLive,
  text,
} from '../http.ts';
import { hashPassword, passwordProblem, verifyPassword } from '../password.ts';
import {
  allowedTopOrigins,
  authenticatorSelection,
  expectedOrigin,
  rpID,
  rpName,
  supportedAlgorithmIDs,
} from '../rp.ts';
import {
  credentialRecord,
  passkeyName,
  recordPasskeyUse,
  saveChallenge,
  takeChallenge,
} from '../webauthn.ts';
import {
  passwordLockedOut,
  settlePasswordTry,
  takePasswordTry,
} from '../lockout.ts';
import { endsWithNewPassword } from '../tokens.ts';
import { ssoOnly } from './links.ts';
import { checkFactor } from './mfa.ts';

// The security center's API: what the account signs in with and where it's
// signed in, and the changes to those that need a fresh check first.

// How long a fresh check (step-up) covers the sensitive changes after it.
export const STEP_UP_MS = 1000 * 60 * 5;
// How far back the activity list goes.
const ACTIVITY_MS = 1000 * 60 * 60 * 24 * 30;

export const signedOut = () => fail(401, 'signed_out', 'Sign in first.');

// What a sensitive change answers without a fresh check: the page asks for
// one, then tries the change again.
export const stepUpFirst = () =>
  fail(403, 'step_up', 'Confirm it’s you before making this change.');

const tooManyTries = () =>
  fail(429, 'locked', 'Too many wrong tries. Try again in 15 minutes.');

// An account single sign-on made takes no password or passkey of its own:
// either would be a way in its organization can't close.
const organizationOnly = () =>
  fail(
    403,
    'organization',
    'Your organization signs you in, so this account takes no password or passkey of its own.'
  );

// The ways the account can confirm it's them: a passkey, and the code when
// two-factor is on or else the password.
async function waysToCheck(user: UserRecord) {
  const passkeys = await (
    await db()
  ).countFromIndex('credentials', 'userId', user.id);
  const code = Boolean(user.mfaEnabledAt && user.totpSecret);
  return {
    passkey: passkeys > 0,
    code,
    password: Boolean(user.passwordHash) && !code,
  };
}

// Until when a fresh check covers the session's sensitive changes, or null.
// An account single sign-on made, with no way of its own to confirm, has
// its organization's sign-in as the check, so a sign-in that recent counts.
async function checkedUntil(user: UserRecord, session: SessionRecord) {
  const now = Date.now();
  const stepped = (session.steppedUpAt ?? 0) + STEP_UP_MS;
  if (stepped > now) return stepped;
  const ways = await waysToCheck(user);
  const signedIn = session.createdAt + STEP_UP_MS;
  return ssoOnly(user) &&
    !ways.passkey &&
    !ways.code &&
    !ways.password &&
    signedIn > now
    ? signedIn
    : null;
}

export const checkedFresh = async (user: UserRecord, session: SessionRecord) =>
  (await checkedUntil(user, session)) !== null;

// A browser and system, from a user agent, for the sessions list.
export function deviceOf(userAgent: string) {
  const browser = /Edg\//.test(userAgent)
    ? 'Edge'
    : /Firefox\//.test(userAgent)
      ? 'Firefox'
      : /Chrome\//.test(userAgent)
        ? 'Chrome'
        : /Safari\//.test(userAgent)
          ? 'Safari'
          : 'A browser';
  const system = /iPhone|iPad/.test(userAgent)
    ? 'iOS'
    : /Android/.test(userAgent)
      ? 'Android'
      : /Mac OS X/.test(userAgent)
        ? 'macOS'
        : /Windows/.test(userAgent)
          ? 'Windows'
          : /Linux/.test(userAgent)
            ? 'Linux'
            : 'another system';
  return {
    label: `${browser} on ${system}`,
    phone: /iPhone|Android/.test(userAgent),
  };
}

// What the page knows a signed-in device by: a hash of its session's id,
// so the page never holds another device's session credential, which the
// HttpOnly cookie keeps from scripts.
async function sessionHandle(id: string) {
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(id)
  );
  return isoBase64URL.fromBuffer(new Uint8Array(digest)).slice(0, 22);
}

// Whether a session read in a write's transaction still stands: there, and
// not run out, or gone idle, while the request waited.
const standing = (session: SessionRecord | undefined) => sessionLive(session);

// Records a fresh check on the session, while the session still stands.
async function markSteppedUp(sessionId: string) {
  const tx = (await db()).transaction('sessions', 'readwrite');
  const stored = await tx.store.get(sessionId);
  const live = standing(stored);
  if (live) await tx.store.put({ ...stored!, steppedUpAt: Date.now() });
  await tx.done;
  return live;
}

// How many accounts are owners. The mock keeps no team record: every
// account is on the one team, and its role says what it may do there.
export async function ownerCount(users?: { getAll(): Promise<UserRecord[]> }) {
  const all = users ? await users.getAll() : await (await db()).getAll('users');
  return all.filter(each => each.role === 'owner').length;
}

export const securityHandlers = [
  http.get('/api/account/security', async ({ cookies }) => {
    const current = await currentSession(cookies);
    if (!current) return signedOut();
    const { user, session } = current;
    const database = await db();
    const [passkeys, sessions, events, owners] = await Promise.all([
      database.getAllFromIndex('credentials', 'userId', user.id),
      database.getAllFromIndex('sessions', 'userId', user.id),
      database.getAllFromIndex('events', 'userId', user.id),
      ownerCount(),
    ]);
    const now = Date.now();
    return HttpResponse.json({
      passkeys: passkeys
        .sort((a, b) => b.createdAt - a.createdAt)
        .map(passkey => ({
          id: passkey.id,
          name: passkey.name,
          synced: passkey.backedUp,
          createdAt: passkey.createdAt,
          lastUsedAt: passkey.lastUsedAt ?? null,
        })),
      sessions: await Promise.all(
        sessions
          .filter(each => sessionLive(each, now))
          .sort((a, b) => b.lastSeenAt - a.lastSeenAt)
          .map(async each => ({
            id: await sessionHandle(each.id),
            device: deviceOf(each.userAgent),
            method: each.method,
            createdAt: each.createdAt,
            lastSeenAt: each.lastSeenAt,
            current: each.id === session.id,
          }))
      ),
      activity: events
        .filter(event => now - event.at < ACTIVITY_MS)
        .sort((a, b) => b.at - a.at)
        .slice(0, 20)
        .map(event => ({
          type: event.type,
          detail: event.detail ?? null,
          device: deviceOf(event.userAgent).label,
          at: event.at,
        })),
      email: user.email,
      // The organization whose single sign-on made the account, which finds
      // it by its email, so the address is the organization's to change.
      emailManagedBy: user.sso ?? null,
      // The team's only owner can't delete the account until someone else
      // is an owner too.
      lastOwner: user.role === 'owner' && owners === 1,
      password: Boolean(user.passwordHash),
      passwordChangedAt: user.passwordHash
        ? (user.passwordChangedAt ?? null)
        : null,
      twoFactor: Boolean(user.mfaEnabledAt),
      organization: ssoOnly(user) ? (user.sso ?? null) : null,
      steppedUpUntil: await checkedUntil(user, session),
    });
  }),

  // The fresh check: a passkey of this account's, an authenticator code,
  // or the password, whichever the account has.
  http.post('/api/account/step-up/options', async ({ cookies }) => {
    const current = await currentSession(cookies);
    if (!current) return signedOut();
    const { user } = current;
    const passkeys = await (
      await db()
    ).getAllFromIndex('credentials', 'userId', user.id);
    const options = await generateAuthenticationOptions({
      rpID: rpID(),
      userVerification: 'required',
      allowCredentials: passkeys.map(passkey => ({
        id: passkey.id,
        transports: passkey.transports,
      })),
    });
    await saveChallenge(options.challenge, 'authenticate', {
      userId: user.id,
    });
    return HttpResponse.json({ options, methods: await waysToCheck(user) });
  }),

  http.post('/api/account/step-up', async ({ request, cookies }) => {
    const current = await currentSession(cookies);
    if (!current) return signedOut();
    const { user, session } = current;
    const input = await body(request);
    const method = text(input.method);
    let checked = false;
    if (method === 'passkey') {
      const response = input.response as AuthenticationResponseJSON | undefined;
      const database = await db();
      const credential =
        response && (await database.get('credentials', response.id));
      if (!response || !credential || credential.userId !== user.id)
        return fail(400, 'passkey', 'Use a passkey of this account’s.');
      try {
        const verification = await verifyAuthenticationResponse({
          response,
          expectedChallenge: async challenge =>
            (await takeChallenge(challenge, 'authenticate'))?.userId ===
            user.id,
          expectedOrigin: expectedOrigin(),
          expectedRPID: rpID(),
          expectedTopOrigin: allowedTopOrigins,
          credential: {
            id: credential.id,
            publicKey: credential.publicKey,
            counter: credential.counter,
            transports: credential.transports,
          },
          requireUserVerification: true,
        });
        checked =
          verification.verified &&
          // Removed while it was checked, it proves nothing.
          (await recordPasskeyUse(
            credential.id,
            verification.authenticationInfo.newCounter
          ));
      } catch (cause) {
        return fail(400, 'passkey', (cause as Error).message);
      }
    } else if (method === 'code' && user.mfaEnabledAt && user.totpSecret) {
      // As a sign-in's second step takes one: unspent, and counted against
      // the account when wrong, so a stolen session can't guess its way to
      // a fresh check.
      const factor = await checkFactor(user, ['totp'], text(input.code));
      if ('refused' in factor) {
        if (factor.refused === 'locked') return tooManyTries();
        if (factor.refused === 'spent')
          return fail(
            400,
            'spent',
            'That code was just used. Wait for the next one your app shows.'
          );
      } else checked = true;
    } else if (
      method === 'password' &&
      user.passwordHash &&
      // With two-factor on, the password alone is half of a sign-in, so
      // the check takes the code.
      !(user.mfaEnabledAt && user.totpSecret)
    ) {
      // Each try here counts toward the same lock as at sign-in, so a
      // stolen session can't guess more passwords than a stranger can.
      const attempt = await takePasswordTry(user.email, user);
      if (!attempt) return passwordLockedOut();
      // As typed: spaces at either end are part of a password.
      checked = await verifyPassword(
        typeof input.password === 'string' ? input.password : '',
        user.passwordHash,
        user.passwordSalt ?? ''
      );
      await settlePasswordTry(user.email, user, request, attempt, checked);
      if (!checked && attempt.last) return passwordLockedOut();
    }
    if (!checked)
      return fail(400, 'step_up_failed', 'That didn’t check out. Try again.');
    if (!(await markSteppedUp(session.id))) return signedOut();
    await logEvent(user, 'Confirmed it’s them', request, method);
    return HttpResponse.json({ until: Date.now() + STEP_UP_MS });
  }),

  // A new passkey: a new way in, so it takes a fresh check.
  http.post('/api/account/passkeys/options', async ({ cookies }) => {
    const current = await currentSession(cookies);
    if (!current) return signedOut();
    const { user, session } = current;
    if (ssoOnly(user)) return organizationOnly();
    if (!(await checkedFresh(user, session))) return stepUpFirst();
    const passkeys = await (
      await db()
    ).getAllFromIndex('credentials', 'userId', user.id);
    const options = await generateRegistrationOptions({
      rpName: rpName(),
      rpID: rpID(),
      userName: user.email,
      userDisplayName: user.name,
      userID: isoBase64URL.toBuffer(user.webauthnUserId),
      attestationType: 'none',
      authenticatorSelection,
      supportedAlgorithmIDs,
      excludeCredentials: passkeys.map(passkey => ({
        id: passkey.id,
        transports: passkey.transports,
      })),
    });
    await saveChallenge(options.challenge, 'register', { userId: user.id });
    return HttpResponse.json({ options });
  }),

  http.post('/api/account/passkeys', async ({ request, cookies }) => {
    const current = await currentSession(cookies);
    if (!current) return signedOut();
    const { user, session } = current;
    if (ssoOnly(user)) return organizationOnly();
    if (!(await checkedFresh(user, session))) return stepUpFirst();
    const { response } = (await body(request)) as {
      response?: RegistrationResponseJSON;
    };
    if (!response) return fail(400, 'response', 'No passkey was sent.');
    let verification;
    try {
      verification = await verifyRegistrationResponse({
        response,
        expectedChallenge: async challenge =>
          (await takeChallenge(challenge, 'register'))?.userId === user.id,
        expectedOrigin: expectedOrigin(),
        expectedRPID: rpID(),
        expectedTopOrigin: allowedTopOrigins,
        requireUserVerification: true,
        supportedAlgorithmIDs,
      });
    } catch (cause) {
      return fail(400, 'passkey', (cause as Error).message);
    }
    if (!verification.verified)
      return fail(400, 'passkey', 'The passkey could not be verified.');
    const name = passkeyName(request.headers.get('user-agent'));
    const record = credentialRecord(
      user.id,
      verification.registrationInfo,
      name
    );
    const tx = (await db()).transaction(
      ['sessions', 'credentials'],
      'readwrite'
    );
    const live = standing(await tx.objectStore('sessions').get(session.id));
    if (live) await tx.objectStore('credentials').add(record);
    await tx.done;
    if (!live) return signedOut();
    await logEvent(user, 'Passkey added', request, name);
    await send({
      channel: 'email',
      to: user.email,
      subject: `A passkey was added to your ${authConfig.appName} account`,
      text: `"${name}" now signs in to your account. If this wasn't you, remove it in Security and change your password.`,
    });
    return HttpResponse.json({
      passkey: { id: record.id, name },
      passkeys: await passkeyState(user, rpID()),
    });
  }),

  // A name is only a label, so renaming takes no fresh check.
  http.post('/api/account/passkeys/rename', async ({ request, cookies }) => {
    const current = await currentSession(cookies);
    if (!current) return signedOut();
    const input = await body(request);
    const name = text(input.name).slice(0, 60);
    if (!name) return fail(400, 'name', 'Give the passkey a name.');
    const tx = (await db()).transaction(
      ['sessions', 'credentials'],
      'readwrite'
    );
    const live = standing(
      await tx.objectStore('sessions').get(current.session.id)
    );
    const credentials = tx.objectStore('credentials');
    const passkey = await credentials.get(text(input.id));
    const mine = passkey?.userId === current.user.id;
    if (live && passkey && mine) await credentials.put({ ...passkey, name });
    await tx.done;
    if (!live) return signedOut();
    if (!mine) return fail(404, 'no_passkey', 'That passkey isn’t here.');
    return HttpResponse.json({ ok: true });
  }),

  http.post('/api/account/passkeys/remove', async ({ request, cookies }) => {
    const current = await currentSession(cookies);
    if (!current) return signedOut();
    const { user, session } = current;
    if (!(await checkedFresh(user, session))) return stepUpFirst();
    const id = text((await body(request)).id);
    // The account must keep a way in without it, a password or another
    // passkey, checked in the transaction that removes it, so two removes
    // at once can't take the last two.
    const tx = (await db()).transaction(
      ['users', 'credentials', 'sessions'],
      'readwrite'
    );
    const live = standing(await tx.objectStore('sessions').get(session.id));
    const credentials = tx.objectStore('credentials');
    const passkey = await credentials.get(id);
    const mine = passkey?.userId === user.id;
    const stored = await tx.objectStore('users').get(user.id);
    const keepsAWayIn =
      Boolean(stored?.passwordHash) ||
      (await credentials.index('userId').getAllKeys(user.id)).some(
        key => key !== id
      );
    if (live && mine && keepsAWayIn) await credentials.delete(id);
    await tx.done;
    if (!live) return signedOut();
    if (!passkey || !mine)
      return fail(404, 'no_passkey', 'That passkey isn’t here.');
    if (!keepsAWayIn)
      return fail(
        409,
        'last_way_in',
        'This is your only way to sign in. Add another passkey or a password first.'
      );
    await logEvent(user, 'Passkey removed', request, passkey.name);
    return HttpResponse.json({ passkeys: await passkeyState(user, rpID()) });
  }),

  // A new password signs every other device out: the account's credentials
  // version goes up, and this session moves up with it, in one transaction.
  http.post('/api/account/password', async ({ request, cookies }) => {
    const current = await currentSession(cookies);
    if (!current) return signedOut();
    const { user, session } = current;
    if (ssoOnly(user)) return organizationOnly();
    if (!(await checkedFresh(user, session))) return stepUpFirst();
    const password = (await body(request)).password;
    const problem = passwordProblem(password, user.email);
    if (problem) return fail(400, 'password', problem);
    const { hash, salt } = await hashPassword(password as string);
    // Every link already emailed (a reset, a sign-in link, a recovery) goes
    // with the other sessions, as a reset's new password does.
    const tx = (await db()).transaction(
      ['users', 'sessions', 'tokens'],
      'readwrite'
    );
    // The session that asked must still stand, and on the account as it was
    // read: a device another change signed out, or one a change has moved
    // on from, sets nothing.
    // Both still at the version this request read before hashing: of two
    // new passwords from one session, the later can't overwrite the first.
    const asking = await tx.objectStore('sessions').get(session.id);
    const read = await tx.objectStore('users').get(user.id);
    const stored =
      standing(asking) &&
      read &&
      (read.credentialsVersion ?? 0) === session.credentialsVersion &&
      asking!.credentialsVersion === session.credentialsVersion
        ? read
        : undefined;
    const had = Boolean(stored?.passwordHash);
    if (stored) {
      const credentialsVersion = (stored.credentialsVersion ?? 0) + 1;
      await tx.objectStore('users').put({
        ...stored,
        passwordHash: hash,
        passwordSalt: salt,
        passwordChangedAt: Date.now(),
        credentialsVersion,
      });
      const sessions = tx.objectStore('sessions');
      for (const each of await sessions.index('userId').getAll(user.id)) {
        if (each.id === session.id)
          await sessions.put({ ...each, credentialsVersion });
        else await sessions.delete(each.id);
      }
      const tokens = tx.objectStore('tokens');
      let cursor = await tokens.openCursor();
      while (cursor) {
        if (
          cursor.value.userId === user.id &&
          endsWithNewPassword(cursor.value)
        )
          await cursor.delete();
        cursor = await cursor.continue();
      }
    }
    await tx.done;
    if (!standing(asking)) return signedOut();
    if (!stored)
      return fail(
        409,
        'account_changed',
        'Your password changed a moment ago. Check it, then try again.'
      );
    await logEvent(
      user,
      had ? 'Password changed' : 'Password set',
      request,
      'In Security'
    );
    await send({
      channel: 'email',
      to: user.email,
      subject: had
        ? `Your ${authConfig.appName} password was changed`
        : `A password was set on your ${authConfig.appName} account`,
      text: `${had ? 'Your password was just changed' : 'A password was just set on your account'}, and every other device was signed out. If this wasn't you, recover your account straight away.`,
    });
    return HttpResponse.json({ ok: true });
  }),

  // Signing one other device out takes no fresh check: it only ever takes
  // access away. Every other device at once does.
  http.post('/api/account/sessions/sign-out', async ({ request, cookies }) => {
    const current = await currentSession(cookies);
    if (!current) return signedOut();
    // The page names the device by its handle: find the session it is
    // among this account's.
    const handle = text((await body(request)).id);
    let id: string | undefined;
    for (const key of await (
      await db()
    ).getAllKeysFromIndex('sessions', 'userId', current.user.id))
      if ((await sessionHandle(key)) === handle) id = key;
    const tx = (await db()).transaction('sessions', 'readwrite');
    const live = standing(await tx.store.get(current.session.id));
    const target = id ? await tx.store.get(id) : undefined;
    const other =
      live && target?.userId === current.user.id && id !== current.session.id;
    if (other) await tx.store.delete(id!);
    await tx.done;
    if (!live) return signedOut();
    if (!target || !other)
      return fail(404, 'no_session', 'That device isn’t signed in.');
    await logEvent(
      current.user,
      'Signed a device out',
      request,
      deviceOf(target.userAgent).label
    );
    return HttpResponse.json({ ok: true });
  }),

  http.post(
    '/api/account/sessions/sign-out-others',
    async ({ request, cookies }) => {
      const current = await currentSession(cookies);
      if (!current) return signedOut();
      const { user, session } = current;
      if (!(await checkedFresh(user, session))) return stepUpFirst();
      const tx = (await db()).transaction('sessions', 'readwrite');
      // Only a session that still stands signs the others out.
      if (!standing(await tx.store.get(session.id))) {
        await tx.done;
        return signedOut();
      }
      // Every other session goes, and the count is of the devices the list
      // showed: one already over (idle, or run out) is no device of anyone's.
      let count = 0;
      for (const each of await tx.store.index('userId').getAll(user.id))
        if (each.id !== session.id) {
          await tx.store.delete(each.id);
          if (sessionLive(each)) count += 1;
        }
      await tx.done;
      await logEvent(user, 'Signed every other device out', request);
      return HttpResponse.json({ count });
    }
  ),
];
