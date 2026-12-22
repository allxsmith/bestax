import { http, HttpResponse } from 'msw/http';
import { db } from '../db.ts';
import {
  clearCookie,
  currentSession,
  idleMsLeft,
  publicUser,
  SESSION_COOKIE,
  touchSession,
  wentIdle,
} from '../http.ts';

export const sessionHandlers = [
  // Signed out is an answer, not an error: a 401 here would log a failed
  // request in the console on every navigation. A navigation is activity,
  // so it touches the session, and the answer says how long the session now
  // lasts with no more.
  http.get('/api/session', async ({ cookies }) => {
    const current = await currentSession(cookies);
    const touched = current && (await touchSession(current.session.id));
    if (!current || !touched) return HttpResponse.json({ user: null });
    return HttpResponse.json({
      user: publicUser(current.user),
      session: {
        createdAt: touched.createdAt,
        method: touched.method,
        idleMs: idleMsLeft(touched),
      },
    });
  }),

  // How long the session has left with no activity, without counting the
  // asking as activity: a tab asks before it warns, so another tab in use
  // keeps it from warning. Once it's over, nothing is left, and the answer
  // says whether it went idle or ended another way. A session can reach its
  // limit while the API looks it up, and that one is over too.
  http.get('/api/session/idle', async ({ cookies }) => {
    const current = await currentSession(cookies);
    const idleMs = current && idleMsLeft(current.session);
    if (current && idleMs !== 0) return HttpResponse.json({ idleMs });
    return HttpResponse.json({ idleMs: 0, timedOut: await wentIdle(cookies) });
  }),

  // Activity the API wouldn't otherwise see: "Stay signed in", and the
  // keys and clicks of someone using a page that sends no request.
  http.post('/api/session/keep-alive', async ({ cookies }) => {
    const current = await currentSession(cookies);
    const touched = current && (await touchSession(current.session.id));
    if (touched) return HttpResponse.json({ idleMs: idleMsLeft(touched) });
    return HttpResponse.json({ idleMs: 0, timedOut: await wentIdle(cookies) });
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
