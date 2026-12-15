import { http, HttpResponse } from 'msw/http';
import { authConfig } from '../../config.ts';
import { db, type TokenRecord, type UserRecord } from '../db.ts';
import {
  body,
  clearCookie,
  currentSession,
  fail,
  logEvent,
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
import { peekToken, takeToken } from '../tokens.ts';
import {
  matchTotp,
  newTotpSecret,
  otpauthUri,
  STEP_SECONDS,
  totpCode,
} from '../totp.ts';

const MAX_ATTEMPTS = 5;
const SMS_AGAIN_AFTER_MS = 1000 * 30;

const startOver = () =>
  fail(410, 'expired', 'This sign-in took too long. Start again.');

// The account a two-factor sign-in is for, from its cookie.
async function pendingMfa(cookies: Record<string, string>) {
  const record = await peekToken(cookies[MFA_COOKIE], 'mfa');
  const user = record?.userId
    ? await (await db()).get('users', record.userId)
    : undefined;
  return record && user?.mfaEnabledAt ? { record, user } : undefined;
}

// Checks a second factor for `user`, and spends what it used: the step of
// an authenticator code, or a recovery code. Resolves to what it was, or
// null when it doesn't match.
async function checkFactor(
  user: UserRecord,
  method: unknown,
  code: string,
  record?: TokenRecord
) {
  const database = await db();
  if (method === 'totp' && user.totpSecret) {
    const step = await matchTotp(user.totpSecret, code, user.totpLastStep);
    if (step === null) return null;
    await database.put('users', { ...user, totpLastStep: step });
    return 'an authenticator app code';
  }
  if (method === 'sms' && record) {
    return (await codeMatches(code, record.codeHash)) ? 'a texted code' : null;
  }
  if (method === 'recovery') {
    const hash = await hashCode(normalizeRecoveryCode(code));
    const left = user.recoveryCodes ?? [];
    if (!left.includes(hash)) return null;
    await database.put('users', {
      ...user,
      recoveryCodes: left.filter(each => each !== hash),
    });
    return 'a recovery code';
  }
  return null;
}

export const mfaHandlers = [
  // What the two-factor page offers for the sign-in in progress.
  http.get('/api/sign-in/mfa', async ({ cookies }) => {
    const pending = await pendingMfa(cookies);
    if (!pending) return startOver();
    return HttpResponse.json({
      methods: mfaMethods(pending.user),
      phoneHint: phoneHint(pending.user.phone),
    });
  }),

  http.post('/api/sign-in/mfa/sms', async ({ cookies }) => {
    const pending = await pendingMfa(cookies);
    if (!pending?.user.phone) return startOver();
    const { record, user } = pending;
    if (record.sentAt && Date.now() - record.sentAt < SMS_AGAIN_AFTER_MS)
      return fail(
        429,
        'too_soon',
        'Wait half a minute before asking for another text.'
      );
    const code = newCode();
    await (
      await db()
    ).put('tokens', {
      ...record,
      codeHash: await hashCode(code),
      sentAt: Date.now(),
    });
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
    if ((record.attempts ?? 0) >= MAX_ATTEMPTS) {
      await takeToken(cookies[MFA_COOKIE], 'mfa');
      return fail(429, 'attempts', 'Too many tries. Sign in again.');
    }
    const used = await checkFactor(
      user,
      input.method,
      text(input.code),
      record
    );
    if (!used) {
      await database.put('tokens', {
        ...record,
        attempts: (record.attempts ?? 0) + 1,
      });
      return fail(400, 'code', "That code doesn't match. Try again.");
    }
    await takeToken(cookies[MFA_COOKIE], 'mfa');
    const after = await database.get('users', user.id);
    const response = await signedIn(
      after ?? user,
      record.method ?? 'password',
      request,
      `With two-factor, using ${used}`,
      {
        next: record.next ?? null,
        recoveryCodesLeft:
          input.method === 'recovery'
            ? (after?.recoveryCodes?.length ?? 0)
            : undefined,
      }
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
    const { user } = current;
    if (user.mfaEnabledAt)
      return fail(409, 'enabled', 'Two-factor is already on.');
    const secret = newTotpSecret();
    await (await db()).put('users', { ...user, pendingTotpSecret: secret });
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
    await (
      await db()
    ).put('users', {
      ...user,
      mfaEnabledAt: Date.now(),
      totpSecret: user.pendingTotpSecret,
      totpLastStep: step,
      pendingTotpSecret: undefined,
      phone: phone || undefined,
      recoveryCodes: hashes,
    });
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
      const used = await checkFactor(
        user,
        'totp',
        text((await body(request)).code)
      );
      if (!used)
        return fail(
          400,
          'code',
          "That code doesn't match your authenticator app."
        );
      const { codes, hashes } = await newRecoveryCodes();
      const latest = (await (await db()).get('users', user.id)) ?? user;
      await (await db()).put('users', { ...latest, recoveryCodes: hashes });
      await logEvent(user, 'New recovery codes', request);
      return HttpResponse.json({ recoveryCodes: codes });
    }
  ),

  http.post('/api/account/two-factor/disable', async ({ request, cookies }) => {
    const current = await currentSession(cookies);
    if (!current) return fail(401, 'signed_out', 'Sign in first.');
    const { user } = current;
    const input = await body(request);
    const used =
      (await checkFactor(user, 'totp', text(input.code))) ??
      (await checkFactor(user, 'recovery', text(input.code)));
    if (!used)
      return fail(
        400,
        'code',
        "That isn't a current authenticator code or an unused recovery code."
      );
    const latest = (await (await db()).get('users', user.id)) ?? user;
    await (
      await db()
    ).put('users', {
      ...latest,
      mfaEnabledAt: undefined,
      totpSecret: undefined,
      totpLastStep: undefined,
      phone: undefined,
      recoveryCodes: undefined,
    });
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
    const now = Date.now();
    return HttpResponse.json({
      email: user.email,
      code: await totpCode(secret, now),
      secondsLeft: STEP_SECONDS - (Math.floor(now / 1000) % STEP_SECONDS),
    });
  }),
];
