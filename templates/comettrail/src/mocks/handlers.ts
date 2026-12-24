// Comettrail's mock API: one customer's balances and orders, kept in the
// browser, beside the auth kit's handlers. A real backend answers the same
// paths, checks the session on each, and fills orders at its own prices. The
// demo's clock runs in the page, so here the page says what the price is.
import { http, HttpResponse } from 'msw/http';
import { authConfig } from '../blocks/auth-kit';
import { requireFreshCheck } from '../blocks/auth-kit/mocks/freshCheck.ts';
import type { TravelNotice } from '../blocks/card-dialogs';
import { parseDay } from '../blocks/card-dialogs/days';
import { demoStore } from '../blocks/fintech-kit';
import { FEE, coinOf, onStep, wholeCoins } from '../data/coins';
import { dateBack } from '../data/days';
import { freeCash, freeCoins } from '../data/funds';
import {
  CARD,
  CASH,
  MOST,
  REASONS,
  SPEEDS,
  VIRTUAL,
  cashback,
  seedState,
  type CardLimits,
  type ExchangeState,
  type Order,
} from '../data/seed';
import { CARDS } from '../data/cards';
import {
  ARRIVES,
  DAY_LIMIT,
  DDLR,
  DEMO_BANK,
  MOST_IN,
  SEND_FEE,
  addressProblem,
  sentToday,
  type Move,
} from '../data/moves';
import type {
  CardData,
  DepositRequest,
  OrderRequest,
  WithdrawRequest,
} from '../api';

// The number goes up when what's kept changes shape, so data an older copy
// of the demo saved is left alone and the seed starts afresh.
const kept = () =>
  demoStore<ExchangeState>(`${authConfig.appId}-data`, 'exchange-3', seedState);

/** What the seed made, dated back from today. The visitor's own keeps its day. */
const redate = <T extends { when: string; back?: number }>(item: T): T =>
  item.back === undefined ? item : { ...item, when: dateBack(item.back) };
const dated = (data: ExchangeState): ExchangeState => ({
  ...data,
  orders: data.orders.map(redate),
  moves: data.moves.map(redate),
});

const store = () => ({
  read: async () => dated(await kept().read()),
  update: (change: (data: ExchangeState) => ExchangeState) =>
    kept().update(data => change(dated(data))),
  reset: () => kept().reset(),
});

const json = (body: unknown, status = 200) =>
  HttpResponse.json(body as object, { status });
const fail = (status: number, message: string) =>
  json({ error: { code: 'invalid', message } }, status);

async function body<T>(request: Request): Promise<Partial<T>> {
  return ((await request.json().catch(() => ({}))) ?? {}) as Partial<T>;
}

/** A whole number of dollars in a range, or null. */
const whole = (value: unknown, min: number, max: number) =>
  Number.isInteger(value) && Number(value) >= min && Number(value) <= max
    ? Number(value)
    : null;

const positive = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value > 0;

/** The balances once an order has filled. */
function settled(
  { cash, coins }: ExchangeState,
  { symbol, side, price, amount }: Order
) {
  const comes = price * amount;
  const way = side === 'buy' ? 1 : -1;
  return {
    cash: cash - way * comes - comes * FEE,
    coins: {
      ...coins,
      [symbol]: wholeCoins((coins[symbol] ?? 0) + way * amount),
    },
  };
}

const cents = (amount: number) => Math.round(amount * 100) / 100;

/** The balances once a move of `change` has gone through. */
const moved = (data: ExchangeState, symbol: string, change: number) =>
  symbol === DDLR
    ? { cash: cents(data.cash + change) }
    : {
        coins: {
          ...data.coins,
          [symbol]: wholeCoins((data.coins[symbol] ?? 0) + change),
        },
      };

export const exchangeHandlers = [
  http.get('/api/exchange/account', async () => json(await store().read())),

  http.post('/api/exchange/orders', async ({ request }) => {
    const asked = await body<OrderRequest>(request);
    const { price, market } = asked;
    const amount = positive(asked.amount) ? wholeCoins(asked.amount) : 0;
    const coin = coinOf(asked.symbol);
    if (!coin) return fail(400, "That coin isn't listed here.");
    if (!amount) return fail(400, 'Give an amount over zero.');
    if (!positive(price) || !positive(market)) {
      return fail(400, 'Give a price over zero.');
    }
    if (!onStep(coin, price)) {
      return fail(400, `A price has ${coin.decimals} decimals at most.`);
    }
    const side = asked.side === 'sell' ? 'sell' : 'buy';
    const type = asked.type === 'Limit' ? 'Limit' : 'Market';
    // A limit at the market or better fills right away, at the market.
    const now =
      type === 'Market' || (side === 'buy' ? price >= market : price <= market);
    let refused = '';
    let placed: Order | undefined;
    await store().update(data => {
      const order: Order = {
        id: `o${data.orders.length + 1}`,
        symbol: coin.symbol,
        side,
        type,
        price: now ? market : price,
        amount,
        status: now ? 'filled' : 'open',
        when: dateBack(0),
        at: Date.now(),
      };
      const short =
        side === 'buy'
          ? order.price * amount * (1 + FEE) > freeCash(data)
          : amount > freeCoins(data, coin.symbol);
      if (short) {
        refused =
          side === 'buy'
            ? "That's more than the demo dollars you have free."
            : `That's more ${coin.symbol} than you have free.`;
        return data;
      }
      placed = order;
      return {
        ...data,
        ...(now ? settled(data, order) : {}),
        orders: [order, ...data.orders],
      };
    });
    return placed ? json({ order: placed }) : fail(400, refused);
  }),

  // The page calls this when the clock takes the price to an open order's
  // limit. An order canceled or filled in the meantime stays as it is.
  // A filled order takes the day it fills, so the day's sums count it.
  http.post('/api/exchange/fill', async ({ request }) => {
    const { id } = await body<{ id: string }>(request);
    await store().update(data => {
      const order = data.orders.find(o => o.id === id && o.status === 'open');
      if (!order) return data;
      return {
        ...data,
        ...settled(data, order),
        orders: data.orders.map(o =>
          o === order
            ? {
                ...o,
                status: 'filled' as const,
                when: dateBack(0),
                back: undefined,
                at: Date.now(),
              }
            : o
        ),
      };
    });
    return json({ ok: true });
  }),

  http.post('/api/exchange/cancel', async ({ request }) => {
    const { id } = await body<{ id: string }>(request);
    let was = '' as Order['status'] | '';
    await store().update(data => {
      was = data.orders.find(o => o.id === id)?.status ?? '';
      if (was !== 'open') return data;
      return {
        ...data,
        orders: data.orders.map(o =>
          o.id === id ? { ...o, status: 'canceled' as const } : o
        ),
      };
    });
    // The page can be behind: the order may have filled since it was drawn.
    if (was === 'filled')
      return fail(409, 'That order filled before it could be canceled.');
    if (was === 'canceled') return fail(409, 'That order is already canceled.');
    return was ? json({ ok: true }) : fail(404, "That order isn't here.");
  }),

  http.post('/api/exchange/deposit', async ({ request }) => {
    const {
      symbol,
      amount: asked,
      price,
    } = await body<DepositRequest>(request);
    const coin = coinOf(symbol);
    if (!coin && symbol !== DDLR)
      return fail(400, "That coin isn't listed here.");
    if (coin && !positive(price)) return fail(400, 'Give a price over zero.');
    if (!coin && (!positive(asked) || cents(asked) <= 0 || asked > MOST_IN))
      return fail(400, 'Give an amount over zero, up to $10,000.');
    const amount = coin ? ARRIVES[coin.symbol] : cents(asked ?? 0);
    await store().update(data => {
      const move: Move = {
        id: `m${data.moves.length + 1}`,
        kind: 'deposit',
        symbol: coin?.symbol ?? DDLR,
        amount,
        fee: 0,
        worth: coin ? amount * (price ?? 0) : amount,
        when: dateBack(0),
        at: Date.now(),
      };
      return {
        ...data,
        ...moved(data, move.symbol, amount),
        moves: [move, ...data.moves],
      };
    });
    return json({ ok: true });
  }),

  // A withdrawal asks for a fresh check, as a real exchange's API would, once
  // nothing else stands in its way.
  http.post('/api/exchange/withdraw', async ({ request, cookies }) => {
    const {
      symbol,
      amount: asked,
      to = '',
      price,
    } = await body<WithdrawRequest>(request);
    const coin = coinOf(symbol);
    if (!coin && symbol !== DDLR)
      return fail(400, "That coin isn't listed here.");
    const amount = !positive(asked)
      ? 0
      : coin
        ? wholeCoins(asked)
        : cents(asked);
    if (!amount) return fail(400, 'Give an amount over zero.');
    if (coin && !positive(price)) return fail(400, 'Give a price over zero.');
    const badAddress = coin
      ? addressProblem(coin, to)
      : to === DEMO_BANK
        ? undefined
        : 'Demo dollars only go to the demo bank account.';
    if (badAddress) return fail(400, badAddress);
    const worth = coin ? amount * (price ?? 0) : amount;
    const problem = (data: ExchangeState) => {
      const free = coin ? freeCoins(data, coin.symbol) : freeCash(data);
      if (amount > free) return "That's more than you have free.";
      if (sentToday(data.moves) + worth > DAY_LIMIT)
        return "That goes over today's limit.";
      return '';
    };
    let refused = problem(await store().read());
    if (refused) return fail(400, refused);
    const asking = await requireFreshCheck(cookies);
    if ('refused' in asking) return asking.refused;
    const account = await store().update(data => {
      refused = problem(data);
      if (refused) return data;
      const move: Move = {
        id: `m${data.moves.length + 1}`,
        kind: 'withdrawal',
        symbol: coin?.symbol ?? DDLR,
        amount,
        fee: coin ? wholeCoins(amount * SEND_FEE) : 0,
        worth,
        to: to.trim(),
        when: dateBack(0),
        at: Date.now(),
      };
      return {
        ...data,
        ...moved(data, move.symbol, -amount),
        moves: [move, ...data.moves],
      };
    });
    return refused ? fail(400, refused) : json(account);
  }),

  // Every application is approved, and nothing comes of it: the account
  // keeps the card it has.
  http.post('/api/exchange/apply', async ({ request }) => {
    const { card, coin, name, agreed } = await body<{
      card: string;
      coin: string;
      name: string;
      agreed: boolean;
    }>(request);
    if (!CARDS.some(({ id }) => id === card))
      return fail(400, "That card isn't one of ours.");
    if (!coinOf(coin)) return fail(400, "That coin isn't listed here.");
    if (!name?.trim()) return fail(400, 'Give a name.');
    if (agreed !== true) return fail(400, 'Agree to the card terms first.');
    return json({ reference: `CT-${Date.now().toString().slice(-6)}` });
  }),

  http.post('/api/exchange/watch', async ({ request }) => {
    const { symbol, on } = await body<{ symbol: string; on: boolean }>(request);
    const coin = coinOf(symbol);
    if (!coin) return fail(400, "That coin isn't listed here.");
    await store().update(data => {
      const others = data.watched.filter(s => s !== coin.symbol);
      return { ...data, watched: on ? [...others, coin.symbol] : others };
    });
    return json({ ok: true });
  }),

  http.get('/api/exchange/card', async () => {
    const data: CardData = {
      state: await store().read(),
      ...CARD,
      cashback: cashback(),
    };
    return json(data);
  }),

  http.post('/api/exchange/card/freeze', async ({ request }) => {
    const { frozen } = await body<{ frozen: boolean }>(request);
    await store().update(data => ({ ...data, frozen: frozen === true }));
    return json({ ok: true });
  }),

  http.post('/api/exchange/card/limits', async ({ request }) => {
    const asked = await body<CardLimits>(request);
    const monthly = whole(asked.monthly, 200, MOST);
    const perPurchase = whole(asked.perPurchase, 50, MOST);
    const cashDay = whole(asked.cashDay, 0, CASH.most);
    if (monthly === null || perPurchase === null || cashDay === null)
      return fail(400, 'Give each limit as a number of dollars.');
    if (perPurchase > monthly)
      return fail(400, "One purchase can't be over the month's limit.");
    const limits = { monthly, perPurchase, cashDay, blocked: [] };
    await store().update(data => ({ ...data, limits }));
    return json({ ok: true });
  }),

  http.post('/api/exchange/card/works', async ({ request }) => {
    const { place, on } = await body<{ place: string; on: boolean }>(request);
    if (place !== 'online' && place !== 'abroad' && place !== 'cash')
      return fail(400, 'The card has no switch for that.');
    await store().update(data =>
      place === 'cash'
        ? {
            ...data,
            limits: { ...data.limits, cashDay: on === true ? CASH.start : 0 },
          }
        : { ...data, works: { ...data.works, [place]: on === true } }
    );
    return json({ ok: true });
  }),

  http.post('/api/exchange/card/replace', async ({ request }) => {
    const asked = await body<{ reason: string; speed: string }>(request);
    const reason = REASONS.find(({ id }) => id === asked.reason);
    const speed = SPEEDS.find(({ id }) => id === asked.speed);
    if (!reason) return fail(400, 'Say what happened to the card.');
    if (!speed) return fail(400, 'Pick how the card should come.');
    await store().update(data => {
      const last4 = reason.newNumber
        ? String((Number(data.last4) % 9) + 1).padStart(4, '0')
        : data.last4;
      return {
        ...data,
        last4,
        // The old number has stopped, so there's nothing left to freeze.
        frozen: reason.newNumber ? false : data.frozen,
        replacement: {
          last4,
          arrives: speed.id === 'post' ? '5 to 7 days' : '2 days',
          isNewNumber: reason.newNumber,
        },
      };
    });
    return json({ ok: true });
  }),

  // The number goes only to a visitor who has just said who they are.
  http.post('/api/exchange/card/number', async ({ cookies }) => {
    const asking = await requireFreshCheck(cookies);
    return 'refused' in asking ? asking.refused : json(VIRTUAL);
  }),

  http.post('/api/exchange/card/travel', async ({ request }) => {
    const asked = await body<TravelNotice>(request);
    const countries = (Array.isArray(asked.countries) ? asked.countries : [])
      .map(country => String(country).trim())
      .filter(Boolean);
    const { from, to } = asked;
    const isDay = (day: unknown): day is string =>
      typeof day === 'string' && /^\d{4}-/.test(day) && parseDay(day) !== null;
    if (!countries.length) return fail(400, "Say where you're going.");
    if (countries.length > 12 || countries.some(name => name.length > 40))
      return fail(400, 'Name 12 countries at most, each in 40 letters.');
    if (!isDay(from) || !isDay(to))
      return fail(400, 'Give the first and the last day of the trip.');
    if (to < from)
      return fail(400, "The last day can't be before the first one.");
    if (to < dateBack(0))
      return fail(400, 'That trip is over. Give a last day from today on.');
    const travel = { countries, from, to };
    await store().update(data => ({ ...data, travel }));
    return json({ ok: true });
  }),

  http.post('/api/exchange/card/travel/remove', async () => {
    await store().update(data => ({ ...data, travel: undefined }));
    return json({ ok: true });
  }),

  http.post('/api/exchange/card/cashback', async ({ request }) => {
    const coin = coinOf((await body<{ symbol: string }>(request)).symbol);
    if (!coin) return fail(400, "That coin isn't listed here.");
    await store().update(data => ({ ...data, cashbackIn: coin.symbol }));
    return json({ ok: true });
  }),

  http.post('/api/demo-data/reset', async () => {
    await store().reset();
    return json({ ok: true });
  }),
];
