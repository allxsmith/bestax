// Taking money and giving it back. Everything else goes through `Payments`, so
// a real card machine or a payment service takes the place of the one below.
// Passbell never sees a card: a machine does, and says whether it was paid.
import type { How } from './opening';

export interface Payment {
  id: string;
  cents: number;
  how: How;
}
export type PaymentStatus = 'waiting' | 'paid' | 'refused' | 'given-back';

export interface Payments {
  /** Takes an amount. It settles once the machine has an answer. */
  take: (payment: Payment) => Promise<PaymentStatus>;
  giveBack: (payment: Payment) => Promise<PaymentStatus>;
  /** What became of one, for a till that was closed while it waited. */
  status: (id: string) => Promise<PaymentStatus | undefined>;
}

/** How long the demo's card machine takes. */
const WAIT = 1200;

/** Kept in memory. It always says yes, and no money moves. */
function demoPayments(): Payments {
  const known = new Map<string, PaymentStatus>();
  const answer = async ({ id, how }: Payment, status: PaymentStatus) => {
    known.set(id, 'waiting');
    if (how === 'card')
      await new Promise(resolve => window.setTimeout(resolve, WAIT));
    known.set(id, status);
    return status;
  };
  return {
    take: payment => answer(payment, 'paid'),
    giveBack: payment => answer(payment, 'given-back'),
    status: id => Promise.resolve(known.get(id)),
  };
}

/** The one line to change for real payments. */
export const payments: Payments = demoPayments();
