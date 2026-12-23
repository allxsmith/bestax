// The portal's API, as the pages call it: plain fetches through the auth
// kit's client, which the mock answers in the browser (src/mocks/) until a
// real backend does.
import { get, post } from './blocks/auth-kit';
import type { Absence, Portal, Slip } from './data/seed';

const path = (...parts: string[]) =>
  ['/api/family', ...parts.map(encodeURIComponent)].join('/');

type Done = { ok: true };

export const portalApi = {
  all: () => get<Portal>(path()),
  read: (thread: string) => post<Done>(path('threads', thread, 'read')),
  reply: (thread: string, text: string) =>
    post<Done>(path('threads', thread), { text }),
  write: (to: string, subject: string, text: string) =>
    post<{ id: string }>(path('threads'), { to, subject, text }),
  reportAbsence: (absence: Omit<Absence, 'id'>) =>
    post<Done>(path('absences'), absence),
  signSlip: (slip: Omit<Slip, 'on'>) => post<Done>(path('slip'), slip),
  signUp: (id: string, on: boolean) => post<Done>(path('sign-ups', id), { on }),
  handIn: (files: string[]) => post<Done>(path('notes'), { files }),
  check: (id: string, on: boolean) => post<Done>(path('checks', id), { on }),
  reset: () => post<Done>(path('reset')),
};
