export type PickerPosition =
  'bottom-left' | 'bottom-right' | 'top-left' | 'top-right' | 'auto';

export type HourFormat = '12' | '24';

export type DayOfWeek = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/**
 * Whether a key is Alt+ArrowDown or Alt+ArrowUp, which open and close a
 * picker's popover. The calendar and the time wheels leave both to it rather
 * than reading them as plain arrows.
 */
export const isPopoverToggleKey = (e: {
  altKey: boolean;
  key: string;
}): boolean => e.altKey && (e.key === 'ArrowDown' || e.key === 'ArrowUp');

/**
 * The unit a date picker selects: a day, a week, a month, a quarter or a
 * year.
 */
export type DateGranularity = 'day' | 'week' | 'month' | 'quarter' | 'year';

/**
 * A range of days, start first. Either end may be `null` while the range is
 * half filled, and `[null, null]` is empty. A picker whose `granularity` is a
 * week, month, quarter or year gives each end as the first day of its period,
 * the end's too, so the range runs on to the end of that last period.
 */
export type DateRangeValue = [Date | null, Date | null];

/**
 * A range of times, start first. Each end is a `Date` read for its time of
 * day. Either end may be `null` while the range is half filled, and
 * `[null, null]` is empty.
 */
export type TimeRangeValue = [Date | null, Date | null];

/**
 * A range from one date and time to another, start first. Either end may be
 * `null` while the range is half filled, and `[null, null]` is empty.
 */
export type DateTimeRangeValue = [Date | null, Date | null];

/** What `Calendar`'s `dayTemplate` is told about the day it draws. */
export interface CalendarDayState {
  /** It's today. Always `false` on the server and until the page hydrates. */
  isToday: boolean;
  /** It's picked, or it's an end of the picked range or inside it. */
  isSelected: boolean;
  /**
   * It can't be picked: the Calendar is `disabled`, or the day is outside
   * `min` and `max`, or ruled out by `shouldDisableDate` or
   * `unselectableDates`, or `maxSelected` days are picked and it isn't one
   * of them.
   */
  isDisabled: boolean;
  /** It belongs to the month before or after, shown because of `nearbyMonthDays`. */
  isOutsideMonth: boolean;
}

/**
 * Translatable strings used across the pickers. Pass via the `labels`
 * prop to override defaults; consumers manage their own locale-driven mapping.
 */
export interface PickerLabels {
  // Calendar
  prevMonth?: string;
  nextMonth?: string;
  /** Month grid header: steps back a year. */
  prevYear?: string;
  /** Month grid header: steps forward a year. */
  nextYear?: string;
  chooseDate?: string;
  /** Launcher and popover name when the picker selects a week. */
  chooseWeek?: string;
  /** Launcher and popover name when the picker selects a month. */
  chooseMonth?: string;
  /** Launcher and popover name when the picker selects a quarter. */
  chooseQuarter?: string;
  /** Launcher, popover and year list name when the picker selects a year. */
  chooseYear?: string;
  /**
   * Names the week-number column `weekNumbers` adds, and with its number each
   * week in it: "Week 51".
   * @defaultValue 'Week'
   */
  week?: string;
  /**
   * What a quarter is written with before its number, "Q3": in the quarter
   * grid's cells, where it is the cell's accessible name too, and in a
   * quarter picker's field, for the `Q` format token.
   * @defaultValue 'Q'
   */
  quarter?: string;
  /** Range picking: names the start of a range, in the calendar and the field. */
  rangeStart?: string;
  /** Range picking: names the end of a range, in the calendar and the field. */
  rangeEnd?: string;
  /**
   * Range picking: describes the day a pending range would end on, the one
   * the pointer or the keyboard is on, until it is picked.
   */
  rangePreviewEnd?: string;
  /** Range picking: shown between the start and end inputs. */
  rangeSeparator?: string;
  /** Range picking: names the launcher and the popover. */
  chooseDateRange?: string;
  /** Picking several dates: names the launcher and the popover. */
  chooseDates?: string;
  /**
   * Picking several dates: goes before how many are picked, which a screen
   * reader hears after each pick, "Selected dates: 3".
   */
  selectedDates?: string;
  /**
   * Picking several dates: written between the dates in the field.
   * @defaultValue ', '
   */
  dateSeparator?: string;
  /**
   * Names the list of `presets` beside the calendar.
   * @defaultValue 'Presets'
   */
  presets?: string;
  // Time spinner
  hours?: string;
  minutes?: string;
  seconds?: string;
  /**
   * Time wheels: names the AM/PM column a 12-hour picker shows.
   * @defaultValue 'AM/PM'
   */
  ampm?: string;
  /** @deprecated Rendered nowhere: no picker reads it. It goes in the next major. */
  increaseHours?: string;
  /** @deprecated Rendered nowhere: no picker reads it. It goes in the next major. */
  decreaseHours?: string;
  /** @deprecated Rendered nowhere: no picker reads it. It goes in the next major. */
  increaseMinutes?: string;
  /** @deprecated Rendered nowhere: no picker reads it. It goes in the next major. */
  decreaseMinutes?: string;
  /** @deprecated Rendered nowhere: no picker reads it. It goes in the next major. */
  increaseSeconds?: string;
  /** @deprecated Rendered nowhere: no picker reads it. It goes in the next major. */
  decreaseSeconds?: string;
  /** @deprecated Rendered nowhere: no picker reads it. It goes in the next major. */
  toggleAmPm?: string;
  chooseTime?: string;
  /** Time range picking: names the start input and the start's wheels. */
  timeRangeStart?: string;
  /** Time range picking: names the end input and the end's wheels. */
  timeRangeEnd?: string;
  /** Time range picking: names the launcher and the popover. */
  chooseTimeRange?: string;
  chooseDateTime?: string;
  /** Date and time range picking: names the launcher and the popover. */
  chooseDateTimeRange?: string;
  // Footer buttons
  now?: string;
  today?: string;
  clear?: string;
  cancel?: string;
  ok?: string;
  /** Mobile footer: text link that reverts to the value at open (like iOS). */
  reset?: string;
  /** Mobile footer: aria-label for the circular checkmark commit button. */
  done?: string;
  /** DateTimeInput footer: label preceding the selected-time display. */
  time?: string;
}

export const DEFAULT_PICKER_LABELS: Required<PickerLabels> = {
  prevMonth: 'Previous month',
  nextMonth: 'Next month',
  prevYear: 'Previous year',
  nextYear: 'Next year',
  chooseDate: 'Choose date',
  chooseWeek: 'Choose week',
  chooseMonth: 'Choose month',
  chooseQuarter: 'Choose quarter',
  chooseYear: 'Choose year',
  week: 'Week',
  quarter: 'Q',
  rangeStart: 'Start date',
  rangeEnd: 'End date',
  rangePreviewEnd: 'Choose as end date',
  rangeSeparator: '–',
  chooseDateRange: 'Choose date range',
  chooseDates: 'Choose dates',
  selectedDates: 'Selected dates',
  dateSeparator: ', ',
  presets: 'Presets',
  hours: 'hours',
  minutes: 'minutes',
  seconds: 'seconds',
  ampm: 'AM/PM',
  increaseHours: 'Increase hours',
  decreaseHours: 'Decrease hours',
  increaseMinutes: 'Increase minutes',
  decreaseMinutes: 'Decrease minutes',
  increaseSeconds: 'Increase seconds',
  decreaseSeconds: 'Decrease seconds',
  toggleAmPm: 'Toggle AM/PM',
  chooseTime: 'Choose time',
  timeRangeStart: 'Start time',
  timeRangeEnd: 'End time',
  chooseTimeRange: 'Choose time range',
  chooseDateTime: 'Choose date and time',
  chooseDateTimeRange: 'Choose date and time range',
  now: 'Now',
  today: 'Today',
  clear: 'Clear',
  cancel: 'Cancel',
  ok: 'OK',
  reset: 'Reset',
  done: 'Done',
  time: 'Time',
};

/**
 * Merge user-supplied label overrides with the defaults. A key set to
 * `undefined` keeps its default, so a locale table that is missing a string
 * still names its control instead of leaving it with no accessible name.
 */
export const mergeLabels = (
  overrides?: PickerLabels
): Required<PickerLabels> => {
  const merged = { ...DEFAULT_PICKER_LABELS };
  for (const [key, value] of Object.entries(overrides ?? {})) {
    if (value !== undefined) merged[key as keyof PickerLabels] = value;
  }
  return merged;
};
