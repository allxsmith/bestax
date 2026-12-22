// The plans the sign-up flow offers, and the choice a visitor carries from
// the plan page to checkout and on to the page that says it's done. The
// choice is kept for the visit, in the browser: a real app keeps it on its
// server with the subscription. Every price here is made up.

import { useSyncExternalStore } from 'react';
import { ACTIVITY } from '../app/data.ts';
import { useSession } from '../blocks/auth-kit';
import { MODELS } from '../chat/seed.ts';

export type PlanId = 'free' | 'plus' | 'pro';
export type Cycle = 'monthly' | 'yearly';

export interface SetupPlan {
  id: PlanId;
  name: string;
  icon: string;
  /** Dollars a month. A year costs ten months. */
  monthly: number;
  line: string;
  points: string[];
  popular?: boolean;
}

export const SETUP_PLANS: SetupPlan[] = [
  {
    id: 'free',
    name: 'Free',
    icon: 'seedling',
    monthly: 0,
    line: 'Ripple and Current, 30 messages every 5 hours',
    points: ['3 files a chat', 'Memory and sharing'],
  },
  {
    id: 'plus',
    name: 'Plus',
    icon: 'star',
    monthly: 18,
    line: 'Adds Headwater, 5× the messages, projects and voice',
    points: [
      'Headwater, 40 messages every 5 hours',
      '150 Current messages every 5 hours',
      'Projects, voice and 20 files a chat',
    ],
    popular: true,
  },
  {
    id: 'pro',
    name: 'Pro',
    icon: 'bolt',
    monthly: 40,
    line: 'Everything in Plus with 5× its messages',
    points: [
      'Headwater, 200 messages every 5 hours',
      'Longest thinking on Headwater',
      '50 files a chat and early features',
    ],
  },
];

export const planById = (id: PlanId) =>
  SETUP_PLANS.find(plan => plan.id === id) ?? SETUP_PLANS[1];

/** What a plan costs for one cycle, in dollars: a year is ten months. */
export const priceOf = (plan: SetupPlan, cycle: Cycle) =>
  cycle === 'yearly' ? plan.monthly * 10 : plan.monthly;

export const money = (dollars: number) => `$${dollars.toFixed(2)}`;

/** The demo's day, so its dates read the same on every visit. */
export const TODAY = 'December 20, 2026';
export const renewsOn = (cycle: Cycle) =>
  cycle === 'yearly' ? 'December 20, 2027' : 'January 20, 2027';

/** A plan that was paid for, and the test card that paid. */
export interface Paid {
  plan: PlanId;
  cycle: Cycle;
  /** The last four digits of the card on file, which pays next. */
  card: string;
  /**
   * The card that made the payment, where the card on file was changed
   * since. Left out, the card on file made it.
   */
  paidWith?: string;
  /** Moving to Free at the end of what was paid for. */
  isEnding?: boolean;
}

/** What the demo's team is on before anyone pays for anything in the visit. */
export const DEMO_PAID: Paid = { plan: 'plus', cycle: 'monthly', card: '0000' };

/** What a new account is on until it pays. */
const FREE: Paid = { plan: 'free', cycle: 'monthly', card: '' };

type Account =
  { user: { id: string; email: string; role: string } } | null | undefined;

/**
 * The address the demo knows an account by, or undefined for one made in the
 * demo. A person can change their address, so the first one seen is kept
 * under the account's id.
 */
export function knownAs(user: { id: string; email: string }) {
  const key = `skimstone-known:${user.id}`;
  try {
    if (user.email in ACTIVITY) localStorage.setItem(key, user.email);
    return localStorage.getItem(key) ?? undefined;
  } catch {
    return user.email in ACTIVITY ? user.email : undefined;
  }
}

/** Whether it's one of the demo's own accounts, which come with a plan, receipts and messages sent. */
export const isDemoAccount = (session: Account) =>
  session != null && knownAs(session.user) !== undefined;

/** Whether the person's plan is a seat the team's owner pays for. */
export const hasSeat = (session: Account) =>
  session != null && session.user.role !== 'owner';

/**
 * What each model may send in five hours on a plan: Plus's caps are the
 * models' own, Pro has five times those, and Free has 30 and no Headwater.
 */
export function capOf(plan: PlanId, modelId: string) {
  const cap = MODELS.find(model => model.id === modelId)?.cap ?? Infinity;
  if (plan === 'pro') return cap * 5;
  if (plan === 'plus') return cap;
  return modelId === 'headwater' ? 0 : 30;
}

export interface Pick {
  /** The plan being chosen, which checkout would pay for. */
  plan: PlanId;
  cycle: Cycle;
  /**
   * What was last paid for. It is kept apart from the choice, so choosing
   * again and leaving checkout changes nothing that was paid.
   */
  paid?: Paid;
}

/**
 * What a person is on: what they paid for in the visit, or what their
 * account came with. Every page that names the plan reads this. A seat in
 * the team is Plus, whatever its holder once paid for.
 */
export const paidOf = (pick: Pick, session: Account) =>
  hasSeat(session)
    ? DEMO_PAID
    : (pick.paid ?? (isDemoAccount(session) ? DEMO_PAID : FREE));

// Kept under the id of who is signed in, so what one person chose and paid
// is never the next person's in the same tab.
const keyOf = (who: string) => `skimstone-plan:${who}`;

/** The id the pick is kept under: the session's user, from `useSession`. */
export const whoOf = (session: { user: { id: string } } | null | undefined) =>
  session?.user.id ?? 'signed-out';
const DEFAULT: Pick = { plan: 'plus', cycle: 'monthly' };

export const isPlanId = (value: unknown): value is PlanId =>
  SETUP_PLANS.some(plan => plan.id === value);

/**
 * The choice where the browser keeps no storage, as a private window or an
 * embedded preview may not: it lasts until the page is loaded again.
 */
const unsaved = new Map<string, Pick>();

/** The choice of the person signed in so far, or Plus by the month. */
export function readPick(who: string): Pick {
  const held = unsaved.get(who);
  if (held) return held;
  try {
    const kept = JSON.parse(
      sessionStorage.getItem(keyOf(who)) ?? 'null'
    ) as Pick;
    if (
      kept &&
      isPlanId(kept.plan) &&
      (kept.cycle === 'monthly' || kept.cycle === 'yearly')
    )
      return {
        plan: kept.plan,
        cycle: kept.cycle,
        paid:
          kept.paid &&
          isPlanId(kept.paid.plan) &&
          planById(kept.paid.plan).monthly > 0 &&
          (kept.paid.cycle === 'monthly' || kept.paid.cycle === 'yearly') &&
          /^\d{4}$/.test(kept.paid.card)
            ? {
                plan: kept.paid.plan,
                cycle: kept.paid.cycle,
                card: kept.paid.card,
                paidWith: /^\d{4}$/.test(kept.paid.paidWith ?? '')
                  ? kept.paid.paidWith
                  : undefined,
                isEnding: kept.paid.isEnding === true,
              }
            : undefined,
      };
  } catch {
    // Unreadable: start from the default.
  }
  return DEFAULT;
}

export function savePick(pick: Pick, who: string) {
  try {
    sessionStorage.setItem(keyOf(who), JSON.stringify(pick));
    unsaved.delete(who);
  } catch {
    unsaved.set(who, pick);
  }
  version += 1;
  for (const tell of listeners) tell();
}

// What a page showing the plan listens to, so it changes as one is chosen.
let version = 0;
const listeners = new Set<() => void>();
const subscribe = (tell: () => void) => {
  listeners.add(tell);
  return () => {
    listeners.delete(tell);
  };
};

/** The plan of whoever is signed in, kept up to date as it changes. */
export function usePaid(): Paid {
  const session = useSession();
  useSyncExternalStore(
    subscribe,
    () => version,
    () => version
  );
  return paidOf(readPick(whoOf(session)), session);
}
