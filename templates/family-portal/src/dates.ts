// Days, said the way an American office says them.
import { TODAY } from './data/seed';
import { at, daysBetween } from './days';

export { addDays, daysBetween } from './days';

export const say = (day: string, options: Intl.DateTimeFormatOptions) =>
  new Date(at(day)).toLocaleDateString('en-US', {
    timeZone: 'UTC',
    ...options,
  });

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

/** How long ago: "Today", "Yesterday", "16 days ago". */
export function ago(day: string) {
  const days = daysBetween(day, TODAY);
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  return `${days} days ago`;
}
