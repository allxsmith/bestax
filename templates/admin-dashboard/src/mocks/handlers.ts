// Mossgate's mock API: the admin's data, answered in the browser beside the
// auth kit's handlers. A real backend answers the same paths, and checks the
// session on each, which this mock leaves to the routes' guards.
import { http, HttpResponse } from 'msw/http';
import {
  PLAN_PRICE,
  PLANS,
  SEAT_LIMIT,
  TODAY,
  makeContacts,
  makeInvoices,
  makeRevenue,
  makeSignups,
  makeUsage,
  type Customer,
  type Plan,
} from '../data/seed';
import { pendingInvitations } from '../blocks/auth-kit/mocks/handlers/invitations.ts';
import { currentSession } from '../blocks/auth-kit/mocks/http.ts';
import { store, type Settings } from './store';

const json = (body: unknown, status = 200) =>
  HttpResponse.json(body as object, { status });
const fail = (status: number, message: string) =>
  json({ error: { code: 'invalid', message } }, status);

async function body<T>(request: Request): Promise<Partial<T>> {
  return ((await request.json().catch(() => ({}))) ?? {}) as Partial<T>;
}

const DAY = 60 * 24;

/** What the overview shows, worked out from the customers. */
async function overview(managesTeam: boolean) {
  const customers = await store.customers();
  const byPlan = (plan: Plan) => customers.filter(c => c.plan === plan);
  const mrrOf = (list: Customer[]) => list.reduce((sum, c) => sum + c.mrr, 0);
  const latest = {
    starter: mrrOf(byPlan('Starter')),
    team: mrrOf(byPlan('Team')),
    business: mrrOf(byPlan('Business')),
  };
  const revenue = makeRevenue(latest);
  const total = (row: (typeof revenue)[number]) =>
    row.starter + row.team + row.business;
  const mrr = mrrOf(customers);
  const month = TODAY.slice(0, 7);
  const churned = (from: number, to: number) =>
    customers.filter(
      c =>
        c.status === 'Churned' &&
        c.lastActive >= from * DAY &&
        c.lastActive < to * DAY
    ).length;
  // A customer by its place in the list, if the list has any: deletes can
  // empty it, and every figure below still has to come out a number.
  const nameAt = (k: number) =>
    customers.length ? customers[k % customers.length].name : undefined;
  const share = (part: number, whole: number) => (whole ? part / whole : 0);
  const newest = [...customers]
    .sort((a, b) => b.signedUp.localeCompare(a.signedUp))
    .slice(0, 6);
  const verbs: [string, string, 'success' | 'info' | 'warning' | 'danger'][] = [
    ['arrow-up', 'moved up to the Business plan', 'success'],
    ['receipt', 'paid this month’s invoice', 'info'],
    ['flask', 'started a 14-day trial', 'info'],
    [
      'credit-card',
      'had a payment declined; Mossgate retries in 3 days',
      'warning',
    ],
    ['user-plus', 'added 6 seats', 'success'],
    ['xmark', 'canceled their subscription', 'danger'],
  ];
  const activity = customers.length
    ? verbs.map(([icon, what, color], k) => ({
        id: `a${k}`,
        icon,
        color,
        who: nameAt(k * 37) ?? '',
        what,
        minutes: [2, 9, 24, 70, 190, 1500][k],
      }))
    : [];
  // The oldest invitation to the team that nobody has answered, for whoever
  // may see the team.
  const [waiting] = managesTeam ? await pendingInvitations() : [];
  const declined = nameAt(37);
  const movedUp = nameAt(0);
  return {
    kpis: {
      mrr,
      mrrChange: total(revenue[10]) ? mrr / total(revenue[10]) - 1 : 0,
      workspaces: customers.length,
      newThisMonth: customers.filter(c => c.signedUp.startsWith(month)).length,
      churn: share(churned(0, 30), customers.length),
      churnChange: share(churned(0, 30) - churned(30, 60), customers.length),
      online: 342,
      onlineWorkspaces: 211,
    },
    revenue,
    signups: makeSignups(),
    planMix: PLANS.map(plan => ({ plan, count: byPlan(plan).length })),
    newest,
    activity,
    notices: [
      ...(declined
        ? [
            {
              id: 'n1',
              icon: 'credit-card',
              color: 'warning',
              text: `${declined}: a payment was declined. Mossgate retries in 3 days.`,
              minutes: 60,
              unread: true,
            },
          ]
        : []),
      ...(movedUp
        ? [
            {
              id: 'n2',
              icon: 'arrow-up',
              color: 'success',
              text: `${movedUp} moved up to the Business plan.`,
              minutes: 2,
              unread: true,
            },
          ]
        : []),
      ...(waiting
        ? [
            {
              id: 'n3',
              icon: 'user-plus',
              color: 'link',
              text: `${waiting.email} hasn’t answered the team’s invitation yet.`,
              minutes: Math.round((Date.now() - waiting.sentAt) / 60000),
              unread: true,
            },
          ]
        : []),
      {
        id: 'n4',
        icon: 'file-invoice-dollar',
        color: 'info',
        text: 'November’s revenue report is ready.',
        minutes: 20000,
      },
    ],
  };
}

export const adminHandlers = [
  http.get('/api/overview', async ({ cookies }) => {
    const role = (await currentSession(cookies))?.user.role;
    return json(await overview(role === 'owner' || role === 'admin'));
  }),

  // Puts the customers, notes and settings back as the seed made
  // them. The accounts and the team are the auth kit's, and stay.
  http.post('/api/demo-data/reset', async () => {
    await store.reset();
    return json({ ok: true });
  }),

  http.get('/api/customers', async () =>
    json({ customers: await store.customers() })
  ),

  http.post('/api/customers', async ({ request }) => {
    const {
      name,
      owner,
      email = '',
      plan = 'Starter',
    } = await body<{ name: string; owner: string; email: string; plan: Plan }>(
      request
    );
    if (
      !name?.trim() ||
      !owner?.trim() ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ) {
      return fail(
        400,
        'A workspace needs a name, an owner and the owner’s email.'
      );
    }
    if (!PLANS.includes(plan)) return fail(400, 'Pick one of the four plans.');
    const customers = await store.customers();
    const id = name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-');
    if (customers.some(c => c.id === id))
      return fail(409, 'A workspace already has that name.');
    const customer: Customer = {
      id,
      name: name.trim(),
      domain: `${id}.example`,
      owner: owner.trim(),
      email: email.trim(),
      plan,
      status: plan === 'Free' ? 'Active' : 'Trial',
      seats: 1,
      seatLimit: SEAT_LIMIT[plan],
      mrr: 0,
      country: 'Canada',
      signedUp: TODAY,
      lastActive: 0,
    };
    await store.saveCustomers([customer, ...customers]);
    return json({ customer }, 201);
  }),

  http.post('/api/customers/delete', async ({ request }) => {
    const { ids = [] } = await body<{ ids: string[] }>(request);
    const customers = await store.customers();
    await store.saveCustomers(customers.filter(c => !ids.includes(c.id)));
    return json({ deleted: ids.length });
  }),

  http.post('/api/customers/plan', async ({ request }) => {
    const { ids = [], plan } = await body<{ ids: string[]; plan: Plan }>(
      request
    );
    if (!plan || !PLANS.includes(plan))
      return fail(400, 'Pick one of the four plans.');
    const customers = await store.customers();
    await store.saveCustomers(
      customers.map(c =>
        ids.includes(c.id)
          ? {
              ...c,
              plan,
              mrr:
                c.status === 'Active' || c.status === 'Past due'
                  ? PLAN_PRICE[plan]
                  : 0,
              seatLimit: SEAT_LIMIT[plan],
              // A smaller plan holds fewer seats.
              seats: Math.min(c.seats, SEAT_LIMIT[plan]),
            }
          : c
      )
    );
    return json({ changed: ids.length });
  }),

  http.get('/api/customers/:id', async ({ params }) => {
    const customer = (await store.customers()).find(c => c.id === params.id);
    if (!customer) return fail(404, 'No workspace has that address.');
    return json({
      customer,
      invoices: makeInvoices(customer),
      contacts: makeContacts(customer),
      usage: makeUsage(customer),
      note: (await store.notes())[customer.id] ?? '',
    });
  }),

  http.post('/api/customers/:id/note', async ({ params, request }) => {
    const { note = '' } = await body<{ note: string }>(request);
    const notes = await store.notes();
    await store.saveNotes({ ...notes, [String(params.id)]: note });
    return json({ ok: true });
  }),

  http.get('/api/settings', async () =>
    json({ settings: await store.settings() })
  ),

  http.post('/api/settings', async ({ request }) => {
    const update = await body<Settings>(request);
    if (update.name !== undefined && !update.name.trim()) {
      return fail(400, 'The workspace needs a name.');
    }
    const settings = { ...(await store.settings()), ...update };
    await store.saveSettings(settings);
    return json({ settings });
  }),
];
