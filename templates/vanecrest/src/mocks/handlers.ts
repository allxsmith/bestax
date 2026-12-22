// Vanecrest's mock API: each person's play-money account, kept in the browser,
// beside the auth kit's handlers. A real backend answers the same paths,
// checks the session on each, and fills orders at its own prices. The demo's
// clock runs in the page, so here the page says which tick a price is from.
import { http, HttpResponse } from 'msw/http';
import type { Placed } from '../api.ts';
import { authConfig } from '../blocks/auth-kit';
import { currentSession } from '../blocks/auth-kit/mocks/http.ts';
import { DEMO_ACCOUNTS } from '../blocks/auth-kit/mocks/seed.ts';
import { demoStore } from '../blocks/fintech-kit';
import {
  demoAccount,
  later,
  newAccount,
  summary,
  type Account,
  type Entry,
  type OpenOrder,
} from '../data/account.ts';
import { TODAY } from '../data/dates.ts';
import { marketOf } from '../data/markets.ts';
import { crossing, quote, type OrderRequest } from '../data/orders.ts';

const json = (body: object | null, status = 200) =>
  HttpResponse.json(body, { status });
const fail = (status: number, message: string) =>
  json({ error: { code: 'invalid', message } }, status);
const signedOut = () => fail(401, 'Sign in to do that.');

async function body<T>(request: Request): Promise<Partial<T>> {
  return ((await request.json().catch(() => ({}))) ?? {}) as Partial<T>;
}

/** An account with the day it was saved, since what happened is dated by how long ago it was. */
type Saved = Account & { saved: number };

// A tab left open since another day never turns the date back.
const saving = (account: Account, saved = TODAY): Saved => ({
  ...account,
  saved: Math.max(TODAY, saved),
});
const agedNow = ({ saved, ...account }: Saved) => later(account, TODAY - saved);

/** The signed-in person's account, or null. The first demo account is a month in. */
async function accountOf(cookies: Record<string, string>) {
  const current = await currentSession(cookies);
  if (!current) return null;
  const { user } = current;
  const seed = user.email === DEMO_ACCOUNTS[0].email ? demoAccount : newAccount;
  const store = demoStore<Saved>(
    `${authConfig.appId}-data`,
    `account:${user.id}`,
    () => saving(seed())
  );
  return {
    read: async () => agedNow(await store.read()),
    update: (change: (account: Account) => Account) =>
      store.update(kept => saving(change(agedNow(kept)), kept.saved)),
    reset: store.reset,
  };
}

const isTick = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0;

/** An id for what is added next, past every one there is. */
const nextId = ({ entries, orders }: Account) =>
  `n${1 + Math.max(0, ...[...entries, ...orders].map(({ id }) => Number(id.replace(/\D/g, '')) || 0))}`;

export const marketHandlers = [
  http.get('/api/markets/account', async ({ cookies }) => {
    const store = await accountOf(cookies);
    return json({ account: store ? await store.read() : null });
  }),

  http.post('/api/markets/orders', async ({ request, cookies }) => {
    const store = await accountOf(cookies);
    if (!store) return signedOut();
    const asked = await body<OrderRequest>(request);
    const { market, outcome, amount, tick } = asked;
    if (
      typeof market !== 'string' ||
      typeof outcome !== 'string' ||
      typeof amount !== 'number' ||
      !isTick(tick)
    ) {
      return fail(400, "That order isn't filled in.");
    }
    const order: OrderRequest = {
      action: asked.action === 'sell' ? 'sell' : 'buy',
      side: asked.side === 'no' ? 'no' : 'yes',
      limit: asked.limit,
      market,
      outcome,
      amount,
      tick,
    };
    // The balance is checked where it changes, so two orders at once can't
    // both spend it.
    let refused: string | undefined;
    const placed: Placed = {};
    await store.update(account => {
      const { problem, fill, waits } = quote(account, order);
      refused = problem;
      const id = nextId(account);
      const { action, side } = order;
      if (fill) {
        const { shares, cents } = fill;
        placed.entry = {
          id,
          kind: action,
          market,
          outcome,
          side,
          shares,
          cents,
          day: 0,
        } satisfies Entry;
        return { ...account, entries: [...account.entries, placed.entry] };
      }
      if (waits && order.limit !== undefined) {
        placed.order = {
          id,
          action,
          market,
          outcome,
          side,
          limit: order.limit,
          ...waits,
        } satisfies OpenOrder;
        return { ...account, orders: [...account.orders, placed.order] };
      }
      return account;
    });
    return refused ? fail(400, refused) : json(placed);
  }),

  http.post(
    '/api/markets/orders/:id/fill',
    async ({ request, params, cookies }) => {
      const store = await accountOf(cookies);
      if (!store) return signedOut();
      const { tick } = await body<{ tick: number }>(request);
      if (!isTick(tick)) return fail(400, 'Say which price it is.');
      let done = false;
      await store.update(account => {
        const order = account.orders.find(({ id }) => id === params.id);
        const fill = order && crossing(order, tick);
        if (!order || !fill) return account;
        done = true;
        const { id, action, market, outcome, side } = order;
        const { shares, cents } = fill;
        return {
          ...account,
          orders: account.orders.filter(other => other !== order),
          entries: [
            ...account.entries,
            { id, kind: action, market, outcome, side, shares, cents, day: 0 },
          ],
        };
      });
      return done ? json({ ok: true }) : fail(409, 'That order still waits.');
    }
  ),

  http.delete('/api/markets/orders/:id', async ({ params, cookies }) => {
    const store = await accountOf(cookies);
    if (!store) return signedOut();
    await store.update(account => ({
      ...account,
      orders: account.orders.filter(({ id }) => id !== params.id),
    }));
    return json({ ok: true });
  }),

  http.post('/api/markets/claims', async ({ request, cookies }) => {
    const store = await accountOf(cookies);
    if (!store) return signedOut();
    const { market } = await body<{ market: string }>(request);
    let cents = 0;
    await store.update(account => {
      const claimed = summary(account, 0).settled.filter(
        position => !market || position.market.id === market
      );
      cents = claimed.reduce((sum, { value }) => sum + value, 0);
      const first = Number(nextId(account).slice(1));
      return {
        ...account,
        entries: [
          ...account.entries,
          ...claimed.map((position, k) => ({
            id: `n${first + k}`,
            kind: 'claim' as const,
            market: position.market.id,
            outcome: position.market.outcomes[position.outcome].id,
            side: position.side,
            shares: position.shares,
            cents: position.value,
            day: 0,
          })),
        ],
      };
    });
    return json({ cents });
  }),

  http.post('/api/markets/watched', async ({ request, cookies }) => {
    const store = await accountOf(cookies);
    if (!store) return signedOut();
    const { market, on } = await body<{ market: string; on: boolean }>(request);
    const found = marketOf(market);
    if (!found) return fail(400, "That market isn't here.");
    await store.update(account => {
      const others = account.watched.filter(id => id !== found.id);
      return { ...account, watched: on ? [...others, found.id] : others };
    });
    return json({ ok: true });
  }),

  http.post('/api/markets/comments', async ({ request, cookies }) => {
    const store = await accountOf(cookies);
    if (!store) return signedOut();
    const asked = await body<{ market: string; text: string }>(request);
    const found = marketOf(asked.market);
    const text = typeof asked.text === 'string' ? asked.text.trim() : '';
    if (!found) return fail(400, "That market isn't here.");
    if (!text) return fail(400, 'Write something first.');
    if (text.length > 280) return fail(400, 'Keep it to 280 characters.');
    await store.update(account => ({
      ...account,
      comments: [...account.comments, { market: found.id, text }],
    }));
    return json({ ok: true });
  }),

  http.post('/api/markets/reset', async ({ request, cookies }) => {
    const store = await accountOf(cookies);
    if (!store) return signedOut();
    const { empty } = await body<{ empty: boolean }>(request);
    await (empty === true ? store.update(newAccount) : store.reset());
    return json({ ok: true });
  }),
];
