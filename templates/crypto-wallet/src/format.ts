import { grouped } from './amount.ts';
import { daysAgo, now } from './clock.ts';
import type { Amount, Grant, Holding } from './wallet/types.ts';

const MONEY = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
});
const DAY = new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric' });
const DAY_AND_YEAR = new Intl.DateTimeFormat('en-US', { dateStyle: 'long' });
const TIME = new Intl.DateTimeFormat('en-US', {
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

export const money = (value: number) => MONEY.format(value);
export const timeOf = (date: Date) => TIME.format(date);
export const monthOf = (date: Date) =>
  date.toLocaleDateString('en-US', { month: 'long' });

export const coins = (amount: Amount, symbol: string) =>
  `${grouped(amount)} ${symbol}`;

/** What `amount` of a coin is worth, or nothing when it has no price. */
export const worthOf = (
  amount: Amount,
  holding: Pick<Holding, 'price'> | undefined
) =>
  holding?.price === undefined ? undefined : Number(amount) * holding.price;

/** "January 9", with the year when it's another one and long ago. */
export function dayOf(date: Date) {
  const isFar = Math.abs(daysAgo(date)) > 180;
  return (
    isFar && date.getFullYear() !== now().getFullYear() ? DAY_AND_YEAR : DAY
  ).format(date);
}

/** "Today", "Yesterday" or the date. */
export const dayWords = (date: Date) =>
  ['Today', 'Yesterday'][daysAgo(date)] ?? dayOf(date);

export const times = (count: number) =>
  ['never', 'once', 'twice'][count] ?? `${count} times`;

/** "Used 4 times, last today". */
export function usedWords({ uses = 0, lastUsed }: Grant) {
  if (!uses || !lastUsed) return 'Not used yet';
  const ago = daysAgo(lastUsed);
  if (ago > 30) return `Not used since ${dayOf(lastUsed)}`;
  const when = ago < 2 ? dayWords(lastUsed).toLowerCase() : dayOf(lastUsed);
  return uses === 1
    ? `Used once, ${ago < 2 ? when : `on ${when}`}`
    : `Used ${times(uses)}, last ${when}`;
}

/** "Up to 500 more OATM". */
export function limitWords(
  { limit, symbol }: Grant,
  holding: Holding | undefined
) {
  if (limit === 'none')
    return holding
      ? `No limit, so all ${coins(holding.amount, symbol)}`
      : `No limit on ${symbol}`;
  return `Up to ${grouped(limit)} more ${symbol}`;
}

export const untilWords = ({ until, every }: Grant) =>
  until
    ? `Ends ${dayOf(until)}`
    : every
      ? 'Fills up each month'
      : 'No end date';
