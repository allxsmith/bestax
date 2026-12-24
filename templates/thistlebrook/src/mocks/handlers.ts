// Thistlebrook's mock API: the bank's figures, worked out in the browser
// from the seed and what a visitor has changed, beside the auth kit's
// handlers. A real backend answers the same paths, and checks the session on
// each, which this mock leaves to the routes' guards, but for the card's
// number, which asks for a fresh check as a real one would.
import { http, HttpResponse } from 'msw/http';
import { authConfig } from '../blocks/auth-kit';
import { requireFreshCheck } from '../blocks/auth-kit/mocks/freshCheck.ts';
import { demoStore, money, shortDay } from '../blocks/fintech-kit';
import { checkTestCard } from '../blocks/test-card-field';
import { CARD_DESIGNS } from '../scenes/card-art';
import { nextPayment } from '../data/autopay';
import { BALANCES } from '../data/ledger';
import {
  ACCOUNT_LAST4,
  ACCOUNT_NAMES,
  comingUp,
  movedEntries,
  movedIn,
  type AccountId,
  type Coming,
  type Entry,
} from '../data/moves';
import { seedMoney } from '../data/payees';
import {
  ACCOUNTS,
  ACTIVITY,
  BUDGETS,
  CARD,
  CATEGORIES,
  CONTROLS,
  REWARDS,
  SPEND_GRID,
  STATEMENTS,
  STATEMENT_SPEND,
  TODAY,
  seedState,
  seeded,
  type BankState,
} from '../data/seed';
import { moneyHandlers } from './money';
import type {
  Application,
  AutopayData,
  Card,
  CardsData,
  Layout,
  Overview,
  RewardsData,
  StatementsData,
} from '../api';

// What a visitor's browser kept before the bank could move money has none of
// its data, so the seed's stands in until something changes it.
const withMoney = (state: BankState): BankState => ({
  ...seedMoney(),
  ...state,
});

const store = () => {
  const kept = demoStore<BankState>(
    `${authConfig.appId}-data`,
    'bank',
    seedState
  );
  return {
    read: async () => withMoney(await kept.read()),
    update: (change: (state: BankState) => BankState) =>
      kept.update(state => change(withMoney(state))),
    reset: () => kept.reset(),
  };
};

const json = (body: unknown, status = 200) =>
  HttpResponse.json(body as object, { status });
const fail = (status: number, message: string) =>
  json({ error: { code: 'invalid', message } }, status);

async function body<T>(request: Request): Promise<Partial<T>> {
  return ((await request.json().catch(() => ({}))) ?? {}) as Partial<T>;
}

const whole = (value: unknown, low: number, high: number) =>
  typeof value === 'number' && Number.isFinite(value)
    ? Math.min(high, Math.max(low, Math.round(value)))
    : null;

/** A short series for a tile's sparkline, ending on `end`. */
function trend(seed: number, end: number, sway: number): number[] {
  const next = seeded(seed);
  const values = Array.from({ length: 12 }, () => (next() - 0.5) * sway);
  const drift = values.map((_, k) =>
    values.slice(0, k + 1).reduce((a, b) => a + b)
  );
  const last = drift[drift.length - 1];
  return drift.map(value => Math.round((end + value - last) * 100) / 100);
}

const worth = (points: number) => points / REWARDS.perDollar;
const cents = (value: number) => Math.round(value * 100) / 100;

const STATEMENT_CREDIT = 'Statement credit';
const INTO_SAVINGS = 'Into Savings ••0004';
const WAYS = [STATEMENT_CREDIT, INTO_SAVINGS, 'Gift card'];

/** What was redeemed one way, in dollars. */
const redeemedAs = ({ redeemed }: BankState, way: string) =>
  redeemed
    .filter(({ how }) => how === way)
    .reduce((sum, { points }) => sum + worth(points), 0);

/** Every balance, after what the visitor has redeemed and paid. */
function balancesOf(state: BankState) {
  return {
    // Under zero, it's credit: points redeemed after the statement was paid.
    card: cents(
      CARD.balance - redeemedAs(state, STATEMENT_CREDIT) - (state.paid ?? 0)
    ),
    checking: cents(
      ACCOUNTS[0].balance - (state.paid ?? 0) + movedIn(state, 'checking')
    ),
    savings: cents(
      ACCOUNTS[1].balance +
        redeemedAs(state, INTO_SAVINGS) +
        movedIn(state, 'savings')
    ),
  };
}

/** What the card and its rewards did to an account today. */
function cardEntries(state: BankState, account: AccountId): Entry[] {
  const [title, category, icon, amount] =
    account === 'checking'
      ? ['Everyday card payment', 'Card', 'credit-card', -(state.paid ?? 0)]
      : ['Rewards', 'Rewards', 'gift', redeemedAs(state, INTO_SAVINGS)];
  return amount
    ? [{ id: `card-${account}`, date: TODAY, title, category, icon, amount }]
    : [];
}

/** What the visitor moved, as the home page's activity lists it. */
const movedToday = (state: BankState) =>
  (['checking', 'savings'] as const)
    .flatMap(account =>
      movedEntries(state, account)
        // Between the two accounts, one line does for both.
        .filter(({ amount }) => amount < 0)
        .map(entry => ({
          ...entry,
          when: 'Today',
          account: `${ACCOUNT_NAMES[account]} ••${ACCOUNT_LAST4[account]}`,
        }))
    )
    .sort((a, b) => Number(b.id.slice(1)) - Number(a.id.slice(1)));

/** What's left to pay, the least of it, and when. */
function owedOf(state: BankState) {
  const balance = Math.max(0, balancesOf(state).card);
  return {
    balance,
    minimum: Math.min(balance, CARD.minimum),
    due: CARD.due,
  };
}

/** The accounts' ninety days, with today's changes on the last one. */
function daysOf(state: BankState) {
  const { checking, savings } = balancesOf(state);
  return BALANCES.map((day, k) =>
    k === BALANCES.length - 1 ? { ...day, checking, savings } : day
  );
}

function cardOf(state: BankState): Card {
  const balance = balancesOf(state).card;
  const owed = owedOf(state);
  return {
    ...state,
    name: CARD.name,
    balance,
    available: cents(state.limit - balance),
    minimum: owed.minimum,
    due: CARD.due,
    spent: 1286,
    next: nextPayment(state.autopay, owed),
  };
}

const NEXT_TITLES = {
  statement: 'Everyday card, statement balance',
  minimum: 'Everyday card, minimum due',
  fixed: 'Everyday card, set amount',
};

/** Every payment on its way, soonest first, with what autopay pays the card. */
function comingOf(state: BankState): Coming[] {
  const { next } = cardOf(state);
  const card: Coming[] = next
    ? [
        {
          id: 'card',
          date: next.date,
          title: NEXT_TITLES[state.autopay.amount],
          amount: -next.amount,
          tag: 'Autopay',
          account: state.autopay.from,
        },
      ]
    : [];
  return [...comingUp(state), ...card].sort((a, b) =>
    a.date.localeCompare(b.date)
  );
}

/** The latest payments, as the home page lists them and the search finds them. */
const activityOf = (state: BankState) =>
  [...movedToday(state), ...ACTIVITY].slice(0, 6);

export const bankHandlers = [
  ...moneyHandlers<BankState>({
    read: () => store().read(),
    update: change => store().update(change),
    held: balancesOf,
    coming: comingOf,
    others: cardEntries,
  }),

  http.get('/api/bank/layout', async () => {
    const state = await store().read();
    const { next } = cardOf(state);
    const layout: Layout = {
      cards: 2,
      frozen: state.frozen,
      payees: activityOf(state).map(({ id, title }) => ({ id, title })),
      notices: [
        {
          id: 'n1',
          icon: 'basket-shopping',
          color: 'info',
          text: 'Marrow & Vine Market charged $64.18 to Everyday ••0001.',
          when: 'Today, 9:41',
          unread: true,
        },
        {
          id: 'n2',
          icon: 'building',
          color: 'success',
          text: 'Payday: $2,650.00 landed in Checking ••0003.',
          when: 'Yesterday',
          unread: true,
        },
        {
          id: 'n3',
          icon: 'calendar-check',
          color: 'primary',
          text: `December's statement is ready. ${
            state.paid !== null
              ? "It's paid."
              : next
                ? `Autopay pays ${money(next.amount)} on ${shortDay(next.date)}.`
                : `It's due ${shortDay(CARD.due)}.`
          }`,
          when: 'Dec 9',
        },
      ],
    };
    return json(layout);
  }),

  http.get('/api/bank/overview', async () => {
    const state = await store().read();
    const card = cardOf(state);
    const held = balancesOf(state);
    const days = daysOf(state);
    const overview: Overview = {
      accounts: ACCOUNTS.map((account, k) => ({
        ...account,
        balance: k === 0 ? held.checking : held.savings,
        // Every other day, the last one today.
        trend: days
          .slice(-30)
          .filter((_, day) => day % 2 === 1)
          .map(day => (k === 0 ? day.checking : day.savings)),
      })),
      card,
      cardTrend: trend(5, card.balance, 160),
      creditTrend: trend(9, card.available, 160),
      balances: days,
      spend: SPEND_GRID,
      budgets: BUDGETS.map(budget => {
        const category = CATEGORIES.find(c => c.id === budget.id)!;
        return { ...budget, name: category.name, icon: category.icon };
      }),
      activity: activityOf(state),
      upcoming: comingOf(state),
    };
    return json(overview);
  }),

  http.get('/api/bank/card', async () => {
    const state = await store().read();
    const data: CardsData = {
      card: cardOf(state),
      purchases: ACTIVITY.filter(payment => payment.card),
      spending: STATEMENT_SPEND,
      rewards: { points: state.points, worth: worth(state.points) },
    };
    return json(data);
  }),

  http.post('/api/bank/card/freeze', async ({ request }) => {
    const { frozen } = await body<{ frozen: boolean }>(request);
    const state = await store().update(data => ({
      ...data,
      frozen: frozen === true,
    }));
    return json({ card: cardOf(state) });
  }),

  http.post('/api/bank/card/controls', async ({ request }) => {
    const { id, on } = await body<{ id: string; on: boolean }>(request);
    const control = CONTROLS.find(c => c.id === id);
    if (!control) return fail(400, "That isn't one of the card's controls.");
    const state = await store().update(data => ({
      ...data,
      controls: { ...data.controls, [control.id]: on === true },
      // Cash at ATMs and its limit are one setting: off is a limit of 0.
      limits:
        control.id === 'atm'
          ? {
              ...data.limits,
              cashDay: on === true ? data.cashWhenOn : 0,
            }
          : data.limits,
    }));
    return json({ card: cardOf(state) });
  }),

  http.post('/api/bank/card/limits', async ({ request }) => {
    const asked = await body<BankState['limits']>(request);
    const { limit } = await store().read();
    const monthly = whole(asked.monthly, 200, limit);
    const perPurchase = whole(asked.perPurchase, 50, limit);
    const cashDay = whole(asked.cashDay, 0, 500);
    if (monthly === null || perPurchase === null || cashDay === null) {
      return fail(400, 'Give each limit as a number of dollars.');
    }
    if (perPurchase > monthly) {
      return fail(
        400,
        "A single purchase can't be more than the month's limit."
      );
    }
    const blocked = CATEGORIES.map(c => c.id).filter(id =>
      (asked.blocked ?? []).includes(id)
    );
    const state = await store().update(data => ({
      ...data,
      limits: { monthly, perPurchase, cashDay, blocked },
      cashWhenOn: cashDay || data.cashWhenOn,
      controls: { ...data.controls, atm: cashDay > 0 },
    }));
    return json({ card: cardOf(state) });
  }),

  http.post('/api/bank/card/travel', async ({ request }) => {
    const asked = await body<{ countries: string[]; from: string; to: string }>(
      request
    );
    const countries = (asked.countries ?? [])
      .map(country => String(country).trim())
      .filter(Boolean)
      .slice(0, 12);
    const day = /^\d{4}-\d{2}-\d{2}$/;
    if (!countries.length) return fail(400, "Say where you're going.");
    if (!day.test(asked.from ?? '') || !day.test(asked.to ?? '')) {
      return fail(400, 'Give the day you leave and the day you come back.');
    }
    if (asked.to! < asked.from!) {
      return fail(400, "The day you come back can't be before you leave.");
    }
    const state = await store().update(data => ({
      ...data,
      travel: [
        ...data.travel,
        {
          id: `t${data.travel.length + 1}`,
          countries,
          from: asked.from!,
          to: asked.to!,
        },
      ],
    }));
    return json({ card: cardOf(state) });
  }),

  http.post('/api/bank/card/replace', async ({ request }) => {
    const asked = await body<{ reason: string; speed: string }>(request);
    const reason = (['lost', 'stolen', 'damaged'] as const).find(
      r => r === asked.reason
    );
    if (!reason) return fail(400, 'Say what happened to the card.');
    const speed = asked.speed === 'express' ? 'express' : 'standard';
    const state = await store().update(data => {
      // A lost or stolen card gets a new number; a damaged one keeps its own.
      const last4 =
        reason === 'damaged'
          ? data.last4
          : String(Number(data.last4) + 4).padStart(4, '0');
      return {
        ...data,
        last4,
        // The old card is dead, so nothing is left to keep frozen.
        frozen: reason === 'damaged' ? data.frozen : false,
        replacement: { reason, speed, last4 },
      };
    });
    return json({ card: cardOf(state) });
  }),

  // The virtual card's number, shown only to a session that confirmed who
  // it is in the last five minutes.
  http.post('/api/bank/card/number', async ({ cookies }) => {
    const asking = await requireFreshCheck(cookies);
    if ('refused' in asking) return asking.refused;
    return json(CARD.virtual);
  }),

  http.get('/api/bank/rewards', async () => {
    const state = await store().read();
    const data: RewardsData = {
      points: state.points,
      worth: worth(state.points),
      nextAt: REWARDS.nextAt,
      earnedYear: REWARDS.earnedYear,
      change: REWARDS.change,
      months: REWARDS.months,
      sources: REWARDS.sources,
      trend: REWARDS.trend,
      redeemed: state.redeemed,
      balance: balancesOf(state).card,
    };
    return json(data);
  }),

  http.post('/api/bank/rewards/redeem', async ({ request }) => {
    const { how } = await body<{ how: string }>(request);
    if (!WAYS.includes(how ?? '')) return fail(400, 'Pick a way to redeem.');
    let redeemed = 0;
    await store().update(data => {
      redeemed = data.points;
      return data.points
        ? {
            ...data,
            points: 0,
            redeemed: [...data.redeemed, { how: how!, points: data.points }],
          }
        : data;
    });
    if (!redeemed) return fail(409, 'There are no points to redeem yet.');
    return json({ redeemed, worth: worth(redeemed) });
  }),

  http.get('/api/bank/statements', async () => {
    const state = await store().read();
    const [first, ...earlier] = STATEMENTS;
    const owed = owedOf(state);
    const december = {
      ...first,
      balance: state.paid ?? owed.balance,
      paidOn: state.paid === null ? null : 'Dec 16',
    };
    const data: StatementsData = {
      current: {
        ...december,
        minimum: owed.minimum,
        due: CARD.due,
        previous: 1104.22,
        // Last month's payment, and points redeemed as credit since.
        payments: cents(december.balance - CARD.balance - 1104.22),
        purchases: CARD.balance,
      },
      spend: STATEMENT_SPEND,
      statements: [december, ...earlier],
      next: nextPayment(state.autopay, owed),
      autopay: state.autopay.on,
    };
    return json(data);
  }),

  http.post('/api/bank/statements/pay', async () => {
    const state = await store().update(data =>
      data.paid === null ? { ...data, paid: owedOf(data).balance } : data
    );
    return json({ paid: state.paid });
  }),

  http.get('/api/bank/autopay', async () => {
    const state = await store().read();
    const data: AutopayData = {
      autopay: state.autopay,
      limit: state.limit,
      ...owedOf(state),
      checking: {
        last4: ACCOUNTS[0].last4,
        balance: balancesOf(state).checking,
      },
      past: [
        { date: '2026-12-08', amount: 1104.22 },
        { date: '2026-11-08', amount: 968.75 },
        { date: '2026-10-08', amount: 1212.09 },
      ],
    };
    return json(data);
  }),

  http.post('/api/bank/autopay', async ({ request }) => {
    const asked = await body<BankState['autopay']>(request);
    const amount = (['statement', 'minimum', 'fixed'] as const).find(
      a => a === asked.amount
    );
    if (!amount) return fail(400, 'Pick how much autopay pays.');
    const { limit } = await store().read();
    const fixed = whole(asked.fixed, CARD.minimum, limit);
    if (amount === 'fixed' && fixed === null) {
      return fail(400, 'Give the set amount in dollars.');
    }
    let refused = '';
    const state = await store().update(data => {
      if (asked.from === 'debit' && !data.autopay.debit) {
        refused = 'Add a debit card before paying from one.';
        return data;
      }
      return {
        ...data,
        autopay: {
          ...data.autopay,
          on: asked.on === true,
          amount,
          fixed: fixed ?? data.autopay.fixed,
          from: asked.from === 'debit' ? 'debit' : 'checking',
          when: asked.when === 'early' ? 'early' : 'due',
        },
      };
    });
    if (refused) return fail(400, refused);
    return json({ autopay: state.autopay });
  }),

  // A debit card for autopay. Only the demo's own test numbers get this far:
  // the field refuses any other digit, and this checks again, as a server
  // must. Nothing but the last four digits is kept.
  http.post('/api/bank/autopay/debit-card', async ({ request, cookies }) => {
    const asked = await body<{ number: string; expiry: string; code: string }>(
      request
    );
    const { problems, card } = checkTestCard({
      number: String(asked.number ?? '').replace(/\D/g, ''),
      expiry: String(asked.expiry ?? ''),
      code: String(asked.code ?? ''),
    });
    if (!card) {
      return fail(
        400,
        Object.values(problems)[0] ?? "That isn't one of the demo's test cards."
      );
    }
    if (card.outcome === 'declined') {
      return fail(402, "That card's bank declined it. Try another test card.");
    }
    // This one's bank wants to know it's the owner before it says yes.
    if (card.outcome === 'check') {
      const asking = await requireFreshCheck(cookies);
      if ('refused' in asking) return asking.refused;
    }
    const state = await store().update(data => ({
      ...data,
      autopay: { ...data.autopay, debit: card.number.slice(-4), from: 'debit' },
    }));
    return json({ autopay: state.autopay });
  }),

  // The application's decision, from the income alone, as the form says:
  // under $15,000 is declined, under $30,000 gets a closer look, and more
  // is approved. No credit file exists to check.
  http.post('/api/bank/applications', async ({ request }) => {
    const asked = await body<{ name: string; income: number }>(request);
    const income = Number(asked.income);
    if (!Number.isFinite(income) || income < 0) {
      return fail(400, 'Give your yearly income as a number.');
    }
    const next = seeded(Math.round(income) + 7);
    const reference = `TB-${String(Math.floor(next() * 900000) + 100000)}`;
    const application: Application =
      income < 15000
        ? {
            decision: 'declined',
            reasons: [
              'The income given is under what the Everyday card needs.',
              "There's no Thistlebrook account history to go on yet.",
            ],
            reference,
          }
        : income < 30000
          ? { decision: 'review', reference }
          : {
              decision: 'approved',
              limit: Math.min(12000, Math.round((income * 0.14) / 500) * 500),
              reference,
            };
    // What was approved waits here for the card to be issued.
    await store().update(data => ({
      ...data,
      offer: application.limit ?? null,
    }));
    return json(application);
  }),

  http.post('/api/bank/applications/card', async ({ request }) => {
    const asked = await body<{ design: string; holder: string }>(request);
    const design = Object.keys(CARD_DESIGNS).find(d => d === asked.design);
    const holder = String(asked.holder ?? '')
      .trim()
      .slice(0, 26);
    if (!design || !holder) return fail(400, 'Pick a design and a name.');
    const { offer } = await store().read();
    if (offer === null) {
      return fail(
        409,
        'No application has been approved. Go back a few steps.'
      );
    }
    await store().update(data => ({
      ...data,
      design: design as BankState['design'],
      holder,
      limit: offer,
      offer: null,
      limits: {
        ...data.limits,
        monthly: Math.min(data.limits.monthly, offer),
        perPurchase: Math.min(data.limits.perPurchase, offer),
      },
    }));
    return json({ ok: true });
  }),

  http.post('/api/demo-data/reset', async () => {
    await store().reset();
    return json({ ok: true });
  }),
];
