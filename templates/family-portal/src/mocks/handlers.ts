// The portal's mock API, answered in the browser beside the auth kit's
// handlers. A real backend answers the same paths, and checks on each that
// the children belong to whoever is signed in. This mock doesn't: it keeps
// one family, and every account in the browser opens it.
import { http, HttpResponse } from 'msw/http';
import {
  TEACHERS,
  TODAY,
  type AbsenceReport,
  type Message,
  type Slip,
} from '../data/seed';
import { changePortal, readPortal, resetPortal } from './store';

const json = (body: unknown, status = 200) =>
  HttpResponse.json(body as object, { status });
const ok = () => json({ ok: true });
const fail = (message: string, status = 400) =>
  json({ error: { code: 'invalid', message } }, status);

async function body<T>(request: Request): Promise<Partial<T>> {
  return ((await request.json().catch(() => ({}))) ?? {}) as Partial<T>;
}

const mine = (text: string): Message => ({
  from: 'me',
  day: TODAY,
  time: 'Just now',
  text: text.split(/\n+/),
});

/** `list` with `id` in it, or without it. */
const toggled = (list: string[], id: string, on: boolean | undefined) => [
  ...list.filter(one => one !== id),
  ...(on ? [id] : []),
];

export const portalHandlers = [
  http.get('/api/family', async () => json(await readPortal())),

  http.post('/api/family/reset', async () => {
    await resetPortal();
    return ok();
  }),

  http.post('/api/family/threads', async ({ request }) => {
    const { to, subject, text } = await body<{
      to: string;
      subject: string;
      text: string;
    }>(request);
    const person = TEACHERS.find(one => one.with === to);
    if (!person || !subject?.trim() || !text?.trim())
      return fail('A message needs a subject and a few words.');
    const id = crypto.randomUUID().slice(0, 8);
    await changePortal(portal => {
      portal.threads.unshift({
        ...person,
        id,
        subject: subject.trim(),
        messages: [mine(text.trim())],
      });
    });
    return json({ id });
  }),

  http.post<{ id: string }>(
    '/api/family/threads/:id',
    async ({ params, request }) => {
      const { text } = await body<{ text: string }>(request);
      if (!text?.trim()) return fail('Write a few words first.');
      await changePortal(portal => {
        portal.threads
          .find(thread => thread.id === params.id)
          ?.messages.push(mine(text.trim()));
      });
      return ok();
    }
  ),

  http.post<{ id: string }>(
    '/api/family/threads/:id/read',
    async ({ params }) => {
      await changePortal(portal => {
        const thread = portal.threads.find(one => one.id === params.id);
        if (thread) thread.unread = false;
      });
      return ok();
    }
  ),

  http.post('/api/family/absences', async ({ request }) => {
    const { kids, days, span } = await body<AbsenceReport>(request);
    if (!kids?.length) return fail('Pick who’s away.');
    if (!days?.length) return fail('Pick a day.');
    await changePortal(portal => {
      // Reported again for the same day, a child's new report replaces the old.
      portal.absences = portal.absences
        .map(one =>
          days.includes(one.day)
            ? { ...one, kids: one.kids.filter(kid => !kids.includes(kid)) }
            : one
        )
        .filter(one => one.kids.length);
      for (const day of days)
        portal.absences.push({
          id: crypto.randomUUID().slice(0, 8),
          kids,
          day,
          span: span ?? 'The whole day',
        });
    });
    return ok();
  }),

  http.post('/api/family/slip', async ({ request }) => {
    const slip = await body<Slip>(request);
    if (!slip.name || !slip.phone) return fail('The slip isn’t finished.');
    await changePortal(portal => {
      portal.slip = { ...(slip as Slip), on: TODAY };
      portal.signed.unshift({
        id: 'trip',
        title: 'Science center trip',
        kid: 'ollie',
        on: TODAY,
        by: slip.name,
      });
    });
    return ok();
  }),

  http.post<{ id: string }>(
    '/api/family/sign-ups/:id',
    async ({ params, request }) => {
      const { on } = await body<{ on: boolean }>(request);
      await changePortal(portal => {
        portal.signUps = toggled(portal.signUps, params.id, on);
      });
      return ok();
    }
  ),

  http.post<{ id: string }>(
    '/api/family/checks/:id',
    async ({ params, request }) => {
      const { on } = await body<{ on: boolean }>(request);
      await changePortal(portal => {
        portal.checks = toggled(portal.checks, params.id, on);
      });
      return ok();
    }
  ),

  http.post('/api/family/notes', async ({ request }) => {
    const { files } = await body<{ files: string[] }>(request);
    if (!files?.length) return fail('Add a file first.');
    await changePortal(portal => {
      portal.notes = files;
      const step = portal.work
        .find(one => one.id === 'diorama')
        ?.steps?.find(one => one.title === 'Research notes');
      if (step) step.done = TODAY;
    });
    return ok();
  }),
];
