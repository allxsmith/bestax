/**
 * What a gift is, and the sums, dates and words that go with one. Money is
 * counted in whole cents, so a fee added to a gift never drifts.
 */

/** A gift made one time, or on the same day of every month. */
export type Often = 'once' | 'month';

/** One of the amounts the form offers. */
export interface GiftAmount {
  /** In whole dollars. */
  dollars: number;
  /** What it does, as "Plants a street tree every three months". */
  does: string;
  /** A Font Awesome icon's name beside what it does. */
  icon?: string;
  /** Marks it "Most given". */
  popular?: boolean;
}

/** Someone a gift is given for, who gets a card about it. */
export interface Tribute {
  kind: 'honor' | 'memory';
  name: string;
  /** Where the card goes. */
  email: string;
}

export interface Donation {
  /** The receipt's number, made when the gift is. */
  receipt: string;
  often: Often;
  /** The gift, the card fee added to it, and the two together, in cents. */
  gift: number;
  fee: number;
  total: number;
  toward: string;
  tribute: Tribute | null;
  firstName: string;
  lastName: string;
  email: string;
  /** Whether they asked for the newsletter. */
  newsletter: boolean;
  /** The last four digits of the demo card, all that's kept of it. */
  cardEnding: string;
  date: Date;
}

/** `$20.60` from 2060, and `$20` with `short` when there are no cents. */
export const formatCents = (cents: number, short = false) =>
  (cents / 100).toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: short && cents % 100 === 0 ? 0 : 2,
  });

/** The cents in a typed amount, such as `25`, `$1,250` or `7.50`, or null. */
export function parseAmount(typed: string): number | null {
  const plain = typed.trim().replace(/^\$\s*/, '');
  if (!/^(\d{1,7}|\d{1,3}(,\d{3}){1,2})(\.\d{1,2})?$/.test(plain)) return null;
  return Math.round(Number(plain.replace(/,/g, '')) * 100);
}

/** What a card takes from a gift, in cents, at `percent` of it. */
export const cardFee = (gift: number, percent: number) =>
  Math.round((gift * percent) / 100);

/**
 * The same day next month, or that month's last day when it has no such day,
 * as January 31 gives February 28.
 */
export function monthAfter(date: Date): Date {
  const last = new Date(date.getFullYear(), date.getMonth() + 2, 0).getDate();
  return new Date(
    date.getFullYear(),
    date.getMonth() + 1,
    Math.min(date.getDate(), last)
  );
}

/** "December 16, 2026". */
export const formatDate = (date: Date) =>
  date.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

const SUFFIX = { one: 'st', two: 'nd', few: 'rd', other: 'th' } as Record<
  string,
  string
>;

/** "16th", from a day of the month. */
export const ordinal = (day: number) =>
  `${day}${SUFFIX[new Intl.PluralRules('en-US', { type: 'ordinal' }).select(day)]}`;

/** A receipt's number: the prefix, the year and five digits, `RW-26-04812`. */
export const receiptNumber = (prefix: string, date: Date) =>
  `${prefix}-${String(date.getFullYear()).slice(-2)}-${String(
    Math.floor(Math.random() * 100_000)
  ).padStart(5, '0')}`;

/** A receipt's lines, for the page and for the file. */
export function receiptRows(
  donation: Donation,
  taxId?: string
): [label: string, value: string][] {
  const { often, tribute, date } = donation;
  const rows: [string, string][] = [
    ['Receipt', donation.receipt],
    ['Date', formatDate(date)],
    [
      'Amount',
      `${formatCents(donation.total)}${often === 'month' ? ' a month' : ''}`,
    ],
    ['Toward', donation.toward],
  ];
  if (tribute)
    rows.push([
      tribute.kind === 'honor' ? 'In honor of' : 'In memory of',
      tribute.name,
    ]);
  if (often === 'month') rows.push(['Next gift', formatDate(monthAfter(date))]);
  if (taxId) rows.push(['Tax ID', taxId]);
  return rows;
}
