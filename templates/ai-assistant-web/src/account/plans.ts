// The plans the sign-up flow offers, and the choice a visitor carries from
// the plan page to checkout and on to the page that says it's done. The
// choice is kept for the visit, in the browser: a real app keeps it on its
// server with the subscription. Every price here is made up.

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

export interface Pick {
  plan: PlanId;
  cycle: Cycle;
  /** The last four digits of the test card that paid, once one has. */
  paidWith?: string;
}

const KEY = 'skimstone-plan';
const DEFAULT: Pick = { plan: 'plus', cycle: 'monthly' };

export const isPlanId = (value: unknown): value is PlanId =>
  SETUP_PLANS.some(plan => plan.id === value);

/**
 * The choice where the browser keeps no storage, as a private window or an
 * embedded preview may not: it lasts until the page is loaded again.
 */
let unsaved: Pick | null = null;

/** The choice so far, or Plus by the month. */
export function readPick(): Pick {
  if (unsaved) return unsaved;
  try {
    const kept = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as Pick;
    if (
      kept &&
      isPlanId(kept.plan) &&
      (kept.cycle === 'monthly' || kept.cycle === 'yearly')
    )
      return {
        plan: kept.plan,
        cycle: kept.cycle,
        paidWith: /^\d{4}$/.test(kept.paidWith ?? '')
          ? kept.paidWith
          : undefined,
      };
  } catch {
    // Unreadable: start from the default.
  }
  return DEFAULT;
}

export function savePick(pick: Pick) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(pick));
    unsaved = null;
  } catch {
    unsaved = pick;
  }
}
