// What the invented shop's services write: each pattern is a line with parts
// that change, named in braces. lines.ts writes the lines themselves.
import type { LogLevel } from '../blocks/dashboard-panels';

export const SERVICES = [
  'checkout-api',
  'search',
  'catalog',
  'accounts',
  'image-worker',
] as const;

export const HOSTS = ['web-01', 'web-02', 'web-03', 'web-04'] as const;

export interface Pattern {
  level: LogLevel;
  service: (typeof SERVICES)[number];
  /** The line, with the parts that change in braces. */
  text: string;
  /** Lines a minute in production, on average. */
  rate: number;
  /** Written this much more often, at any hour, while the payment provider is slow. */
  trouble?: number;
}

/** When the payment provider went slow, in minutes before the page opened. */
export const TROUBLE = { minutesAgo: 24 };

export const ENVIRONMENTS = [
  { id: 'production', seed: 1, share: 1, isTroubled: true },
  { id: 'staging', seed: 2, share: 0.2, isTroubled: false },
] as const;
export type Environment = (typeof ENVIRONMENTS)[number];

export const PATTERNS: Pattern[] = [
  {
    level: 'error',
    service: 'checkout-api',
    text: 'payment provider timed out after {wait} ms (order {order}, attempt {attempt} of 3)',
    rate: 0.05,
    trouble: 40,
  },
  {
    level: 'error',
    service: 'checkout-api',
    text: 'order {order} failed: card declined by the issuer on try {attempt} of 3',
    rate: 0.08,
    trouble: 3,
  },
  {
    level: 'warn',
    service: 'checkout-api',
    text: 'retrying POST /charges: upstream answered 503 in {took} ms',
    rate: 0.12,
    trouble: 18,
  },
  {
    level: 'info',
    service: 'checkout-api',
    text: 'POST /v2/checkout 201 in {took} ms (cart {items} items, order {order})',
    rate: 2.6,
  },
  {
    level: 'warn',
    service: 'search',
    text: 'slow query: {took} ms for {words} (shard {shard} of 8)',
    rate: 0.5,
  },
  {
    level: 'info',
    service: 'search',
    text: 'GET /v2/search 200 in {took} ms for {words}',
    rate: 2.2,
  },
  {
    level: 'info',
    service: 'catalog',
    text: 'GET /v2/products/{product} 200 in {took} ms',
    rate: 2.9,
  },
  {
    level: 'debug',
    service: 'catalog',
    text: 'price list {shard} reloaded in {took} ms',
    rate: 1.1,
  },
  {
    level: 'info',
    service: 'accounts',
    text: 'session refreshed for user {user} (expires in 30 min)',
    rate: 1.5,
  },
  {
    level: 'warn',
    service: 'accounts',
    text: 'too many sign-ins for user {user}: asking them to wait',
    rate: 0.15,
  },
  {
    level: 'debug',
    service: 'image-worker',
    text: 'resized product {product} to {width} px in {took} ms',
    rate: 1.3,
  },
  {
    level: 'error',
    service: 'image-worker',
    text: 'could not read the image of product {product}: unexpected end of file',
    rate: 0.04,
  },
];

/** What fills each part, given a number from 0 up to 1. */
export const PARTS: Record<string, (lot: number) => string> = {
  wait: () => '5000',
  order: lot => `81-${1000 + Math.floor(lot * 9000)}`,
  attempt: lot => String(1 + Math.floor(lot * 3)),
  took: lot => String(Math.round(12 + lot * lot * 1900)),
  items: lot => String(1 + Math.floor(lot * 7)),
  words: lot =>
    ['linen shirt', 'desk lamp', 'wool socks', 'rain jacket', 'enamel mug'][
      Math.floor(lot * 5)
    ],
  shard: lot => String(1 + Math.floor(lot * 8)),
  product: lot => String(7000 + Math.floor(lot * 900)),
  user: lot => String(50000 + Math.floor(lot * 4000)),
  width: lot => ['320', '640', '1280'][Math.floor(lot * 3)],
};
