// Where a month's events go in its grid, worked out from their days alone.
// Every day is written `2026-12-17`, a day on the wall with no time zone, so
// two of them compare as text.

/** A day in words a component can use, at noon so no offset moves it. */
export function toDate(day: string) {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(year, month - 1, date, 12);
}

export function toDay(date: Date) {
  const two = (part: number) => String(part).padStart(2, '0');
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

/** The day `count` days after `day`. */
export function addDays(day: string, count: number) {
  const date = toDate(day);
  date.setDate(date.getDate() + count);
  return toDay(date);
}

/** The first day of the month `count` months after `day`'s. */
export function addMonths(day: string, count: number) {
  const date = toDate(day);
  return toDay(new Date(date.getFullYear(), date.getMonth() + count, 1, 12));
}

export const sameMonth = (a: string, b: string) =>
  a.slice(0, 7) === b.slice(0, 7);

/** The weeks that hold `month`, each seven days, the first and last filled from the months beside it. */
export function weeksOf(month: string, weekStart: number) {
  const first = addMonths(month, 0);
  const next = addMonths(month, 1);
  let day = addDays(first, -((toDate(first).getDay() - weekStart + 7) % 7));
  const weeks: string[][] = [];
  while (day < next) {
    weeks.push(Array.from({ length: 7 }, (_, k) => addDays(day, k)));
    day = addDays(day, 7);
  }
  return weeks;
}

/** What an event's place in the grid is worked out from. */
export interface Dated {
  id: string;
  /** The day it starts, `2026-12-14`. */
  date: string;
  /** The last day it runs, for one longer than a day. */
  end?: string;
}

export const lastDay = (event: Dated) =>
  event.end && event.end > event.date ? event.end : event.date;

/** An event's piece of one day. */
export interface Segment<E extends Dated> {
  event: E;
  /** The day of the event this is, counted from 0. */
  index: number;
  /** How many days the event runs. */
  count: number;
  /** Whether the event itself starts or ends on this day. */
  starts: boolean;
  ends: boolean;
  /** Whether this is its first or its last day in this week's row. */
  rowStart: boolean;
  rowEnd: boolean;
}

const DAY = 86_400_000;
// Rounded, since a day the clocks change is an hour longer or shorter.
const daysBetween = (from: string, to: string) =>
  Math.round((toDate(to).getTime() - toDate(from).getTime()) / DAY);

/**
 * A week's events in lanes: for each day, its segments by lane, with a gap
 * where a lane is empty that day. An event keeps one lane across the week,
 * so its bar runs straight. The ones that began first go on top, and of
 * those that begin together, the longest, then the order they were given in.
 */
export function lanesOf<E extends Dated>(week: string[], events: E[]) {
  const [from, to] = [week[0], week[6]];
  const lanes: (Segment<E> | undefined)[][] = week.map(() => []);
  const here = events
    .filter(event => event.date <= to && lastDay(event) >= from)
    .sort(
      (a, b) =>
        a.date.localeCompare(b.date) || lastDay(b).localeCompare(lastDay(a))
    );
  for (const event of here) {
    const last = lastDay(event);
    const start = event.date < from ? 0 : week.indexOf(event.date);
    const stop = last > to ? 6 : week.indexOf(last);
    let lane = 0;
    while (lanes.slice(start, stop + 1).some(day => day[lane])) lane++;
    for (let k = start; k <= stop; k++) {
      lanes[k][lane] = {
        event,
        index: daysBetween(event.date, week[k]),
        count: daysBetween(event.date, last) + 1,
        starts: week[k] === event.date,
        ends: week[k] === last,
        rowStart: k === start,
        rowEnd: k === stop,
      };
    }
  }
  // A lane skipped on a day is a hole in the array; make it a value.
  return lanes.map(day => Array.from(day));
}

/** A segment on show, and whether it carries its event's words. */
export interface Piece<E extends Dated> extends Segment<E> {
  /** The first of the event's days in the week that shows, so its bar is never blank. */
  named: boolean;
}

/**
 * What of a week shows, with room for `room` lanes a day. A day with no more
 * events than `limit` shows them all, whatever lanes they're in. `folded` is
 * how many of a day's events have no room when the week is closed.
 */
export function foldWeek<E extends Dated>(
  lanes: (Segment<E> | undefined)[][],
  room: number,
  limit: number
) {
  const named = new Set<string>();
  const folded: number[] = [];
  const days = lanes.map(day => {
    const fits = day.filter(Boolean).length <= limit;
    folded.push(fits ? 0 : day.slice(limit).filter(Boolean).length);
    return (fits ? day : day.slice(0, room)).map(segment => {
      if (!segment) return undefined;
      const first = !named.has(segment.event.id);
      named.add(segment.event.id);
      return { ...segment, named: first } satisfies Piece<E>;
    });
  });
  return { days, folded };
}

interface WeekInfo {
  /** 1 for Monday to 7 for Sunday, as the days of the weekend are. */
  firstDay: number;
  weekend?: number[];
}

/** What the browser knows of a locale's week, which some don't say. */
function weekInfo(locale: string): WeekInfo | undefined {
  // Newer than TypeScript's own types, and a property in some browsers.
  const info = new Intl.Locale(locale) as Intl.Locale & {
    getWeekInfo?: () => WeekInfo;
    weekInfo?: WeekInfo;
  };
  return info.getWeekInfo?.() ?? info.weekInfo;
}

/** The day a locale's week starts on, 0 for Sunday, where the browser knows it. */
export const firstWeekday = (locale: string) =>
  (weekInfo(locale)?.firstDay ?? 7) % 7;

/** The days of a locale's weekend, 0 for Sunday. Saturday and Sunday where the browser doesn't know. */
export const weekendDays = (locale?: string) =>
  ((locale && weekInfo(locale)?.weekend) || [6, 7]).map(day => day % 7);
