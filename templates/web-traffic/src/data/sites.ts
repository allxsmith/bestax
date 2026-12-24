// The invented sites the dashboard watches, the edge regions that serve
// them, and the paths visitors ask for. traffic.ts turns these into figures.

export const CONTENT = [
  { id: 'pages', label: 'Pages' },
  { id: 'assets', label: 'Images and assets' },
  { id: 'api', label: 'API' },
] as const;
export type Content = (typeof CONTENT)[number]['id'];

export interface EdgeRegion {
  id: string;
  name: string;
  /** How many edge sites serve it. */
  edges: number;
  /** Its share of the requests, over a whole day. */
  share: number;
  /** The hour of the day, in UTC, it's busiest at. */
  peak: number;
  /** How much further its visitors and its edges are, against the nearest. */
  slower: number;
}

export const REGIONS: EdgeRegion[] = [
  {
    id: 'north-america',
    name: 'North America',
    edges: 14,
    share: 0.38,
    peak: 20,
    slower: 1,
  },
  {
    id: 'europe',
    name: 'Europe',
    edges: 11,
    share: 0.31,
    peak: 15,
    slower: 1.1,
  },
  {
    id: 'asia-pacific',
    name: 'Asia Pacific',
    edges: 9,
    share: 0.21,
    peak: 8,
    slower: 1.35,
  },
  {
    id: 'south-america',
    name: 'South America',
    edges: 3,
    share: 0.06,
    peak: 21,
    slower: 1.5,
  },
  {
    id: 'africa',
    name: 'Africa',
    edges: 2,
    share: 0.04,
    peak: 14,
    slower: 1.7,
  },
];

export interface Path {
  path: string;
  content: Content;
  /** Seeds its figures, so each path has its own. */
  seed: number;
  /** Requests a second, on average. */
  rate: number;
  /** Kilobytes in an answer. */
  size: number;
  /** The share of requests the edge answers itself. 0 is a path it never keeps. */
  cached: number;
  /** What half of the origin's answers take at most, in milliseconds. */
  origin: number;
  /** The shares of its requests sent elsewhere, and asked for in error. */
  redirected?: number;
  mistaken?: number;
  /** The share of the origin's answers that are its own failure. */
  failed?: number;
}

export interface Site {
  id: string;
  paths: Path[];
}

export const SITES: Site[] = [
  {
    id: 'shop.example',
    paths: [
      {
        path: '/images/*',
        content: 'assets',
        seed: 3,
        rate: 148,
        size: 86,
        cached: 0.982,
        origin: 64,
        mistaken: 0.012,
      },
      {
        path: '/assets/app-4f2a.js',
        content: 'assets',
        seed: 7,
        rate: 59,
        size: 286,
        cached: 0.998,
        origin: 48,
      },
      {
        path: '/assets/site-91c0.css',
        content: 'assets',
        seed: 13,
        rate: 57,
        size: 64,
        cached: 0.998,
        origin: 44,
      },
      {
        path: '/',
        content: 'pages',
        seed: 19,
        rate: 27,
        size: 78,
        cached: 0.921,
        origin: 180,
        redirected: 0.06,
        failed: 0.004,
      },
      {
        path: '/products/*',
        content: 'pages',
        seed: 23,
        rate: 24,
        size: 74,
        cached: 0.86,
        origin: 210,
        redirected: 0.04,
        mistaken: 0.05,
        failed: 0.005,
      },
      {
        path: '/products/linen-shirt',
        content: 'pages',
        seed: 29,
        rate: 11.6,
        size: 74,
        cached: 0.884,
        origin: 210,
        failed: 0.005,
      },
      {
        path: '/api/stock',
        content: 'api',
        seed: 31,
        rate: 13.4,
        size: 2,
        cached: 0,
        origin: 38,
        failed: 0.002,
      },
      {
        path: '/api/cart',
        content: 'api',
        seed: 37,
        rate: 10.6,
        size: 9,
        cached: 0,
        origin: 74,
        mistaken: 0.03,
        failed: 0.004,
      },
      {
        path: '/search',
        content: 'pages',
        seed: 41,
        rate: 8.2,
        size: 52,
        cached: 0.31,
        origin: 260,
        failed: 0.008,
      },
      {
        path: '/sale',
        content: 'pages',
        seed: 43,
        rate: 5.1,
        size: 2,
        cached: 0.97,
        origin: 60,
        redirected: 0.98,
      },
      {
        path: '/account',
        content: 'pages',
        seed: 47,
        rate: 3.8,
        size: 48,
        cached: 0,
        origin: 190,
        redirected: 0.22,
        failed: 0.003,
      },
    ],
  },
  {
    id: 'help.shop.example',
    paths: [
      {
        path: '/assets/help-07be.js',
        content: 'assets',
        seed: 53,
        rate: 4.6,
        size: 118,
        cached: 0.997,
        origin: 42,
      },
      {
        path: '/articles/*',
        content: 'pages',
        seed: 59,
        rate: 3.9,
        size: 41,
        cached: 0.948,
        origin: 120,
        mistaken: 0.04,
        failed: 0.002,
      },
      {
        path: '/articles/returns',
        content: 'pages',
        seed: 61,
        rate: 1.7,
        size: 38,
        cached: 0.968,
        origin: 120,
      },
      {
        path: '/',
        content: 'pages',
        seed: 67,
        rate: 1.2,
        size: 36,
        cached: 0.941,
        origin: 110,
        redirected: 0.05,
      },
      {
        path: '/api/search',
        content: 'api',
        seed: 71,
        rate: 0.9,
        size: 6,
        cached: 0,
        origin: 90,
        failed: 0.003,
      },
    ],
  },
];

/** The purge that emptied a site's cache of one kind of content, which fills again as visitors ask for it. */
export const PURGE = {
  site: 'shop.example',
  content: 'assets' as Content,
  label: 'Cache purged',
  /** Minutes before the page opened. */
  minutesAgo: 18,
  /** The share of what was cached that it threw away. */
  share: 0.7,
  /** The minutes the cache takes to win back about two thirds of it. */
  refill: 25,
};
