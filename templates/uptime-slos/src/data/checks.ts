// The invented checks and objectives the dashboard watches, and the
// incidents that hurt them. uptime.ts turns these into figures.

export const TEAMS = ['Storefront', 'Payments', 'Accounts'] as const;
export type Team = (typeof TEAMS)[number];

/** Where the checks run from. */
export const LOCATIONS = [
  'Frankfurt',
  'London',
  'Ohio',
  'São Paulo',
  'Singapore',
  'Sydney',
] as const;
export type Location = (typeof LOCATIONS)[number];

export interface Check {
  id: string;
  name: string;
  /** What it asks for, once a minute from every location. */
  target: string;
  team: Team;
}

export const CHECKS: Check[] = [
  {
    id: 'checkout',
    name: 'Checkout',
    target: 'shop.example/checkout',
    team: 'Payments',
  },
  {
    id: 'search',
    name: 'Search',
    target: 'shop.example/search',
    team: 'Storefront',
  },
  {
    id: 'sign-in',
    name: 'Sign-in',
    target: 'accounts.shop.example',
    team: 'Accounts',
  },
  {
    id: 'webhook',
    name: 'Payments webhook',
    target: 'hooks.shop.example',
    team: 'Payments',
  },
  {
    id: 'status',
    name: 'Status page',
    target: 'status.shop.example',
    team: 'Storefront',
  },
];

export interface Objective {
  id: string;
  /** What it promises, as a panel's title. */
  name: string;
  /** The check it's measured on. */
  check: string;
  /** Seeds its figures, so each has its own. */
  seed: number;
  /** The share of requests that has to keep the promise, in percent. */
  goal: number;
  /** The share that breaks it on a usual day, in percent. */
  usual: number;
}

export const OBJECTIVES: Objective[] = [
  {
    id: 'checkout-succeeds',
    name: 'Checkout succeeds',
    check: 'checkout',
    seed: 3,
    goal: 99.9,
    usual: 0.018,
  },
  {
    id: 'search-fast',
    name: 'Search under 300 ms',
    check: 'search',
    seed: 11,
    goal: 99,
    usual: 0.42,
  },
  {
    id: 'sign-in-available',
    name: 'Sign-in available',
    check: 'sign-in',
    seed: 23,
    goal: 99.95,
    usual: 0.019,
  },
];

export interface Incident {
  id: string;
  check: string;
  title: string;
  /** Hours before the page opened that it began, and the minutes it lasted, or null for one that's still on. */
  hoursAgo: number;
  minutes: number | null;
  /** The share of requests it broke where it was felt, in percent. */
  share: number;
  /** The locations that felt it, or every one. */
  felt?: Location[];
}

export const INCIDENTS: Incident[] = [
  {
    id: 'INC-218',
    check: 'search',
    title: 'Search is slow after an index rebuild',
    hoursAgo: 1.6,
    minutes: null,
    share: 9,
  },
  {
    id: 'INC-217',
    check: 'sign-in',
    title: 'Sign-in codes sent late',
    hoursAgo: 76,
    minutes: 14,
    share: 30,
  },
  {
    id: 'INC-214',
    check: 'search',
    title: 'Search cluster short of memory',
    hoursAgo: 5.2 * 24,
    minutes: 610,
    share: 34,
  },
  {
    id: 'INC-211',
    check: 'checkout',
    title: 'Card payments refused',
    hoursAgo: 9.4 * 24,
    minutes: 13,
    share: 82,
  },
  {
    id: 'INC-209',
    check: 'search',
    title: 'Slow answers in Asia Pacific',
    hoursAgo: 12.1 * 24,
    minutes: 540,
    share: 88,
    felt: ['Singapore', 'Sydney'],
  },
  {
    id: 'INC-204',
    check: 'webhook',
    title: 'Webhooks queued behind a retry storm',
    hoursAgo: 19.7 * 24,
    minutes: 47,
    share: 100,
  },
  {
    id: 'INC-198',
    check: 'search',
    title: 'Search down during a node upgrade',
    hoursAgo: 44.5 * 24,
    minutes: 38,
    share: 100,
  },
  {
    id: 'INC-187',
    check: 'webhook',
    title: 'Expired certificate on the webhook host',
    hoursAgo: 77.3 * 24,
    minutes: 58,
    share: 100,
  },
];
