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
import { demoAccountList } from '../seed.ts';

// Endpoints only the mock has, for the page viewer: the demo accounts, the
// inbox of what the API would have sent, and a reset. A real backend has
// none of them, and src/blocks/auth-kit/api/demo.ts reads a missing one as
// "nothing to show".
export const demoHandlers = [
  http.get('/api/demo/health', () => HttpResponse.json({ ok: true })),

  // Only the demo accounts the database still has at their own address:
  // one deleted, or moved to another, is no longer one to sign in as.
  http.get('/api/demo/accounts', async () => {
    const emails = new Set(
      (await (await db()).getAll('users')).map(user => user.email)
    );
    return HttpResponse.json({
      accounts: demoAccountList().filter(account => emails.has(account.email)),
    });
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
