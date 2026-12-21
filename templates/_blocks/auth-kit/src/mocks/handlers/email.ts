import { http, HttpResponse } from 'msw/http';
import { authConfig } from '../../config.ts';
import {
  db,
  holderOf,
  holdKey,
  type EmailHold,
  type TokenRecord,
} from '../db.ts';
import {
  body,
  currentSession,
  fail,
  isEmail,
  logEvent,
  maySend,
  passkeyState,
  send,
  sessionLive,
  text,
} from '../http.ts';
import { hashCode, newCode } from '../password.ts';
import { rpID } from '../rp.ts';
import { mintToken, peekToken } from '../tokens.ts';
import { RESET_TTL_MS } from './links.ts';
import { checkedFresh, signedOut, stepUpFirst } from '../freshCheck.ts';

// Changing the account's email. After a fresh check, a code goes to the
// new address, and the code makes the change. The old address gets a
// notice with a link that undoes it for a week, and stays held for the
// account meanwhile, so nobody else can take it and break the undo.

const CODE_TTL_MS = 1000 * 60 * 10;
const CODE_TRIES = 5;
export const UNDO_TTL_MS = 1000 * 60 * 60 * 24 * 7;

// Links sent to the old address that end with the change: it isn't the
// account's any more. Earlier undo links stay, so a second change can't
// take away the first one's undo.
const ENDED_BY_CHANGE: TokenRecord['purpose'][] = [
  'magic-link',
  'reset-password',
  'unlock',
  'recovery',
  'recovery-cancel',
  'email-change',
];

const organizationManages = () =>
  fail(
    403,
    'organization',
    'Your organization’s single sign-on manages this address.'
  );

const codeGone = () =>
  fail(410, 'expired', 'This code has expired. Send a new one.');

const tooManyCodes = () =>
  fail(429, 'locked', 'Too many wrong codes. Send a new one.');

const undoGone = () =>
  fail(
    410,
    'expired',
    'This link has expired or has been used. An email change can be undone for 7 days after it’s made.'
  );

// Takes one of the change's tries before its code is checked, in one
// transaction, so codes sent at once can't all be checked: once the tries
// are spent the rest are refused unchecked, the right one too.
async function takeCodeTry(id: string, userId: string, sessionId: string) {
  const tx = (await db()).transaction('tokens', 'readwrite');
  const record = id ? await tx.store.get(id) : undefined;
  let outcome: 'gone' | 'spent' | { left: number } = 'gone';
  if (
    record?.purpose === 'email-change' &&
    record.userId === userId &&
    record.sessionId === sessionId &&
    record.expiresAt >= Date.now()
  ) {
    const attempts = record.attempts ?? 0;
    if (attempts >= CODE_TRIES) {
      await tx.store.delete(id);
      outcome = 'spent';
    } else {
      await tx.store.put({ ...record, attempts: attempts + 1 });
      outcome = { left: CODE_TRIES - attempts - 1 };
    }
  }
  await tx.done;
  return outcome;
}

export const emailHandlers = [
  // Sends a code to the new address. An address that has an account, or
  // is held for one, answers the same: it gets an email saying so, and
  // its code is one nobody is sent.
  http.post('/api/account/email', async ({ request, cookies }) => {
    const current = await currentSession(cookies);
    if (!current) return signedOut();
    const { user, session } = current;
    // Single sign-on finds the account by its address.
    if (user.sso) return organizationManages();
    if (!(await checkedFresh(user, session))) return stepUpFirst();
    const email = text((await body(request)).email).toLowerCase();
    if (!isEmail(email))
      return fail(400, 'email', 'Enter a valid email address.');
    if (email === user.email)
      return fail(400, 'same', 'That’s already your email.');
    if (!(await maySend('email-change', email)))
      return fail(
        429,
        'wait',
        'We just sent a code there. Wait half a minute, then send another.'
      );
    const database = await db();
    const owner = await database.getFromIndex('users', 'email', email);
    const holder = await holderOf(database.transaction('meta').store, email);
    const taken =
      (owner !== undefined && owner.id !== user.id) ||
      (holder !== undefined && holder !== user.id);
    const code = newCode();
    const codeHash = await hashCode(taken ? crypto.randomUUID() : code);
    const { token, id } = await mintToken();
    // One change at a time: a new code ends the last one.
    const tx = database.transaction('tokens', 'readwrite');
    let cursor = await tx.store.openCursor();
    while (cursor) {
      if (
        cursor.value.userId === user.id &&
        cursor.value.purpose === 'email-change'
      )
        await cursor.delete();
      cursor = await cursor.continue();
    }
    await tx.store.put({
      id,
      purpose: 'email-change',
      userId: user.id,
      sessionId: session.id,
      email,
      codeHash,
      attempts: 0,
      expiresAt: Date.now() + CODE_TTL_MS,
    });
    await tx.done;
    await send(
      taken
        ? {
            channel: 'email',
            to: email,
            subject: `This address already has a ${authConfig.appName} account`,
            text:
              `Someone signed in to ${authConfig.appName}, maybe you, tried to ` +
              "make this address their account's email. It already belongs to " +
              'an account, so nothing changed and no code works. If you meant ' +
              'to use that account, sign in with this address instead.',
          }
        : {
            channel: 'email',
            to: email,
            subject: `Confirm your new ${authConfig.appName} email`,
            text: `Enter ${code} to make this address your account's email. It expires in 10 minutes. If you didn't ask, ignore this email; nothing changes without the code.`,
            code,
          }
    );
    return HttpResponse.json({ change: token, email });
  }),

  // The code makes the change, from the session that asked for it, in one
  // transaction with the check that nobody else has the address.
  http.post('/api/account/email/confirm', async ({ request, cookies }) => {
    const current = await currentSession(cookies);
    if (!current) return signedOut();
    const { user, session } = current;
    const input = await body(request);
    const id =
      typeof input.change === 'string' && input.change
        ? await hashCode(input.change)
        : '';
    const tried = await takeCodeTry(id, user.id, session.id);
    if (tried === 'gone') return codeGone();
    if (tried === 'spent') return tooManyCodes();
    const typed = await hashCode(text(input.code).replace(/\s/g, ''));
    const undo = await mintToken();
    const tx = (await db()).transaction(
      ['users', 'tokens', 'meta', 'sessions'],
      'readwrite'
    );
    const tokens = tx.objectStore('tokens');
    const users = tx.objectStore('users');
    const meta = tx.objectStore('meta');
    const record = await tokens.get(id);
    const stored = await users.get(user.id);
    const asking = await tx.objectStore('sessions').get(session.id);
    let outcome:
      | 'signed_out'
      | 'gone'
      | 'wrong'
      | 'spent'
      | 'taken'
      | {
          from: string;
          to: string;
          passkeys: Awaited<ReturnType<typeof passkeyState>>;
        };
    // The session must still stand, on the account as it is: a password
    // reset that landed meanwhile ended it.
    if (
      !stored ||
      !sessionLive(asking) ||
      asking.credentialsVersion !== (stored.credentialsVersion ?? 0)
    )
      outcome = 'signed_out';
    else if (!record?.email) outcome = 'gone';
    else if (record.codeHash !== typed) {
      // The last try spent, the code goes with it.
      if (tried.left === 0) {
        await tokens.delete(id);
        outcome = 'spent';
      } else outcome = 'wrong';
    } else {
      const owner = await users.index('email').get(record.email);
      const holder = await holderOf(meta, record.email);
      await tokens.delete(id);
      if (
        (owner && owner.id !== user.id) ||
        (holder !== undefined && holder !== user.id)
      )
        outcome = 'taken';
      else {
        const now = Date.now();
        await users.put({ ...stored, email: record.email });
        // Back to an address the account held for an undo, that undo has
        // nothing left to undo, and the hold nothing to keep.
        const back = (each: TokenRecord) =>
          each.purpose === 'email-undo' && each.email === record.email;
        let cursor = await tokens.openCursor();
        while (cursor) {
          if (
            cursor.value.userId === user.id &&
            (ENDED_BY_CHANGE.includes(cursor.value.purpose) ||
              back(cursor.value))
          )
            await cursor.delete();
          cursor = await cursor.continue();
        }
        await meta.delete(holdKey(record.email));
        await tokens.put({
          id: undo.id,
          purpose: 'email-undo',
          userId: user.id,
          email: stored.email,
          expiresAt: now + UNDO_TTL_MS,
        });
        const hold: EmailHold = { userId: user.id, until: now + UNDO_TTL_MS };
        await meta.put({ key: holdKey(stored.email), value: hold });
        outcome = {
          from: stored.email,
          to: record.email,
          passkeys: await passkeyState(
            { ...stored, email: record.email },
            rpID()
          ),
        };
      }
    }
    await tx.done;
    if (outcome === 'signed_out') return signedOut();
    if (outcome === 'gone') return codeGone();
    if (outcome === 'spent') return tooManyCodes();
    if (outcome === 'wrong')
      return fail(
        400,
        'code',
        'That code isn’t right. Check the email and try again.'
      );
    if (outcome === 'taken')
      return fail(
        409,
        'taken',
        'That address has an account now. Choose another.'
      );
    await logEvent(user, 'Email changed', request, `To ${outcome.to}`);
    await send({
      channel: 'email',
      to: outcome.from,
      subject: `Your ${authConfig.appName} email was changed`,
      text: `Your account's email is now ${outcome.to}. If you didn't change it, this link puts this address back and signs out every device. It works once, for 7 days.`,
      link: `/email/undo?token=${undo.token}`,
    });
    // The passkeys' username is the email, so the browser's signals carry
    // the new one.
    return HttpResponse.json({
      email: outcome.to,
      notified: outcome.from,
      passkeys: outcome.passkeys,
    });
  }),

  // The undo link. Opening it shows what it undoes, and only a press of
  // its button uses it, as with every emailed link. It works signed in or
  // out.
  http.get('/api/email/undo', async ({ request }) => {
    const token = new URL(request.url).searchParams.get('token');
    const record = await peekToken(token, 'email-undo');
    const user =
      record?.userId && (await (await db()).get('users', record.userId));
    if (!user || !record.email) return undoGone();
    return HttpResponse.json({
      name: user.name,
      email: record.email,
      now: user.email,
    });
  }),

  // Puts the old address back. Whoever made the change had a session, and
  // may know the password, so the undo also ends every session and takes
  // the password away, in the same transaction: until a new one is set,
  // only a passkey, an emailed link or single sign-on gets in. It answers
  // with a reset link, for the page to go straight on to a new password.
  http.post('/api/email/undo', async ({ request }) => {
    const token = (await body(request)).token;
    if (typeof token !== 'string' || !token) return undoGone();
    const id = await hashCode(token);
    const reset = await mintToken();
    const tx = (await db()).transaction(
      ['users', 'tokens', 'sessions', 'meta'],
      'readwrite'
    );
    const tokens = tx.objectStore('tokens');
    const users = tx.objectStore('users');
    const record = await tokens.get(id);
    const live =
      record?.purpose === 'email-undo' &&
      record.expiresAt >= Date.now() &&
      record.userId &&
      record.email
        ? record
        : undefined;
    const stored = live ? await users.get(live.userId!) : undefined;
    const other =
      live && stored ? await users.index('email').get(live.email!) : undefined;
    const restored = Boolean(stored && (!other || other.id === stored.id));
    if (live && stored && restored) {
      const { passwordHash: _hash, passwordSalt: _salt, ...rest } = stored;
      await users.put({
        ...rest,
        email: live.email!,
        credentialsVersion: (stored.credentialsVersion ?? 0) + 1,
      });
      const sessions = tx.objectStore('sessions');
      for (const key of await sessions.index('userId').getAllKeys(stored.id))
        await sessions.delete(key);
      // Every link the account had goes, but an undo of an earlier change:
      // that one can still put back the address the account started with.
      let cursor = await tokens.openCursor();
      while (cursor) {
        const each = cursor.value;
        if (
          each.userId === stored.id &&
          !(each.purpose === 'email-undo' && each.expiresAt < live.expiresAt)
        ) {
          // A later change's undo goes, and with it the hold on its address.
          if (
            each.purpose === 'email-undo' &&
            each.id !== live.id &&
            each.email
          )
            await tx.objectStore('meta').delete(holdKey(each.email));
          await cursor.delete();
        }
        cursor = await cursor.continue();
      }
      await tokens.put({
        id: reset.id,
        purpose: 'reset-password',
        userId: stored.id,
        email: live.email,
        ref: live.id,
        expiresAt: Date.now() + RESET_TTL_MS,
      });
      await tx.objectStore('meta').delete(holdKey(live.email!));
    }
    await tx.done;
    if (!live || !stored) return undoGone();
    if (!restored)
      return fail(
        409,
        'taken',
        'Another account has that address now, so it can’t come back.'
      );
    await logEvent(
      stored,
      'Email change undone',
      request,
      `Back to ${live.email}`
    );
    // The passkeys' username is the email: the browser shows the old one again.
    return HttpResponse.json({
      reset: reset.token,
      email: live.email,
      passkeys: await passkeyState({ ...stored, email: live.email! }, rpID()),
    });
  }),
];
