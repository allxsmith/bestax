import React, { forwardRef, useEffect, useMemo, useRef, useState } from 'react';
import {
  classNames,
  prefixedClassNames,
  usePrefixedClassNames,
} from '../helpers/classNames';
import {
  useBulmaClasses,
  BulmaClassesProps,
  validColors,
} from '../helpers/useBulmaClasses';
import { useConfig } from '../helpers/Config';
import { warnOnce } from '../helpers/devWarnings';
import { useMergedRef } from '../helpers/mergeRefs';
import { useControlled } from '../helpers/useControlled';
import { useIsHydrated } from '../helpers/useIsHydrated';
import { ChevronNextIcon, ChevronPrevIcon } from '../helpers/chevronIcons';
import { Button } from '../elements/Button';
import { Buttons } from '../elements/Buttons';
import { IconButton } from '../elements/IconButton';
import { SegmentedControl } from './SegmentedControl';
import {
  addDays,
  addYears,
  isSameDay,
  isSameMonth,
  setTimeOfDay,
  startOfDay,
} from '../form/_pickerInternals/dateUtils';
import {
  getDateNumberFormat,
  getDayNames,
  getDayPeriodNames,
} from '../form/_pickerInternals/formatters';
import type {
  DayOfWeek,
  HourFormat,
} from '../form/_pickerInternals/pickerTypes';
import {
  usePickerFirstDayOfWeek,
  usePickerLocale,
  usePickerLocaleScope,
} from '../form/_pickerInternals/useLocaleDefaults';
import {
  DAY_MINUTES,
  dayNumber,
  layoutDay,
  fitRow,
  layoutRow,
  parseTimeOfDay,
  placeEvents,
  shiftPeriod,
  startOfWeek,
  viewDays,
  wallMinutes,
  type DayBlock,
  type EventCalendarColor,
  type EventCalendarEvent,
  type EventCalendarView,
  type PlacedEvent,
  type RowSegment,
} from './eventCalendarLayout';
import { TimeViewport } from './eventCalendarViewport';

export type { EventCalendarColor, EventCalendarEvent, EventCalendarView };

const validEventColors: readonly string[] = [
  'primary',
  'link',
  'info',
  'success',
  'warning',
  'danger',
];

const VIEWS: readonly EventCalendarView[] = ['month', 'week', 'day'];

/** The visible and accessible strings of an EventCalendar, in your app's language. */
export interface EventCalendarLabels {
  /**
   * The previous button's name in the month view.
   * @defaultValue 'Previous month'
   */
  prevMonth?: string;
  /**
   * The next button's name in the month view.
   * @defaultValue 'Next month'
   */
  nextMonth?: string;
  /**
   * The previous button's name in the week view.
   * @defaultValue 'Previous week'
   */
  prevWeek?: string;
  /**
   * The next button's name in the week view.
   * @defaultValue 'Next week'
   */
  nextWeek?: string;
  /**
   * The previous button's name in the day view.
   * @defaultValue 'Previous day'
   */
  prevDay?: string;
  /**
   * The next button's name in the day view.
   * @defaultValue 'Next day'
   */
  nextDay?: string;
  /**
   * The button that goes to today.
   * @defaultValue 'Today'
   */
  today?: string;
  /**
   * Names the view switch.
   * @defaultValue 'View'
   */
  view?: string;
  /**
   * The view switch's month segment.
   * @defaultValue 'Month'
   */
  month?: string;
  /**
   * The view switch's week segment.
   * @defaultValue 'Week'
   */
  week?: string;
  /**
   * The view switch's day segment.
   * @defaultValue 'Day'
   */
  day?: string;
  /**
   * Beside the all-day row, and in an all-day event's accessible name.
   * @defaultValue 'All day'
   */
  allDay?: string;
  /**
   * Names the grid of time slots in the week and day views.
   * @defaultValue 'Time slots'
   */
  timeSlots?: string;
  /**
   * The button under a month view day with more events than it shows.
   * @defaultValue count => `+${count} more`
   */
  more?: (count: number) => string;
  /**
   * How a month view day's accessible name says what's on it.
   * @defaultValue count => (count === 1 ? '1 event' : `${count} events`)
   */
  eventCount?: (count: number) => string;
}

const DEFAULT_LABELS: Required<EventCalendarLabels> = {
  prevMonth: 'Previous month',
  nextMonth: 'Next month',
  prevWeek: 'Previous week',
  nextWeek: 'Next week',
  prevDay: 'Previous day',
  nextDay: 'Next day',
  today: 'Today',
  view: 'View',
  month: 'Month',
  week: 'Week',
  day: 'Day',
  allDay: 'All day',
  timeSlots: 'Time slots',
  more: count => `+${count} more`,
  eventCount: count => (count === 1 ? '1 event' : `${count} events`),
};

/** What `eventTemplate` is told about the piece of an event it draws. */
export interface EventCalendarEventState {
  /** The view on show. */
  view: EventCalendarView;
  /**
   * How the piece is drawn: `'bar'` across days in the month view or the
   * all-day row, `'chip'` for a timed event on a month view day, or
   * `'block'` on the time grid.
   */
  layout: 'bar' | 'chip' | 'block';
  /** The event began before this piece: in an earlier week, day or hour than is on show. */
  startsBefore: boolean;
  /** The event goes on after this piece. */
  endsAfter: boolean;
  /**
   * The time the default content shows, in the calendar's `hourFormat`: a
   * chip's start, a block's start and end, and nothing for an all-day event.
   */
  time: string;
}

/** What `headerTemplate` is given to build a header from. */
export interface EventCalendarHeaderParts {
  /** The previous button, as the default header draws it. */
  previous: React.ReactNode;
  /** The next button. */
  next: React.ReactNode;
  /** The today button. */
  today: React.ReactNode;
  /** The period's title, in a live region so a change is announced. */
  title: React.ReactNode;
  /** The view switch. */
  viewSwitch: React.ReactNode;
  /** The title's text: the month, the week's first and last day, or the day. */
  label: string;
  /** The view on show. */
  view: EventCalendarView;
  /** The day the period on show is read from. */
  date: Date;
  /** Goes back a month, a week or a day, as the previous button does. */
  goPrevious: () => void;
  /** Goes on a month, a week or a day. */
  goNext: () => void;
  /** Goes to the period holding today. */
  goToday: () => void;
  /** Changes the view, as the view switch does. */
  setView: (view: EventCalendarView) => void;
}

/**
 * Props for the EventCalendar component. The helper props, the other
 * attributes and the `ref` land on the root `<div>`.
 *
 * @extraProp {React.Ref<HTMLDivElement>} [ref] - Forwarded to the root `<div>`.
 * @extraProp {string} [aria-label] - Names the calendar, such as "Team schedule", which makes its root a `role="group"`.
 * @extraProp {string} [aria-labelledby] - The id of a heading that names the calendar, which makes its root a `role="group"`.
 */
export interface EventCalendarProps<
  TEvent extends EventCalendarEvent = EventCalendarEvent,
>
  extends
    Omit<React.HTMLAttributes<HTMLDivElement>, 'color' | 'children'>,
    Omit<BulmaClassesProps, 'color' | 'backgroundColor'> {
  /**
   * The events to draw. Each has an `id`, a `title`, a `start` and an `end`,
   * and any fields of your own, which `eventTemplate`, `getEventLabel` and
   * `onEventClick` get back. The calendar shows the ones that fall in the
   * period on show, so pass a whole year's or load each period's from
   * `onRangeChange`. One whose `start` or `end` isn't a valid `Date` is left
   * out, with a development warning.
   */
  events?: TEvent[] | undefined;
  /**
   * The view on show when you hold the state. The view switch then only
   * calls `onViewChange`, and nothing changes until you pass the new view.
   */
  view?: EventCalendarView | undefined;
  /**
   * The view to begin with, when the calendar holds its own state.
   * @defaultValue 'month'
   */
  defaultView?: EventCalendarView;
  /**
   * Called with the new view: from the view switch, or `'day'` from a month
   * view day's "more" button.
   */
  onViewChange?: (view: EventCalendarView) => void;
  /**
   * The period on show when you hold the state: any day in it, read as its
   * month, its week or itself, whichever the view shows. Moving then only
   * calls `onDateChange`, and nothing changes until you pass the new date.
   */
  date?: Date | undefined;
  /**
   * The day to begin on, when the calendar holds its own state. Unset, it's
   * today. On a server render today is the server's, so give this or `date`
   * there.
   */
  defaultDate?: Date | undefined;
  /**
   * Called with a day in the new period, whenever a move leaves the period
   * on show: the previous, next and today buttons, a key that crosses the
   * period's edge, or a month view day's "more" button, which gives that
   * day.
   */
  onDateChange?: (date: Date) => void;
  /**
   * Called with the first day on show and the day after the last, both at
   * midnight, once when the calendar mounts and again whenever they change.
   * Load the events between the two from here. The month view shows six
   * weeks, so its range starts before the month and ends after it.
   */
  onRangeChange?: (start: Date, end: Date) => void;
  /**
   * Called with the event that was clicked, or pressed with Enter or Space,
   * and the click itself, whose `currentTarget` is the event's button, to
   * anchor a popover on. With it set an event is a `<button>`. Without it,
   * events are text and take no focus.
   */
  onEventClick?: (
    event: TEvent,
    e: React.MouseEvent<HTMLButtonElement>
  ) => void;
  /**
   * Called with the start and end of an empty slot that was clicked, or
   * pressed with Enter or Space: a month view day, from its midnight to the
   * next, or a slot of the time grid, `slotMinutes` long. With it set the
   * time grid's slots become a grid the arrow keys move through. The all-day
   * row isn't a slot. On the day the clocks go forward, the slots of the
   * hour that's skipped give the hour after it.
   */
  onSlotClick?: (start: Date, end: Date) => void;
  /**
   * Draws an event's content, in place of its time and title. It's inside
   * the event's button, so return phrasing content with nothing in it to
   * click or focus. An event on several weeks or days is drawn in pieces,
   * and this is called for each. Say what it draws in `getEventLabel` too,
   * since the event's accessible name replaces its content. A bar and a
   * chip show one line of it, cut with an ellipsis. A block on the time grid
   * shows the lines that fit whole, counted in the event's own line height,
   * so anything taller than a line of its text (an image, larger text) can
   * still be cut part way: keep to text at the size it's given.
   */
  eventTemplate?: (
    event: TEvent,
    state: EventCalendarEventState
  ) => React.ReactNode;
  /**
   * Returns an event's accessible name. `label` is the default: the title,
   * the day in the calendar's locale and the times, such as "Standup,
   * Tuesday, October 20, 2026, 09:00 – 09:30". Start the name with what the
   * event shows, as someone using speech input says what they see. On a
   * server-rendered page the names arrive once the page hydrates, and until
   * then an event is named by its content.
   */
  getEventLabel?: (event: TEvent, label: string) => string;
  /**
   * Builds the header from its parts, in place of the default: the previous
   * and next buttons, the today button, the title and the view switch. Use
   * the parts given, or the `goPrevious`, `goNext`, `goToday` and `setView`
   * functions with controls of your own. Return `null` for no header.
   */
  headerTemplate?: (parts: EventCalendarHeaderParts) => React.ReactNode;
  /**
   * How many events a month view day draws before the rest go behind a
   * "more" button, which opens that day in the day view. An event that
   * covers several days is behind the button only on the days that are full,
   * and is drawn on its other days. `Infinity` draws them all. The week and
   * day views draw every event.
   * @defaultValue 3
   */
  maxEventsPerDay?: number;
  /**
   * The first time the week and day views show, as `"HH:mm"`. An event that
   * starts before it is cut off at the top.
   * @defaultValue '00:00'
   */
  minTime?: string;
  /**
   * The time the week and day views stop at, as `"HH:mm"`, where `"24:00"`
   * is the end of the day. The grid holds a whole number of slots, so it
   * runs past this to the end of the slot it falls in, or stops a slot short
   * where that would pass midnight. One at or before `minTime` shows the
   * whole day, with a development warning.
   * @defaultValue '24:00'
   */
  maxTime?: string;
  /**
   * The length of a time slot, in minutes: the lines the time grid draws,
   * and the span `onSlotClick` gives. Less than 5 is read as 5.
   * @defaultValue 30
   */
  slotMinutes?: number;
  /**
   * The tallest the week and day views get, under the calendar's header.
   * Past it the hours scroll inside the calendar, with the day heads and the
   * all-day row in view above them. A number is pixels, and a string is any
   * CSS length (`"30rem"`, `"60vh"`). Unset, the views are as tall as their
   * hours and the page scrolls. An all-day row that would leave the hours
   * less than half of the height scrolls away with them. The month view
   * isn't affected. To lift the cap while the calendar is on show, as on a
   * phone, pass `"none"`: going between a height and unset builds the view
   * again, and focus in it is lost.
   */
  maxHeight?: number | string;
  /**
   * The time the week and day views open at, as `"HH:mm"`, when `maxHeight`
   * makes them scroll. It hides nothing: the hours before it are above. One
   * outside `minTime` and `maxTime` opens at the nearest time on show. The
   * views scroll to it as they open and when the view changes between them.
   * Moving to another week or day keeps the reader's place, and changing it
   * later doesn't move the view. It does nothing without `maxHeight`.
   */
  scrollToTime?: string;
  /**
   * The event data is on its way. The view is `aria-busy` and the events
   * dim, while everything keeps working.
   */
  loading?: boolean;
  /**
   * BCP-47 locale for the title, the day names, the digits and the events'
   * accessible names. Unset, it's a `LocaleProvider`'s, and with neither, the
   * runtime's, while the day numbers and times keep plain digits. On a
   * server render that is the server's, so give a locale, here or through a
   * `LocaleProvider`, where the server and the browser can differ. This
   * `locale` isn't checked, and formatting with a tag `Intl` refuses, such as
   * `"en_US"`, can throw `Intl`'s `RangeError`.
   */
  locale?: string;
  /**
   * Day the week starts on (0 = Sunday). Unset inside a `LocaleProvider`,
   * it's the first day of the week in the calendar's locale, and elsewhere
   * Sunday.
   * @defaultValue 0
   */
  firstDayOfWeek?: DayOfWeek;
  /**
   * Whether times are written on a 12-hour clock, with the locale's AM and
   * PM, or a 24-hour one, as on `TimeInput`.
   * @defaultValue '24'
   */
  hourFormat?: HourFormat;
  /**
   * Bulma color for the events that set none, today's mark and the focus
   * ring. Unset, the `--bulma-event-calendar-*` variables decide, and they
   * follow `primary`.
   */
  color?: EventCalendarColor | undefined;
  /** The visible and accessible strings, in your app's language. */
  labels?: EventCalendarLabels;
  /** Text color helper. */
  textColor?: (typeof validColors)[number] | 'inherit' | 'current';
  /** Background color helper. */
  bgColor?: (typeof validColors)[number] | 'inherit' | 'current';
  /** Additional CSS classes. */
  className?: string | undefined;
}

/** The type of `EventCalendar`, generic in the event. */
export type EventCalendarComponent = (<
  TEvent extends EventCalendarEvent = EventCalendarEvent,
>(
  props: EventCalendarProps<TEvent> & React.RefAttributes<HTMLDivElement>
) => React.ReactElement | null) & { displayName?: string };

const FULL_DATE: Intl.DateTimeFormatOptions = {
  calendar: 'gregory',
  weekday: 'long',
  year: 'numeric',
  month: 'long',
  day: 'numeric',
};
const MONTH_TITLE: Intl.DateTimeFormatOptions = {
  calendar: 'gregory',
  year: 'numeric',
  month: 'long',
};
const SHORT_DATE: Intl.DateTimeFormatOptions = {
  calendar: 'gregory',
  year: 'numeric',
  month: 'short',
  day: 'numeric',
};

/** How often the current-time line moves, in ms. */
const NOW_TICK = 60000;

const noEvents: never[] = [];

/** A day's key in the DOM, which the keyboard's focus is matched on. */
const dayKey = (d: Date) => String(dayNumber(d));

/**
 * The shortest block the time grid draws, in slots: a line of an event's
 * text with its padding, in the partial's default sizes. The layout keeps
 * that room clear, so the partial sets no minimum height of its own to
 * disagree with it.
 */
const MIN_BLOCK_SLOTS = 0.9;

const isRtl = (element: Element) =>
  getComputedStyle(element).direction === 'rtl';

/** A percentage for an inline style, short enough to read in the DOM. */
const percent = (fraction: number) => `${+(fraction * 100).toFixed(4)}%`;

/**
 * The `EventCalendar` component draws events on a month, a week or a day,
 * with a header that moves between periods and switches the view.
 *
 * Events come from a data array. The month view is a grid of days with
 * multi-day events as bars across them, and the week and day views place
 * timed events on a time grid, side by side where they overlap, under an
 * all-day row. There's no dragging and no recurring events: expand a
 * repeating event into its occurrences before passing them.
 *
 * @example
 * <EventCalendar
 *   aria-label="Team schedule"
 *   events={[
 *     { id: 1, title: 'Standup', start: new Date(2026, 9, 20, 9), end: new Date(2026, 9, 20, 9, 30) },
 *     { id: 2, title: 'Offsite', start: new Date(2026, 9, 21), end: new Date(2026, 9, 23), allDay: true, color: 'success' },
 *   ]}
 *   defaultDate={new Date(2026, 9, 20)}
 *   onEventClick={event => open(event.id)}
 * />
 */
export const EventCalendar = forwardRef(function EventCalendarRender<
  TEvent extends EventCalendarEvent,
>(
  {
    events,
    view: viewProp,
    defaultView = 'month',
    onViewChange,
    date: dateProp,
    defaultDate,
    onDateChange,
    onRangeChange,
    onEventClick,
    onSlotClick,
    eventTemplate,
    getEventLabel,
    headerTemplate,
    maxEventsPerDay = 3,
    minTime,
    maxTime,
    slotMinutes = 30,
    maxHeight,
    scrollToTime,
    loading = false,
    locale: localeProp,
    firstDayOfWeek: firstDayOfWeekProp,
    hourFormat = '24',
    color,
    labels,
    textColor,
    bgColor,
    className,
    ...props
  }: EventCalendarProps<TEvent>,
  ref: React.ForwardedRef<HTMLDivElement>
) {
  const { bulmaHelperClasses, rest } = useBulmaClasses({
    color: textColor,
    backgroundColor: bgColor,
    ...props,
  });
  const { classPrefix } = useConfig();
  const cx = (...args: Parameters<typeof classNames>) =>
    prefixedClassNames(classPrefix, ...args);

  const locale = usePickerLocale(localeProp);
  const localeScope = usePickerLocaleScope(localeProp, props.dir);
  const firstDayOfWeek = usePickerFirstDayOfWeek(
    firstDayOfWeekProp,
    locale,
    false
  );
  const hydrated = useIsHydrated();
  const t = useMemo(() => {
    const merged = { ...DEFAULT_LABELS };
    for (const [key, value] of Object.entries(labels ?? {})) {
      if (value !== undefined) Object.assign(merged, { [key]: value });
    }
    return merged;
  }, [labels]);

  // ---- State ---------------------------------------------------------------

  const [heldView, setOwnView] = useControlled(viewProp, defaultView);
  const view = VIEWS.includes(heldView) ? heldView : 'month';
  const [heldDate, setOwnDate] = useControlled<Date>(
    dateProp,
    defaultDate ?? new Date()
  );
  const date = Number.isNaN(heldDate.getTime()) ? new Date() : heldDate;

  const go = (next: Date) => {
    setOwnDate(next);
    onDateChange?.(next);
  };
  const changeView = (next: EventCalendarView) => {
    setOwnView(next);
    onViewChange?.(next);
  };

  // The period is the same for every instant of the day `date` falls on.
  const dateDay = dayNumber(date);
  const days = useMemo(
    () => viewDays(view, date, firstDayOfWeek),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [view, dateDay, firstDayOfWeek]
  );
  const rangeStart = days[0];
  const rangeEnd = startOfDay(addDays(days[days.length - 1], 1));

  // The app hears about each new range once, the first on mount.
  const reportedRangeRef = useRef('');
  const rangeKey = `${dayNumber(rangeStart)}:${dayNumber(rangeEnd)}`;
  const onRangeChangeRef = useRef(onRangeChange);
  onRangeChangeRef.current = onRangeChange;
  useEffect(() => {
    if (reportedRangeRef.current === rangeKey) return;
    reportedRangeRef.current = rangeKey;
    onRangeChangeRef.current?.(rangeStart, rangeEnd);
    // The key says everything the two dates do.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rangeKey]);

  // The day and the slot the keyboard is on. A day that has left the days on
  // show reads as the period's own day, so there's always one tab stop. A
  // month view's days from the months beside it are on show too.
  const [focusedDay, setFocusedDay] = useState<Date | null>(null);
  const [focusedMinutes, setFocusedMinutes] = useState<number | null>(null);
  const focusInView =
    focusedDay !== null && days.some(day => isSameDay(day, focusedDay));
  const focusDay = focusInView ? focusedDay : startOfDay(date);

  // Focus follows the tab stop after a key moves it, once the view and the
  // day it moved to are on show: an app that holds `view` or `date` may pass
  // the new one a render later.
  const rootRef = useRef<HTMLDivElement>(null);
  const setRoot = useMergedRef(rootRef, ref);
  const wantFocusRef = useRef<{ view: EventCalendarView; day: number } | null>(
    null
  );
  useEffect(() => {
    const want = wantFocusRef.current;
    if (!want) return;
    if (want.view !== view || !days.some(day => dayNumber(day) === want.day)) {
      // Still on its way, unless the reader has gone on to something else.
      const active = document.activeElement;
      if (
        active &&
        active !== document.body &&
        !rootRef.current?.contains(active)
      ) {
        wantFocusRef.current = null;
      }
      return;
    }
    wantFocusRef.current = null;
    // The tab stop, or the view itself where nothing in it takes focus: the
    // time grid with no `onSlotClick`.
    (
      rootRef.current?.querySelector<HTMLElement>('[data-focused="true"]') ??
      rootRef.current?.querySelector<HTMLElement>('[data-view]')
    )?.focus();
  });

  // Today and the time are the reader's, so they're marked only once the
  // page has hydrated: a server render matches whatever the server's clock
  // and time zone say. The time grid redraws each minute to move its line.
  const [, setTick] = useState(0);
  const ticking = hydrated && view !== 'month';
  useEffect(() => {
    if (!ticking) return undefined;
    const timer = setInterval(() => setTick(tick => tick + 1), NOW_TICK);
    return () => clearInterval(timer);
  }, [ticking]);
  const now = hydrated ? new Date() : null;

  // ---- The time window -----------------------------------------------------

  let minMinutes = parseTimeOfDay(minTime) ?? 0;
  let maxMinutes = parseTimeOfDay(maxTime) ?? DAY_MINUTES;
  if (
    (minTime !== undefined && parseTimeOfDay(minTime) === null) ||
    (maxTime !== undefined && parseTimeOfDay(maxTime) === null)
  ) {
    warnOnce(
      'event-calendar-time-format',
      '[bestax-bulma] EventCalendar reads minTime and maxTime as "HH:mm", ' +
        'such as "08:00", and shows the whole day for anything else.'
    );
  }
  if (maxMinutes <= minMinutes) {
    warnOnce(
      'event-calendar-time-order',
      '[bestax-bulma] EventCalendar was given a maxTime at or before its ' +
        'minTime, so it shows the whole day.'
    );
    minMinutes = 0;
    maxMinutes = DAY_MINUTES;
  }
  const slot = Math.min(
    Number.isFinite(slotMinutes) ? Math.max(5, Math.floor(slotMinutes)) : 30,
    maxMinutes - minMinutes
  );
  // A whole number of slots, ending at or after maxTime unless that would
  // pass midnight.
  const slotCount =
    minMinutes + Math.ceil((maxMinutes - minMinutes) / slot) * slot >
    DAY_MINUTES
      ? Math.floor((DAY_MINUTES - minMinutes) / slot)
      : Math.ceil((maxMinutes - minMinutes) / slot);
  const endMinutes = minMinutes + slotCount * slot;
  const totalMinutes = endMinutes - minMinutes;

  // Where a capped view opens: the time asked for, or the nearest on show.
  const capped = maxHeight !== undefined;
  // It's read as each view opens. A later one moves neither the view nor the
  // slots' tab stop.
  const [opened, setOpened] = useState({ view, time: scrollToTime });
  if (opened.view !== view) setOpened({ view, time: scrollToTime });
  const askedMinutes = capped ? parseTimeOfDay(opened.time) : null;
  if (capped && opened.time !== undefined && askedMinutes === null) {
    warnOnce(
      'event-calendar-scroll-time-format',
      '[bestax-bulma] EventCalendar reads scrollToTime as "HH:mm", such as ' +
        '"08:00", and opens at the first hour for anything else.'
    );
  }
  const openMinutes =
    askedMinutes === null
      ? null
      : Math.min(Math.max(askedMinutes, minMinutes), endMinutes);

  // ---- Formatting ----------------------------------------------------------

  const formats = useMemo(() => {
    const number = getDateNumberFormat(locale);
    const padded = getDateNumberFormat(locale, 2);
    const [am, pm] = getDayPeriodNames(locale);
    const time = (minutes: number) => {
      const hours = Math.floor(minutes / 60) % 24;
      const mins = padded(minutes % 60);
      return hourFormat === '12'
        ? `${number(hours % 12 || 12)}:${mins} ${hours < 12 ? am : pm}`
        : `${padded(hours)}:${mins}`;
    };
    // The axis writes a whole hour short on a 12-hour clock: "9 AM".
    const hour = (minutes: number) => {
      const hours = Math.floor(minutes / 60) % 24;
      return hourFormat === '12'
        ? `${number(hours % 12 || 12)} ${hours < 12 ? am : pm}`
        : time(minutes);
    };
    return {
      number,
      time,
      hour,
      fullDate: new Intl.DateTimeFormat(locale, FULL_DATE),
      monthTitle: new Intl.DateTimeFormat(locale, MONTH_TITLE),
      shortDate: new Intl.DateTimeFormat(locale, SHORT_DATE),
      dayNames: getDayNames(locale, 'short'),
      longDayNames: getDayNames(locale, 'long'),
    };
  }, [locale, hourFormat]);

  const title =
    view === 'month'
      ? formats.monthTitle.format(date)
      : view === 'week'
        ? `${formats.shortDate.format(rangeStart)} – ${formats.shortDate.format(
            days[days.length - 1]
          )}`
        : formats.fullDate.format(date);

  // ---- Events --------------------------------------------------------------

  const placed = useMemo(
    () =>
      placeEvents<TEvent>(events ?? noEvents, () =>
        warnOnce(
          'event-calendar-invalid-event',
          '[bestax-bulma] EventCalendar left out an event whose start or ' +
            'end is not a valid Date.'
        )
      ),
    [events]
  );

  const eventName = (item: PlacedEvent<TEvent>): string => {
    const { event, end } = item;
    const from = formats.fullDate.format(event.start);
    const oneDay = dayNumber(event.start) === dayNumber(end);
    let when: string;
    if (event.allDay) {
      when = oneDay
        ? `${from}, ${t.allDay}`
        : `${from} – ${formats.fullDate.format(end)}, ${t.allDay}`;
    } else {
      const startTime = formats.time(wallMinutes(event.start));
      const endTime = formats.time(wallMinutes(end));
      when = oneDay
        ? `${from}, ${startTime} – ${endTime}`
        : `${from}, ${startTime} – ${formats.fullDate.format(end)}, ${endTime}`;
    }
    const label = `${event.title}, ${when}`;
    return getEventLabel ? getEventLabel(event, label) : label;
  };

  const renderEvent = (
    item: PlacedEvent<TEvent>,
    layout: EventCalendarEventState['layout'],
    piece: { startsBefore: boolean; endsAfter: boolean },
    attrs?: { 'data-span'?: number; style?: React.CSSProperties }
  ) => {
    const { event } = item;
    const startTime = formats.time(wallMinutes(event.start));
    const time = event.allDay
      ? ''
      : layout === 'block'
        ? `${startTime} – ${formats.time(wallMinutes(item.end))}`
        : startTime;
    const state: EventCalendarEventState = {
      view,
      layout,
      time,
      startsBefore: piece.startsBefore,
      endsAfter: piece.endsAfter,
    };
    // A bar that began earlier has no start to show a time for.
    const showsTime = time !== '' && !(layout === 'bar' && piece.startsBefore);
    const content = eventTemplate ? (
      eventTemplate(event, state)
    ) : (
      <>
        {layout === 'block' ? null : showsTime ? (
          <span className={cx('event-calendar-event-time')}>{time} </span>
        ) : null}
        <span className={cx('event-calendar-event-title')}>{event.title}</span>
        {layout === 'block' ? (
          // The space is outside the time, which never breaks, so a line can
          // end after the title.
          <>
            {' '}
            <span className={cx('event-calendar-event-time')}>{time}</span>
          </>
        ) : null}
      </>
    );
    const eventColor =
      event.color && validEventColors.includes(event.color)
        ? `is-${event.color}`
        : undefined;
    const eventClass = cx(
      'event-calendar-event',
      // Bulma's own `is-block` is a display helper.
      `is-event-${layout}`,
      eventColor,
      {
        'is-continued-before': piece.startsBefore,
        'is-continued-after': piece.endsAfter,
      }
    );
    // The full name is the locale's, which a server and a browser can write
    // differently, so it arrives with hydration and replaces the content as
    // the event's name.
    const body = (
      <>
        <span
          className={cx('event-calendar-event-content')}
          aria-hidden={hydrated || undefined}
        >
          {content}
        </span>
        {hydrated ? (
          <span className={cx('event-calendar-sr-only')}>
            {eventName(item)}
          </span>
        ) : null}
      </>
    );
    if (!onEventClick) {
      return (
        <div key={event.id} className={eventClass} data-event {...attrs}>
          {body}
        </div>
      );
    }
    return (
      <button
        key={event.id}
        type="button"
        className={eventClass}
        data-event
        {...attrs}
        onClick={e => onEventClick(event, e)}
      >
        {body}
      </button>
    );
  };

  /**
   * A row's lanes for one of its days: an event where one starts, else a gap.
   * With `named`, the day is a cell named by what's in it, so a bar that
   * began on an earlier day and is drawn across this one is named here too,
   * out of sight.
   */
  const renderLanes = (
    segments: RowSegment<TEvent>[],
    col: number,
    named = false
  ) => {
    const shown = segments.filter(
      segment => segment.col <= col && col < segment.col + segment.span
    );
    const laneCount = Math.max(-1, ...shown.map(segment => segment.lane)) + 1;
    const lanes = Array.from({ length: laneCount }, (_, lane) => {
      const here = shown.find(segment => segment.lane === lane);
      const starting = here?.col === col ? here : undefined;
      return (
        <div key={lane} className={cx('event-calendar-lane')}>
          {starting ? (
            renderEvent(
              starting.placed,
              starting.placed.isBar ? 'bar' : 'chip',
              starting,
              { 'data-span': starting.span }
            )
          ) : here && named && hydrated ? (
            <span className={cx('event-calendar-sr-only')}>
              {eventName(here.placed)}
            </span>
          ) : null}
        </div>
      );
    });
    return { lanes, shown: shown.length };
  };

  // ---- Moving --------------------------------------------------------------

  const moveFocusTo = (day: Date) => {
    wantFocusRef.current = { view, day: dayNumber(day) };
    setFocusedDay(day);
    const leaves =
      view === 'month'
        ? !isSameMonth(day, date)
        : !days.some(shown => isSameDay(shown, day));
    if (leaves) go(day);
  };

  /** The keys the month's days and the time grid's slots share. */
  const dayStep = (e: React.KeyboardEvent<HTMLElement>): Date | null => {
    const forward = isRtl(e.currentTarget) ? -1 : 1;
    switch (e.key) {
      case 'ArrowLeft':
        return addDays(focusDay, -forward);
      case 'ArrowRight':
        return addDays(focusDay, forward);
      case 'Home':
        return view === 'day' ? null : startOfWeek(focusDay, firstDayOfWeek);
      case 'End':
        return view === 'day'
          ? null
          : addDays(startOfWeek(focusDay, firstDayOfWeek), 6);
      case 'PageUp':
        return e.shiftKey && view === 'month'
          ? addYears(focusDay, -1)
          : shiftPeriod(view, focusDay, -1);
      case 'PageDown':
        return e.shiftKey && view === 'month'
          ? addYears(focusDay, 1)
          : shiftPeriod(view, focusDay, 1);
      default:
        return null;
    }
  };

  const handleDayKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    // A key on an event inside the day is the event's.
    if (e.target !== e.currentTarget) return;
    let next = dayStep(e);
    if (e.key === 'ArrowUp') next = addDays(focusDay, -7);
    else if (e.key === 'ArrowDown') next = addDays(focusDay, 7);
    else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSlotClick?.(focusDay, startOfDay(addDays(focusDay, 1)));
      return;
    }
    if (!next) return;
    e.preventDefault();
    moveFocusTo(next);
  };

  // ---- Header --------------------------------------------------------------

  const [prevLabel, nextLabel] =
    view === 'month'
      ? [t.prevMonth, t.nextMonth]
      : view === 'week'
        ? [t.prevWeek, t.nextWeek]
        : [t.prevDay, t.nextDay];
  // The header moves the period and leaves focus on its button, so the tab
  // stop goes back to the period's own day and no move is left waiting.
  const goFromHeader = (next: Date) => {
    wantFocusRef.current = null;
    setFocusedDay(null);
    go(next);
  };
  const goPrevious = () => goFromHeader(shiftPeriod(view, date, -1));
  const goNext = () => goFromHeader(shiftPeriod(view, date, 1));
  const goToday = () => goFromHeader(startOfDay(new Date()));

  const parts: EventCalendarHeaderParts = {
    previous: (
      <IconButton
        className={cx('event-calendar-previous')}
        aria-label={prevLabel}
        onClick={goPrevious}
      >
        <ChevronPrevIcon />
      </IconButton>
    ),
    next: (
      <IconButton
        className={cx('event-calendar-next')}
        aria-label={nextLabel}
        onClick={goNext}
      >
        <ChevronNextIcon />
      </IconButton>
    ),
    today: (
      <Button type="button" onClick={goToday}>
        {t.today}
      </Button>
    ),
    title: (
      <div className={cx('event-calendar-title')} aria-live="polite">
        {title}
      </div>
    ),
    viewSwitch: (
      <SegmentedControl
        aria-label={t.view}
        value={view}
        onChange={next => changeView(next as EventCalendarView)}
      >
        <SegmentedControl.Segment value="month">
          {t.month}
        </SegmentedControl.Segment>
        <SegmentedControl.Segment value="week">
          {t.week}
        </SegmentedControl.Segment>
        <SegmentedControl.Segment value="day">{t.day}</SegmentedControl.Segment>
      </SegmentedControl>
    ),
    label: title,
    view,
    date,
    goPrevious,
    goNext,
    goToday,
    setView: changeView,
  };
  const header = headerTemplate ? (
    headerTemplate(parts)
  ) : (
    <>
      <Buttons hasAddons className={cx('event-calendar-nav')}>
        {parts.previous}
        {parts.next}
      </Buttons>
      {parts.today}
      {parts.title}
      {parts.viewSwitch}
    </>
  );

  // ---- Month view ----------------------------------------------------------

  const laneLimit =
    // `Infinity` draws every event. Anything that isn't a count is the default.
    maxEventsPerDay >= 0 ? Math.floor(maxEventsPerDay) : 3;

  const renderMonth = () => {
    const weeks = Array.from({ length: days.length / 7 }, (_, week) =>
      days.slice(week * 7, week * 7 + 7)
    );
    return (
      <div
        role="grid"
        aria-label={title}
        aria-busy={loading || undefined}
        className={cx('event-calendar-month')}
      >
        <div role="row" className={cx('event-calendar-weekdays')}>
          {weeks[0].map(day => (
            <div
              key={day.getDay()}
              role="columnheader"
              // A server and a browser can spell the full names differently.
              aria-label={
                hydrated ? formats.longDayNames[day.getDay()] : undefined
              }
              className={cx('event-calendar-weekday')}
            >
              {formats.dayNames[day.getDay()]}
            </div>
          ))}
        </div>
        {weeks.map(week => {
          const row = fitRow(placed, dayNumber(week[0]), 7, laneLimit);
          return (
            <div
              key={dayKey(week[0])}
              role="row"
              className={cx('event-calendar-week')}
            >
              {week.map((day, col) => {
                const { lanes, shown } = renderLanes(row.segments, col, true);
                const hidden = row.hidden[col];
                const total = shown + hidden;
                const isFocused = isSameDay(day, focusDay);
                const fullDate = formats.fullDate.format(day);
                return (
                  <div
                    key={dayKey(day)}
                    role="gridcell"
                    tabIndex={isFocused ? 0 : -1}
                    data-focused={isFocused || undefined}
                    data-day={dayKey(day)}
                    aria-current={
                      now && isSameDay(day, now) ? 'date' : undefined
                    }
                    className={cx('event-calendar-day', {
                      'is-today': now && isSameDay(day, now),
                      'is-outside': !isSameMonth(day, date),
                    })}
                    onKeyDown={handleDayKeyDown}
                    onFocus={e => {
                      if (e.target === e.currentTarget) setFocusedDay(day);
                    }}
                    onClick={e => {
                      // A click on an event or on "more" isn't on the day.
                      if (
                        (e.target as Element).closest('[data-event], button')
                      ) {
                        return;
                      }
                      setFocusedDay(day);
                      onSlotClick?.(day, startOfDay(addDays(day, 1)));
                    }}
                  >
                    {/* The day is named by what's in it, its date first and
                        then its events, so the words on show are in its name. */}
                    <div className={cx('event-calendar-day-number')}>
                      <span aria-hidden={hydrated || undefined}>
                        {formats.number(day.getDate())}
                      </span>
                      {hydrated ? (
                        <span className={cx('event-calendar-sr-only')}>
                          {total
                            ? `${fullDate}, ${t.eventCount(total)}`
                            : fullDate}
                        </span>
                      ) : null}
                    </div>
                    {lanes}
                    {hidden > 0 ? (
                      <button
                        type="button"
                        className={cx('event-calendar-more')}
                        aria-label={
                          hydrated
                            ? `${t.more(hidden)}, ${fullDate}`
                            : undefined
                        }
                        onClick={() => {
                          // The button goes with the month view, so focus
                          // moves on to the day view.
                          wantFocusRef.current = {
                            view: 'day',
                            day: dayNumber(day),
                          };
                          setFocusedDay(day);
                          go(day);
                          changeView('day');
                        }}
                      >
                        {t.more(hidden)}
                      </button>
                    ) : null}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    );
  };

  // ---- Week and day views --------------------------------------------------

  const slotStart = (day: Date, minutes: number) =>
    setTimeOfDay(day, {
      hours: Math.floor(minutes / 60),
      minutes: minutes % 60,
      seconds: 0,
      milliseconds: 0,
    });
  const clickSlot = (day: Date, minutes: number) => {
    const start = slotStart(day, minutes);
    onSlotClick?.(start, new Date(start.getTime() + slot * 60000));
  };

  const focusMinutes =
    focusedMinutes !== null &&
    focusedMinutes >= minMinutes &&
    focusedMinutes < endMinutes &&
    (focusedMinutes - minMinutes) % slot === 0
      ? focusedMinutes
      : // The slot a capped view opens at, so a Tab into the slots doesn't
        // scroll back to the first.
        openMinutes === null
        ? minMinutes
        : minMinutes +
          Math.min(
            Math.floor((openMinutes - minMinutes) / slot),
            slotCount - 1
          ) *
            slot;

  const handleSlotKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      const next = focusMinutes + (e.key === 'ArrowUp' ? -slot : slot);
      if (next < minMinutes || next >= endMinutes) return;
      wantFocusRef.current = { view, day: dayNumber(focusDay) };
      setFocusedMinutes(next);
      return;
    }
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      clickSlot(focusDay, focusMinutes);
      return;
    }
    const next = dayStep(e);
    if (!next) return;
    e.preventDefault();
    moveFocusTo(next);
  };

  const renderTime = () => {
    const firstDay = dayNumber(days[0]);
    const allDay = layoutRow(
      placed.filter(item => item.inAllDayRow),
      firstDay,
      days.length
    );
    const slots = Array.from(
      { length: slotCount },
      (_, i) => minMinutes + i * slot
    );
    const hours: number[] = [];
    for (let m = Math.ceil(minMinutes / 60) * 60; m < endMinutes; m += 60) {
      hours.push(m);
    }
    const nowMinutes = now ? wallMinutes(now) : -1;
    const interactive = !!onSlotClick;
    const content = (
      <>
        {view === 'week' ? (
          <div className={cx('event-calendar-day-heads')}>
            <div className={cx('event-calendar-gutter')} />
            {days.map(day => (
              <div
                key={dayKey(day)}
                className={cx('event-calendar-day-head', {
                  'is-today': now && isSameDay(day, now),
                })}
              >
                <span className={cx('event-calendar-weekday')}>
                  {formats.dayNames[day.getDay()]}
                </span>{' '}
                <span className={cx('event-calendar-day-number')}>
                  <span>{formats.number(day.getDate())}</span>
                </span>
              </div>
            ))}
          </div>
        ) : null}
        <div className={cx('event-calendar-all-day')}>
          <div className={cx('event-calendar-gutter')}>{t.allDay}</div>
          {days.map((day, col) => (
            <div
              key={dayKey(day)}
              className={cx('event-calendar-all-day-cell')}
            >
              {renderLanes(allDay, col).lanes}
            </div>
          ))}
        </div>
        <div className={cx('event-calendar-time-body')}>
          <div className={cx('event-calendar-axis')} aria-hidden="true">
            {hours.map(m => (
              <div
                key={m}
                className={cx('event-calendar-hour')}
                style={{ top: percent((m - minMinutes) / totalMinutes) }}
              >
                {formats.hour(m)}
              </div>
            ))}
          </div>
          <div className={cx('event-calendar-time-grid')}>
            <div
              // With no slots to press, the rows only draw the lines.
              role={interactive ? 'grid' : undefined}
              aria-label={interactive ? t.timeSlots : undefined}
              aria-hidden={interactive ? undefined : true}
              className={cx('event-calendar-slots')}
            >
              {slots.map(minutes => (
                <div
                  key={minutes}
                  role={interactive ? 'row' : undefined}
                  className={cx('event-calendar-slot-row', {
                    'is-hour': minutes % 60 === 0,
                  })}
                >
                  {days.map(day => {
                    const isFocused =
                      minutes === focusMinutes && isSameDay(day, focusDay);
                    return interactive ? (
                      <div
                        key={dayKey(day)}
                        role="gridcell"
                        tabIndex={isFocused ? 0 : -1}
                        data-focused={isFocused || undefined}
                        aria-label={
                          hydrated
                            ? `${formats.fullDate.format(day)}, ${formats.time(
                                minutes
                              )}`
                            : formats.time(minutes)
                        }
                        className={cx('event-calendar-slot')}
                        onKeyDown={handleSlotKeyDown}
                        onFocus={() => {
                          setFocusedDay(day);
                          setFocusedMinutes(minutes);
                        }}
                        onClick={() => clickSlot(day, minutes)}
                      />
                    ) : (
                      <div
                        key={dayKey(day)}
                        className={cx('event-calendar-slot')}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
            <div className={cx('event-calendar-columns')}>
              {days.map(day => {
                const blocks: DayBlock<TEvent>[] = layoutDay(
                  placed,
                  day,
                  minMinutes,
                  endMinutes,
                  slot * MIN_BLOCK_SLOTS
                );
                const showsNow =
                  now !== null &&
                  isSameDay(day, now) &&
                  nowMinutes >= minMinutes &&
                  nowMinutes < endMinutes;
                return (
                  <div
                    key={dayKey(day)}
                    className={cx('event-calendar-column', {
                      'is-today': now && isSameDay(day, now),
                    })}
                  >
                    {blocks.map(block =>
                      renderEvent(block.placed, 'block', block, {
                        style: {
                          top: percent(block.top),
                          height: percent(block.height),
                          insetInlineStart: percent(
                            block.column / block.columns
                          ),
                          width: percent(1 / block.columns),
                        },
                      })
                    )}
                    {showsNow ? (
                      <div
                        className={cx('event-calendar-now')}
                        style={{
                          top: percent(
                            (nowMinutes - minMinutes) / totalMinutes
                          ),
                        }}
                        aria-hidden="true"
                      />
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </>
    );
    return capped ? (
      <TimeViewport
        view={view}
        label={title}
        maxHeight={maxHeight}
        openAt={
          openMinutes === null
            ? null
            : (openMinutes - minMinutes) / totalMinutes
        }
        className={cx('event-calendar-time', 'has-max-height')}
        loading={loading}
      >
        {content}
      </TimeViewport>
    ) : (
      <div
        className={cx('event-calendar-time')}
        aria-busy={loading || undefined}
        // Where focus lands from a "more" button when no slot takes it.
        data-view
        tabIndex={-1}
      >
        {content}
      </div>
    );
  };

  // ---- Root ----------------------------------------------------------------

  const rootClass = usePrefixedClassNames('event-calendar', `is-${view}`, {
    [`is-${color}`]: color && validEventColors.includes(color),
    'is-loading': loading,
  });
  const named =
    rest['aria-label'] !== undefined || rest['aria-labelledby'] !== undefined;

  return (
    <div
      role={named ? 'group' : undefined}
      {...localeScope.rootAttrs}
      {...rest}
      ref={setRoot}
      className={classNames(rootClass, bulmaHelperClasses, className)}
    >
      {header === null || header === undefined || header === false ? null : (
        <div className={cx('event-calendar-header')}>{header}</div>
      )}
      {view === 'month' ? renderMonth() : renderTime()}
    </div>
  );
}) as EventCalendarComponent;

EventCalendar.displayName = 'EventCalendar';

export default EventCalendar;
