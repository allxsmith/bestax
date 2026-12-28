// Oakfurrow's mock API: one customer's shares and demo dollars, kept in the
// browser, beside the auth kit's handlers. A real backend answers the same
// paths, checks the session on each, and fills orders at its own prices. The
// demo's clock runs in the page, so here the page says what the price is.
import { http, HttpResponse } from 'msw/http';
import { authConfig } from '../blocks/auth-kit';
import { requireFreshCheck } from '../blocks/auth-kit/mocks/freshCheck.ts';
import { currentSession } from '../blocks/auth-kit/mocks/http.ts';
import { readNotice, type TravelNotice } from '../blocks/card-dialogs/notice';
import { demoStore } from '../blocks/fintech-kit';
import {
  CARD,
  KINDS,
  MOST,
  VIRTUAL,
  buyingPower,
  dated,
  freeShares,
  isReached,
  openedState,
  rewards,
  seedState,
  type CardState,
  type KeptState,
  type Trade,
  type Transfer,
  type WaitingOrder,
  type Watchlist,
} from '../data/seed';
import { dateBack, nextOn, todaysDate, writeDate } from '../data/days';
import { planOf, writeRoom } from '../data/plans';
import { stockOf } from '../data/stocks';
import { taxYears } from '../data/tax';
import type { CardData, OrderRequest, WaitRequest } from '../api';

// The key changes with what's kept: an account an older build saved, whose
// trades had the days of an invented year, starts over on real ones.
const store = () =>
  demoStore<KeptState>(`${authConfig.appId}-data`, 'broker-6', seedState);

const json = (body: unknown, status = 200) =>
  HttpResponse.json(body as object, { status });
const fail = (status: number, message: string) =>
  json({ error: { code: 'invalid', message } }, status);

async function body<T>(request: Request): Promise<Partial<T>> {
  return ((await request.json().catch(() => ({}))) ?? {}) as Partial<T>;
}

const positive = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value > 0;

/** Shares are kept to four decimals, and dollars to the cent. */
const round = (value: number, scale: number) =>
  Math.round(value * scale) / scale;

/** The account once a trade is made, or why it can't be. */
function traded(
  data: KeptState,
  trade: Omit<Trade, 'when' | 'date'>,
  least = 0
): KeptState | string {
  const { symbol, side, shares, price } = trade;
  const comes = Math.max(least, round(shares * price, 100));
  if (comes < 0.01) return 'That comes to less than a cent.';
  const held = data.holdings[symbol] ?? { shares: 0, cost: 0 };
  if (side === 'buy' && comes > buyingPower(data)) {
    return "That's more than the demo dollars you have.";
  }
  if (side === 'sell' && shares > freeShares(data, symbol)) {
    return `That's more ${symbol} than you have free to sell.`;
  }
  const sold = side === 'sell' ? held.cost * (shares / held.shares) : 0;
  const left = round(held.shares + (side === 'buy' ? shares : -shares), 1e4);
  const holdings = { ...data.holdings };
  if (left > 0) {
    holdings[symbol] = {
      shares: left,
      // A sale takes its part of what the shares cost.
      cost: side === 'buy' ? held.cost + comes : held.cost - sold,
    };
  } else {
    delete holdings[symbol];
  }
  return {
    ...data,
    cash: round(data.cash + (side === 'buy' ? -comes : comes), 100),
    holdings,
    trades: [
      {
        ...trade,
        ...(side === 'sell' && { cost: round(sold, 100) }),
        day: dateBack(0),
      },
      ...data.trades,
    ],
  };
}

/**
 * A new id of its kind, from the clock: one that's gone is never used again,
 * so another tab that still shows it can't change what came after.
 */
const nextId = (letter: string, used: { id: string }[]) =>
  `${letter}${Math.max(Date.now(), ...used.map(({ id }) => Number(id.slice(1)) + 1))}`;

/** Changes the account, or answers why it can't be. */
async function change<T>(
  make: (data: KeptState) => { data: KeptState; made: T } | string
) {
  let refused = '';
  let made: T | undefined;
  await store().update(kept => {
    // What came due while the page was open lands before anything else.
    const data = caughtUp(kept);
    const next = make(data);
    if (typeof next === 'string') {
      refused = next;
      return data;
    }
    ({ made } = next);
    return next.data;
  });
  return refused ? fail(400, refused) : json(made);
}

/** The account once dollars move, or why they can't. */
function moved(
  data: KeptState,
  transfer: Omit<Transfer, 'id' | 'when' | 'date'>,
  day = todaysDate()
): KeptState | string {
  const { way, amount } = transfer;
  if (way === 'out' && amount > buyingPower(data)) {
    return "That's more than the demo dollars you have free.";
  }
  return {
    ...data,
    cash: round(data.cash + (way === 'in' ? amount : -amount), 100),
    transfers: [
      { ...transfer, id: nextId('m', data.transfers), day },
      ...data.transfers,
    ],
  };
}

/** The account with every monthly transfer that has come due since. */
function caughtUp(data: KeptState): KeptState {
  let now = data;
  while (now.monthly && now.monthly.next <= todaysDate()) {
    const { amount, day, next } = now.monthly;
    const paid = moved(now, { way: 'in', amount, isMonthly: true }, next);
    // Money in is never refused.
    if (typeof paid === 'string') break;
    now = { ...paid, monthly: { amount, day, next: nextOn(day, next) } };
  }
  return now;
}

/** The account as it stands today. */
async function readAccount() {
  const kept = await store().read();
  const isDue = kept.monthly && kept.monthly.next <= todaysDate();
  return dated(isDue ? await store().update(caughtUp) : kept);
}

const ok = { ok: true };
/** A new trade or order, as a page gets it. */
const today = <T extends object>(made: T) => ({
  ...made,
  when: writeDate(dateBack(0)),
});
const NO_LIST = "That list isn't here any more.";
const NO_ORDER = "That order isn't waiting any more.";

/** A list's name as it's kept, or why it can't be. */
function listName(
  lists: Watchlist[],
  asked: unknown,
  own?: string
): { name: string } | string {
  const name = typeof asked === 'string' ? asked.trim() : '';
  if (!name) return 'Give the list a name.';
  if (name.length > 24) return 'Keep the name to 24 letters.';
  return lists.some(
    list => list.id !== own && list.name.toLowerCase() === name.toLowerCase()
  )
    ? 'You have a list with that name.'
    : { name };
}

export const brokerHandlers = [
  http.get('/api/broker/account', async () => json(await readAccount())),

  http.post('/api/broker/trades', async ({ request }) => {
    const asked = await body<OrderRequest>(request);
    const stock = stockOf(asked.symbol);
    if (!stock) return fail(400, "That isn't listed here.");
    const { price } = asked;
    const shares = positive(asked.shares) ? round(asked.shares, 1e4) : 0;
    if (!shares) return fail(400, 'Give an amount over zero.');
    if (!positive(price)) return fail(400, 'Give a price over zero.');
    return change(data => {
      const trade: Omit<Trade, 'when' | 'date'> = {
        id: nextId('t', data.trades),
        symbol: stock.symbol,
        side: asked.side === 'sell' ? 'sell' : 'buy',
        shares,
        price,
      };
      const next = traded(data, trade);
      return typeof next === 'string'
        ? next
        : { data: next, made: { trade: today(trade) } };
    });
  }),

  http.post('/api/broker/waiting', async ({ request }) => {
    const asked = await body<WaitRequest>(request);
    const stock = stockOf(asked.symbol);
    if (!stock) return fail(400, "That isn't listed here.");
    const shares = positive(asked.shares) ? round(asked.shares, 1e4) : 0;
    if (!shares) return fail(400, 'Give an amount over zero.');
    const limit = positive(asked.limit) ? round(asked.limit, 100) : 0;
    if (!limit || !positive(asked.price)) {
      return fail(400, 'Give a price over zero.');
    }
    const from = asked.price;
    return change(data => {
      const { name, orders } = planOf(data.plan)!;
      if (data.waiting.length >= orders) {
        return `${name} lets ${writeRoom(orders, 'order')} wait. Cancel one, or change your plan.`;
      }
      const order: Omit<WaitingOrder, 'when' | 'date'> = {
        id: nextId('w', data.waiting),
        symbol: stock.symbol,
        side: asked.side === 'sell' ? 'sell' : 'buy',
        shares,
        limit,
        from,
      };
      // It has to be an order that could go through.
      const could = traded(data, { ...order, price: limit });
      return typeof could === 'string'
        ? could
        : {
            data: {
              ...data,
              waiting: [{ ...order, day: dateBack(0) }, ...data.waiting],
            },
            made: { order: today(order) },
          };
    });
  }),

  http.post('/api/broker/waiting/cancel', async ({ request }) => {
    const { id } = await body<{ id: string }>(request);
    return change(data =>
      data.waiting.some(order => order.id === id)
        ? {
            data: {
              ...data,
              waiting: data.waiting.filter(order => order.id !== id),
            },
            made: ok,
          }
        : NO_ORDER
    );
  }),

  http.post('/api/broker/waiting/fill', async ({ request }) => {
    const { id, price } = await body<{ id: string; price: number }>(request);
    if (!positive(price)) return fail(400, 'Give a price over zero.');
    return change(data => {
      const order = data.waiting.find(one => one.id === id);
      if (!order) return NO_ORDER;
      if (!isReached(order, price)) return "The price hasn't got there.";
      const { symbol, side, shares } = order;
      const trade: Omit<Trade, 'when' | 'date'> = {
        id: nextId('t', data.trades),
        symbol,
        side,
        shares,
        price,
      };
      // Off the list first, so what it set aside is free to pay for it.
      const next = traded(
        { ...data, waiting: data.waiting.filter(one => one.id !== id) },
        trade,
        // It was let wait, so it's never refused for coming to too little.
        0.01
      );
      return typeof next === 'string'
        ? next
        : { data: next, made: { trade: today(trade) } };
    });
  }),

  http.post('/api/broker/lists', async ({ request }) => {
    const { name: asked } = await body<{ name: string }>(request);
    return change(data => {
      const { name: plan, lists } = planOf(data.plan)!;
      if (data.lists.length >= lists) {
        return `${plan} keeps ${writeRoom(lists, 'watchlist')}. Delete one, or change your plan.`;
      }
      const named = listName(data.lists, asked);
      if (typeof named === 'string') return named;
      const list = { id: nextId('l', data.lists), ...named, symbols: [] };
      return {
        data: { ...data, lists: [...data.lists, list] },
        made: { list },
      };
    });
  }),

  http.post('/api/broker/lists/rename', async ({ request }) => {
    const { id, name } = await body<{ id: string; name: string }>(request);
    return change(data => {
      if (!data.lists.some(list => list.id === id)) return NO_LIST;
      const named = listName(data.lists, name, id);
      if (typeof named === 'string') return named;
      return {
        data: {
          ...data,
          lists: data.lists.map(list =>
            list.id === id ? { ...list, ...named } : list
          ),
        },
        made: ok,
      };
    });
  }),

  http.post('/api/broker/lists/delete', async ({ request }) => {
    const { id } = await body<{ id: string }>(request);
    return change(data => {
      const lists = data.lists.filter(list => list.id !== id);
      if (lists.length === data.lists.length) return NO_LIST;
      if (!lists.length) return 'Keep one list. You can empty it or rename it.';
      return { data: { ...data, lists }, made: ok };
    });
  }),

  http.post('/api/broker/lists/watch', async ({ request }) => {
    const asked = await body<{ list: string; symbol: string; on: boolean }>(
      request
    );
    const stock = stockOf(asked.symbol);
    if (!stock) return fail(400, "That isn't listed here.");
    return change(data => {
      if (!data.lists.some(list => list.id === asked.list)) return NO_LIST;
      return {
        data: {
          ...data,
          lists: data.lists.map(list => {
            if (list.id !== asked.list) return list;
            const others = list.symbols.filter(s => s !== stock.symbol);
            return {
              ...list,
              symbols: asked.on ? [...others, stock.symbol] : others,
            };
          }),
        },
        made: ok,
      };
    });
  }),

  http.post('/api/broker/transfers', async ({ request, cookies }) => {
    const asked = await body<Transfer>(request);
    const amount = positive(asked.amount) ? round(asked.amount, 100) : 0;
    if (!amount) return fail(400, 'Give an amount over zero.');
    const way = asked.way === 'out' ? 'out' : 'in';
    if (way === 'in' && amount > 10000) {
      return fail(400, 'The most that moves in at once is $10,000.00.');
    }
    // Money leaves only once the session has confirmed who it is.
    if (way === 'out') {
      const asking = await requireFreshCheck(cookies);
      if ('refused' in asking) return asking.refused;
    }
    return change(data => {
      const next = moved(data, { way, amount });
      return typeof next === 'string' ? next : { data: next, made: ok };
    });
  }),

  http.post('/api/broker/transfers/monthly', async ({ request }) => {
    const asked = await body<{ amount: number; day: number }>(request);
    const amount = positive(asked.amount) ? round(asked.amount, 100) : 0;
    const { day = 0 } = asked;
    if (!amount) return fail(400, 'Give an amount over zero.');
    if (amount > 10000) {
      return fail(400, 'The most that moves in at once is $10,000.00.');
    }
    if (!Number.isInteger(day) || day < 1 || day > 28) {
      return fail(400, 'Pick a day every month has.');
    }
    return change(data => ({
      data: { ...data, monthly: { amount, day, next: nextOn(day) } },
      made: ok,
    }));
  }),

  http.post('/api/broker/transfers/stop', () =>
    change(data => ({ data: { ...data, monthly: null }, made: ok }))
  ),

  http.get('/api/broker/tax', async () => {
    const { trades, since, hasPast } = await readAccount();
    return json({ years: taxYears(trades, since, hasPast) });
  }),

  // Before there's a sign-in, as the site opens it. It replaces the account
  // kept here, so not for somebody signed in to one.
  http.post('/api/broker/open', async ({ request, cookies }) => {
    if (await currentSession(cookies)) {
      return fail(
        409,
        'You have an account already. Sign out to open another.'
      );
    }
    const asked = await body<{
      plan: string;
      deposit: number;
      rewardsBuy: string;
    }>(request);
    const plan = planOf(asked.plan);
    const stock = stockOf(asked.rewardsBuy);
    const { deposit } = asked;
    if (!plan) return fail(400, "That isn't one of the plans.");
    if (!stock) return fail(400, "That isn't listed here.");
    if (deposit !== 0 && !(positive(deposit) && deposit <= 10000)) {
      return fail(400, 'A first deposit is up to $10,000.00, or nothing.');
    }
    return change(() => ({
      data: openedState({
        plan: plan.id,
        deposit: round(deposit, 100),
        rewardsBuy: stock.symbol,
      }),
      made: ok,
    }));
  }),

  http.post('/api/broker/plan', async ({ request }) => {
    const plan = planOf((await body<{ plan: string }>(request)).plan);
    if (!plan) return fail(400, "That isn't one of the plans.");
    return change(data => {
      // Nothing is thrown away for a customer: they pick what goes.
      const over = [
        data.lists.length > plan.lists &&
          `delete ${writeRoom(data.lists.length - plan.lists, 'watchlist')}`,
        data.waiting.length > plan.orders &&
          `cancel ${writeRoom(data.waiting.length - plan.orders, 'waiting order')}`,
      ].filter(Boolean);
      return over.length
        ? `${plan.name} has less room than you use. First ${over.join(' and ')}.`
        : { data: { ...data, plan: plan.id }, made: ok };
    });
  }),

  http.get('/api/broker/card', async () => {
    const state = await readAccount();
    const data: CardData = {
      state,
      rate: CARD.rate,
      spent: state.hasPast ? CARD.spent : 0,
      rewards: state.hasPast ? rewards() : [],
    };
    return json(data);
  }),

  http.post('/api/broker/card/freeze', async ({ request }) => {
    const { frozen } = await body<{ frozen: boolean }>(request);
    await store().update(data => ({ ...data, frozen: frozen === true }));
    return json({ ok: true });
  }),

  http.post('/api/broker/card/limits', async ({ request }) => {
    const { monthly, perPurchase, blocked } =
      await body<CardState['limits']>(request);
    const isLimit = (value: unknown, least: number): value is number =>
      Number.isInteger(value) &&
      Number(value) >= least &&
      Number(value) <= MOST;
    if (!isLimit(monthly, 200) || !isLimit(perPurchase, 50)) {
      return fail(
        400,
        `Give whole dollars: 200 to ${MOST} a month, and 50 to ${MOST} a purchase.`
      );
    }
    if (perPurchase > monthly) {
      return fail(400, "A purchase can't be more than the month's limit.");
    }
    if (!Array.isArray(blocked)) {
      return fail(400, 'Say which kinds of purchase to turn down.');
    }
    const ids = KINDS.map(({ id }) => id).filter(id => blocked.includes(id));
    return change(data => ({
      data: {
        ...data,
        card: { ...data.card, limits: { monthly, perPurchase, blocked: ids } },
      },
      made: ok,
    }));
  }),

  http.post('/api/broker/card/replace', async ({ request }) => {
    const { reason = '' } = await body<{ reason: string }>(request);
    if (!['lost', 'stolen', 'damaged'].includes(reason)) {
      return fail(400, 'Say what happened to the card.');
    }
    return change(data => {
      // A damaged card keeps its number. A lost or stolen one's stops, so
      // nothing is left to keep frozen.
      const isKept = reason === 'damaged';
      const last4 = isKept
        ? data.card.last4
        : String((Number(data.card.last4) + 4) % 10000).padStart(4, '0');
      return {
        data: {
          ...data,
          frozen: isKept && data.frozen,
          card: {
            ...data.card,
            last4,
            replacement: { last4, date: todaysDate() },
          },
        },
        made: ok,
      };
    });
  }),

  // The number goes only to a visitor who has just said who they are.
  http.post('/api/broker/card/number', async ({ cookies }) => {
    const asking = await requireFreshCheck(cookies);
    return 'refused' in asking ? asking.refused : json(VIRTUAL);
  }),

  http.post('/api/broker/card/travel', async ({ request }) => {
    const travel = readNotice(await body<TravelNotice>(request));
    if (typeof travel === 'string') return fail(400, travel);
    return change(data => ({
      data: { ...data, card: { ...data.card, travel } },
      made: ok,
    }));
  }),

  http.post('/api/broker/card/travel/remove', async () =>
    change(data => ({
      data: { ...data, card: { ...data.card, travel: undefined } },
      made: ok,
    }))
  ),

  http.post('/api/broker/card/rewards', async ({ request }) => {
    const stock = stockOf((await body<{ symbol: string }>(request)).symbol);
    if (!stock) return fail(400, "That isn't listed here.");
    await store().update(data => ({ ...data, rewardsBuy: stock.symbol }));
    return json({ ok: true });
  }),

  http.post('/api/demo-data/reset', async () => {
    await store().reset();
    return json({ ok: true });
  }),
];
