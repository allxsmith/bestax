// Cairnway's API, as the pages call it: plain fetches through the auth kit's
// client, which the mock answers in the browser (src/mocks/) until a real
// backend does. Every page reads the one book of business.
import { get, post } from './blocks/auth-kit';
import type { Contact, Crm, Deal, Kind, PersonId, Stage } from './data/seed';

const path = (...parts: string[]) =>
  ['/api/crm', ...parts.map(encodeURIComponent)].join('/');

export type NewDeal = Pick<
  Deal,
  'name' | 'value' | 'stage' | 'owner' | 'service' | 'close'
> & { company: string };

export type NewContact = Pick<
  Contact,
  'name' | 'email' | 'role' | 'relationship'
> & { company: string };

export interface NewActivity {
  contact: string;
  deal?: string;
  kind: Kind;
  title: string;
  detail: string;
  followUp: boolean;
}

export const crmApi = {
  all: () => get<Crm>(path()),
  addDeal: (deal: NewDeal) => post<{ id: string }>(path('deals'), deal),
  moveDeal: (id: string, stage: Stage) =>
    post<{ ok: true }>(path('deals', id), { stage }),
  loseDeal: (id: string) =>
    post<{ ok: true }>(path('deals', id), { lost: true }),
  addTask: (task: {
    title: string;
    due: string;
    company: string;
    deal?: string;
    contact?: string;
  }) => post<{ id: string }>(path('tasks'), task),
  checkTask: (id: string, done: boolean) =>
    post<{ ok: true }>(path('tasks', id), { done }),
  addContact: (contact: NewContact) =>
    post<{ id: string }>(path('contacts'), contact),
  setOwner: (ids: string[], owner: PersonId) =>
    post<{ ok: true }>(path('owner'), { ids, owner }),
  log: (activity: NewActivity) =>
    post<{ undo: string }>(path('activities'), activity),
  undoLog: (undo: string) => post<{ ok: true }>(path('undo'), { undo }),
  reset: () => post<{ ok: true }>(path('reset')),
};

const dollars = (options: Intl.NumberFormatOptions) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    ...options,
  });
const whole = dollars({ maximumFractionDigits: 0 });
const short = dollars({ notation: 'compact', maximumSignificantDigits: 3 });

/** $184,000 */
export const money = (amount: number) => whole.format(amount);
/** $184K */
export const shortMoney = (amount: number) => short.format(amount);
