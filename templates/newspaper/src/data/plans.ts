export type Billing = 'monthly' | 'yearly';

export interface Plan {
  id: string;
  name: string;
  /** Dollars a month. */
  monthly: number;
  /** Dollars a year, paid at once: two months free. */
  yearly: number;
  gives: string[];
  action: string;
  isPicked?: boolean;
}

export const PLANS: Plan[] = [
  {
    id: 'reader',
    name: 'Reader',
    monthly: 0,
    yearly: 0,
    gives: ['Five stories a month', 'The Bell at Seven', 'Breaking news'],
    action: 'Create an account',
  },
  {
    id: 'supporter',
    name: 'Supporter',
    monthly: 6,
    yearly: 60,
    gives: [
      'Every story and every chart',
      'The front page at any hour, back to 2019',
      'Comment and write letters',
    ],
    action: 'Become a supporter',
    isPicked: true,
  },
  {
    id: 'household',
    name: 'Household',
    monthly: 9,
    yearly: 90,
    gives: [
      'Everything in Supporter',
      'Four people, each with their own alerts',
      'The Saturday paper, on paper',
    ],
    action: 'Choose Household',
  },
];

/** What a plan costs, in words, such as `$6` and `a month`. */
export function priceOf(plan: Plan, billing: Billing) {
  if (plan.monthly === 0) return { amount: 'Free', every: 'for good' };
  return billing === 'yearly'
    ? { amount: `$${plan.yearly}`, every: 'a year' }
    : { amount: `$${plan.monthly}`, every: 'a month' };
}
