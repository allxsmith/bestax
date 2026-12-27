// What went in and out of both accounts over the last ninety days. The
// balances the charts draw are worked out from these, so a page of payments,
// a balance and a chart always agree.
import type { AccountId } from './payees';
import { ACCOUNTS, TODAY, seeded } from './seed';

export interface Entry {
  id: string;
  /** YYYY-MM-DD. */
  date: string;
  title: string;
  category: string;
  icon: string;
  amount: number;
}

/** What each account holds on the demo's today, before a visitor's changes. */
const HELD: Record<AccountId, number> = {
  checking: ACCOUNTS[0].balance,
  savings: ACCOUNTS[1].balance,
};

const isoDay = (date: Date) => date.toISOString().slice(0, 10);

/** The day some days after another, as YYYY-MM-DD. */
export function dayAfter(date: string, days: number): string {
  const day = new Date(`${date}T12:00:00Z`);
  day.setUTCDate(day.getUTCDate() + days);
  return isoDay(day);
}

/** The last ninety days, oldest first. */
export const DAYS = Array.from({ length: 90 }, (_, k) =>
  dayAfter(TODAY, k - 89)
);

type Line = Omit<Entry, 'id' | 'date'>;

const line = (
  title: string,
  category: string,
  icon: string,
  amount: number
): Line => ({ title, category, icon, amount });

/** What happens on the same day of every month. */
const MONTHLY: Record<number, Line> = {
  1: line('Payroll, Calder Street Design', 'Income', 'building', 2650),
  11: line('Pipit Fiber', 'Bills', 'wifi', -55),
  12: line('To Savings ••0004', 'Transfer', 'piggy-bank', -400),
  18: line('Brannock Row Homes', 'Bills', 'house', -1450),
  20: line('Dunmarrow Water', 'Bills', 'droplet', -38.4),
  22: line('Quarter Mile Gym', 'Bills', 'dumbbell', -39),
};

/** What happened once, or for a different amount each time. */
const ONCE: Record<string, Line[]> = {
  '2026-10-06': [line('Town of Ashcombe Ford, car tax', 'Bills', 'car', -486)],
  '2026-10-08': [
    line('Everyday card payment', 'Card', 'credit-card', -1212.09),
  ],
  '2026-10-14': [line('Northwick Power & Light', 'Bills', 'bolt', -96.1)],
  '2026-10-24': [line('To Priya Venkataraman', 'Sent', 'paper-plane', -32)],
  '2026-11-05': [line('Ashcombe Ford Dental', 'Health', 'tooth', -640)],
  '2026-11-08': [line('Everyday card payment', 'Card', 'credit-card', -968.75)],
  '2026-11-14': [line('Northwick Power & Light', 'Bills', 'bolt', -90.35)],
  '2026-11-28': [line('To Teodor Achterberg', 'Sent', 'paper-plane', -65)],
  '2026-12-08': [
    line('Everyday card payment', 'Card', 'credit-card', -1104.22),
  ],
  '2026-12-09': [line('To Imani Castellanos', 'Sent', 'paper-plane', -48)],
  '2026-12-14': [line('Northwick Power & Light', 'Bills', 'bolt', -92.6)],
};

/** The interest savings paid at each month's end. */
const INTEREST: Record<string, number> = {
  '2026-09-30': 38.6,
  '2026-10-31': 39.95,
  '2026-11-30': 41.2,
};

const dated = (date: string, lines: Line[]): Entry[] =>
  lines.map((entry, k) => ({ ...entry, id: `${date}-${k + 1}`, date }));

/** Every account's payments, oldest first. */
export const LEDGER: Record<AccountId, Entry[]> = (() => {
  const next = seeded(23);
  const checking: Entry[] = [];
  const savings: Entry[] = [];
  for (const date of DAYS) {
    const at = new Date(`${date}T12:00:00Z`);
    const dayOfMonth = at.getUTCDate();
    // Payday comes twice a month.
    const monthly = MONTHLY[dayOfMonth === 15 ? 1 : dayOfMonth];
    const out = [...(ONCE[date] ?? []), ...(monthly ? [monthly] : [])];
    if (dayOfMonth === 15) {
      out.push(line('Quillhaven Mutual', 'Bills', 'umbrella', -64.3));
    }
    if (at.getUTCDay() === 5) {
      const amount = 240 + Math.floor(next() * 7) * 20;
      out.push(
        line('Cash, Main Street branch', 'Cash', 'money-bill-1', -amount)
      );
    }
    checking.push(...dated(date, out));
    const into: Line[] = [];
    if (dayOfMonth === 12) {
      into.push(
        line('From Checking ••0003', 'Transfer', 'building-columns', 400)
      );
    }
    if (INTEREST[date]) {
      into.push(line('Interest', 'Interest', 'percent', INTEREST[date]));
    }
    savings.push(...dated(date, into));
  }
  return { checking, savings };
})();

const cents = (value: number) => Math.round(value * 100) / 100;

/** An account's balance at the end of each of the ninety days. */
function balancesFrom(account: AccountId): number[] {
  const entries = LEDGER[account];
  // Back from what it holds today, a day at a time.
  let held = HELD[account];
  return DAYS.toReversed()
    .map(date => {
      const end = held;
      for (const entry of entries)
        if (entry.date === date) held -= entry.amount;
      return cents(end);
    })
    .toReversed();
}

const month = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
});

/** Both balances for the last ninety days, ending on the demo's today. */
export const BALANCES = (() => {
  const checking = balancesFrom('checking');
  const savings = balancesFrom('savings');
  return DAYS.map((date, k) => ({
    day: month.format(new Date(`${date}T12:00:00Z`)),
    checking: checking[k],
    savings: savings[k],
  }));
})();
