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
    // Touched only while it still exists, so a session signed out or reset
    // in another tab meanwhile isn't written back.
    const tx = (await db()).transaction('sessions', 'readwrite');
    const stored = await tx.store.get(current.session.id);
    if (stored) await tx.store.put({ ...stored, lastSeenAt: Date.now() });
    await tx.done;
    if (!stored) return HttpResponse.json({ user: null });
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
