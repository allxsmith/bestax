// Comettrail's mock API: one customer's balances and orders, kept in the
// browser, beside the auth kit's handlers. A real backend answers the same
// paths, checks the session on each, and fills orders at its own prices. The
// demo's clock runs in the page, so here the page says what the price is.
import { http, HttpResponse } from 'msw/http';
import { authConfig } from '../blocks/auth-kit';
import { demoStore } from '../blocks/fintech-kit';
import { FEE, coinOf, onStep, wholeCoins } from '../data/coins';
import { freeCash, freeCoins } from '../data/funds';
import {
  CARD,
  CASHBACK,
  TODAY,
  seedState,
  type ExchangeState,
  type Order,
} from '../data/seed';
import type { CardData, OrderRequest } from '../api';

const store = () =>
  demoStore<ExchangeState>(`${authConfig.appId}-data`, 'exchange', seedState);

const json = (body: unknown, status = 200) =>
  HttpResponse.json(body as object, { status });
const fail = (status: number, message: string) =>
  json({ error: { code: 'invalid', message } }, status);

async function body<T>(request: Request): Promise<Partial<T>> {
  return ((await request.json().catch(() => ({}))) ?? {}) as Partial<T>;
}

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
        when: TODAY,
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
          o === order ? { ...o, status: 'filled' as const, when: TODAY } : o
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
      cashback: CASHBACK,
    };
    return json(data);
  }),

  http.post('/api/exchange/card/freeze', async ({ request }) => {
    const { frozen } = await body<{ frozen: boolean }>(request);
    await store().update(data => ({ ...data, frozen: frozen === true }));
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
