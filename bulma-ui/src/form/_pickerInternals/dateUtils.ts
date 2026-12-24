import { DateGranularity, DayOfWeek } from './pickerTypes';

export interface CalendarCell {
  date: Date;
  inCurrentMonth: boolean;
  isToday: boolean;
}

export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function isSameMonth(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();
}

export function isBefore(a: Date, b: Date): boolean {
  return a.getTime() < b.getTime();
}

export function isAfter(a: Date, b: Date): boolean {
  return a.getTime() > b.getTime();
}

export function isWithin(d: Date, min?: Date, max?: Date): boolean {
  if (min && isBefore(d, min)) return false;
  if (max && isAfter(d, max)) return false;
  return true;
}

// The boundaries build on `makeDate` (below), so a date in years 0–99 keeps
// its year.

export function startOfDay(d: Date): Date {
  return makeDate(d.getFullYear(), d.getMonth(), d.getDate());
}

export function endOfDay(d: Date): Date {
  const r = makeDate(d.getFullYear(), d.getMonth(), d.getDate());
  r.setHours(23, 59, 59, 999);
  return r;
}

export function startOfMonth(d: Date): Date {
  return makeDate(d.getFullYear(), d.getMonth());
}

export function endOfMonth(d: Date): Date {
  // Day 0 of the next month is this month's last day.
  const r = makeDate(d.getFullYear(), d.getMonth() + 1, 0);
  r.setHours(23, 59, 59, 999);
  return r;
}

/**
 * Local midnight on `year`-`month`-`day` (`month` from 0), like the
 * `Date(y, m, d)` constructor except that years 0–99 stay as given rather than
 * turning into 1900–1999.
 */
export function makeDate(year: number, month = 0, day = 1): Date {
  const d = new Date(2000, 0, 1);
  d.setFullYear(year, month, day);
  return d;
}

/**
 * The earliest year the pickers accept. HTML's date, month and datetime-local
 * inputs hold no year below 1, so the calendar, typing and parsing stop there
 * too.
 */
export const FIRST_YEAR = 1;

/**
 * The lower bound a picker applies: `min`, raised to local midnight on
 * 1 January of {@link FIRST_YEAR} when it is earlier or absent. A `min` in
 * range comes back as the same object.
 */
export function floorMin(min?: Date): Date {
  const floor = makeDate(FIRST_YEAR);
  return min && min.getTime() >= floor.getTime() ? min : floor;
}

/**
 * The first day of the week containing `d`, at `d`'s time of day, where the
 * week starts on `firstDayOfWeek`.
 */
export function startOfWeek(d: Date, firstDayOfWeek: DayOfWeek = 0): Date {
  return addDays(d, -((d.getDay() - firstDayOfWeek + 7) % 7));
}

/**
 * First instant of the day, week, month, quarter or year containing `d`. A
 * week starts on `firstDayOfWeek`, which the other units ignore. Works by
 * setters on a copy rather than the `Date(y, m, d)` constructor, which reads
 * years 0–99 as 1900–1999: segmented typing passes through such years on the
 * way to a four-digit one.
 */
export function startOfPeriod(
  d: Date,
  granularity: DateGranularity,
  firstDayOfWeek: DayOfWeek = 0
): Date {
  const r =
    granularity === 'week' ? startOfWeek(d, firstDayOfWeek) : new Date(d);
  if (granularity === 'year') r.setMonth(0, 1);
  else if (granularity === 'quarter')
    r.setMonth(r.getMonth() - (r.getMonth() % 3), 1);
  else if (granularity === 'month') r.setDate(1);
  r.setHours(0, 0, 0, 0);
  return r;
}

/** Last instant of the day, week, month, quarter or year containing `d`. */
export function endOfPeriod(
  d: Date,
  granularity: DateGranularity,
  firstDayOfWeek: DayOfWeek = 0
): Date {
  const r =
    granularity === 'week'
      ? addDays(startOfWeek(d, firstDayOfWeek), 6)
      : new Date(d);
  if (granularity === 'year') r.setMonth(11, 31);
  // Day 0 of the month after is the last day of the month before it.
  else if (granularity === 'quarter')
    r.setMonth(r.getMonth() - (r.getMonth() % 3) + 3, 0);
  else if (granularity === 'month') r.setMonth(r.getMonth() + 1, 0);
  r.setHours(23, 59, 59, 999);
  return r;
}

/**
 * A list of picked days, weeks, months, quarters or years as a calendar holds
 * it: the first day of each, at local midnight, once each and earliest first.
 * Anything that isn't a date is left out.
 */
export function pickedPeriods(
  dates: readonly (Date | null)[],
  granularity: DateGranularity = 'day',
  firstDayOfWeek: DayOfWeek = 0
): Date[] {
  const byTime = new Map<number, Date>();
  for (const d of dates) {
    if (!(d instanceof Date) || Number.isNaN(d.getTime())) continue;
    const start = startOfPeriod(d, granularity, firstDayOfWeek);
    byTime.set(start.getTime(), start);
  }
  return [...byTime.values()].sort((a, b) => a.getTime() - b.getTime());
}

/**
 * The list {@link pickedPeriods} gives after a pick of `day`, itself the first
 * day of its period: without it when the list has it, and with it when not.
 */
export function togglePicked(picked: readonly Date[], day: Date): Date[] {
  const time = day.getTime();
  const rest = picked.filter(d => d.getTime() !== time);
  return rest.length < picked.length ? rest : pickedPeriods([...picked, day]);
}

/** A week's place in a numbering of weeks: the year it counts in, and its number there. */
export interface WeekOfYear {
  year: number;
  week: number;
}

/**
 * A calendar day as a count of days, which no clock change stretches or
 * shrinks. Set by `setUTCFullYear`, so a year below 100 stays as given.
 */
function dayCount(d: Date): number {
  const utc = new Date(0);
  utc.setUTCFullYear(d.getFullYear(), d.getMonth(), d.getDate());
  return utc.getTime() / 86400000;
}

/**
 * The number of the week containing `d`, and the year that week counts in,
 * where the week starts on `firstDayOfWeek`. A week that starts on Monday is
 * numbered as ISO 8601 numbers it: week 1 is the one holding 4 January, so
 * the days around the new year can count in the year before or after their
 * own. Any other week counts from the one holding 1 January, as calendars
 * that start the week on Sunday or Saturday do.
 */
export function weekOfYear(d: Date, firstDayOfWeek: DayOfWeek = 0): WeekOfYear {
  // How many of a week's days the new year needs for it to be week 1.
  const minimalDays = firstDayOfWeek === 1 ? 4 : 1;
  const start = startOfWeek(d, firstDayOfWeek);
  // The week counts in the year its deciding day falls in: its Thursday in
  // ISO's numbering, and elsewhere its last day.
  const year = addDays(start, 7 - minimalDays).getFullYear();
  const first = startOfWeek(makeDate(year, 0, minimalDays), firstDayOfWeek);
  return { year, week: (dayCount(start) - dayCount(first)) / 7 + 1 };
}

/** The rules that make a single calendar day unselectable. */
export interface DayConstraints {
  min?: Date;
  max?: Date;
  shouldDisableDate?: (d: Date) => boolean;
  unselectableDates?: Date[];
}

/**
 * Whether the day `d` falls outside `[min, max]` or is blocked by
 * `shouldDisableDate` / `unselectableDates`. This is the day grid's rule for a
 * disabled cell. `min` counts as its whole day, so one with a time of day, as
 * `new Date()` has, still leaves its own day selectable.
 */
export function isDayUnselectable(d: Date, c: DayConstraints): boolean {
  if (!isWithin(d, c.min && startOfDay(c.min), c.max)) return true;
  if (c.shouldDisableDate?.(d)) return true;
  if (c.unselectableDates?.some(u => isSameDay(u, d))) return true;
  return false;
}

/**
 * Whether every day of the week, month, quarter or year containing `d` is
 * unselectable, so the period as a whole can't be picked. Walks the period's
 * days and stops at the first selectable one. `min` and `max` count whole
 * days here, so a `min` of 3pm on a month's last day leaves that day, and so
 * its month, selectable. A week starts on `firstDayOfWeek`.
 */
export function isPeriodUnselectable(
  d: Date,
  granularity: DateGranularity,
  c: DayConstraints,
  firstDayOfWeek: DayOfWeek = 0
): boolean {
  const days: DayConstraints = {
    ...c,
    min: c.min && startOfDay(c.min),
    max: c.max && endOfDay(c.max),
  };
  const start = startOfPeriod(d, granularity, firstDayOfWeek);
  const end = endOfPeriod(d, granularity, firstDayOfWeek).getTime();
  // A period wholly outside the bounds needs no walk.
  if (days.min && end < days.min.getTime()) return true;
  if (days.max && start.getTime() > days.max.getTime()) return true;
  for (let day = start; day.getTime() <= end; day = addDays(day, 1)) {
    if (!isDayUnselectable(day, days)) return false;
  }
  return true;
}

/**
 * Whether a calendar can't pick the day, week, month, quarter or year that
 * `d` falls in, as its cell shows: a day is judged at midnight, and any other
 * period by {@link isPeriodUnselectable}. A value that isn't a date can't be
 * picked either.
 */
export function isPickRuledOut(
  d: Date,
  granularity: DateGranularity,
  c: DayConstraints,
  firstDayOfWeek: DayOfWeek = 0
): boolean {
  if (!(d instanceof Date) || Number.isNaN(d.getTime())) return true;
  const bounded = { ...c, min: floorMin(c.min) };
  return granularity === 'day'
    ? isDayUnselectable(startOfDay(d), bounded)
    : isPeriodUnselectable(d, granularity, bounded, firstDayOfWeek);
}

/**
 * The most days, or weeks, months, quarters or years, {@link canCloseRange}
 * walks between a range's ends, about eleven years of days. A span it would
 * have to walk further is refused, so the check stays cheap enough to run on
 * every pointer move over the calendar.
 */
export const RANGE_WALK_LIMIT = 4000;

/**
 * Whether `end` can close a range of days, or of weeks, months, quarters or
 * years, that opens on `start`: it falls in `start`'s unit or later, and,
 * unless `allowDisabled`, no unit between the two is one that
 * `shouldDisableDate` or `unselectableDates` disables, which past a day is
 * one with every day disabled. Checking that walks the units between, so with
 * either rule set and `allowDisabled` off, an `end` more than
 * {@link RANGE_WALK_LIMIT} units after `start` is refused. The ends' own
 * constraints, `min` and `max` among them, are the caller's to check. Bounds
 * can't fall between two units inside them, so they are not walked.
 */
export function canCloseRange(
  start: Date,
  end: Date,
  c: DayConstraints,
  allowDisabled = false,
  granularity: DateGranularity = 'day',
  firstDayOfWeek: DayOfWeek = 0
): boolean {
  const first = startOfPeriod(start, granularity, firstDayOfWeek);
  const last = startOfPeriod(end, granularity, firstDayOfWeek).getTime();
  if (last < first.getTime()) return false;
  if (allowDisabled) return true;
  const blocks: DayConstraints = {
    shouldDisableDate: c.shouldDisableDate,
    unselectableDates: c.unselectableDates,
  };
  if (!blocks.shouldDisableDate && !blocks.unselectableDates?.length) {
    return true;
  }
  const next = (d: Date) =>
    startOfDay(addDays(endOfPeriod(d, granularity, firstDayOfWeek), 1));
  for (
    let d = next(first), walked = 1;
    d.getTime() < last;
    d = next(d), walked++
  ) {
    if (
      walked >= RANGE_WALK_LIMIT ||
      isPeriodUnselectable(d, granularity, blocks, firstDayOfWeek)
    ) {
      return false;
    }
  }
  return true;
}

export function addDays(d: Date, n: number): Date {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

export function addMonths(d: Date, n: number): Date {
  const r = new Date(d);
  const day = r.getDate();
  r.setDate(1);
  r.setMonth(r.getMonth() + n);
  // Clamp day to last day of new month if original day is out of range.
  const lastDay = makeDate(r.getFullYear(), r.getMonth() + 1, 0).getDate();
  r.setDate(Math.min(day, lastDay));
  return r;
}

/** A month's place in a count of months, for comparing and subtracting months. */
export const monthIndex = (d: Date): number =>
  d.getFullYear() * 12 + d.getMonth();

/** The first day of the month at a {@link monthIndex}. */
export const monthFromIndex = (index: number): Date =>
  makeDate(Math.floor(index / 12), index % 12);

/**
 * How many months a calendar shows side by side for `monthsToShow`: its whole
 * part, or one when it's less than two or not a finite number.
 */
export const pageMonthCount = (monthsToShow: number): number =>
  monthsToShow > 1 && Number.isFinite(monthsToShow)
    ? Math.floor(monthsToShow)
    : 1;

/**
 * The first month of a page of `count` months starting at month `first`, a
 * {@link monthIndex}, kept inside `min` and `max` where they leave room for a
 * whole page. `min` wins when they don't. An invalid `max` counts as none, as
 * the calendar's days read it.
 */
export function fitPage(
  first: number,
  count: number,
  min: Date,
  max?: Date
): number {
  const top = max ? monthIndex(max) : NaN;
  const last = Number.isFinite(top) ? top - (count - 1) : first;
  return Math.max(monthIndex(min), Math.min(first, last));
}

/**
 * The first month of the page of `count` months that holds `day`, when the
 * page on show starts at month `first`: that page while `day` is on it, else
 * one with `day`'s month in `place`, or with no `place` first when it comes
 * after and last when it comes before, as a calendar's keys turn it, kept
 * inside `min` and `max` as {@link fitPage} keeps it.
 */
export function pageHolding(
  day: Date,
  first: number,
  count: number,
  min: Date,
  max?: Date,
  place?: 'first' | 'last'
): number {
  const target = monthIndex(day);
  if (target >= first && target < first + count) return first;
  const last = place ? place === 'last' : target < first;
  return fitPage(last ? target - (count - 1) : target, count, min, max);
}

export function addYears(d: Date, n: number): Date {
  return addMonths(d, n * 12);
}

export function addHours(d: Date, n: number): Date {
  const r = new Date(d);
  r.setHours(r.getHours() + n);
  return r;
}

export function addMinutes(d: Date, n: number): Date {
  const r = new Date(d);
  r.setMinutes(r.getMinutes() + n);
  return r;
}

export function addSeconds(d: Date, n: number): Date {
  const r = new Date(d);
  r.setSeconds(r.getSeconds() + n);
  return r;
}

/**
 * A copy of `d` with the given parts of its time of day set and the rest
 * left as they are. A time started from the clock rather than from a value
 * should pass the seconds its picker does not show, and the milliseconds,
 * as `0`, or it keeps the ones the clock had.
 */
export function setTimeOfDay(
  d: Date,
  parts: {
    hours?: number;
    minutes?: number;
    seconds?: number;
    milliseconds?: number;
  }
): Date {
  const r = new Date(d);
  if (parts.hours !== undefined) r.setHours(parts.hours);
  if (parts.minutes !== undefined) r.setMinutes(parts.minutes);
  if (parts.seconds !== undefined) r.setSeconds(parts.seconds);
  if (parts.milliseconds !== undefined) r.setMilliseconds(parts.milliseconds);
  return r;
}

export function getTimeOfDay(d: Date): {
  hours: number;
  minutes: number;
  seconds: number;
} {
  return {
    hours: d.getHours(),
    minutes: d.getMinutes(),
    seconds: d.getSeconds(),
  };
}

/**
 * A time of day as a count from midnight, for ordering two times whatever
 * days they are on: in seconds, or in minutes for a picker that shows none.
 */
export function timeOfDayCount(d: Date, withSeconds: boolean): number {
  const minutes = d.getHours() * 60 + d.getMinutes();
  return withSeconds ? minutes * 60 + d.getSeconds() : minutes;
}

/**
 * A date and time as a count of the smallest unit a picker shows, for
 * ordering two of them: in seconds, or in minutes for a picker that shows
 * none, so the seconds a `Date` carries unseen don't order two ends.
 */
export function momentCount(d: Date, withSeconds: boolean): number {
  return Math.floor(d.getTime() / (withSeconds ? 1000 : 60000));
}

/**
 * The time a native input's pick stands for. The input is as fine as the
 * picker shows, so the earliest time it offers under a `min` that carries
 * seconds reads as earlier than `min`. A pick in `min`'s own minute, or
 * second, is `min` itself. Any other comes back as it is.
 */
export function pickFrom(min: Date, d: Date, withSeconds: boolean): Date {
  return isBefore(d, min) &&
    momentCount(d, withSeconds) === momentCount(min, withSeconds)
    ? new Date(min)
    : d;
}

/**
 * A copy of `d` moved into `[min, max]`. When `min` is after `max` nothing is
 * in range and `min` wins, so clamping twice gives the same date and a
 * picker's focus stays off the years before 1 under a `max` before then.
 */
export function clampDate(d: Date, min?: Date, max?: Date): Date {
  const capped = max && isAfter(d, max) ? max : d;
  return new Date(min && isBefore(capped, min) ? min : capped);
}

/**
 * Clamps a calendar's focused day to the days focus can reach: `min` to
 * `max`, or in a week picker the whole weeks holding them, since any day of
 * such a week picks it.
 */
export function clampFocus(
  d: Date,
  min: Date | undefined,
  max: Date | undefined,
  granularity: DateGranularity,
  firstDayOfWeek: DayOfWeek = 0
): Date {
  const floor = floorMin(min);
  if (granularity !== 'week') return clampDate(d, floor, max);
  return clampDate(
    d,
    min ? startOfWeek(floor, firstDayOfWeek) : floor,
    max && addDays(startOfWeek(max, firstDayOfWeek), 6)
  );
}

/**
 * Snap a Date's time-of-day to the nearest grid defined by the given
 * increment steps. Used by the "Now" button in pickers configured with
 * non-1 hour / minute / second steps so the committed time always lands on
 * a slot that exists on the wheel. Overflows roll up: e.g.
 * 13:58 with step=15 → 14:00. Seconds are zeroed when `enableSeconds` is
 * false, regardless of step.
 */
export function snapTimeToIncrement(
  d: Date,
  opts: {
    incrementHours?: number;
    incrementMinutes?: number;
    incrementSeconds?: number;
    enableSeconds?: boolean;
  } = {}
): Date {
  const {
    incrementHours = 1,
    incrementMinutes = 1,
    incrementSeconds = 1,
    enableSeconds = false,
  } = opts;
  const r = new Date(d);
  let h = r.getHours();
  let m = r.getMinutes();
  let s = enableSeconds ? r.getSeconds() : 0;

  if (enableSeconds && incrementSeconds > 1) {
    s = Math.round(s / incrementSeconds) * incrementSeconds;
    if (s >= 60) {
      s -= 60;
      m += 1;
    }
  }

  if (incrementMinutes > 1) {
    m = Math.round(m / incrementMinutes) * incrementMinutes;
    if (m >= 60) {
      m -= 60;
      h += 1;
    }
  }

  if (incrementHours > 1) {
    h = Math.round(h / incrementHours) * incrementHours;
    // setHours handles 24+ overflow naturally (rolls forward into next day).
  }

  r.setHours(h, m, s, 0);
  return r;
}

/**
 * Build a 6-week × 7-day grid (42 cells) anchored on the month containing
 * `monthAnchor`. The first cell is the start of the week containing the first
 * of the month, where the week starts on `firstDayOfWeek`.
 */
export function buildMonthGrid(
  monthAnchor: Date,
  firstDayOfWeek: DayOfWeek = 0
): CalendarCell[] {
  const monthStart = startOfMonth(monthAnchor);
  const firstWeekday = monthStart.getDay();
  const offset = (firstWeekday - firstDayOfWeek + 7) % 7;
  const gridStart = addDays(monthStart, -offset);
  const today = startOfDay(new Date());
  const cells: CalendarCell[] = [];
  for (let i = 0; i < 42; i++) {
    const date = addDays(gridStart, i);
    cells.push({
      date,
      inCurrentMonth: date.getMonth() === monthAnchor.getMonth(),
      isToday: isSameDay(date, today),
    });
  }
  return cells;
}
