// The mock API for moving money: accounts, transfers, payees and bills. It
// keeps its data in the store the rest of the bank uses, so Reset puts it all
// back together.
import { http, HttpResponse } from 'msw/http';
import { requireFreshCheck } from '../blocks/auth-kit/mocks/freshCheck.ts';
import { DAYS, BALANCES } from '../data/ledger';
import {
  ACCOUNT_LAST4,
  ACCOUNT_NAMES,
  TODAY,
  billOf,
  cents,
  dayAfter,
  isSent,
  type Coming,
  movedEntries,
  nameOf,
  statementOf,
  type AccountId,
  type Entry,
  type Move,
  type MoneyState,
} from '../data/moves';
import { SAVINGS_APY } from '../data/rates';
import type { AccountData, BillsData, MoveData, NewMove } from '../api';

const json = (body: unknown, status = 200) =>
  HttpResponse.json(body as object, { status });
const fail = (status: number, message: string) =>
  json({ error: { code: 'invalid', message } }, status);

async function body<T>(request: Request): Promise<Partial<T>> {
  return ((await request.json().catch(() => ({}))) ?? {}) as Partial<T>;
}

const isAccount = (id: unknown): id is AccountId =>
  id === 'checking' || id === 'savings';

/** An account number the demo takes: eight digits that start 0000. */
const accountNumber = (typed: unknown) => {
  const digits = String(typed ?? '').replace(/[\s-]/g, '');
  return /^0000\d{4}$/.test(digits) ? digits : null;
};
const WRONG_NUMBER = 'The demo takes only account numbers that start 0000.';

const isDay = (date: unknown): date is string =>
  typeof date === 'string' &&
  /^\d{4}-\d{2}-\d{2}$/.test(date) &&
  !Number.isNaN(Date.parse(`${date}T12:00:00Z`));

/** The furthest ahead a payment can be set. */
const FURTHEST = dayAfter(TODAY, 365);

interface Bank<State> {
  read: () => Promise<State>;
  update: (change: (state: State) => State) => Promise<State>;
  /** Both balances, after everything the visitor has done. */
  held: (state: State) => Record<AccountId, number>;
  /** Every payment on its way, the card's included. */
  coming: (state: State) => Coming[];
  /** What the rest of the bank did to an account today: the card, rewards. */
  others: (state: State, account: AccountId) => Entry[];
}

const nextId = (prefix: string, list: { id: string }[]) => {
  const numbers = list.map(({ id }) => Number(id.slice(prefix.length)) || 0);
  return `${prefix}${Math.max(0, ...numbers) + 1}`;
};

export function moneyHandlers<State extends MoneyState>({
  read,
  update,
  held,
  coming: comingUp,
  others,
}: Bank<State>) {
  const accountsOf = (state: State) =>
    (['checking', 'savings'] as const).map(id => ({
      id,
      name: ACCOUNT_NAMES[id],
      last4: ACCOUNT_LAST4[id],
      balance: held(state)[id],
    }));

  /** Adds a move, or says why it can't. The check and the write are one. */
  const move = async (
    asked: Partial<Omit<Move, 'id'>>,
    latest: string,
    autopay?: boolean
  ) => {
    const { from, kind, to, amount, date } = asked;
    if (!isAccount(from)) return fail(400, 'Pick the account it leaves.');
    if (typeof amount !== 'number' || !(amount >= 0.01)) {
      return fail(400, 'Give an amount of a cent or more.');
    }
    if (!isDay(date) || date < TODAY) {
      return fail(400, 'Pick today or a day after it.');
    }
    if (date > latest) {
      return fail(400, "That's later than this payment can wait.");
    }
    let refused = '';
    let made: Move | undefined;
    await update(state => {
      const known =
        kind === 'account'
          ? isAccount(to) && to !== from
          : kind === 'payee'
            ? state.payees.some(({ id }) => id === to)
            : kind === 'biller' && state.billers.some(({ id }) => id === to);
      if (!known) refused = 'Pick who it goes to.';
      else if (cents(amount) > held(state)[from]) {
        refused = `${ACCOUNT_NAMES[from]} doesn't hold that much.`;
      } else if (kind === 'biller') {
        const bill = billOf(
          state,
          state.billers.find(({ id }) => id === to)!
        );
        if (cents(amount) > bill.left) refused = "That's more than the bill.";
      }
      if (refused) return state;
      made = {
        id: nextId('m', state.moves),
        from,
        kind: kind!,
        to: to!,
        amount: cents(amount),
        date,
        every: asked.every === 'month' ? 'month' : 'once',
        note: String(asked.note ?? '')
          .trim()
          .slice(0, 60),
      };
      return {
        ...state,
        moves: [...state.moves, made],
        billers:
          autopay === undefined
            ? state.billers
            : state.billers.map(biller =>
                biller.id === to ? { ...biller, autopay } : biller
              ),
      };
    });
    return refused ? fail(409, refused) : json({ move: made });
  };

  return [
    http.get('/api/bank/accounts/:id', async ({ params }) => {
      const { id } = params;
      if (!isAccount(id)) return fail(404, 'There is no account like that.');
      const state = await read();
      const balance = held(state)[id];
      const extra = [...others(state, id), ...movedEntries(state, id)];
      const entries = statementOf(id, extra, balance);
      const month = entries.filter(({ date }) =>
        date.startsWith(TODAY.slice(0, 7))
      );
      const sum = (sign: 1 | -1) =>
        cents(
          month
            .filter(({ amount }) => amount * sign > 0)
            .reduce((total, { amount }) => total + Math.abs(amount), 0)
        );
      // What leaves before the next payday, which is when it's worth knowing.
      const coming = comingUp(state).filter(({ account }) => account === id);
      const payday = coming.find(({ amount }) => amount > 0)?.date;
      const leaving = coming.filter(
        ({ amount, date }) => amount < 0 && (!payday || date < payday)
      );
      const data: AccountData = {
        id,
        name: ACCOUNT_NAMES[id],
        last4: ACCOUNT_LAST4[id],
        balance,
        apy: id === 'savings' ? SAVINGS_APY : null,
        cameIn: sum(1),
        wentOut: sum(-1),
        leaving: leaving.length
          ? {
              amount: cents(
                leaving.reduce((total, { amount }) => total - amount, 0)
              ),
              by: leaving.at(-1)!.date,
            }
          : null,
        days: BALANCES.map((day, k) => ({
          day: day.day,
          balance: k === DAYS.length - 1 ? balance : day[id],
        })),
        entries,
      };
      return json(data);
    }),

    http.get('/api/bank/moves', async () => {
      const state = await read();
      const sent = [
        ...statementOf('checking', movedEntries(state, 'checking'), 0),
      ]
        .filter(({ category }) => ['Sent', 'Transfer'].includes(category))
        .slice(0, 5)
        .map(({ id, date, title, icon, amount }) => ({
          id,
          date,
          title,
          icon,
          amount,
          note: state.moves.find(made => made.id === id)?.note ?? '',
        }));
      const data: MoveData = {
        accounts: accountsOf(state),
        payees: state.payees,
        coming: comingUp(state)
          .filter(({ amount }) => amount < 0)
          .map(item => ({
            ...item,
            every:
              item.tag === 'Autopay'
                ? 'month'
                : (state.moves.find(made => made.id === item.id)?.every ??
                  'once'),
          })),
        sent,
      };
      return json(data);
    }),

    http.post('/api/bank/moves', async ({ request }) => {
      const asked = await body<NewMove>(request);
      if (asked.kind !== 'account' && asked.kind !== 'payee') {
        return fail(400, 'Pick who it goes to.');
      }
      return move(asked, FURTHEST);
    }),

    // Anything on its way can be stopped, and nothing that's gone.
    http.post('/api/bank/moves/cancel', async ({ request }) => {
      const { id } = await body<{ id: string }>(request);
      let stopped = false;
      await update(state => {
        const made = state.moves.find(one => one.id === id);
        if (!made || (isSent(made) && made.every === 'once')) return state;
        stopped = true;
        // One that's gone out already stays, and only stops repeating.
        return {
          ...state,
          moves: isSent(made)
            ? state.moves.map(one =>
                one === made ? { ...one, every: 'once' as const } : one
              )
            : state.moves.filter(one => one !== made),
        };
      });
      return stopped
        ? json({ ok: true })
        : fail(409, 'That payment has already gone.');
    }),

    // Paying someone new asks for a fresh check, as a real bank's API would.
    http.post('/api/bank/payees', async ({ request, cookies }) => {
      const asked = await body<{ name: string; number: string }>(request);
      const name = String(asked.name ?? '')
        .trim()
        .slice(0, 40);
      const number = accountNumber(asked.number);
      if (!name) return fail(400, 'Give their name.');
      if (!number) return fail(400, WRONG_NUMBER);
      const asking = await requireFreshCheck(cookies);
      if ('refused' in asking) return asking.refused;
      let payee: MoneyState['payees'][number] | undefined;
      await update(state => {
        payee = {
          id: nextId('p', state.payees),
          name,
          last4: number.slice(-4),
        };
        return { ...state, payees: [...state.payees, payee] };
      });
      return json({ payee });
    }),

    http.get('/api/bank/bills', async () => {
      const state = await read();
      const entries = statementOf(
        'checking',
        movedEntries(state, 'checking'),
        0
      ).filter(({ category }) => category === 'Bills');
      // A bill can be paid from savings too.
      const fromSavings = movedEntries(state, 'savings').filter(
        ({ category }) => category === 'Bills'
      );
      const data: BillsData = {
        today: TODAY,
        accounts: accountsOf(state),
        bills: state.billers
          .map(biller => billOf(state, biller))
          // Bills to pay first, soonest first, then the ones that are paid.
          .sort(
            (a, b) =>
              Number(a.status === 'paid') - Number(b.status === 'paid') ||
              a.when.localeCompare(b.when)
          ),
        paid: [...entries, ...fromSavings].map(
          ({ id, date, title, amount }) => ({
            id,
            date,
            title,
            amount: -amount,
          })
        ),
        scheduled: state.moves
          .filter(made => made.kind === 'biller' && !isSent(made))
          .map(made => ({
            id: made.id,
            date: made.date,
            title: nameOf(state, made),
            amount: made.amount,
            biller: made.to,
          })),
      };
      return json(data);
    }),

    http.post('/api/bank/bills/pay', async ({ request }) => {
      const asked = await body<{
        id: string;
        from: AccountId;
        amount: number;
        date: string;
        autopay: boolean;
      }>(request);
      const state = await read();
      const biller = state.billers.find(({ id }) => id === asked.id);
      if (!biller) return fail(404, "That biller isn't on your list.");
      return move(
        { ...asked, kind: 'biller', to: biller.id, every: 'once' },
        biller.due,
        asked.autopay === true
      );
    }),

    http.post('/api/bank/bills/autopay', async ({ request }) => {
      const { id, on } = await body<{ id: string; on: boolean }>(request);
      let known = false;
      await update(state => ({
        ...state,
        billers: state.billers.map(biller => {
          if (biller.id !== id) return biller;
          known = true;
          return { ...biller, autopay: on === true };
        }),
      }));
      return known
        ? json({ ok: true })
        : fail(404, "That biller isn't on your list.");
    }),

    http.post('/api/bank/billers', async ({ request, cookies }) => {
      const asked = await body<{
        name: string;
        number: string;
        amount: number;
        due: string;
      }>(request);
      const name = String(asked.name ?? '')
        .trim()
        .slice(0, 40);
      const number = accountNumber(asked.number);
      const amount = Number(asked.amount);
      if (!name) return fail(400, "Give the company's name.");
      if (!number) return fail(400, WRONG_NUMBER);
      if (!(amount >= 0.01 && amount <= 100000)) {
        return fail(400, 'Give what the bill comes to, in dollars.');
      }
      if (!isDay(asked.due) || asked.due < TODAY || asked.due > FURTHEST) {
        return fail(400, 'Give the day the bill is due.');
      }
      const asking = await requireFreshCheck(cookies);
      if ('refused' in asking) return asking.refused;
      const due = asked.due;
      await update(state => ({
        ...state,
        billers: [
          ...state.billers,
          {
            id: nextId('b', state.billers),
            name,
            icon: 'file-invoice',
            last4: number.slice(-4),
            amount: cents(amount),
            due,
            autopay: false,
          },
        ],
      }));
      return json({ biller: name });
    }),
  ];
}
