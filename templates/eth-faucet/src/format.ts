import type { Claim } from './fittings/types.ts';

const MINUTE = 60_000;

const write = (options: Intl.DateTimeFormatOptions) => {
  const format = new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC',
    ...options,
  });
  return (date: Date) => format.format(date);
};

/** `14:20`, in UTC as every time here is. */
export const clock = write({
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});
export const clockSeconds = write({
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});
/** `Jan 12`. */
export const day = write({ month: 'short', day: 'numeric' });
/** `January 12`. */
export const longDay = write({ month: 'long', day: 'numeric' });

export const number = (value: number) =>
  value.toLocaleString('en-US', { maximumFractionDigits: 1 });

export const count = (value: number, one: string, many = `${one}s`) =>
  `${number(value)} ${value === 1 ? one : many}`;

const startOfDay = (date: Date) =>
  Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());

/** How many days after `from` the day of `to` is. */
export const daysBetween = (from: Date, to: Date) =>
  Math.round((startOfDay(to) - startOfDay(from)) / (24 * 60 * MINUTE));

/** `9 h 40 min`, or `40 min` under an hour. */
export function lasting(milliseconds: number) {
  const minutes = Math.max(1, Math.round(milliseconds / MINUTE));
  const hours = Math.floor(minutes / 60);
  if (hours === 0) return `${minutes} min`;
  return minutes % 60 ? `${hours} h ${minutes % 60} min` : `${hours} h`;
}

/** `3 min ago`, `2 h 5 min ago`, or the day once it isn't today. */
export function ago(date: Date, now: Date) {
  const days = daysBetween(date, now);
  if (days > 0) return day(date);
  // By the minutes the two show, so it agrees with the times beside it.
  const gone =
    Math.floor(now.getTime() / MINUTE) - Math.floor(date.getTime() / MINUTE);
  return gone < 1 ? 'just now' : `${lasting(gone * MINUTE)} ago`;
}

/** `09:12 tomorrow`, `00:00` today, or `January 15`. */
export function when(date: Date, now: Date) {
  const days = daysBetween(now, date);
  if (days <= 0) return clock(date);
  return days === 1 ? `${clock(date)} tomorrow` : longDay(date);
}

/** `0x7e57…cf8de4`. */
export const short = (address: string) =>
  address.length > 16 ? `${address.slice(0, 6)}…${address.slice(-6)}` : address;

/**
 * Whether it's written as an address is: 0x and 40 hex digits. An address's
 * capitals also carry a check, which takes a hashing library to read, so leave
 * that to your server.
 */
export const isAddress = (text: string) => /^0x[0-9a-f]{40}$/i.test(text);

/** Whether a claim has been asked for and hasn't ended yet. */
export const isMoving = (claim: Claim | null) =>
  claim?.state === 'sending' || claim?.state === 'in-a-block';

/** The seconds a settled claim took, or null. */
export const secondsTaken = (claim: Claim) =>
  claim.state === 'settled' && claim.settledAt
    ? Math.round((claim.settledAt.getTime() - claim.askedAt.getTime()) / 1000)
    : null;
