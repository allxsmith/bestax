import { http, HttpResponse } from 'msw/http';
import { authConfig } from '../../config.ts';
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
import {
  hashCode,
  normalizeRecoveryCode,
  verifyPassword,
} from '../password.ts';
import { demoAccountList } from '../seed.ts';

// Endpoints only the mock has, for the page viewer: the demo accounts, the
// inbox of what the API would have sent, and a reset. A real backend has
// none of them, and src/blocks/auth-kit/api/demo.ts reads a missing one as
// "nothing to show".
export const demoHandlers = [
  http.get('/api/demo/health', () => HttpResponse.json({ ok: true })),

  // Each account as it stands now: its seeded password and recovery code
  // only while they still sign in, so the viewer never offers one the demo
  // has changed, spent or replaced, and no account the database no longer
  // has at its own address (deleted, or moved to another). A reset brings
  // them back.
  http.get('/api/demo/accounts', async () => {
    const database = await db();
    const accounts = await Promise.all(
      demoAccountList().map(async account => {
        const user = await database.getFromIndex(
          'users',
          'email',
          account.email
        );
        if (!user) return null;
        const passwordWorks = Boolean(
          account.password &&
          user.passwordHash &&
          user.passwordSalt &&
          (await verifyPassword(
            account.password,
            user.passwordHash,
            user.passwordSalt
          ))
        );
        const codeWorks = Boolean(
          account.recoveryCode &&
          user.recoveryCodes?.includes(
            await hashCode(normalizeRecoveryCode(account.recoveryCode))
          )
        );
        return {
          ...account,
          // Its role as it is now: an owner may have changed it.
          role: authConfig.personalAccounts ? account.role : user.role,
          password: passwordWorks ? account.password : undefined,
          recoveryCode: codeWorks ? account.recoveryCode : undefined,
          // Whether a password alone signs it in, as it stands now.
          hasTwoFactor: Boolean(user.mfaEnabledAt),
        };
      })
    );
    return HttpResponse.json({
      accounts: accounts.filter(account => account !== null),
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
