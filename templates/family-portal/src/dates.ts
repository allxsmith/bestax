// Days, said the way an American office says them.
import { EVENTS, TODAY } from './data/seed';
import { addDays, at, daysBetween } from './days';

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

const weekend = (day: string) => [0, 6].includes(new Date(at(day)).getUTCDay());

/** Whether the school is shut: a weekend, or a day off on its calendar. */
export const noSchool = (day: string) =>
  weekend(day) ||
  EVENTS.some(
    ({ kind, date, end = date }) => kind === 'off' && date <= day && day <= end
  );

const and = new Intl.ListFormat('en-US', { type: 'conjunction' });

/**
 * Days as a sentence says them: "Dec 17, Dec 18, and Jan 4". Three or more in
 * a row fold into "Jan 4 to Jan 15", running on over a weekend but not over a
 * holiday.
 */
export function listDays(days: string[]) {
  const runs: string[][] = [];
  for (const day of [...new Set(days)].sort()) {
    const run = runs.at(-1);
    let next = run && addDays(run[run.length - 1], 1);
    while (next && next < day && weekend(next)) next = addDays(next, 1);
    if (run && next === day) run.push(day);
    else runs.push([day]);
  }
  // A line never breaks inside a date.
  const short = (day: string) =>
    say(day, { month: 'short', day: 'numeric' }).replace(' ', '\u00a0');
  return and.format(
    runs.flatMap(run =>
      run.length < 3
        ? run.map(short)
        : `${short(run[0])} to ${short(run[run.length - 1])}`
    )
  );
}
