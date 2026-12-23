// What autopay does next, worked out in one place for every page that says
// so: the mock API answers with it, and the Autopay page reads it from a
// plan that isn't saved yet.
import type { AutopayState } from './seed';

export type Plan = Omit<AutopayState, 'debit'>;

export interface NextPayment {
  amount: number;
  /** YYYY-MM-DD: the due date, or three days before. */
  date: string;
}

export function nextPayment(
  plan: Plan,
  { balance, minimum, due }: { balance: number; minimum: number; due: string }
): NextPayment | null {
  const asked = {
    statement: balance,
    minimum,
    fixed: plan.fixed,
  }[plan.amount];
  const amount = Math.min(balance, asked);
  if (!plan.on || amount <= 0) return null;
  const day = new Date(`${due}T12:00:00Z`);
  if (plan.when === 'early') day.setUTCDate(day.getUTCDate() - 3);
  return { amount, date: day.toISOString().slice(0, 10) };
}
