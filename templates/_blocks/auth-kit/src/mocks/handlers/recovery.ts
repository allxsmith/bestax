import { http, HttpResponse } from 'msw/http';
import { authConfig } from '../../config.ts';
import { db } from '../db.ts';
import {
  body,
  clearCookie,
  cookie,
  fail,
  isEmail,
  logEvent,
  maySend,
  send,
  text,
} from '../http.ts';
import {
  codeMatches,
  hashCode,
  hashPassword,
  newCode,
  passwordProblem,
} from '../password.ts';
import {
  endsWithNewPassword,
  issueToken,
  peekToken,
  sentToAccount,
  takeToken,
} from '../tokens.ts';

// Account recovery, for someone who has lost every way in: their password,
// their authenticator, their phone and their recovery codes. The email
// address is the last thing they hold, so the code goes there, and then the
// request waits a day before it can finish, while the email and the backup
// phone offer a link to cancel it, and the owner signing in cancels it too.
// Someone who took over the email can't finish it before the owner hears.
// Finishing sets a new password and takes off two-factor and every passkey,
// so the owner starts again from one factor they hold.

export const RECOVERY_COOKIE = 'recovery';
const RECOVERY_TTL_MS = 1000 * 60 * 60 * 72;
export const RECOVERY_HOLD_MS = 1000 * 60 * 60 * 24;
const MAX_ATTEMPTS = 5;

const address = (path: string) => `${location.origin}${path}`;

async function pendingRecovery(cookies: Record<string, string>) {
  const record = await peekToken(cookies[RECOVERY_COOKIE], 'recovery');
  const user = record?.userId
    ? await (await db()).get('users', record.userId)
    : undefined;
  // A recovery started at an address the account no longer has can't go on.
  return record && user && sentToAccount(record, user)
    ? { record, user }
    : undefined;
}

const startOver = () =>
  fail(404, 'no_recovery', 'No account recovery in progress. Start again.');

export const recoveryHandlers = [
  // Answers the same whether or not the email has an account.
  http.post('/api/recovery', async ({ request }) => {
    const email = text((await body(request)).email).toLowerCase();
    if (!isEmail(email))
      return fail(400, 'email', 'Enter a valid email address.');
    // One recovery email a half-minute per address. A request held back
    // issues nothing and leaves any recovery in progress as it was, so a
    // code already sent still works, and says to wait, whether or not the
    // address has an account.
    if (!(await maySend('recovery', email)))
      return fail(
        429,
        'too_soon',
        'We just sent a code to this address. Wait half a minute before asking for another.'
      );
    const found = await (await db()).getFromIndex('users', 'email', email);
    // An account single sign-on made recovers through its organization: a
    // password of its own would be a way in the organization can't close.
    const sso = Boolean(found?.sso && !found.passwordHash);
    const user = sso ? undefined : found;
    // Every request gets a code and a token the same way, so the answers
    // match; one for no account (or an SSO one) holds a code nobody was
    // sent.
    const code = newCode();
    const token = await issueToken(
      'recovery',
      {
        userId: user?.id,
        email,
        codeHash: await hashCode(user ? code : newCode()),
        attempts: 0,
      },
      RECOVERY_TTL_MS
    );
    await send(
      user
        ? {
            channel: 'email',
            to: email,
            subject: `Recover your ${authConfig.appName} account`,
            text: `Enter ${code} to start recovering your account. If you didn't ask, ignore this email; nothing changes without the code.`,
            code,
          }
        : sso
          ? {
              channel: 'email',
              to: email,
              subject: `${authConfig.appName} account recovery`,
              text:
                'Your account signs in with single sign-on, so your ' +
                'organization\'s IT team recovers it. Choose "Continue with ' +
                'SSO" on the sign-in page.',
            }
          : {
              channel: 'email',
              to: email,
              subject: `${authConfig.appName} account recovery`,
              text: "Someone asked to recover an account with this email address, but there's no account with it.",
            }
    );
    return HttpResponse.json(
      { email },
      {
        headers: {
          'Set-Cookie': cookie(RECOVERY_COOKIE, token, RECOVERY_TTL_MS),
        },
      }
    );
  }),

  // No recovery under way is an answer, not an error, as signed out is for
  // the session: 200 with `recovery: null`, so the page that asks logs no
  // failed request.
  http.get('/api/recovery', async ({ cookies }) => {
    const record = await peekToken(cookies[RECOVERY_COOKIE], 'recovery');
    // Out of tries and not confirmed, it's over, so the page offers a fresh
    // start.
    if (
      !record ||
      ((record.attempts ?? 0) >= MAX_ATTEMPTS && !record.verifiedAt)
    )
      return HttpResponse.json({ recovery: null });
    return HttpResponse.json({
      recovery: {
        email: record.email,
        verified: Boolean(record.verifiedAt),
        readyAt: record.readyAt ?? null,
      },
    });
  }),

  http.post('/api/recovery/verify', async ({ request, cookies }) => {
    const record = await peekToken(cookies[RECOVERY_COOKIE], 'recovery');
    if (!record) return startOver();
    const database = await db();
    // Each guess takes a try before it's compared, counted in one
    // transaction, so guesses sent at once can't all slip under the limit.
    const tx = database.transaction('tokens', 'readwrite');
    const latest = await tx.store.get(record.id);
    const tries = latest?.attempts ?? 0;
    if (latest && tries < MAX_ATTEMPTS)
      await tx.store.put({ ...latest, attempts: tries + 1 });
    await tx.done;
    if (!latest) return startOver();
    // Out of tries, the recovery is over: the page offers a fresh start.
    // The token stays, so a guess let in before this one can still confirm
    // it, and nothing here undoes one already confirmed.
    if (tries >= MAX_ATTEMPTS)
      return fail(
        429,
        'attempts',
        'Too many tries. Start again with your email.'
      );
    const ok = await codeMatches(
      text((await body(request)).code),
      record.codeHash
    );
    const user = record.userId
      ? await database.get('users', record.userId)
      : undefined;
    if (!ok || !user)
      return fail(
        400,
        'code',
        "That code doesn't match. Check the email and try again."
      );
    const readyAt = Date.now() + RECOVERY_HOLD_MS;
    // It lasts past the hold as long as it would have from the start, so a
    // code confirmed late still leaves time to finish.
    const expiresAt = readyAt + RECOVERY_TTL_MS - RECOVERY_HOLD_MS;
    // Only while the recovery is still there: one the owner cancelled
    // meanwhile doesn't come back. And only once: of two right codes at
    // once, one starts the hold and sends the warnings, and the other
    // answers with that hold.
    const confirming = database.transaction('tokens', 'readwrite');
    const current = await confirming.store.get(record.id);
    const first = Boolean(current && !current.verifiedAt);
    if (current && first)
      await confirming.store.put({
        ...current,
        codeHash: undefined,
        verifiedAt: Date.now(),
        readyAt,
        expiresAt: Math.max(current.expiresAt, expiresAt),
      });
    await confirming.done;
    if (!current) return startOver();
    if (!first) return HttpResponse.json({ readyAt: current.readyAt });
    const cancel = await issueToken(
      'recovery-cancel',
      { userId: user.id, ref: record.id },
      RECOVERY_TTL_MS
    );
    const link = `/account-recovery/cancel?token=${cancel}`;
    // The warning goes everywhere the owner might see it: the email, the
    // backup phone, and the next time they sign in, which cancels it.
    const warning = `A request to recover your ${authConfig.appName} account will finish after ${new Date(readyAt).toLocaleString()}, and then take off two-factor and every passkey. If this isn't you, cancel it now, or just sign in: ${address(link)}`;
    await send({
      channel: 'email',
      to: user.email,
      subject: `Someone is recovering your ${authConfig.appName} account`,
      text: warning,
      link,
    });
    if (user.phone) {
      await send({
        channel: 'sms',
        to: user.phone,
        subject: `${authConfig.appName} account recovery`,
        text: warning,
        link,
      });
    }
    await logEvent(user, 'Account recovery started', request);
    // The cookie lasts as long as the recovery now does.
    return HttpResponse.json(
      { readyAt },
      {
        headers: {
          'Set-Cookie': cookie(
            RECOVERY_COOKIE,
            cookies[RECOVERY_COOKIE],
            Math.max(expiresAt, record.expiresAt) - Date.now()
          ),
        },
      }
    );
  }),

  // Finishing: a new password, and no other way in left over.
  http.post('/api/recovery/complete', async ({ request, cookies }) => {
    const pending = await pendingRecovery(cookies);
    if (!pending?.record.verifiedAt) return startOver();
    const { record, user } = pending;
    if ((record.readyAt ?? Infinity) > Date.now())
      return fail(
        425,
        'on_hold',
        'The recovery is still on hold. Come back once the wait is over.'
      );
    const { password } = await body(request);
    const problem = passwordProblem(password, user.email);
    if (problem) return fail(400, 'password', problem);
    // The password is hashed first, since a transaction can't wait on
    // WebCrypto. Then one transaction uses the recovery, writes the account
    // as it is now with the new password and no other way in, raises its
    // credentials version (which ends any session, even one a sign-in under
    // way writes later), and deletes its passkeys, sessions and every other
    // link or code out for it. Two presses can't both finish it, and a reset
    // landing meanwhile isn't written over.
    const { hash, salt } = await hashPassword(password as string);
    const recoveryId = record.id;
    const tx = (await db()).transaction(
      ['tokens', 'users', 'sessions', 'credentials'],
      'readwrite'
    );
    const tokens = tx.objectStore('tokens');
    const live = await tokens.get(recoveryId);
    const read = live && (await tx.objectStore('users').get(user.id));
    const stored = read && sentToAccount(live, read) ? read : undefined;
    if (stored) {
      await tx.objectStore('users').put({
        ...stored,
        passwordHash: hash,
        passwordSalt: salt,
        passwordChangedAt: Date.now(),
        credentialsVersion: (stored.credentialsVersion ?? 0) + 1,
        mfaEnabledAt: undefined,
        totpSecret: undefined,
        totpLastStep: undefined,
        pendingTotpSecret: undefined,
        phone: undefined,
        recoveryCodes: undefined,
      });
      let cursor = await tokens.openCursor();
      while (cursor) {
        if (
          cursor.key === recoveryId ||
          (cursor.value.userId === user.id && endsWithNewPassword(cursor.value))
        )
          await cursor.delete();
        cursor = await cursor.continue();
      }
      for (const store of ['sessions', 'credentials'] as const) {
        const each = tx.objectStore(store);
        for (const id of await each.index('userId').getAllKeys(user.id))
          await each.delete(id);
      }
    }
    await tx.done;
    if (!stored) return startOver();
    await logEvent(user, 'Account recovered', request);
    await send({
      channel: 'email',
      to: user.email,
      subject: `Your ${authConfig.appName} account is recovered`,
      text: 'Your account has a new password, and two-factor and your passkeys are off. Sign in, then set them up again.',
    });
    return HttpResponse.json(
      { ok: true },
      { headers: { 'Set-Cookie': clearCookie(RECOVERY_COOKIE) } }
    );
  }),

  // Drops the recovery in progress, so the visitor can start again with
  // another email.
  http.post('/api/recovery/restart', async ({ cookies }) => {
    await takeToken(cookies[RECOVERY_COOKIE], 'recovery');
    return HttpResponse.json(
      { ok: true },
      { headers: { 'Set-Cookie': clearCookie(RECOVERY_COOKIE) } }
    );
  }),

  // The link's page, which offers Cancel only while the recovery it names
  // is still there.
  http.get('/api/recovery/cancel', async ({ request }) => {
    const token = new URL(request.url).searchParams.get('token');
    const record = await peekToken(token, 'recovery-cancel');
    const database = await db();
    const found = record?.ref
      ? await database.get('tokens', record.ref)
      : undefined;
    const recovery = found && found.expiresAt >= Date.now() ? found : undefined;
    const user =
      recovery && record?.userId
        ? await database.get('users', record.userId)
        : undefined;
    if (!user)
      return fail(410, 'expired', 'This request is already over or cancelled.');
    return HttpResponse.json({ email: user.email });
  }),

  // One transaction uses the link and ends the recovery it names, so a
  // recovery already over (finished, or dropped for another email) isn't
  // reported cancelled.
  http.post('/api/recovery/cancel', async ({ request }) => {
    const token = (await body(request)).token;
    const id = typeof token === 'string' && token ? await hashCode(token) : '';
    const tx = (await db()).transaction(['tokens', 'users'], 'readwrite');
    const tokens = tx.objectStore('tokens');
    const record = id ? await tokens.get(id) : undefined;
    const live =
      record?.purpose === 'recovery-cancel' && record.expiresAt >= Date.now();
    if (live) await tokens.delete(id);
    const found = live && record.ref ? await tokens.get(record.ref) : undefined;
    const recovery = found && found.expiresAt >= Date.now() ? found : undefined;
    const user =
      recovery && record?.userId
        ? await tx.objectStore('users').get(record.userId)
        : undefined;
    if (recovery && user) await tokens.delete(recovery.id);
    await tx.done;
    if (!recovery || !user)
      return fail(410, 'expired', 'This request is already over or cancelled.');
    await logEvent(user, 'Account recovery cancelled', request);
    return HttpResponse.json({ ok: true });
  }),

  // The demo can't wait a day, so it can end the hold at once.
  // On the recovery as it is now, in one transaction, so one cancelled
  // meanwhile stays cancelled.
  http.post('/api/demo/recovery/skip-hold', async ({ cookies }) => {
    const record = await peekToken(cookies[RECOVERY_COOKIE], 'recovery');
    if (!record) return startOver();
    const tx = (await db()).transaction('tokens', 'readwrite');
    const current = await tx.store.get(record.id);
    if (current?.verifiedAt)
      await tx.store.put({ ...current, readyAt: Date.now() });
    await tx.done;
    if (!current?.verifiedAt) return startOver();
    return HttpResponse.json({ ok: true });
  }),
];
