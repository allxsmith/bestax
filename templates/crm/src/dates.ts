// Days as `2026-12-16`, read at noon UTC so no time zone moves one, and said
// the way an American office says them.
import { TODAY } from './data/seed';

const DAY = 86_400_000;
const at = (day: string) => Date.parse(`${day}T12:00:00Z`);

export const addDays = (day: string, days: number) =>
  new Date(at(day) + days * DAY).toISOString().slice(0, 10);

/** Whole days from `from` to `to`, less than zero when `to` came first. */
export const daysBetween = (from: string, to: string) =>
  Math.round((at(to) - at(from)) / DAY);

export const say = (day: string, options: Intl.DateTimeFormatOptions) =>
  new Date(at(day)).toLocaleDateString('en-US', {
    timeZone: 'UTC',
    ...options,
  });

/** The Monday of the week a day is in. */
export const mondayOf = (day: string) =>
  addDays(day, -((new Date(at(day)).getUTCDay() + 6) % 7));

/** "Dec 23", with its year once that isn't this one. */
export const shortDay = (day: string) =>
  say(day, {
    month: 'short',
    day: 'numeric',
    year: day.slice(0, 4) === TODAY.slice(0, 4) ? undefined : 'numeric',
  });

/** When something is due: "Today", "Tomorrow", "Fri", or its date. */
export function dueDay(day: string) {
  const away = daysBetween(TODAY, day);
  if (away === 0) return 'Today';
  if (away === 1) return 'Tomorrow';
  if (away > 1 && away < 7) return say(day, { weekday: 'short' });
  return shortDay(day);
}

/** The same in the middle of a line: "today", "tomorrow", "Fri". */
export const dueInLine = (day: string) =>
  dueDay(day).replace(/^T(oday|omorrow)$/, 't$1');

/** "Feb 26", with no year, for a card with no room for one. */
export const monthDay = (day: string) =>
  say(day, { month: 'short', day: 'numeric' });

/** How long ago: "Today", "Yesterday", "16 days ago". */
export function ago(day: string) {
  const days = daysBetween(day, TODAY);
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  return `${days} days ago`;
}

/** How long ago you spoke to someone, or that you haven't yet. */
export const lastSpoke = ({ last }: { last?: string }) =>
  last ? ago(last) : 'Not yet';
