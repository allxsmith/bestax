// INTERNAL: deliberately not exported from src/index.ts. Where EventCalendar
// puts its events: which days one covers, its lane in a row of days, and its
// place on a day's time grid.
//
// Everything here reads a Date's local fields (its year, month, day, hours
// and minutes) and never subtracts timestamps to count days or minutes. A day
// the clocks change on is 23 or 25 hours long, so a count of milliseconds
// from midnight would put that day's events an hour off, and a multi-day
// event a day short.

import {
  addDays,
  addMonths,
  buildMonthGrid,
  startOfDay,
} from '../form/_pickerInternals/dateUtils';
import type { DayOfWeek } from '../form/_pickerInternals/pickerTypes';

/** The view an EventCalendar draws its events on. */
export type EventCalendarView = 'month' | 'week' | 'day';

/** The Bulma colors an event takes. */
export type EventCalendarColor =
  'primary' | 'link' | 'info' | 'success' | 'warning' | 'danger';

/** An event on an EventCalendar. Fields of your own ride along to the templates and callbacks. */
export interface EventCalendarEvent {
  /** Identifies the event among `events`, as a React key. */
  id: string | number;
  /** The event's name, rendered as text. */
  title: string;
  /** When it starts, in the browser's time zone. */
  start: Date;
  /**
   * When it ends. A timed event ends just before this, so one that ends at
   * midnight isn't drawn on the day that starts then. An `allDay` event
   * runs through the whole day this falls on, so a one-day event starts and
   * ends on the same day. An end before `start` is read as `start`.
   */
  end: Date;
  /**
   * The event has no time of day: it's drawn as a bar across its days, in
   * the all-day row of the week and day views, and the times of `start` and
   * `end` are ignored.
   */
  allDay?: boolean;
  /** One of Bulma's color names. Without it the event takes the calendar's `color`. */
  color?: EventCalendarColor | undefined;
}

/** Minutes in a day, and the end of the time grid's widest window. */
export const DAY_MINUTES = 1440;

/**
 * A count of calendar days, the same for every instant of one local day and
 * one more for the next, whatever the clocks do in between.
 */
export function dayNumber(d: Date): number {
  const utc = new Date(0);
  utc.setUTCFullYear(d.getFullYear(), d.getMonth(), d.getDate());
  return Math.round(utc.getTime() / 86400000);
}

/** The minutes since midnight a clock on the wall shows at `d`. */
export const wallMinutes = (d: Date): number =>
  d.getHours() * 60 + d.getMinutes();

/** The first day of the week holding `d`, at midnight. */
export function startOfWeek(d: Date, firstDayOfWeek: DayOfWeek): Date {
  const offset = (d.getDay() - firstDayOfWeek + 7) % 7;
  return startOfDay(addDays(startOfDay(d), -offset));
}

/**
 * The days a view shows for `date`, each at midnight: the six weeks of the
 * pickers' month grid, the week's seven days, or the one day.
 */
export function viewDays(
  view: EventCalendarView,
  date: Date,
  firstDayOfWeek: DayOfWeek
): Date[] {
  // Each day is read from its own date. Where the clocks go forward at
  // midnight a day starts at 1:00, and counting on from that day would start
  // every day after it at 1:00 too.
  if (view === 'month') {
    return buildMonthGrid(date, firstDayOfWeek).map(cell =>
      startOfDay(cell.date)
    );
  }
  if (view === 'week') {
    const first = startOfWeek(date, firstDayOfWeek);
    return Array.from({ length: 7 }, (_, i) => startOfDay(addDays(first, i)));
  }
  return [startOfDay(date)];
}

/** `date` moved by `count` of the view's periods, at midnight. */
export function shiftPeriod(
  view: EventCalendarView,
  date: Date,
  count: number
): Date {
  const day = startOfDay(date);
  if (view === 'month') return addMonths(day, count);
  return addDays(day, view === 'week' ? count * 7 : count);
}

/**
 * A time of day written `"HH:mm"`, as a native time input writes it, in
 * minutes since midnight, or `null` for anything else. `"24:00"` is the end
 * of the day.
 */
export function parseTimeOfDay(time: string | undefined): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time ?? '');
  if (!match) return null;
  const minutes = Number(match[1]) * 60 + Number(match[2]);
  return Number(match[2]) < 60 && minutes <= DAY_MINUTES ? minutes : null;
}

/** An event with the days it covers worked out. */
export interface PlacedEvent<TEvent extends EventCalendarEvent> {
  event: TEvent;
  /** `end`, or `start` when `end` comes before it. */
  end: Date;
  /** The {@link dayNumber} of its first day. */
  firstDay: number;
  /** The {@link dayNumber} of the last day it's drawn on. */
  lastDay: number;
  /** A bar across days in the month view: all-day, or on more than one day. */
  isBar: boolean;
  /** In the all-day row of the week and day views: all-day, or a day long or more. */
  inAllDayRow: boolean;
}

const isDate = (d: unknown): d is Date =>
  d instanceof Date && !Number.isNaN(d.getTime());

/**
 * Works out the days each event covers. An event whose `start` or `end`
 * isn't a valid Date is left out, and reported through `onInvalid`.
 */
export function placeEvents<TEvent extends EventCalendarEvent>(
  events: readonly TEvent[],
  onInvalid?: (event: TEvent) => void
): PlacedEvent<TEvent>[] {
  const placed: PlacedEvent<TEvent>[] = [];
  for (const event of events) {
    if (!isDate(event.start) || !isDate(event.end)) {
      onInvalid?.(event);
      continue;
    }
    const allDay = !!event.allDay;
    const end =
      event.end.getTime() < event.start.getTime() ? event.start : event.end;
    const firstDay = dayNumber(event.start);
    let lastDay = dayNumber(end);
    // A timed event that ends as a day starts isn't on that day.
    const endsAtMidnight =
      wallMinutes(end) === 0 &&
      end.getSeconds() === 0 &&
      end.getMilliseconds() === 0;
    if (!allDay && lastDay > firstDay && endsAtMidnight) lastDay -= 1;
    placed.push({
      event,
      end,
      firstDay,
      lastDay,
      isBar: allDay || lastDay > firstDay,
      inAllDayRow: allDay || end.getTime() >= addDays(event.start, 1).getTime(),
    });
  }
  return placed;
}

/** One event's stretch of a row of days. */
export interface RowSegment<TEvent extends EventCalendarEvent> {
  placed: PlacedEvent<TEvent>;
  /** The column of the row it starts in, from 0. */
  col: number;
  /** How many of the row's days it covers. */
  span: number;
  /** The line of the row it's drawn on, from 0, so no two overlap. */
  lane: number;
  /** It began before the row's first day. */
  startsBefore: boolean;
  /** It goes on past the row's last day. */
  endsAfter: boolean;
}

/** A row of days laid out in at most so many lanes. */
export interface FittedRow<TEvent extends EventCalendarEvent> {
  /** What the row draws, each on a lane under the limit. */
  segments: RowSegment<TEvent>[];
  /** For each of the row's days, how many of its events found no lane. */
  hidden: number[];
}

/**
 * Lays events out on a row of `days` days from the day numbered `firstDay`: a
 * week of the month view, or the all-day row. Bars come first, so they sit on
 * the top lanes, then each day's timed events in the order they start.
 */
export function layoutRow<TEvent extends EventCalendarEvent>(
  placed: readonly PlacedEvent<TEvent>[],
  firstDay: number,
  days: number
): RowSegment<TEvent>[] {
  return fitRow(placed, firstDay, days, Infinity).segments;
}

/**
 * `layoutRow` with no more than `maxLanes` lanes. An event with no lane free
 * across all of its days is drawn in pieces, on each run of days that has
 * one, and counted as hidden on the days that have none. So a day draws as
 * many events as the limit allows however crowded its neighbors are.
 */
export function fitRow<TEvent extends EventCalendarEvent>(
  placed: readonly PlacedEvent<TEvent>[],
  firstDay: number,
  days: number,
  maxLanes: number
): FittedRow<TEvent> {
  const lastDay = firstDay + days - 1;
  const segments: RowSegment<TEvent>[] = [];
  for (const item of placed) {
    if (item.lastDay < firstDay || item.firstDay > lastDay) continue;
    const from = Math.max(item.firstDay, firstDay);
    const to = Math.min(item.lastDay, lastDay);
    segments.push({
      placed: item,
      col: from - firstDay,
      span: to - from + 1,
      lane: 0,
      startsBefore: item.firstDay < firstDay,
      endsAfter: item.lastDay > lastDay,
    });
  }
  segments.sort(
    (a, b) =>
      Number(b.placed.isBar) - Number(a.placed.isBar) ||
      a.col - b.col ||
      b.span - a.span ||
      a.placed.event.start.getTime() - b.placed.event.start.getTime()
  );
  // lanes[lane][col] is true once a segment covers that day on that lane.
  const lanes: boolean[][] = [];
  const hidden = Array.from({ length: days }, () => 0);
  const fitted: RowSegment<TEvent>[] = [];
  for (const segment of segments) {
    const cols = Array.from(
      { length: segment.span },
      (_, i) => segment.col + i
    );
    let lane = lanes.findIndex(taken => cols.every(col => !taken[col]));
    if (lane < 0 && lanes.length < maxLanes) lane = lanes.push([]) - 1;
    if (lane >= 0) {
      for (const col of cols) lanes[lane][col] = true;
      segment.lane = lane;
      fitted.push(segment);
      continue;
    }
    // No lane is free for all of it. Its first days, while every lane is
    // taken, are hidden. From the first day with a free lane it's drawn on
    // that lane to its end: what's laid out before it starts no later than
    // it does, so whatever covers a later day of that lane covers this day
    // of it too.
    const first = cols.find(col => lanes.some(taken => !taken[col]));
    for (const col of cols) {
      if (first === undefined || col < first) hidden[col] += 1;
    }
    if (first === undefined) continue;
    const free = lanes.findIndex(taken => !taken[first]);
    const span = segment.col + segment.span - first;
    for (let i = 0; i < span; i += 1) lanes[free][first + i] = true;
    fitted.push({
      placed: segment.placed,
      col: first,
      span,
      lane: free,
      startsBefore: true,
      endsAfter: segment.endsAfter,
    });
  }
  return { segments: fitted, hidden };
}

/** One event's block on a day's time grid. */
export interface DayBlock<TEvent extends EventCalendarEvent> {
  placed: PlacedEvent<TEvent>;
  /** Where it starts, as a fraction of the grid's height. */
  top: number;
  /** How tall it is, as a fraction of the grid's height. */
  height: number;
  /** Its column among the events it overlaps, from 0. */
  column: number;
  /** How many columns its group of overlapping events takes. */
  columns: number;
  /** It began before the hours on show, or on an earlier day. */
  startsBefore: boolean;
  /** It goes on past the hours on show, or into a later day. */
  endsAfter: boolean;
}

/**
 * Lays the timed events of `day` out on its time grid, which shows the
 * minutes from `minMinutes` to `maxMinutes`. An event is placed by the time
 * a clock on the wall shows, so 9:00 is at the same height on a day the
 * clocks change as on any other. Events that overlap share the width, side
 * by side. One shorter than `minDuration` minutes is laid out as that long,
 * so it has room for its title.
 */
export function layoutDay<TEvent extends EventCalendarEvent>(
  placed: readonly PlacedEvent<TEvent>[],
  day: Date,
  minMinutes: number,
  maxMinutes: number,
  minDuration: number
): DayBlock<TEvent>[] {
  const today = dayNumber(day);
  const total = maxMinutes - minMinutes;
  const drafts: {
    block: DayBlock<TEvent>;
    start: number;
    end: number;
  }[] = [];
  for (const item of placed) {
    if (item.inAllDayRow || item.lastDay < today || item.firstDay > today) {
      continue;
    }
    const begins = item.firstDay < today ? 0 : wallMinutes(item.event.start);
    const ends =
      dayNumber(item.end) > today ? DAY_MINUTES : wallMinutes(item.end);
    // One that was over before the hours on show, or begins after them, has
    // no block, however long the shortest block is.
    if (begins >= maxMinutes || (begins < minMinutes && ends <= minMinutes)) {
      continue;
    }
    const start = Math.max(begins, minMinutes);
    const end = Math.min(Math.max(ends, start + minDuration), maxMinutes);
    drafts.push({
      start,
      end,
      block: {
        placed: item,
        top: (start - minMinutes) / total,
        height: (end - start) / total,
        column: 0,
        columns: 1,
        startsBefore: begins < minMinutes || item.firstDay < today,
        endsAfter: ends > maxMinutes || item.lastDay > today,
      },
    });
  }
  drafts.sort((a, b) => a.start - b.start || b.end - a.end);

  // A group is a run of events each overlapping one before it. Inside it an
  // event takes the first column that's free by the time it starts, and
  // every event of the group is as wide as the group's columns leave.
  let group: typeof drafts = [];
  let groupEnd = -1;
  let columnEnds: number[] = [];
  const close = () => {
    for (const draft of group) draft.block.columns = columnEnds.length;
  };
  for (const draft of drafts) {
    if (draft.start >= groupEnd) {
      close();
      group = [];
      columnEnds = [];
    }
    let column = columnEnds.findIndex(end => end <= draft.start);
    if (column < 0) column = columnEnds.length;
    columnEnds[column] = draft.end;
    draft.block.column = column;
    group.push(draft);
    groupEnd = Math.max(groupEnd, draft.end);
  }
  close();
  return drafts.map(draft => draft.block);
}
