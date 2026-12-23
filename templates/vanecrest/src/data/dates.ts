// Dates counted from the day the page is opened, so no market is ever out of
// date: day 0 is today, a day to come is above it and one gone by below.
const OPENED = new Date();
const DAY_MS = 86_400_000;

/** The day the page was opened, as a count of days, to date what is saved. */
export const TODAY = Math.round(
  Date.UTC(OPENED.getFullYear(), OPENED.getMonth(), OPENED.getDate()) / DAY_MS
);

/**
 * The moment `days` from when the page was opened: whole days by the calendar,
 * since a day the clocks change isn't 24 hours long, and the rest by the clock.
 */
export const moment = (days: number) => {
  const whole = Math.trunc(days);
  const date = new Date(OPENED);
  date.setDate(date.getDate() + whole);
  return new Date(date.getTime() + (days - whole) * DAY_MS);
};

const written = (date: Date, options: Intl.DateTimeFormatOptions) =>
  date.toLocaleDateString('en-US', options);

/** "Jan 9" */
export const shortDate = (days: number) =>
  written(moment(days), { month: 'short', day: 'numeric' });

/** "January 9, 2027" */
export const longDate = (days: number) =>
  written(moment(days), { month: 'long', day: 'numeric', year: 'numeric' });

/** "Jan 9, 3:15 PM" */
export const dateAndTime = (days: number) =>
  `${shortDate(days)}, ${moment(days).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  })}`;

/** "Jan 9, 3 PM" */
export const dateAndHour = (days: number) =>
  `${shortDate(days)}, ${moment(days).toLocaleTimeString('en-US', { hour: 'numeric' })}`;

/** How far off a day to come is: "In 3 hours", "12 days". */
export function until(days: number): string {
  if (days < 1) return `In ${Math.max(1, Math.round(days * 24))} hours`;
  const whole = Math.round(days);
  return whole === 1 ? '1 day' : `${whole} days`;
}

/** How long ago something was: "just now", "40s ago", "2m ago", "3h ago". */
export function ago(minutes: number): string {
  const seconds = Math.round(minutes * 60);
  if (seconds < 3) return 'just now';
  if (seconds < 60) return `${seconds}s ago`;
  if (minutes < 60) return `${Math.round(minutes)}m ago`;
  const hours = Math.round(minutes / 60);
  return hours < 24 ? `${hours}h ago` : `${Math.round(hours / 24)}d ago`;
}
