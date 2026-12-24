// The figures, worked out from the shop's channels and a moment. An hour's
// visits and orders come from one list of channels, and a day's are those
// added up, each order with an amount of its own, so the tiles, the charts and
// the tables always agree. A
// real shop answers the same questions, so each function here is a query to
// replace.
import { watch, type AlertRule } from '../blocks/dashboard-panels';
import { signal, type Moments } from '../blocks/dashboard-shell';
import { between, seeded } from '../blocks/live-data';
import {
  CHANNELS,
  EMAIL,
  PRODUCTS,
  STORES,
  TROUBLE,
  type Channel,
  type Currency,
} from './shop.ts';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;

/** When shop.ts was true: the email and the trouble are counted back from here. */
const OPENED = Date.now();
const EMAILED = OPENED - EMAIL.minutesAgo * MINUTE;
const TROUBLED = OPENED - TROUBLE.minutesAgo * MINUTE;

const sum = (values: readonly number[]) =>
  values.reduce((total, value) => total + value, 0);
const round = (value: number, places = 0) =>
  Math.round(value * 10 ** places) / 10 ** places;
/** A part of a whole in percent, and 0 of nothing. */
const percent = (part: number, whole: number) =>
  whole === 0 ? 0 : (part / whole) * 100;

/** What the page shows: every store and channel, or one of them, in a currency. */
export interface Shown {
  store: string | null;
  channel: string | null;
  currency: Currency;
  /** The share of the shop's visits the stores on show have. */
  share: number;
  channels: Channel[];
}

export function shownOf(
  store: string | null,
  channel: string | null,
  currency: Currency
): Shown {
  return {
    store,
    channel,
    currency,
    share: sum(
      STORES.filter(({ id }) => store === null || id === store).map(
        own => own.share
      )
    ),
    channels: CHANNELS.filter(({ id }) => channel === null || id === channel),
  };
}

// ---------------------------------------------------------------- an hour

/** What some channels sell in an hour, at the pace of a moment. */
export interface Sales {
  visits: number;
  orders: number;
  /** In the currency on show. */
  revenue: number;
}

const lift = (time: number) =>
  time < EMAILED
    ? 1
    : 1 + EMAIL.lift * Math.exp(-(time - EMAILED) / (EMAIL.lasted * MINUTE));

/** The pace of sales as a function of time, a day's peak in its evening. */
export function salesOf({ channels, share, currency }: Shown) {
  const each = channels.map(channel => ({
    visits: signal(channel.seed, {
      base: channel.visits,
      spread: channel.visits * 0.22,
      day: channel.visits * 0.55,
    }),
    conversion: signal(channel.seed + 100, {
      base: channel.conversion,
      spread: channel.conversion * 0.14,
    }),
    order: signal(channel.seed + 200, {
      base: channel.order,
      spread: channel.order * 0.08,
    }),
  }));
  return (time: number): Sales => {
    const now = each.map(({ visits, conversion, order }) => {
      const came = visits(time) * share * lift(time);
      const orders = (came * conversion(time)) / 100;
      return {
        visits: came,
        orders,
        revenue: orders * order(time) * currency.rate,
      };
    });
    return {
      visits: sum(now.map(own => own.visits)),
      orders: sum(now.map(own => own.orders)),
      revenue: sum(now.map(own => own.revenue)),
    };
  };
}

// ---------------------------------------------------------------- a day

/** When the day a moment ends or falls in began, so midnight closes a day rather than opening an empty one. */
export const dayStart = (at: number) => Math.floor((at - 1) / DAY) * DAY;

const STEP = 10 * MINUTE;

/** What was sold between two moments, at one pace for each ten minutes, so a total never goes down. */
export function soldBetween(
  sales: (time: number) => Sales,
  from: number,
  to: number
): Sales {
  const total = { visits: 0, orders: 0, revenue: 0 };
  for (let step = Math.floor(from / STEP) * STEP; step < to; step += STEP) {
    const hours = (Math.min(step + STEP, to) - Math.max(step, from)) / HOUR;
    const pace = sales(step + STEP / 2);
    total.visits += pace.visits * hours;
    total.orders += pace.orders * hours;
    total.revenue += pace.revenue * hours;
  }
  return total;
}

/** What one channel sold from midnight to a moment: whole orders, and what each of them came to. */
function daySales(shown: Shown, channel: Channel, at: number): Sales {
  const start = dayStart(at);
  const sales = salesOf({ ...shown, channels: [channel] });
  const { visits, orders } = soldBetween(sales, start, at);
  const placed = Math.floor(orders);
  const draw = seeded(channel.seed * 7919 + start / DAY);
  const dollars = sum(
    Array.from(
      { length: placed },
      () => channel.order * between(draw, 0.4, 1.6)
    )
  );
  return {
    visits: Math.floor(visits),
    orders: placed,
    revenue: dollars * shown.currency.rate,
  };
}

const together = (sales: readonly Sales[]): Sales => ({
  visits: sum(sales.map(own => own.visits)),
  orders: sum(sales.map(own => own.orders)),
  revenue: sum(sales.map(own => own.revenue)),
});

/** The day so far, whole and by channel, and the day before up to the same time. */
export function dayOf(shown: Shown, at: number) {
  const byChannel = shown.channels.map(channel => ({
    channel: channel.id,
    ...daySales(shown, channel, at),
  }));
  return {
    byChannel,
    today: together(byChannel),
    yesterday: together(
      shown.channels.map(channel => daySales(shown, channel, at - DAY))
    ),
  };
}

export const conversionOf = ({ orders, visits }: Sales) =>
  percent(orders, visits);
export const averageOrder = ({ revenue, orders }: Sales) =>
  orders === 0 ? 0 : revenue / orders;

/** Fewer orders an hour than this say too little to compare. */
const FEW = 5;

/** How far a figure has moved from another, in percent. */
export const change = (now: number, before: number) =>
  before === 0 ? 0 : Math.round((now / before - 1) * 100);

/** The orders an hour at each moment, and a day before it. */
export function orderRows(shown: Shown, { times, labels }: Moments) {
  const sales = salesOf(shown);
  return times.map((time, k) => ({
    time: labels[k],
    now: round(sales(time).orders),
    before: round(sales(time - DAY).orders),
  }));
}

/** The day's revenue by channel, best first. */
export function channelRows(byChannel: ReturnType<typeof dayOf>['byChannel']) {
  const all = sum(byChannel.map(row => row.revenue));
  return byChannel
    .map(({ channel, revenue }) => ({
      channel,
      revenue,
      share: round(percent(revenue, all)),
    }))
    .sort((a, b) => b.revenue - a.revenue);
}

/** The email, at the chart's nearest moment, when the range holds it. */
export function emailMark({ times, labels }: Moments) {
  if (EMAILED < times[0] || EMAILED > times[times.length - 1]) return [];
  const apart = times.map(time => Math.abs(time - EMAILED));
  return [
    {
      time: labels[apart.indexOf(Math.min(...apart))],
      label: EMAIL.label,
    },
  ];
}

// ---------------------------------------------------------------- checkout

/** The share of payments that fail, in percent. */
export const failing = (() => {
  const usual = signal(301, { base: 0.4, spread: 0.18 });
  const sway = signal(302, { base: TROUBLE.share, spread: 0.12 });
  return (time: number) => usual(time) + (time >= TROUBLED ? sway(time) : 0);
})();

/** The checkout's steps, and the share that goes on from each to the next. */
const STEPS = [
  { step: 'Cart', on: 0.71 },
  { step: 'Address', on: 0.82 },
  { step: 'Payment', on: 0.93 },
];

export interface StepRow {
  step: string;
  /** How many reached it today, and the share that went on, in percent. */
  reached: number;
  on: number;
}

/** The day's checkouts, worked back from the orders they ended in. */
export function stepRows(orders: number): StepRow[] {
  let next = orders;
  return [...STEPS]
    .reverse()
    .map(({ step, on }) => {
      const reached = Math.round(next / on);
      const row = { step, reached, on: percent(next, reached) };
      next = reached;
      return row;
    })
    .reverse();
}

/** The shoppers on the site at a moment, at nine minutes a visit, and those with something in their cart. */
export function shoppersNow({ visits }: Sales) {
  const shoppers = Math.round((visits * 9) / 60);
  return { shoppers, withCart: Math.round(shoppers * 0.18) };
}

// ---------------------------------------------------------------- products

export interface ProductRow {
  name: string;
  sold: number;
  revenue: number;
  /** How many are left, and how full that leaves the shelf, in percent. */
  stock: number;
  full: number;
}

/** How far back the stock is worked out. By then every shelf was full. */
const STOCKED = 14 * DAY;

/** What each product sold in the day, and what was left of it. The stock is the whole shop's. */
export function productRows(shown: Shown, today: Sales, at: number) {
  const everywhere = salesOf(shownOf(null, null, shown.currency));
  const then = Math.max(at, OPENED - STOCKED);
  const since =
    then >= OPENED
      ? soldBetween(everywhere, OPENED, then).orders
      : -soldBetween(everywhere, then, OPENED).orders;
  return PRODUCTS.map(({ name, share, price, stock, shelf }): ProductRow => {
    const sold = Math.round(today.orders * share);
    const over = Math.round(stock - since * share);
    // A delivery fills a shelf as it empties.
    const left = Math.min(shelf, over > 0 ? over : shelf - (-over % shelf));
    return {
      name,
      sold,
      revenue: sold * price * shown.currency.rate,
      stock: left,
      full: percent(left, shelf),
    };
  });
}

// ---------------------------------------------------------------- how figures are written

/** Money in the currency on show: `$86.4K`, or `$46.90` with its cents. */
export function formatMoney(
  value: number,
  { id }: Currency,
  { exact = false } = {}
) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: id,
    ...(exact
      ? {}
      : {
          notation: 'compact',
          minimumFractionDigits: Math.abs(value) < 1000 ? 0 : 1,
          maximumFractionDigits: Math.abs(value) < 1000 ? 0 : 1,
        }),
  }).format(value);
}

/** A change with its sign, as `+6%`. */
export const signed = (value: number, unit = '') =>
  `${value < 0 ? '−' : '+'}${Math.abs(value).toLocaleString('en-US')}${unit}`;

// ---------------------------------------------------------------- alerts

export function alertRules(
  shown: Shown,
  at: number
): (AlertRule & { row: 'today' | 'checkout' })[] {
  const sales = salesOf(shown);
  return [
    {
      id: 'checkout-failing',
      row: 'checkout',
      name: 'Card payments failing',
      summary: "Over 1% of the whole shop's for 15 minutes",
      ...watch(failing, { limit: 1, hold: 15, at }),
    },
    {
      id: 'orders-down',
      row: 'today',
      name: 'Orders well below the day before',
      summary: 'Down by over 30% for 20 minutes',
      // How far below, since a rule fires on what's over its limit.
      ...watch(
        time => {
          const before = sales(time - DAY).orders;
          return before < FEW ? 0 : (1 - sales(time).orders / before) * 100;
        },
        {
          limit: 30,
          hold: 20,
          at,
          format: value => signed(-Math.round(value), '%'),
        }
      ),
    },
  ];
}
