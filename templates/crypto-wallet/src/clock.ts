/**
 * Whether the site goes by the real time. The demo stands at one moment, the
 * one its figures are from. Make this true once the wallet is yours.
 */
const IS_LIVE: boolean = false;

const MOMENT = new Date(2027, 0, 12, 14, 20);

export const now = () => (IS_LIVE ? new Date() : new Date(MOMENT));

const midnight = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

/** How many days ago `date` was: 0 today, 1 yesterday. */
export const daysAgo = (date: Date) =>
  Math.round((midnight(now()) - midnight(date)) / 86_400_000);

export function daysFromNow(days: number) {
  const date = now();
  date.setDate(date.getDate() + days);
  return date;
}
