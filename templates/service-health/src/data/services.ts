// The invented services the dashboard watches, with what each usually
// serves, how fast, and what it calls. health.ts turns these into figures.

export const ENVIRONMENTS = ['production', 'staging'] as const;
export type Environment = (typeof ENVIRONMENTS)[number];

export interface Region {
  id: string;
  /** Its share of every service's requests. */
  share: number;
  /** How much slower than the nearest region it answers. */
  slower: number;
}

export const REGIONS: Region[] = [
  { id: 'us-east', share: 0.5, slower: 1 },
  { id: 'eu-west', share: 0.32, slower: 1.05 },
  { id: 'ap-south', share: 0.18, slower: 1.15 },
];

export interface Service {
  name: string;
  /** Seeds its figures, so each service has its own. */
  seed: number;
  /** Requests a second in production, more than the services that call it make between them. */
  rate: number;
  /** The share of them that fail, in percent: under what the goal in health.ts allows. */
  errors: number;
  /** What half of its requests take at most, in milliseconds. */
  median: number;
  /** How far its slow requests are from that: the spread of a log-normal. */
  tail: number;
  /** What 95% of requests should take at most, in milliseconds. */
  goal: number;
  /** The services it calls, and how many times for each request it serves. */
  calls: { to: string; times: number }[];
}

export const SERVICES: Service[] = [
  {
    name: 'storefront',
    seed: 3,
    rate: 940,
    errors: 0.03,
    median: 38,
    tail: 0.62,
    goal: 150,
    calls: [
      { to: 'catalog', times: 0.9 },
      { to: 'search', times: 0.7 },
      { to: 'accounts', times: 0.1 },
    ],
  },
  {
    name: 'checkout-api',
    seed: 7,
    rate: 412,
    errors: 0.08,
    median: 74,
    tail: 0.6,
    goal: 275,
    calls: [
      { to: 'payments', times: 0.35 },
      { to: 'accounts', times: 0.5 },
      { to: 'catalog', times: 0.6 },
    ],
  },
  {
    name: 'accounts',
    seed: 13,
    rate: 440,
    errors: 0.09,
    median: 62,
    tail: 0.62,
    goal: 250,
    calls: [],
  },
  {
    name: 'search',
    seed: 19,
    rate: 1180,
    errors: 0.05,
    median: 24,
    tail: 0.6,
    goal: 100,
    calls: [{ to: 'catalog', times: 0.3 }],
  },
  {
    name: 'catalog',
    seed: 29,
    rate: 2100,
    errors: 0.02,
    median: 14,
    tail: 0.65,
    goal: 60,
    calls: [],
  },
  {
    name: 'payments',
    seed: 31,
    rate: 210,
    errors: 0.07,
    median: 210,
    tail: 0.45,
    goal: 600,
    calls: [],
  },
  {
    name: 'images',
    seed: 37,
    rate: 58,
    errors: 0.04,
    median: 520,
    tail: 0.5,
    goal: 1600,
    calls: [],
  },
];

/** The release that broke something: what it did to its service, and when. */
export const RELEASE = {
  service: 'checkout-api',
  version: '2.31',
  environment: 'production' as Environment,
  /** Minutes before the page opened. */
  minutesAgo: 55,
  /** What it added to the share of requests that fail, in percent. */
  errors: 2.1,
  /** How many times slower it made them. */
  slower: 1.5,
};
