// Moments to the minute, `2026-03-16T09:42`, as the outfitter's own clock had
// them. They're read as UTC and said as UTC, so no visitor's time zone moves
// one.
import { START, TODAY } from './data/seed';

const DAY = 86_400_000;
const read = (at: string) => Date.parse(`${at}:00Z`);
const write = (ms: number) => new Date(ms).toISOString().slice(0, 16);
const say = (at: string, options: Intl.DateTimeFormatOptions) =>
  new Date(read(at)).toLocaleString('en-US', { timeZone: 'UTC', ...options });

export const addMinutes = (at: string, minutes: number) =>
  write(read(at) + minutes * 60_000);

/**
 * The demo's own time: 9:51 AM when it was first opened, running as the
 * visitor's clock does, and never past the end of its one day.
 */
export function clock(started: number) {
  const minutes = Math.max(0, Math.floor((Date.now() - started) / 60_000));
  const now = addMinutes(START, Math.min(minutes, 60 * 24));
  return now.startsWith(TODAY) ? now : `${TODAY}T23:59`;
}

const dayOf = (at: string) => at.slice(0, 10);
const daysAgo = (at: string) =>
  Math.round((Date.parse(TODAY) - Date.parse(dayOf(at))) / DAY);

/** "9:42 AM" */
export const time = (at: string) =>
  say(at, { hour: 'numeric', minute: '2-digit' });
const date = (at: string) => say(at, { month: 'short', day: 'numeric' });

/** For a list: "9:42 AM" today, then "Yesterday", then "Mar 14". */
export function when(at: string) {
  const ago = daysAgo(at);
  return ago === 0 ? time(at) : ago === 1 ? 'Yesterday' : date(at);
}

/** In full, "Mar 12, 10:18 AM", or the time alone today. */
export const whenInFull = (at: string) =>
  daysAgo(at) === 0 ? time(at) : `${date(at)}, ${time(at)}`;

/** When a draft was kept: "at 9:48 AM", or "on Mar 15" once it's older. */
export const savedAt = (at: string) =>
  daysAgo(at) === 0 ? `at ${time(at)}` : `on ${date(at)}`;

/** When a snoozed one is back: "at 1:00 PM", "Tue, 8:00 AM". */
export const back = (at: string) =>
  daysAgo(at) === 0
    ? `at ${time(at)}`
    : `${say(at, { weekday: 'short' })}, ${time(at)}`;

/** A time that never breaks before its AM or PM. */
const together = (at: string) => time(at).replace(/\s/, '\u00a0');

/** A moment to come: "1:00 PM" today, "Tue, 9:00 AM" this week, then "Mar 27, 9:00 AM". */
export function momentName(at: string) {
  const ahead = -daysAgo(at);
  if (ahead === 0) return together(at);
  return ahead > 0 && ahead < 7
    ? `${say(at, { weekday: 'short' })}, ${together(at)}`
    : `${date(at)}, ${together(at)}`;
}

/** The same with its date too, "Tue, Mar 17, 9:00 AM", or "today, 1:00 PM". */
export const momentInFull = (at: string) =>
  daysAgo(at) === 0
    ? `today, ${together(at)}`
    : `${say(at, { weekday: 'short' })}, ${date(at)}, ${together(at)}`;

/** "Monday, March 16" */
export const dayInFull = (at: string) =>
  say(at, { weekday: 'long', month: 'long', day: 'numeric' });

/** The months a search can be held to, "March 2026". */
export const monthName = (month: string) =>
  say(`${month}-01T12:00`, { month: 'long', year: 'numeric' });
