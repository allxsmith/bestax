// The figures every page about moving money works out from what's kept: what
// each move did to an account, how a bill stands, and what's coming.
import { LEDGER, dayAfter, type Entry } from './ledger';
import type { AccountId, Biller, MoneyState, Move, Payee } from './payees';
import { TODAY } from './seed';

export type { AccountId, Biller, Entry, MoneyState, Move, Payee };

export const ACCOUNT_NAMES: Record<AccountId, string> = {
  checking: 'Checking',
  savings: 'Savings',
};
export const ACCOUNT_LAST4: Record<AccountId, string> = {
  checking: '0003',
  savings: '0004',
};

export const PAYDAY = {
  date: '2027-01-01',
  title: 'Payday, Calder Street Design',
  amount: 2650,
};

export const cents = (value: number) => Math.round(value * 100) / 100;
export const isSent = ({ date }: Move) => date <= TODAY;

/** Who a move goes to, by name. */
export function nameOf(state: MoneyState, { kind, to }: Move): string {
  if (kind === 'account') {
    const id = to as AccountId;
    return `${ACCOUNT_NAMES[id]} ••${ACCOUNT_LAST4[id]}`;
  }
  const list: { id: string; name: string }[] =
    kind === 'payee' ? state.payees : state.billers;
  return list.find(({ id }) => id === to)?.name ?? 'Someone no longer here';
}

/** What the visitor's own moves so far add to an account, or take from it. */
export const movedIn = (state: MoneyState, account: AccountId) =>
  cents(
    state.moves
      .filter(isSent)
      .reduce(
        (sum, move) =>
          sum +
          (move.from === account ? -move.amount : 0) +
          (move.kind === 'account' && move.to === account ? move.amount : 0),
        0
      )
  );

const MOVE_ICONS = {
  account: 'right-left',
  payee: 'paper-plane',
  biller: 'file-invoice',
};
const MOVE_CATEGORIES = {
  account: 'Transfer',
  payee: 'Sent',
  biller: 'Bills',
};

/** The visitor's own moves as an account's page lists them. */
export function movedEntries(state: MoneyState, account: AccountId): Entry[] {
  return state.moves.filter(isSent).flatMap(move => {
    const shared = {
      id: move.id,
      date: move.date,
      category: MOVE_CATEGORIES[move.kind],
      icon:
        state.billers.find(({ id }) => move.kind === 'biller' && id === move.to)
          ?.icon ?? MOVE_ICONS[move.kind],
    };
    if (move.from === account) {
      const name = nameOf(state, move);
      return [
        {
          ...shared,
          title: move.kind === 'biller' ? name : `To ${name}`,
          amount: -move.amount,
        },
      ];
    }
    return move.kind === 'account' && move.to === account
      ? [
          {
            ...shared,
            title: `From ${ACCOUNT_NAMES[move.from]} ••${ACCOUNT_LAST4[move.from]}`,
            amount: move.amount,
          },
        ]
      : [];
  });
}

export interface Bill extends Biller {
  /** What's left to pay once everything sent or on its way is counted. */
  left: number;
  status: 'autopay' | 'due' | 'scheduled' | 'paid';
  /** When it was or will be paid, or the day it's due. */
  when: string;
  /** Whole days from the demo's today until it's due. */
  days: number;
}

/** How a biller's bill stands. */
export function billOf(state: MoneyState, biller: Biller): Bill {
  const moves = state.moves.filter(
    ({ kind, to }) => kind === 'biller' && to === biller.id
  );
  const left = cents(
    biller.amount - moves.reduce((sum, { amount }) => sum + amount, 0)
  );
  const waiting = moves.filter(move => !isSent(move));
  const status =
    left > 0
      ? biller.autopay
        ? 'autopay'
        : 'due'
      : waiting.length
        ? 'scheduled'
        : 'paid';
  const last = (status === 'scheduled' ? waiting : moves)
    .map(({ date }) => date)
    .sort()
    .at(-1);
  return {
    ...biller,
    left: Math.max(0, left),
    status,
    when: left > 0 ? biller.due : (last ?? biller.due),
    days: Math.round(
      (Date.parse(`${biller.due}T12:00:00Z`) -
        Date.parse(`${TODAY}T12:00:00Z`)) /
        86400000
    ),
  };
}

export interface Coming {
  id: string;
  date: string;
  title: string;
  amount: number;
  tag: 'Autopay' | 'Scheduled' | 'Expected';
  /** The account it leaves or lands in, or the card autopay takes it from. */
  account: AccountId | 'debit';
}

/** The same day a month on, or that month's last when it's shorter. */
function monthAfter(date: string): string {
  const [year, month, day] = date.split('-').map(Number);
  const last = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return new Date(Date.UTC(year, month, Math.min(day, last)))
    .toISOString()
    .slice(0, 10);
}

/** Every payment on its way, soonest first. The card's autopay isn't here. */
export function comingUp(state: MoneyState): Coming[] {
  const bills = state.billers
    .map(biller => billOf(state, biller))
    .filter(({ status }) => status === 'autopay')
    .map(({ id, due, name, left }) => ({
      id: `bill-${id}`,
      date: due,
      title: name,
      amount: -left,
      tag: 'Autopay' as const,
      account: 'checking' as const,
    }));
  // One that repeats goes out again a month after it was sent.
  const moves = state.moves
    .filter(move => !isSent(move) || move.every === 'month')
    .map(move => ({
      id: move.id,
      date: isSent(move) ? monthAfter(move.date) : move.date,
      title:
        move.kind === 'biller'
          ? nameOf(state, move)
          : `To ${nameOf(state, move)}`,
      amount: -move.amount,
      tag: 'Scheduled' as const,
      account: move.from,
    }));
  return [
    ...bills,
    ...moves,
    {
      ...PAYDAY,
      id: 'payday',
      tag: 'Expected' as const,
      account: 'checking' as const,
    },
  ].sort((a, b) => a.date.localeCompare(b.date));
}

/** An account's payments, newest first, each with the balance it left. */
export function statementOf(
  account: AccountId,
  extra: Entry[],
  held: number
): (Entry & { balance: number })[] {
  // What a visitor did today came after what the seed has.
  const newest = [...LEDGER[account], ...extra].reverse();
  let balance = held;
  return newest.map(entry => {
    const after = cents(balance);
    balance -= entry.amount;
    return { ...entry, balance: after };
  });
}

export { TODAY, dayAfter };
