// Oakfurrow's mock API: one customer's shares and demo dollars, kept in the
// browser, beside the auth kit's handlers. A real backend answers the same
// paths, checks the session on each, and fills orders at its own prices. The
// demo's clock runs in the page, so here the page says what the price is.
import { http, HttpResponse } from 'msw/http';
import { authConfig } from '../blocks/auth-kit';
import { demoStore } from '../blocks/fintech-kit';
import {
  CARD,
  dated,
  rewards,
  seedState,
  type KeptState,
  type Trade,
} from '../data/seed';
import { dateBack, writeDate } from '../data/days';
import { stockOf } from '../data/stocks';
import type { CardData, OrderRequest } from '../api';

// The key changes with what's kept: an account an older build saved, whose
// trades had the days of an invented year, starts over on real ones.
const store = () =>
  demoStore<KeptState>(`${authConfig.appId}-data`, 'broker-2', seedState);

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
  trade: Omit<Trade, 'when'>
): KeptState | string {
  const { symbol, side, shares, price } = trade;
  const comes = round(shares * price, 100);
  if (comes < 0.01) return 'That comes to less than a cent.';
  const held = data.holdings[symbol] ?? { shares: 0, cost: 0 };
  if (side === 'buy' && comes > data.cash) {
    return "That's more than the demo dollars you have.";
  }
  if (side === 'sell' && shares > held.shares) {
    return `That's more ${symbol} than you hold.`;
  }
  const left = round(held.shares + (side === 'buy' ? shares : -shares), 1e4);
  const holdings = { ...data.holdings };
  if (left > 0) {
    holdings[symbol] = {
      shares: left,
      // A sale takes its part of what the shares cost.
      cost:
        side === 'buy' ? held.cost + comes : held.cost * (left / held.shares),
    };
  } else {
    delete holdings[symbol];
  }
  return {
    ...data,
    cash: round(data.cash + (side === 'buy' ? -comes : comes), 100),
    holdings,
    trades: [{ ...trade, day: dateBack(0) }, ...data.trades],
  };
}

export const brokerHandlers = [
  http.get('/api/broker/account', async () =>
    json(dated(await store().read()))
  ),

  http.post('/api/broker/trades', async ({ request }) => {
    const asked = await body<OrderRequest>(request);
    const stock = stockOf(asked.symbol);
    if (!stock) return fail(400, "That isn't listed here.");
    const { price } = asked;
    const shares = positive(asked.shares) ? round(asked.shares, 1e4) : 0;
    if (!shares) return fail(400, 'Give an amount over zero.');
    if (!positive(price)) return fail(400, 'Give a price over zero.');
    let refused = '';
    let made: Omit<Trade, 'when'> | undefined;
    await store().update(data => {
      const trade = {
        id: `t${data.trades.length + 1}`,
        symbol: stock.symbol,
        side: asked.side === 'sell' ? ('sell' as const) : ('buy' as const),
        shares,
        price,
      };
      const next = traded(data, trade);
      if (typeof next === 'string') {
        refused = next;
        return data;
      }
      made = trade;
      return next;
    });
    return made
      ? json({ trade: { ...made, when: writeDate(dateBack(0)) } })
      : fail(400, refused);
  }),

  http.post('/api/broker/watch', async ({ request }) => {
    const { symbol, on } = await body<{ symbol: string; on: boolean }>(request);
    const stock = stockOf(symbol);
    if (!stock) return fail(400, "That isn't listed here.");
    await store().update(data => {
      const others = data.watched.filter(s => s !== stock.symbol);
      return { ...data, watched: on ? [...others, stock.symbol] : others };
    });
    return json({ ok: true });
  }),

  http.get('/api/broker/card', async () => {
    const data: CardData = {
      state: dated(await store().read()),
      rate: CARD.rate,
      spent: CARD.spent,
      rewards: rewards(),
    };
    return json(data);
  }),

  http.post('/api/broker/card/freeze', async ({ request }) => {
    const { frozen } = await body<{ frozen: boolean }>(request);
    await store().update(data => ({ ...data, frozen: frozen === true }));
    return json({ ok: true });
  }),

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
