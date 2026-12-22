// Cairnway's mock API: the book of business, answered in the browser beside
// the auth kit's handlers. A real backend answers the same paths, and checks
// the session on each, which this mock leaves to the routes' guards.
import { http, HttpResponse } from 'msw/http';
import type { NewActivity, NewContact, NewDeal } from '../api';
import {
  STAGES,
  TODAY,
  type Activity,
  type Contact,
  type Crm,
  type PersonId,
  type Stage,
  type Task,
} from '../data/seed';
import { addDays, say } from '../dates';
import { changeCrm, readCrm, resetCrm } from './store';

const json = (body: unknown, status = 200) =>
  HttpResponse.json(body as object, { status });
const fail = (message: string, status = 400) =>
  json({ error: { code: 'invalid', message } }, status);

async function body<T>(request: Request): Promise<Partial<T>> {
  return ((await request.json().catch(() => ({}))) ?? {}) as Partial<T>;
}

const newId = () => crypto.randomUUID().slice(0, 8);

/** The company of that name, added to the book when it's new. */
function companyNamed(crm: Crm, name: string): string {
  const known = crm.companies.find(
    c => c.name.toLowerCase() === name.trim().toLowerCase()
  );
  if (known) return known.id;
  const id = newId();
  crm.companies.push({
    id,
    name: name.trim(),
    industry: 'Not set',
    city: 'No city yet',
    billed: 0,
    health: 'New',
    owner: 'me',
  });
  return id;
}

/** The coming Friday, or the next one when today is Friday. */
function nextFriday() {
  let day = addDays(TODAY, 1);
  while (say(day, { weekday: 'short' }) !== 'Fri') day = addDays(day, 1);
  return day;
}

// What a logged call or note added and changed, so its Undo can put it back.
const logged = new Map<
  string,
  {
    activity: string;
    task?: string;
    contact: string;
    before: Pick<Contact, 'last' | 'via'>;
  }
>();

export const crmHandlers = [
  http.get('/api/crm', async () => json(await readCrm())),

  http.post('/api/crm/reset', async () => {
    await resetCrm();
    return json({ ok: true });
  }),

  http.post('/api/crm/deals', async ({ request }) => {
    const { company, name, value, stage, owner, service, close } =
      await body<NewDeal>(request);
    if (!company?.trim() || !name?.trim())
      return fail('A deal needs a company and a name.');
    if (!value || !(value > 0)) return fail('A deal needs a value in dollars.');
    const id = await changeCrm(crm => {
      const id = newId();
      crm.deals.unshift({
        id,
        company: companyNamed(crm, company),
        name: name.trim(),
        value,
        stage: stage ?? 'Lead',
        owner: owner ?? 'me',
        service: service ?? 'Strategy',
        source: 'Added by hand',
        close: close || addDays(TODAY, 60),
        created: TODAY,
        since: TODAY,
      });
      return id;
    });
    return json({ id });
  }),

  http.post<{ id: string }>(
    '/api/crm/deals/:id',
    async ({ params, request }) => {
      const change = await body<{ stage: Stage; lost: boolean }>(request);
      if (change.stage && !STAGES.includes(change.stage))
        return fail('No stage has that name.');
      const found = await changeCrm(crm => {
        const deal = crm.deals.find(d => d.id === params.id);
        if (!deal) return false;
        const same = change.lost
          ? deal.lost
          : !deal.lost && deal.stage === change.stage;
        if (same) return true;
        const activity: Activity = {
          id: newId(),
          kind: change.stage === 'Signed' ? 'signed' : 'move',
          company: deal.company,
          deal: deal.id,
          who: 'me',
          title: change.lost
            ? `Marked ${deal.name} as lost`
            : change.stage === 'Signed'
              ? `Signed ${deal.name}`
              : `Moved ${deal.name} to ${change.stage}`,
          day: TODAY,
        };
        if (change.lost) deal.lost = true;
        if (change.stage) {
          deal.lost = false;
          deal.stage = change.stage;
          deal.since = TODAY;
          if (change.stage === 'Signed') deal.close = TODAY;
        }
        // The newest move is the first card in its column.
        crm.deals = [deal, ...crm.deals.filter(d => d !== deal)];
        crm.activities.unshift(activity);
        return true;
      });
      return found ? json({ ok: true }) : fail('That deal is gone.', 404);
    }
  ),

  http.post('/api/crm/tasks', async ({ request }) => {
    const { title, due, company, deal, contact } = await body<Task>(request);
    if (!title?.trim()) return fail('Say what there is to do.');
    if (!due) return fail('Pick the day it’s due.');
    const id = newId();
    await changeCrm(crm => {
      crm.tasks.push({
        id,
        title: title.trim(),
        kind: 'work',
        company: company ?? '',
        deal,
        contact: contact || undefined,
        owner: 'me',
        due,
      });
    });
    return json({ id });
  }),

  http.post<{ id: string }>(
    '/api/crm/tasks/:id',
    async ({ params, request }) => {
      const { done } = await body<{ done: boolean }>(request);
      await changeCrm(crm => {
        const task = crm.tasks.find(t => t.id === params.id);
        if (task) task.done = done === true;
      });
      return json({ ok: true });
    }
  ),

  http.post('/api/crm/contacts', async ({ request }) => {
    const { name, email, role, company, relationship } =
      await body<NewContact>(request);
    if (!name?.trim() || !email?.trim() || !company?.trim())
      return fail('A contact needs a name, an email and a company.');
    const id = await changeCrm(crm => {
      const id = newId();
      crm.contacts.unshift({
        id,
        name: name.trim(),
        email: email.trim(),
        phone: '',
        role: role?.trim() || 'Role not set',
        company: companyNamed(crm, company),
        relationship: relationship ?? 'Lead',
        owner: 'me',
        source: 'Added by hand',
        via: 'note',
      });
      return id;
    });
    return json({ id });
  }),

  http.post('/api/crm/owner', async ({ request }) => {
    const { ids = [], owner } = await body<{
      ids: string[];
      owner: PersonId;
    }>(request);
    if (!owner) return fail('Pick who takes them.');
    await changeCrm(crm => {
      for (const contact of crm.contacts)
        if (ids.includes(contact.id)) contact.owner = owner;
    });
    return json({ ok: true });
  }),

  http.post('/api/crm/activities', async ({ request }) => {
    const { contact, deal, kind, title, detail, followUp } =
      await body<NewActivity>(request);
    const undo = await changeCrm(crm => {
      const person = crm.contacts.find(c => c.id === contact);
      if (!person || !kind || !title) return undefined;
      const activity = newId();
      crm.activities.unshift({
        id: activity,
        kind,
        company: person.company,
        contact: person.id,
        deal: deal || undefined,
        who: 'me',
        title,
        detail: detail || undefined,
        day: TODAY,
      });
      const task = followUp ? newId() : undefined;
      if (task)
        crm.tasks.push({
          id: task,
          title: `Follow up with ${person.name}`,
          kind: 'call',
          company: person.company,
          contact: person.id,
          deal: deal || undefined,
          owner: 'me',
          due: nextFriday(),
        });
      const before = { last: person.last, via: person.via };
      logged.set(activity, { activity, task, contact: person.id, before });
      // A note is for the team. The rest are times you spoke.
      if (kind !== 'note') {
        person.last = TODAY;
        person.via = kind;
      }
      return activity;
    });
    return undo ? json({ undo }) : fail('That contact is gone.', 404);
  }),

  http.post('/api/crm/undo', async ({ request }) => {
    const { undo } = await body<{ undo: string }>(request);
    const entry = undo ? logged.get(undo) : undefined;
    if (!entry) return fail('There’s nothing left to undo.', 404);
    await changeCrm(crm => {
      crm.activities = crm.activities.filter(a => a.id !== entry.activity);
      crm.tasks = crm.tasks.filter(t => t.id !== entry.task);
      const person = crm.contacts.find(c => c.id === entry.contact);
      if (person) Object.assign(person, entry.before);
    });
    logged.delete(entry.activity);
    return json({ ok: true });
  }),
];
