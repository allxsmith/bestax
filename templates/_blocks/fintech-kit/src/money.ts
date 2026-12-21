// Money and dates as a bank writes them.

/** Dollars and cents: $1,286.40. A minus sign, not a hyphen, for a debit. */
export function money(amount: number, { sign = false } = {}): string {
  const text = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(Math.abs(amount));
  if (amount < 0) return `\u2212${text}`;
  return sign && amount > 0 ? `+${text}` : text;
}

/** Whole dollars: $3,000. */
export const dollars = (amount: number): string =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount);

/** A YYYY-MM-DD day as "Dec 19". */
export const shortDay = (date: string): string =>
  new Date(`${date}T12:00:00Z`).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });

/** The last four digits of an account or a card, after two dots: ••0003. */
export const ending = (digits: string): string =>
  `\u2022\u2022${digits.slice(-4)}`;
