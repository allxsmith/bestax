import { http, HttpResponse } from 'msw/http';
import { db } from '../db.ts';
import {
  clearCookie,
  currentSession,
  publicUser,
  SESSION_COOKIE,
} from '../http.ts';

export const sessionHandlers = [
  // Signed out is an answer, not an error: a 401 here would log a failed
  // request in the console on every navigation.
  http.get('/api/session', async ({ cookies }) => {
    const current = await currentSession(cookies);
    if (!current) return HttpResponse.json({ user: null });
    const database = await db();
    await database.put('sessions', {
      ...current.session,
      lastSeenAt: Date.now(),
    });
    return HttpResponse.json({
      user: publicUser(current.user),
      session: {
        createdAt: current.session.createdAt,
        method: current.session.method,
      },
    });
  }),

  http.post('/api/sign-out', async ({ cookies }) => {
    const id = cookies[SESSION_COOKIE];
    if (id) await (await db()).delete('sessions', id);
    return HttpResponse.json(
      { ok: true },
      { headers: { 'Set-Cookie': clearCookie(SESSION_COOKIE) } }
    );
  }),
];
