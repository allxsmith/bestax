// The tax page's three years, all invented: the shares sold and what they had
// cost, the dividends paid and the shares the card bought. Sales since the demo
// was first opened are the account's own. The rest is counted from the year it
// was, so a year that's over never changes.
import { marketYear, todaysDate } from './days';
import type { Trade } from './seed';
import { INDEX } from './stocks';

export interface Sale {
  symbol: string;
  shares: number;
  /** The day it was sold: "2026-12-02". */
  date: string;
  soldFor: number;
  cost: number;
}

export interface Dividend {
  symbol: string;
  date: string;
  amount: number;
}

export interface CardShare {
  symbol: string;
  date: string;
  shares: number;
  /** What the shares were worth on that day. */
  worth: number;
}

export interface TaxYear {
  year: number;
  /** A trade could still land in it, so its figures aren't final. */
  isOpen: boolean;
  sales: Sale[];
  dividends: Dividend[];
  rewards: CardShare[];
}

const cents = (value: number) => Math.round(value * 100) / 100;
const total = (list: number[]) =>
  cents(list.reduce((sum, value) => sum + value, 0));

export const soldFor = ({ sales }: TaxYear) =>
  total(sales.map(sale => sale.soldFor));
export const costOf = ({ sales }: TaxYear) =>
  total(sales.map(sale => sale.cost));
export const dividendsOf = ({ dividends }: TaxYear) =>
  total(dividends.map(({ amount }) => amount));
/** What each quarter's dividends came to, or nothing before its pay day. */
export const byQuarter = ({ year, isOpen, dividends }: TaxYear) =>
  PAY_DAYS.map(([month], at) => {
    const paid = dividends.filter(({ date }) => date.slice(5, 7) === month);
    return {
      quarter: `Q${at + 1}`,
      paid:
        isOpen &&
        !paid.length &&
        `${year}-${PAY_DAYS[at].join('-')}` > todaysDate()
          ? null
          : total(paid.map(({ amount }) => amount)),
    };
  });

/** The month and day each quarter's dividends are paid. */
const PAY_DAYS = [
  ['03', '16'],
  ['06', '15'],
  ['09', '15'],
  ['12', '15'],
] as const;

/** Each quarter's dividends, by how many years before the demo's first. */
const PAID: Record<string, number[]>[] = [
  { BMDX: [7.9, 8.1, 8.3, 8.6], PLQF: [5.9, 5.9, 6.1, 6.1] },
  { BMDX: [6.2, 6.8, 7.1, 7.6], PLQF: [5.6, 5.6, 5.8, 5.8] },
  { BMDX: [3.1, 3.9, 4.6, 5.4], PLQF: [0, 0, 5.4, 5.5] },
];

const QUARTER_ENDS = ['03-31', '06-30', '09-30', '12-31'];
/** What the card's rewards came to each quarter: the shares, and their worth. */
const PLANTED: [shares: number, worth: number][][] = [
  [
    [0.089, 33.08],
    [0.1015, 38.81],
    [0.1118, 44.04],
    [0.0951, 38.96],
  ],
  [
    [0.061, 20.9],
    [0.072, 25.4],
    [0.0777, 28.2],
    [0.0803, 29.8],
  ],
  [
    [0, 0],
    [0, 0],
    [0.0402, 13.1],
    [0.0562, 18.7],
  ],
];

/** What was sold in the years before the demo's first. */
const SOLD: Record<number, (Omit<Sale, 'date'> & { day: string })[]> = {
  1: [
    { symbol: 'OLSW', shares: 2, day: '05-12', soldFor: 588.4, cost: 541.2 },
    { symbol: 'TZBT', shares: 40, day: '10-06', soldFor: 372, cost: 418.8 },
  ],
  2: [
    { symbol: 'SNML', shares: 12, day: '08-19', soldFor: 511.2, cost: 478.8 },
  ],
};

/** The three years, the latest first, from the account's own trades. */
export function taxYears(
  trades: Pick<
    Trade,
    'symbol' | 'side' | 'shares' | 'price' | 'date' | 'cost'
  >[],
  since: number,
  /** Whether the account has the invented years and earnings behind it. */
  hasPast: boolean
): TaxYear[] {
  const today = todaysDate();
  const now = marketYear();
  const sold: Sale[] = trades
    .filter(({ side }) => side === 'sell')
    .map(({ symbol, shares, price, date, cost = 0 }) => ({
      symbol,
      shares,
      date,
      soldFor: cents(shares * price),
      cost: cents(cost),
    }));
  const newest = (a: { date: string }, b: { date: string }) =>
    b.date.localeCompare(a.date);
  const years = [now, now - 1, now - 2].filter(
    year => hasPast || year === now || year >= since
  );
  return years.map(year => {
    // A year after the demo's first pays what its first did.
    const ago = Math.max(0, since - year);
    const paid = (date: string, amount: number) => amount > 0 && date <= today;
    return {
      year,
      isOpen: year === now,
      sales: [
        ...sold.filter(({ date }) => date.startsWith(`${year}-`)),
        ...((hasPast && SOLD[ago]) || []).map(({ day, ...sale }) => ({
          ...sale,
          date: `${year}-${day}`,
        })),
      ].sort(newest),
      dividends: Object.entries((hasPast && PAID[ago]) || {})
        .flatMap(([symbol, amounts]) =>
          amounts.map((amount, quarter) => ({
            symbol,
            date: `${year}-${PAY_DAYS[quarter].join('-')}`,
            amount,
          }))
        )
        .filter(({ date, amount }) => paid(date, amount))
        .sort(newest),
      rewards: ((hasPast && PLANTED[ago]) || [])
        .map(([shares, worth], quarter) => ({
          symbol: INDEX.symbol,
          shares,
          date: `${year}-${QUARTER_ENDS[quarter]}`,
          worth,
        }))
        .filter(({ date, worth }) => paid(date, worth))
        .sort(newest),
    };
  });
}

const CELL = /[",\n]/;
const csv = (rows: (string | number)[][]) =>
  `${rows
    .map(row =>
      row
        .map(cell =>
          CELL.test(String(cell))
            ? `"${String(cell).replaceAll('"', '""')}"`
            : cell
        )
        .join(',')
    )
    .join('\n')}\n`;

const NOTE =
  'Demo figures from Oakfurrow, an invented brokerage. Not a tax form.';

/** A year's papers, each with its rows as a small CSV. */
export const PAPERS = [
  {
    id: 'sales',
    title: 'Sales and what they cost',
    text: 'Each sale, its cost and the difference',
    count: ({ sales }: TaxYear) => sales.length,
    csv: ({ sales }: TaxYear) =>
      csv([
        [NOTE],
        ['Sold', 'Stock', 'Shares', 'Sold for', 'Cost', 'Gain or loss'],
        ...sales.map(({ date, symbol, shares, soldFor: got, cost }) => [
          date,
          symbol,
          shares,
          got.toFixed(2),
          cost.toFixed(2),
          (got - cost).toFixed(2),
        ]),
      ]),
  },
  {
    id: 'dividends',
    title: 'Dividends',
    text: 'What each company and fund paid',
    count: ({ dividends }: TaxYear) => dividends.length,
    csv: ({ dividends }: TaxYear) =>
      csv([
        [NOTE],
        ['Paid', 'Stock', 'Dollars'],
        ...dividends.map(({ date, symbol, amount }) => [
          date,
          symbol,
          amount.toFixed(2),
        ]),
      ]),
  },
  {
    id: 'rewards',
    title: 'Card rewards',
    text: 'Shares the card bought each quarter, and their worth',
    count: ({ rewards }: TaxYear) => rewards.length,
    csv: ({ rewards }: TaxYear) =>
      csv([
        [NOTE],
        ['Quarter to', 'Stock', 'Shares', 'Worth that day'],
        ...rewards.map(({ date, symbol, shares, worth }) => [
          date,
          symbol,
          shares,
          worth.toFixed(2),
        ]),
      ]),
  },
];
