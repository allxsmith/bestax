import { http, HttpResponse } from 'msw/http';
import { db, resetDb } from '../db.ts';
import {
  body,
  clearCookie,
  cookie,
  fail,
  logEvent,
  SESSION_COOKIE,
  SESSION_TTL_MS,
  SIGN_UP_COOKIE,
  staleSignIn,
  startSession,
  text,
} from '../http.ts';
import { hashCode, normalizeRecoveryCode } from '../password.ts';
import { demoAccountList } from '../seed.ts';

// Endpoints only the mock has, for the page viewer: the demo accounts, the
// inbox of what the API would have sent, and a reset. A real backend has
// none of them, and src/blocks/auth-kit/api/demo.ts reads a missing one as
// "nothing to show".
export const demoHandlers = [
  http.get('/api/demo/health', () => HttpResponse.json({ ok: true })),

  // An account's recovery code only while it still works: one spent on a
  // sign-in, replaced by new codes or gone with two-factor isn't offered.
  http.get('/api/demo/accounts', async () => {
    const database = await db();
    const accounts = await Promise.all(
      demoAccountList().map(async account => {
        if (!account.recoveryCode) return account;
        const user = await database.getFromIndex(
          'users',
          'email',
          account.email
        );
        const hash = await hashCode(
          normalizeRecoveryCode(account.recoveryCode)
        );
        return user?.recoveryCodes?.includes(hash)
          ? account
          : { ...account, recoveryCode: undefined };
      })
    );
    return HttpResponse.json({ accounts });
  }),

  http.post('/api/demo/sign-in-as', async ({ request }) => {
    const email = text((await body(request)).email).toLowerCase();
    const user = await (await db()).getFromIndex('users', 'email', email);
    if (!user) return fail(404, 'no_account', 'No account has that email.');
    const session = await startSession(user, 'demo', request);
    if (!session) return staleSignIn();
    await logEvent(user, 'Signed in', request, 'As a demo account');
    return HttpResponse.json(
      { ok: true },
      {
        headers: {
          'Set-Cookie': cookie(SESSION_COOKIE, session.id, SESSION_TTL_MS),
        },
      }
    );
  }),

  // Newest first, for one address when ?to= names it.
  http.get('/api/demo/outbox', async ({ request }) => {
    const to = new URL(request.url).searchParams.get('to')?.toLowerCase();
    const database = await db();
    const messages = to
      ? await database.getAllFromIndex('outbox', 'to', to)
      : await database.getAll('outbox');
    return HttpResponse.json({ messages: messages.reverse() });
  }),

  // Clears every account, passkey record, session and message, and puts
  // the demo accounts back. Passkeys already saved in an authenticator stay
  // there; signing in with one then reports it as unknown, and the app asks
  // the browser to forget it.
  http.post('/api/demo/reset', async () => {
    await resetDb();
    const headers = new Headers();
    headers.append('Set-Cookie', clearCookie(SESSION_COOKIE));
    headers.append('Set-Cookie', clearCookie(SIGN_UP_COOKIE));
    return HttpResponse.json({ ok: true }, { headers });
  }),
];
