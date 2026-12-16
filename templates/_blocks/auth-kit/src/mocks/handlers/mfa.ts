import { http, HttpResponse } from 'msw/http';
import { authConfig } from '../../config.ts';
import { db, type TokenRecord, type UserRecord } from '../db.ts';
import {
  body,
  clearCookie,
  currentSession,
  fail,
  logEvent,
  maySend,
  send,
  signedIn,
  text,
} from '../http.ts';
import { MFA_COOKIE, mfaMethods, newRecoveryCodes, phoneHint } from '../mfa.ts';
import {
  codeMatches,
  hashCode,
  newCode,
  normalizeRecoveryCode,
} from '../password.ts';
import { peekToken, takeToken, updateToken } from '../tokens.ts';
import {
  matchTotp,
  newTotpSecret,
  otpauthUri,
  STEP_SECONDS,
  stepAt,
  totpCode,
} from '../totp.ts';

const MAX_ATTEMPTS = 5;
// Wrong second factors an account may take, across every sign-in, the
// account's own two-factor page and the security center's fresh checks,
// before codes are refused for a while: a fresh sign-in starts no new count.
// Wrong passwords keep a count of their own (mocks/lockout.ts).
const MAX_FAILURES = 10;
const LOCK_MS = 1000 * 60 * 15;

const startOver = () =>
  fail(410, 'expired', 'This sign-in took too long. Start again.');

// A sign-in out of tries, which keeps its token for a try let in before
// the last but offers nothing more.
const outOfTries = () =>
  fail(429, 'attempts', 'Too many tries. Sign in again.');
const exhausted = (record: TokenRecord) =>
  (record.attempts ?? 0) >= MAX_ATTEMPTS;

const lockedOut = () =>
  fail(429, 'locked', 'Too many wrong codes. Try again in 15 minutes.');

// The account a two-factor sign-in is for, from its cookie.
async function pendingMfa(cookies: Record<string, string>) {
  const record = await peekToken(cookies[MFA_COOKIE], 'mfa');
  const user = record?.userId
    ? await (await db()).get('users', record.userId)
    : undefined;
  return record && user?.mfaEnabledAt ? { record, user } : undefined;
}

// The account's count of wrong second factors, in the meta store. Each
// read and write shares one transaction, so requests at once all count.
type Failures = { count: number; until?: number };

async function failures(
  user: UserRecord,
  change?: (now: Failures) => Failures
) {
  const key = `mfa-failures:${user.id}`;
  const tx = (await db()).transaction('meta', 'readwrite');
  const now = ((await tx.store.get(key))?.value as Failures | undefined) ?? {
    count: 0,
  };
  const next = change ? change(now) : now;
  if (change) await tx.store.put({ key, value: next });
  await tx.done;
  return next;
}

// Clears the account's wrong factors, once a right one shows it's the owner.
export const clearWrongFactors = (user: UserRecord) =>
  failures(user, () => ({ count: 0 }));

// Takes a try against the account before the code is compared, so codes
// sent at once can't all be compared before any of them counts: the tenth
// sets the lock, and the tries after it are refused uncompared. Resolves to
// null while codes are locked, or to whether this is the try that set the
// lock, which a wrong code leaves in place.
async function takeFactorTry(user: UserRecord) {
  let last = false;
  const after = await failures(user, now => {
    // A lock still running stays: a try alongside the one that set it
    // doesn't start the count again.
    if ((now.until ?? 0) > Date.now()) return now;
    if (now.count + 1 < MAX_FAILURES) return { count: now.count + 1 };
    last = true;
    return { count: 0, until: Date.now() + LOCK_MS };
  });
  return (after.until ?? 0) > Date.now() && !last ? null : { last };
}

// Writes a change to the account in one transaction with the check that it
// still applies, on the account as it is now: two requests with one code
// can't both use it, and a write never puts back what another change (a new
// password, say) replaced meanwhile. `change` answers the account as it
// should be after, or null when the change no longer applies.
async function changeAccount(
  userId: string,
  change: (stored: UserRecord) => UserRecord | null,
  // Links and sign-ins of these kinds end with the change, in its
  // transaction.
  ending: TokenRecord['purpose'][] = []
) {
  const tx = (await db()).transaction(['users', 'tokens'], 'readwrite');
  const stored = await tx.objectStore('users').get(userId);
  const next = stored ? change(stored) : null;
  if (next) {
    await tx.objectStore('users').put(next);
    if (ending.length) {
      let cursor = await tx.objectStore('tokens').openCursor();
      while (cursor) {
        if (
          cursor.value.userId === userId &&
          ending.includes(cursor.value.purpose)
        )
          await cursor.delete();
        cursor = await cursor.continue();
      }
    }
  }
  await tx.done;
  return Boolean(next);
}

// Checks a second factor for `user`, and spends what it used: the step of
// an authenticator code, or a recovery code. Resolves to what it was, or a
// reason it was refused. Every try counts against the account until one is
// right.
export async function checkFactor(
  user: UserRecord,
  methods: string[],
  code: string,
  record?: TokenRecord
): Promise<{ used: string } | { refused: 'locked' | 'spent' | 'wrong' }> {
  const attempt = await takeFactorTry(user);
  if (!attempt) return { refused: 'locked' };
  let spent = false;
  for (const method of methods) {
    if (method === 'totp' && user.totpSecret) {
      const secret = user.totpSecret;
      const step = await matchTotp(secret, code, user.totpLastStep);
      if (
        step !== null &&
        (await changeAccount(user.id, stored =>
          stored.totpSecret === secret && (stored.totpLastStep ?? -1) < step
            ? { ...stored, totpLastStep: step }
            : null
        ))
      ) {
        await clearWrongFactors(user);
        return { used: 'an authenticator app code' };
      }
      spent ||= (await matchTotp(user.totpSecret, code)) !== null;
    }
    if (
      method === 'sms' &&
      record &&
      (await codeMatches(code, record.codeHash))
    ) {
      await clearWrongFactors(user);
      return { used: 'a texted code' };
    }
    if (method === 'recovery') {
      const hash = await hashCode(normalizeRecoveryCode(code));
      if (
        await changeAccount(user.id, stored =>
          (stored.recoveryCodes ?? []).includes(hash)
            ? {
                ...stored,
                recoveryCodes: stored.recoveryCodes!.filter(
                  each => each !== hash
                ),
              }
            : null
        )
      ) {
        await clearWrongFactors(user);
        return { used: 'a recovery code' };
      }
    }
  }
  if (attempt.last) return { refused: 'locked' };
  return { refused: spent ? 'spent' : 'wrong' };
}

// What a refused second factor answers.
function refusal(reason: 'locked' | 'spent' | 'wrong', wrong: string) {
  if (reason === 'locked') return lockedOut();
  if (reason === 'spent')
    return fail(
      400,
      'spent',
      'That code was just used. Wait for the next one your app shows.'
    );
  return fail(400, 'code', wrong);
}

// How recent a sign-in has to be to set two-factor up.
const RECENT_SIGN_IN_MS = 1000 * 60 * 15;

export const mfaHandlers = [
  // What the two-factor page offers for the sign-in in progress.
  http.get('/api/sign-in/mfa', async ({ cookies }) => {
    const pending = await pendingMfa(cookies);
    if (!pending) return startOver();
    if (exhausted(pending.record)) return outOfTries();
    return HttpResponse.json({
      methods: mfaMethods(pending.user),
      phoneHint: phoneHint(pending.user.phone),
    });
  }),

  // A text to the backup phone, at most one a half-minute per phone, across
  // every sign-in.
  http.post('/api/sign-in/mfa/sms', async ({ cookies }) => {
    const pending = await pendingMfa(cookies);
    if (!pending?.user.phone) return startOver();
    if (exhausted(pending.record)) return outOfTries();
    const { record, user } = pending;
    if (!(await maySend('sms', user.phone!)))
      return fail(
        429,
        'too_soon',
        'Wait half a minute before asking for another text.'
      );
    const code = newCode();
    const codeHash = await hashCode(code);
    // On the token as it is now, so an attempt counted meanwhile stays.
    if (!(await updateToken(record.id, { codeHash }))) return startOver();
    await send({
      channel: 'sms',
      to: user.phone!,
      subject: `${authConfig.appName} sign-in code`,
      text: `${code} is your ${authConfig.appName} sign-in code. Don't share it with anyone.`,
      code,
    });
    return HttpResponse.json({ phoneHint: phoneHint(user.phone) });
  }),

  http.post('/api/sign-in/mfa', async ({ request, cookies }) => {
    const pending = await pendingMfa(cookies);
    if (!pending) return startOver();
    const { record, user } = pending;
    const input = await body(request);
    const database = await db();
    // Each try takes one of this sign-in's before it's compared, in one
    // transaction, so tries sent at once can't all slip under the limit.
    const tx = database.transaction('tokens', 'readwrite');
    const latest = await tx.store.get(record.id);
    const tries = latest?.attempts ?? 0;
    if (latest && tries < MAX_ATTEMPTS)
      await tx.store.put({ ...latest, attempts: tries + 1 });
    await tx.done;
    if (!latest) return startOver();
    // Out of tries, this sign-in is over for the page, which starts again.
    // The token stays, so a try let in before this one can still finish it,
    // and it runs out on its own.
    if (tries >= MAX_ATTEMPTS) return outOfTries();
    const method = String(input.method);
    const result = await checkFactor(user, [method], text(input.code), latest);
    if ('refused' in result)
      return refusal(result.refused, "That code doesn't match. Try again.");
    // Only one request finishes a sign-in: a second with the same cookie
    // finds the token gone.
    if (!(await takeToken(cookies[MFA_COOKIE], 'mfa'))) return startOver();
    const after = (await database.get('users', user.id)) ?? user;
    // The session carries the credentials version from the password or
    // link check, so a reset since then still ends it.
    const response = await signedIn(
      {
        ...after,
        credentialsVersion:
          record.credentialsVersion ?? after.credentialsVersion,
      },
      record.method ?? 'password',
      request,
      `With two-factor, using ${result.used}`,
      { next: record.next ?? null }
    );
    response.headers.append('Set-Cookie', clearCookie(MFA_COOKIE));
    return response;
  }),

  // The account's side: setting two-factor up, new recovery codes, and
  // turning it off.
  http.get('/api/account/two-factor', async ({ cookies }) => {
    const current = await currentSession(cookies);
    if (!current) return fail(401, 'signed_out', 'Sign in first.');
    const { user } = current;
    return HttpResponse.json({
      enabled: Boolean(user.mfaEnabledAt),
      phoneHint: phoneHint(user.phone),
      recoveryCodesLeft: user.recoveryCodes?.length ?? 0,
    });
  }),

  http.post('/api/account/two-factor/start', async ({ cookies }) => {
    const current = await currentSession(cookies);
    if (!current) return fail(401, 'signed_out', 'Sign in first.');
    const { user, session } = current;
    if (user.mfaEnabledAt)
      return fail(409, 'enabled', 'Two-factor is already on.');
    // Only a recent sign-in sets it up, so someone holding an old session
    // can't put their own authenticator on the account.
    if (Date.now() - session.createdAt > RECENT_SIGN_IN_MS)
      return fail(
        403,
        'sign_in_again',
        'For your safety, sign out and sign in again, then set up two-factor.'
      );
    const secret = newTotpSecret();
    if (
      !(await changeAccount(user.id, stored =>
        stored.mfaEnabledAt ? null : { ...stored, pendingTotpSecret: secret }
      ))
    )
      return fail(409, 'enabled', 'Two-factor is already on.');
    return HttpResponse.json({
      secret,
      uri: otpauthUri(secret, user.email, authConfig.appName),
    });
  }),

  http.post('/api/account/two-factor/confirm', async ({ request, cookies }) => {
    const current = await currentSession(cookies);
    if (!current) return fail(401, 'signed_out', 'Sign in first.');
    const { user } = current;
    if (!user.pendingTotpSecret)
      return fail(409, 'not_started', 'Start the setup again.');
    const input = await body(request);
    const phone = text(input.phone);
    if (phone && phone.replace(/\D/g, '').length < 7)
      return fail(400, 'phone', 'Enter a phone number, or leave it empty.');
    const step = await matchTotp(user.pendingTotpSecret, text(input.code));
    if (step === null)
      return fail(
        400,
        'code',
        "That code doesn't match. Check the app shows this account, and try the newest code."
      );
    const { codes, hashes } = await newRecoveryCodes();
    // Only the setup this code was checked against, still waiting: of two
    // confirmations at once, one turns it on.
    const secret = user.pendingTotpSecret;
    if (
      !(await changeAccount(
        user.id,
        stored =>
          stored.pendingTotpSecret === secret && !stored.mfaEnabledAt
            ? {
                ...stored,
                mfaEnabledAt: Date.now(),
                totpSecret: secret,
                totpLastStep: step,
                pendingTotpSecret: undefined,
                phone: phone || undefined,
                recoveryCodes: hashes,
              }
            : null,
        // A sign-in left at the second step of an earlier two-factor ends.
        ['mfa']
      ))
    )
      return fail(409, 'not_started', 'Start the setup again.');
    await logEvent(user, 'Two-factor turned on', request);
    await send({
      channel: 'email',
      to: user.email,
      subject: `Two-factor is on for your ${authConfig.appName} account`,
      text: "From now on, signing in with a password or a link asks for a code too. If this wasn't you, recover your account straight away.",
    });
    return HttpResponse.json({ recoveryCodes: codes });
  }),

  http.post(
    '/api/account/two-factor/recovery-codes',
    async ({ request, cookies }) => {
      const current = await currentSession(cookies);
      if (!current) return fail(401, 'signed_out', 'Sign in first.');
      const { user } = current;
      if (!user.mfaEnabledAt)
        return fail(409, 'disabled', 'Two-factor is off.');
      const result = await checkFactor(
        user,
        ['totp', 'recovery'],
        text((await body(request)).code)
      );
      if ('refused' in result)
        return refusal(
          result.refused,
          "That isn't a current authenticator code or an unused recovery code."
        );
      const { codes, hashes } = await newRecoveryCodes();
      if (
        !(await changeAccount(user.id, stored =>
          // Only on the two-factor the code was checked against, not one
          // turned off and on again meanwhile.
          stored.mfaEnabledAt === user.mfaEnabledAt
            ? { ...stored, recoveryCodes: hashes }
            : null
        ))
      )
        return fail(409, 'disabled', 'Two-factor is off.');
      await logEvent(user, 'New recovery codes', request);
      return HttpResponse.json({ recoveryCodes: codes });
    }
  ),

  http.post('/api/account/two-factor/disable', async ({ request, cookies }) => {
    const current = await currentSession(cookies);
    if (!current) return fail(401, 'signed_out', 'Sign in first.');
    const { user } = current;
    if (!user.mfaEnabledAt) return fail(409, 'disabled', 'Two-factor is off.');
    const result = await checkFactor(
      user,
      ['totp', 'recovery'],
      text((await body(request)).code)
    );
    if ('refused' in result)
      return refusal(
        result.refused,
        "That isn't a current authenticator code or an unused recovery code."
      );
    // Only the two-factor the code was checked against, and a sign-in
    // waiting at its second step ends with it, so a code it sent can't
    // finish one later.
    if (
      !(await changeAccount(
        user.id,
        stored =>
          stored.mfaEnabledAt === user.mfaEnabledAt
            ? {
                ...stored,
                mfaEnabledAt: undefined,
                totpSecret: undefined,
                totpLastStep: undefined,
                phone: undefined,
                recoveryCodes: undefined,
              }
            : null,
        ['mfa']
      ))
    )
      return fail(409, 'disabled', 'Two-factor is off.');
    await logEvent(user, 'Two-factor turned off', request);
    await send({
      channel: 'email',
      to: user.email,
      subject: `Two-factor is off for your ${authConfig.appName} account`,
      text: "Signing in no longer asks for a code. If this wasn't you, recover your account straight away.",
    });
    return HttpResponse.json({ ok: true });
  }),

  // The demo's authenticator app: the current code for the account signing
  // in (the two-factor cookie), the one signed in (during setup), or the
  // email named, so a visitor needs no app of their own.
  http.get('/api/demo/authenticator', async ({ request, cookies }) => {
    const email = new URL(request.url).searchParams.get('email');
    const database = await db();
    const signedInUser = (await currentSession(cookies))?.user;
    const user =
      (email && (await database.getFromIndex('users', 'email', email))) ||
      (signedInUser?.pendingTotpSecret || signedInUser?.totpSecret
        ? signedInUser
        : (await pendingMfa(cookies))?.user);
    const secret = user?.pendingTotpSecret ?? user?.totpSecret;
    if (!user || !secret)
      return fail(404, 'no_authenticator', 'No authenticator for this.');
    // Once the current code is spent, the next one, which the API takes
    // already, so the code shown always works. The API takes a code at most
    // one step ahead, so when that one is spent too there's no code to show
    // until the next one comes in range.
    const now = Date.now();
    const step = user.pendingTotpSecret
      ? stepAt(now)
      : Math.max(stepAt(now), (user.totpLastStep ?? -1) + 1);
    if (step > stepAt(now) + 1)
      return HttpResponse.json({
        email: user.email,
        code: null,
        secondsLeft: Math.max(
          1,
          Math.ceil(((step - 1) * STEP_SECONDS * 1000 - now) / 1000)
        ),
      });
    const at = step * STEP_SECONDS * 1000;
    return HttpResponse.json({
      email: user.email,
      code: await totpCode(secret, at),
      secondsLeft: Math.max(
        1,
        Math.ceil((at + STEP_SECONDS * 1000 - now) / 1000)
      ),
    });
  }),
];
