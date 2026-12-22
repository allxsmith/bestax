/**
 * Money, held in a currency's smallest unit (cents) as a whole number, so
 * adding up a cart never meets a rounding error, and written out for the
 * reader's eye only here.
 */

export interface MoneyOptions {
  /** An ISO 4217 code. */
  currency?: string;
  /** A BCP 47 tag, such as `en-GB`. */
  locale?: string;
  /**
   * `auto` leaves the cents off a whole amount ("$128"), the way a price tag
   * reads. `always` keeps them ("$128.00"), the way a total reads.
   */
  cents?: 'auto' | 'always';
}

interface Formats {
  /** The currency's smallest units in one of it: 100 for dollars, 1 for yen. */
  scale: number;
  full: Intl.NumberFormat;
  whole: Intl.NumberFormat;
}

const formats = new Map<string, Formats>();

function formatsFor(locale: string, currency: string): Formats {
  const key = `${locale}|${currency}`;
  let found = formats.get(key);
  if (!found) {
    const full = new Intl.NumberFormat(locale, { style: 'currency', currency });
    const digits = full.resolvedOptions().maximumFractionDigits ?? 2;
    found = {
      scale: 10 ** digits,
      full,
      whole: new Intl.NumberFormat(locale, {
        style: 'currency',
        currency,
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      }),
    };
    formats.set(key, found);
  }
  return found;
}

/** Write `amount`, in the currency's smallest unit, as a price. */
export function formatMoney(
  amount: number,
  { currency = 'USD', locale = 'en-US', cents = 'auto' }: MoneyOptions = {}
): string {
  const { scale, full, whole } = formatsFor(locale, currency);
  const format = cents === 'auto' && amount % scale === 0 ? whole : full;
  return format.format(amount / scale);
}
