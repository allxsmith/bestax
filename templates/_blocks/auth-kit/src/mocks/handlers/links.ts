import { http, HttpResponse } from 'msw/http';
import { authConfig } from '../../config.ts';
import { db } from '../db.ts';
import { body, fail, isEmail, logEvent, send, text } from '../http.ts';
import { signedInOrSecondFactor } from '../mfa.ts';
import { hashPassword, passwordProblem } from '../password.ts';
import { issueToken, peekToken, takeToken } from '../tokens.ts';

// The emailed links: a sign-in link, and a password reset. Asking for
// either answers the same whether or not the email has an account, so
// neither form tells a stranger who has one. Opening a link shows what it
// is for, and only a press of its button uses it up, so a mail scanner that
// follows links can't spend one.

const LINK_TTL_MS = 1000 * 60 * 15;
const RESET_TTL_MS = 1000 * 60 * 30;

const expired = () =>
  fail(
    410,
    'expired',
    'This link has expired or has been used. Ask for a new one.'
  );

// The app's own address for a path, for the email's text.
const address = (path: string) => `${location.origin}${path}`;

export const linkHandlers = [
  http.post('/api/sign-in/link', async ({ request }) => {
    const input = await body(request);
    const email = text(input.email).toLowerCase();
    if (!isEmail(email))
      return fail(400, 'email', 'Enter a valid email address.');
    const user = await (await db()).getFromIndex('users', 'email', email);
    if (user) {
      const token = await issueToken(
        'magic-link',
        { userId: user.id, next: text(input.next) || undefined },
        LINK_TTL_MS
      );
      const link = `/sign-in/link/confirm?token=${token}`;
      await send({
        channel: 'email',
        to: email,
        subject: `Sign in to ${authConfig.appName}`,
        text: `Open this link to sign in. It works once, for 15 minutes: ${address(link)}`,
        link,
      });
    }
    return HttpResponse.json({ email });
  }),

  http.get('/api/sign-in/link', async ({ request }) => {
    const token = new URL(request.url).searchParams.get('token');
    const record = await peekToken(token, 'magic-link');
    const user =
      record?.userId && (await (await db()).get('users', record.userId));
    if (!user) return expired();
    return HttpResponse.json({ email: user.email });
  }),

  http.post('/api/sign-in/link/confirm', async ({ request }) => {
    const record = await takeToken((await body(request)).token, 'magic-link');
    const user =
      record?.userId && (await (await db()).get('users', record.userId));
    if (!user) return expired();
    return signedInOrSecondFactor(
      user,
      'magic-link',
      request,
      'With an emailed link',
      { next: record.next ?? null }
    );
  }),

  http.post('/api/password/forgot', async ({ request }) => {
    const email = text((await body(request)).email).toLowerCase();
    if (!isEmail(email))
      return fail(400, 'email', 'Enter a valid email address.');
    const user = await (await db()).getFromIndex('users', 'email', email);
    if (user) {
      const token = await issueToken(
        'reset-password',
        { userId: user.id },
        RESET_TTL_MS
      );
      const link = `/reset-password?token=${token}`;
      await send({
        channel: 'email',
        to: email,
        subject: `Reset your ${authConfig.appName} password`,
        text: `Open this link to choose a new password. It works once, for 30 minutes: ${address(link)}. If you didn't ask, ignore this email and your password stays as it is.`,
        link,
      });
    } else {
      await send({
        channel: 'email',
        to: email,
        subject: `${authConfig.appName} password reset`,
        text:
          'Someone asked to reset the password for this email address, ' +
          "but there's no account with it. If that was you, try another " +
          'address, or create an account.',
      });
    }
    return HttpResponse.json({ email });
  }),

  http.get('/api/password/reset', async ({ request }) => {
    const token = new URL(request.url).searchParams.get('token');
    const record = await peekToken(token, 'reset-password');
    const user =
      record?.userId && (await (await db()).get('users', record.userId));
    if (!user) return expired();
    return HttpResponse.json({ email: user.email });
  }),

  // A new password signs the account out everywhere, since whoever knew
  // the old one may hold a session.
  http.post('/api/password/reset', async ({ request }) => {
    const input = await body(request);
    const record = await peekToken(input.token, 'reset-password');
    const database = await db();
    const user = record?.userId && (await database.get('users', record.userId));
    if (!user) return expired();
    const problem = passwordProblem(input.password, user.email);
    if (problem) return fail(400, 'password', problem);
    await takeToken(input.token, 'reset-password');
    const { hash, salt } = await hashPassword(input.password as string);
    await database.put('users', {
      ...user,
      passwordHash: hash,
      passwordSalt: salt,
    });
    const sessions = await database.getAllKeysFromIndex(
      'sessions',
      'userId',
      user.id
    );
    await Promise.all(sessions.map(id => database.delete('sessions', id)));
    await logEvent(user, 'Password changed', request, 'From a reset link');
    await send({
      channel: 'email',
      to: user.email,
      subject: `Your ${authConfig.appName} password was changed`,
      text:
        'Your password was just changed, and every device was signed out. ' +
        "If this wasn't you, reset it again straight away.",
    });
    return HttpResponse.json({ ok: true });
  }),
];
