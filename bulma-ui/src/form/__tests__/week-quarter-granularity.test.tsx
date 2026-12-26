// Week and quarter picking (#2904): `granularity="week"` and `"quarter"` on
// DateInput and Calendar, and the `weekNumbers` column on every picker that
// draws the day grid.
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { act, fireEvent, render } from '@testing-library/react';
import { Calendar as CalendarGrid } from '../_pickerInternals/Calendar';
import type { CalendarProps as GridProps } from '../_pickerInternals/Calendar';
import {
  endOfPeriod,
  isPeriodUnselectable,
  makeDate,
  startOfPeriod,
  clampFocus,
  startOfWeek,
  weekOfYear,
} from '../_pickerInternals/dateUtils';
import {
  formatDate,
  fromIsoValue,
  parseDate,
  toIsoValue,
} from '../_pickerInternals/formatters';
import {
  buildSegmentMap,
  incrementSegmentValue,
  setSegmentValue,
} from '../_pickerInternals/segmentMap';
import {
  DEFAULT_PICKER_LABELS,
  type DayOfWeek,
} from '../_pickerInternals/pickerTypes';
import * as nativeInputSupport from '../_pickerInternals/nativeInputSupport';
import { Calendar } from '../Calendar';
import { DateInput } from '../DateInput';
import { DateRangeInput } from '../DateRangeInput';
import { DateTimeInput } from '../DateTimeInput';
import { ConfigProvider } from '../../helpers/Config';
import { LocaleProvider } from '../../helpers/LocaleProvider';

beforeAll(() => {
  // jsdom has no layout, and the year list scrolls its year into view.
  HTMLElement.prototype.scrollIntoView = vi.fn();
  if (!window.matchMedia) {
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      writable: true,
      value: (query: string) =>
        ({
          matches: false,
          media: query,
          addEventListener: () => {},
          removeEventListener: () => {},
          addListener: () => {},
          removeListener: () => {},
          dispatchEvent: () => true,
          onchange: null,
        }) as unknown as MediaQueryList,
    });
  }
});

// June 2024 starts on a Saturday. The 15th is a Saturday too: its week runs
// 9 to 15 June from Sunday, and 10 to 16 June from Monday.
const June15_2024 = new Date(2024, 5, 15);

const ymd = (d: Date) => [d.getFullYear(), d.getMonth() + 1, d.getDate()];

describe('week and quarter periods', () => {
  it('starts a week on the first day of the week', () => {
    expect(ymd(startOfWeek(June15_2024))).toEqual([2024, 6, 9]);
    expect(ymd(startOfWeek(June15_2024, 1))).toEqual([2024, 6, 10]);
    expect(ymd(startOfWeek(June15_2024, 6))).toEqual([2024, 6, 15]);
    // A day the week starts on is its own start, across a month's edge too.
    expect(ymd(startOfWeek(new Date(2024, 5, 1), 0))).toEqual([2024, 5, 26]);
  });

  it('bounds a week by firstDayOfWeek', () => {
    const noon = new Date(2024, 5, 15, 12, 30);
    const start = startOfPeriod(noon, 'week', 1);
    expect(ymd(start)).toEqual([2024, 6, 10]);
    expect(start.getHours()).toBe(0);
    const end = endOfPeriod(noon, 'week', 1);
    expect(ymd(end)).toEqual([2024, 6, 16]);
    expect([end.getHours(), end.getMilliseconds()]).toEqual([23, 999]);
    // Sunday first unless told otherwise.
    expect(ymd(startOfPeriod(noon, 'week'))).toEqual([2024, 6, 9]);
    expect(ymd(endOfPeriod(noon, 'week'))).toEqual([2024, 6, 15]);
  });

  it.each([
    [new Date(2024, 0, 31), [2024, 1, 1], [2024, 3, 31]],
    [new Date(2024, 4, 15), [2024, 4, 1], [2024, 6, 30]],
    [new Date(2024, 8, 30), [2024, 7, 1], [2024, 9, 30]],
    [new Date(2024, 11, 31), [2024, 10, 1], [2024, 12, 31]],
  ])('bounds the quarter holding %s', (d, start, end) => {
    expect(ymd(startOfPeriod(d, 'quarter'))).toEqual(start);
    expect(ymd(endOfPeriod(d, 'quarter'))).toEqual(end);
    expect(endOfPeriod(d, 'quarter').getHours()).toBe(23);
  });

  it('keeps a year below 100 in a quarter and a week', () => {
    expect(ymd(startOfPeriod(makeDate(19, 4, 15), 'quarter'))).toEqual([
      19, 4, 1,
    ]);
    expect(startOfPeriod(makeDate(19, 4, 15), 'week').getFullYear()).toBe(19);
  });

  it('rules a week or quarter out only when every day in it is', () => {
    const weekdaysOff = (d: Date) => d.getDay() !== 0 && d.getDay() !== 6;
    // Saturday and Sunday are left, so every week still has a day.
    expect(
      isPeriodUnselectable(June15_2024, 'week', {
        shouldDisableDate: weekdaysOff,
      })
    ).toBe(false);
    expect(
      isPeriodUnselectable(June15_2024, 'week', {
        shouldDisableDate: () => true,
      })
    ).toBe(true);
    // The week of 10 to 16 June from Monday lies after a max of the 9th,
    // while the Sunday-first week of 9 to 15 June holds it.
    const max = new Date(2024, 5, 9);
    expect(isPeriodUnselectable(June15_2024, 'week', { max }, 1)).toBe(true);
    expect(isPeriodUnselectable(June15_2024, 'week', { max }, 0)).toBe(false);
    expect(
      isPeriodUnselectable(June15_2024, 'quarter', {
        min: new Date(2024, 5, 30),
      })
    ).toBe(false);
    expect(
      isPeriodUnselectable(June15_2024, 'quarter', {
        min: new Date(2024, 6, 1),
      })
    ).toBe(true);
  });
});

describe('weekOfYear', () => {
  it.each([
    // ISO 8601: week 1 holds 4 January.
    [new Date(2024, 5, 15), 1, 2024, 24],
    [new Date(2021, 0, 1), 1, 2020, 53],
    [new Date(2021, 0, 4), 1, 2021, 1],
    [new Date(2024, 11, 31), 1, 2025, 1],
    [new Date(2025, 11, 29), 1, 2026, 1],
    [new Date(2026, 11, 31), 1, 2026, 53],
    // Any other first day: week 1 holds 1 January.
    [new Date(2024, 5, 15), 0, 2024, 24],
    [new Date(2021, 0, 1), 0, 2021, 1],
    [new Date(2025, 11, 28), 0, 2026, 1],
    [new Date(2025, 11, 27), 0, 2025, 52],
    [new Date(2024, 0, 6), 6, 2024, 2],
  ] as [Date, DayOfWeek, number, number][])(
    'numbers %s with the week starting on day %i',
    (d, firstDayOfWeek, year, week) => {
      expect(weekOfYear(d, firstDayOfWeek)).toEqual({ year, week });
    }
  );

  it('counts whole weeks across a clock change', () => {
    // Late March and late October hold the clock changes of most zones.
    for (const d of [new Date(2024, 2, 31), new Date(2024, 9, 27)]) {
      expect(Number.isInteger(weekOfYear(d, 1).week)).toBe(true);
      expect(Number.isInteger(weekOfYear(d, 0).week)).toBe(true);
    }
  });

  it('starts on Sunday unless told otherwise', () => {
    expect(weekOfYear(new Date(2021, 0, 1))).toEqual({ year: 2021, week: 1 });
  });
});

describe('week and quarter values', () => {
  it('writes a week as its ISO week and reads it back as its Monday', () => {
    expect(toIsoValue(new Date(2024, 5, 15), 'week')).toBe('2024-W24');
    expect(toIsoValue(new Date(2021, 0, 1), 'week')).toBe('2020-W53');
    expect(toIsoValue(new Date(2024, 0, 3), 'week')).toBe('2024-W01');
    expect(ymd(fromIsoValue('2024-W24', 'week')!)).toEqual([2024, 6, 10]);
    expect(ymd(fromIsoValue('2020-W53', 'week')!)).toEqual([2020, 12, 28]);
    expect(ymd(fromIsoValue('2026-W01', 'week')!)).toEqual([2025, 12, 29]);
  });

  it('reads no week a year does not have, and no other shape', () => {
    expect(fromIsoValue('2024-W53', 'week')).toBeNull();
    expect(fromIsoValue('2024-W00', 'week')).toBeNull();
    expect(fromIsoValue('2024-06-10', 'week')).toBeNull();
    expect(fromIsoValue('', 'week')).toBeNull();
  });

  it('writes nothing for a week before year 1', () => {
    expect(toIsoValue(makeDate(0, 5, 1), 'week')).toBe('');
  });

  it('writes a quarter as its day, since HTML has no quarter', () => {
    expect(toIsoValue(new Date(2024, 3, 1), 'quarter')).toBe('2024-04-01');
    expect(ymd(fromIsoValue('2024-04-01', 'quarter')!)).toEqual([2024, 4, 1]);
  });

  it('formats and parses the Q token', () => {
    expect(formatDate(new Date(2024, 0, 1), 'YYYY-Q', undefined, 'Q')).toBe(
      '2024-Q1'
    );
    expect(formatDate(new Date(2024, 5, 15), 'YYYY-Q', undefined, 'Q')).toBe(
      '2024-Q2'
    );
    expect(formatDate(new Date(2024, 11, 31), 'Q YYYY', undefined, 'Q')).toBe(
      'Q4 2024'
    );
    expect(ymd(parseDate('2024-Q3', 'YYYY-Q', undefined, 'Q')!)).toEqual([
      2024, 7, 1,
    ]);
    expect(ymd(parseDate('Q4 2024', 'Q YYYY', undefined, 'Q')!)).toEqual([
      2024, 10, 1,
    ]);
    expect(parseDate('2024-Q5', 'YYYY-Q', undefined, 'Q')).toBeNull();
    expect(parseDate('2024-3', 'YYYY-Q', undefined, 'Q')).toBeNull();
    // A month beside the quarter wins, as the finer part.
    expect(ymd(parseDate('2024-Q1-05', 'YYYY-Q-MM', undefined, 'Q')!)).toEqual([
      2024, 5, 1,
    ]);
  });

  it('maps Q as a quarter segment two characters wide', () => {
    const map = buildSegmentMap('YYYY-Q', 'Q')!;
    expect(map.segments[2]).toEqual({
      kind: 'quarter',
      token: 'Q',
      start: 5,
      end: 7,
    });
    expect(map.editable).toEqual([0, 2]);
  });

  it('steps a quarter in place, wrapping inside the year', () => {
    const seg = buildSegmentMap('YYYY-Q', 'Q')!.segments[2];
    const step = (d: Date, delta: number) =>
      ymd(incrementSegmentValue(seg, d, delta, false));
    expect(step(new Date(2024, 3, 1), 1)).toEqual([2024, 7, 1]);
    expect(step(new Date(2024, 9, 1), 1)).toEqual([2024, 1, 1]);
    expect(step(new Date(2024, 0, 1), -1)).toEqual([2024, 10, 1]);
    // The day clamps to the month it lands in.
    expect(step(new Date(2024, 2, 31), 1)).toEqual([2024, 6, 30]);
  });

  it('sets a quarter from one digit, clamped to 1 through 4', () => {
    const seg = buildSegmentMap('YYYY-Q', 'Q')!.segments[2];
    const set = (d: Date, digits: string) => {
      const { date, advance } = setSegmentValue(seg, d, digits, false);
      return [...ymd(date), advance];
    };
    expect(set(new Date(2024, 0, 1), '3')).toEqual([2024, 7, 1, true]);
    expect(set(new Date(2024, 0, 1), '9')).toEqual([2024, 10, 1, true]);
    expect(set(new Date(2024, 0, 1), '0')).toEqual([2024, 1, 1, true]);
    // The month keeps its place in the quarter, and the day clamps.
    expect(set(new Date(2024, 4, 31), '1')).toEqual([2024, 2, 29, true]);
  });

  it('names the new parts by default', () => {
    expect(DEFAULT_PICKER_LABELS).toMatchObject({
      chooseWeek: 'Choose week',
      chooseQuarter: 'Choose quarter',
      week: 'Week',
      quarter: 'Q',
    });
  });
});

// ---------------------------------------------------------------------------
// The grid
// ---------------------------------------------------------------------------

type SingleProps = Extract<GridProps, { value: Date | null }>;

const Grid: React.FC<Partial<SingleProps> & { initialValue?: Date | null }> = ({
  onSelect,
  onFocusedDateChange,
  focusedDate = June15_2024,
  initialValue = null,
  ...props
}) => {
  const [focused, setFocused] = React.useState(focusedDate);
  const [value, setValue] = React.useState<Date | null>(initialValue);
  return (
    <CalendarGrid
      value={value}
      focusedDate={focused}
      onSelect={d => {
        setValue(d);
        onSelect?.(d);
      }}
      onFocusedDateChange={d => {
        setFocused(d);
        onFocusedDateChange?.(d);
      }}
      {...props}
    />
  );
};

const grid = (container: HTMLElement) =>
  container.querySelector<HTMLElement>('[role="grid"]')!;
const press = (container: HTMLElement, key: string) =>
  fireEvent.keyDown(grid(container), { key });
const cells = (container: HTMLElement) =>
  Array.from(container.querySelectorAll<HTMLElement>('[role="gridcell"]'));
/** A day of the month on show, by its number. */
const dayCell = (container: HTMLElement, n: number) =>
  cells(container).find(
    c => c.textContent === String(n) && !c.classList.contains('is-other-month')
  )!;
const selectedDays = (container: HTMLElement) =>
  cells(container)
    .filter(c => c.getAttribute('aria-selected') === 'true')
    .map(c => c.textContent);
const focused = (container: HTMLElement) =>
  container.querySelector<HTMLElement>('[data-focused="true"]')!;

describe('Calendar week granularity', () => {
  it('keeps the day grid and marks its root', () => {
    const { container } = render(<Grid granularity="week" />);
    expect(container.firstElementChild).toHaveClass(
      'dateinput',
      'is-week-granularity'
    );
    expect(cells(container)).toHaveLength(42);
    expect(container.querySelector('.dateinput-day-names')).not.toBeNull();
    // A day picker's root carries no such mark.
    const day = render(<Grid />);
    expect(day.container.firstElementChild).not.toHaveClass(
      'is-week-granularity'
    );
  });

  it('picks the first day of the clicked week', () => {
    const onSelect = vi.fn();
    const { container } = render(
      <Grid granularity="week" onSelect={onSelect} />
    );
    fireEvent.click(dayCell(container, 12));
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(ymd(onSelect.mock.calls[0][0])).toEqual([2024, 6, 9]);
    expect(onSelect.mock.calls[0][0].getHours()).toBe(0);
  });

  it('starts the week on firstDayOfWeek', () => {
    const onSelect = vi.fn();
    const { container } = render(
      <Grid granularity="week" firstDayOfWeek={1} onSelect={onSelect} />
    );
    fireEvent.click(dayCell(container, 16));
    expect(ymd(onSelect.mock.calls[0][0])).toEqual([2024, 6, 10]);
  });

  it('picks the focused week with Enter and Space, at midnight', () => {
    const onSelect = vi.fn();
    const { container } = render(
      <Grid
        granularity="week"
        focusedDate={new Date(2024, 5, 12, 15, 30)}
        onSelect={onSelect}
      />
    );
    press(container, 'Enter');
    press(container, ' ');
    expect(onSelect).toHaveBeenCalledTimes(2);
    for (const [picked] of onSelect.mock.calls) {
      expect(ymd(picked)).toEqual([2024, 6, 9]);
      expect(picked.getHours()).toBe(0);
    }
  });

  it('selects every day of the picked week, as a band with filled ends', () => {
    const { container } = render(
      <Grid granularity="week" initialValue={new Date(2024, 5, 12)} />
    );
    expect(selectedDays(container)).toEqual([
      '9',
      '10',
      '11',
      '12',
      '13',
      '14',
      '15',
    ]);
    expect(dayCell(container, 9)).toHaveClass('is-selected', 'is-range-start');
    expect(dayCell(container, 15)).toHaveClass('is-selected', 'is-range-end');
    expect(dayCell(container, 12)).toHaveClass('is-in-range');
    expect(dayCell(container, 12)).not.toHaveClass('is-selected');
    expect(dayCell(container, 12)).not.toHaveClass('is-preview');
    // The week before and after stay as they were.
    expect(dayCell(container, 8)).toHaveAttribute('aria-selected', 'false');
    expect(dayCell(container, 16)).toHaveAttribute('aria-selected', 'false');
    // Seven selected cells need a grid that allows more than one.
    expect(grid(container)).toHaveAttribute('aria-multiselectable', 'true');
    expect(grid(container)).not.toHaveAttribute('aria-describedby');
  });

  it('selects nothing with no value', () => {
    const { container } = render(<Grid granularity="week" />);
    expect(selectedDays(container)).toEqual([]);
  });

  it('moves the selection to a newly picked week', () => {
    const { container } = render(
      <Grid granularity="week" initialValue={new Date(2024, 5, 12)} />
    );
    fireEvent.click(dayCell(container, 20));
    expect(selectedDays(container)).toEqual([
      '16',
      '17',
      '18',
      '19',
      '20',
      '21',
      '22',
    ]);
  });

  it('selects a nearby month’s days of the picked week', () => {
    // 30 June 2024 is a Sunday, so its week runs into July.
    const { container } = render(
      <Grid granularity="week" initialValue={new Date(2024, 5, 30)} />
    );
    const selected = cells(container).filter(
      c => c.getAttribute('aria-selected') === 'true'
    );
    expect(selected.map(c => c.textContent)).toEqual([
      '30',
      '1',
      '2',
      '3',
      '4',
      '5',
      '6',
    ]);
    expect(selected[6]).toHaveClass('is-other-month', 'is-range-end');
  });

  it('tells dayContent that every day of the picked week is selected', () => {
    const seen: Record<number, boolean> = {};
    render(
      <Grid
        granularity="week"
        initialValue={new Date(2024, 5, 12)}
        nearbyMonthDays={false}
        dayContent={(date, state) => {
          seen[date.getDate()] = state.isSelected;
          return null;
        }}
      />
    );
    expect([seen[8], seen[9], seen[12], seen[15], seen[16]]).toEqual([
      false,
      true,
      true,
      true,
      false,
    ]);
  });

  it('lets a day that is disabled on its own pick its week', () => {
    const onSelect = vi.fn();
    const weekdaysOnly = (d: Date) => d.getDay() === 0 || d.getDay() === 6;
    const { container } = render(
      <Grid
        granularity="week"
        shouldDisableDate={weekdaysOnly}
        onSelect={onSelect}
      />
    );
    // The 15th is a Saturday: off for a day picker, a way into its week here.
    expect(dayCell(container, 15)).not.toBeDisabled();
    fireEvent.click(dayCell(container, 15));
    expect(ymd(onSelect.mock.calls[0][0])).toEqual([2024, 6, 9]);
    // The same rule disables the day in a day picker.
    const day = render(<Grid shouldDisableDate={weekdaysOnly} />);
    expect(dayCell(day.container, 15)).toBeDisabled();
  });

  it('disables a week whose every day is disabled, and only that week', () => {
    const onSelect = vi.fn();
    const { container } = render(
      <Grid
        granularity="week"
        min={new Date(2024, 5, 12)}
        max={new Date(2024, 5, 19)}
        onSelect={onSelect}
      />
    );
    // 2 to 8 June lies wholly before min, 23 to 29 June wholly after max.
    for (const n of [2, 5, 8, 23, 29]) {
      expect(dayCell(container, n)).toBeDisabled();
      expect(dayCell(container, n)).toHaveClass('is-disabled');
    }
    // The weeks holding min and max stay whole, the days outside them too.
    for (const n of [9, 11, 12, 15, 16, 19, 20, 22]) {
      expect(dayCell(container, n)).not.toBeDisabled();
    }
    fireEvent.click(dayCell(container, 5));
    expect(onSelect).not.toHaveBeenCalled();
    fireEvent.click(dayCell(container, 9));
    expect(ymd(onSelect.mock.calls[0][0])).toEqual([2024, 6, 9]);
  });

  it('picks nothing with Enter on a week that is ruled out', () => {
    const onSelect = vi.fn();
    const { container } = render(
      <Grid
        granularity="week"
        shouldDisableDate={() => true}
        onSelect={onSelect}
      />
    );
    press(container, 'Enter');
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('moves by day and by week with the arrows, as the day grid does', () => {
    const { container } = render(<Grid granularity="week" />);
    press(container, 'ArrowDown');
    expect(focused(container).textContent).toBe('22');
    press(container, 'ArrowLeft');
    expect(focused(container).textContent).toBe('21');
    press(container, 'Home');
    expect(focused(container).textContent).toBe('16');
  });

  it('picks nothing while read-only or disabled', () => {
    const onSelect = vi.fn();
    const readOnly = render(
      <Grid granularity="week" readOnly onSelect={onSelect} />
    );
    fireEvent.click(dayCell(readOnly.container, 12));
    press(readOnly.container, 'Enter');
    const disabled = render(
      <Grid granularity="week" disabled onSelect={onSelect} />
    );
    expect(dayCell(disabled.container, 12)).toBeDisabled();
    expect(onSelect).not.toHaveBeenCalled();
  });
});

describe('Calendar week numbers', () => {
  const numbers = (container: HTMLElement) =>
    Array.from(
      container.querySelectorAll<HTMLElement>('[role="rowheader"]')
    ).map(h => h.textContent);

  it('draws no column unless asked', () => {
    const { container } = render(<Grid />);
    expect(container.querySelector('[role="rowheader"]')).toBeNull();
    expect(container.querySelector('.dateinput-week-number')).toBeNull();
    expect(container.firstElementChild).not.toHaveClass('has-week-numbers');
    expect(
      container.querySelectorAll('.dateinput-day-names > [role="columnheader"]')
    ).toHaveLength(7);
  });

  it('starts each week with its number, and heads the column', () => {
    const { container } = render(<Grid weekNumbers />);
    expect(container.firstElementChild).toHaveClass('has-week-numbers');
    const headers = container.querySelectorAll(
      '.dateinput-day-names > [role="columnheader"]'
    );
    expect(headers).toHaveLength(8);
    expect(headers[0]).toHaveClass('dateinput-week-number');
    expect(headers[0]).toHaveAttribute('aria-label', 'Week');
    // June 2024 from Sunday: 26 May to 6 July.
    expect(numbers(container)).toEqual(['22', '23', '24', '25', '26', '27']);
    for (const row of container.querySelectorAll('.dateinput-week')) {
      expect(row.firstElementChild).toHaveAttribute('role', 'rowheader');
      expect(row.firstElementChild).toHaveClass('dateinput-week-number');
      // The days stay seven to a row, after the number.
      expect(row.querySelectorAll(':scope > [role="gridcell"]')).toHaveLength(
        7
      );
    }
    const first = container.querySelector('[role="rowheader"]')!;
    expect(first).toHaveAttribute('aria-label', 'Week 22');
    // A number is no button and takes no focus.
    expect(first.tagName).toBe('DIV');
    expect(first).not.toHaveAttribute('tabindex');
  });

  it('numbers by ISO 8601 when the week starts on Monday', () => {
    // January 2021 from Monday opens with 28 December, in week 53 of 2020.
    const { container } = render(
      <Grid
        weekNumbers
        firstDayOfWeek={1}
        focusedDate={new Date(2021, 0, 15)}
      />
    );
    expect(numbers(container)).toEqual(['53', '1', '2', '3', '4', '5']);
  });

  it('numbers from the week holding 1 January otherwise', () => {
    const { container } = render(
      <Grid weekNumbers focusedDate={new Date(2021, 0, 15)} />
    );
    expect(numbers(container)).toEqual(['1', '2', '3', '4', '5', '6']);
  });

  it('names the column and its weeks with the week label', () => {
    const { container } = render(
      <Grid weekNumbers labels={{ week: 'Semaine' }} />
    );
    expect(
      container.querySelector('.dateinput-day-names > [role="columnheader"]')
    ).toHaveAttribute('aria-label', 'Semaine');
    expect(container.querySelector('[role="rowheader"]')).toHaveAttribute(
      'aria-label',
      'Semaine 22'
    );
  });

  it('writes the numbers in the locale’s digits', () => {
    const { container } = render(<Grid weekNumbers locale="ar-EG" />);
    expect(numbers(container)[0]).toBe('٢٢');
    expect(container.querySelector('[role="rowheader"]')).toHaveAttribute(
      'aria-label',
      'Week ٢٢'
    );
  });

  it('leaves a week with no day on show blank, and hidden', () => {
    // February 2026 starts on a Sunday and fills four weeks, so without
    // nearby days its last two rows hold only March.
    const { container } = render(
      <Grid
        weekNumbers
        nearbyMonthDays={false}
        focusedDate={new Date(2026, 1, 15)}
      />
    );
    const rows = Array.from(container.querySelectorAll('.dateinput-week'));
    for (const row of rows.slice(4)) {
      expect(row).toHaveAttribute('aria-hidden', 'true');
      expect(row.firstElementChild).toHaveClass('dateinput-week-number');
      expect(row.firstElementChild!.textContent).toBe('');
      expect(row.firstElementChild).not.toHaveAttribute('aria-label');
    }
    expect(numbers(container)).toEqual(['6', '7', '8', '9', '', '']);
  });

  it('shows beside a week picker and a range', () => {
    const week = render(<Grid weekNumbers granularity="week" />);
    expect(numbers(week.container)).toHaveLength(6);
    const range = render(
      <CalendarGrid
        weekNumbers
        range={[null, null]}
        onRangeSelect={() => {}}
        focusedDate={June15_2024}
        onFocusedDateChange={() => {}}
      />
    );
    expect(numbers(range.container)).toHaveLength(6);
  });

  it('is left out of the month and year views', () => {
    for (const granularity of ['month', 'quarter', 'year'] as const) {
      const { container } = render(
        <Grid weekNumbers granularity={granularity} />
      );
      expect(container.querySelector('.dateinput-week-number')).toBeNull();
    }
  });
});

describe('Calendar quarter granularity', () => {
  const quarter = (container: HTMLElement, n: number) =>
    cells(container).find(c => c.textContent === `Q${n}`)!;

  it('shows the focused year as four quarters in one row', () => {
    const { container, getByText } = render(
      <Grid granularity="quarter" id="cal" />
    );
    expect(getByText('2024')).toHaveAttribute('id', 'cal-label');
    expect(grid(container)).toHaveAttribute('aria-labelledby', 'cal-label');
    expect(grid(container)).toHaveClass('dateinput-months-grid');
    const rows = container.querySelectorAll('[role="row"]');
    expect(rows).toHaveLength(1);
    expect(rows[0]).toHaveClass('dateinput-months-row', 'is-quarters');
    expect(cells(container).map(c => c.textContent)).toEqual([
      'Q1',
      'Q2',
      'Q3',
      'Q4',
    ]);
    expect(quarter(container, 2)).toHaveClass('dateinput-month-cell');
    expect(container.querySelector('.dateinput-day-names')).toBeNull();
    // The month grid's row carries no such mark.
    const month = render(<Grid granularity="month" />);
    expect(month.container.querySelector('.is-quarters')).toBeNull();
  });

  it('holds the tab stop on the focused quarter', () => {
    const { container } = render(<Grid granularity="quarter" />);
    expect(cells(container).filter(c => c.tabIndex === 0)).toEqual([
      quarter(container, 2),
    ]);
  });

  it('picks the first day of the clicked quarter', () => {
    const onSelect = vi.fn();
    const { container } = render(
      <Grid granularity="quarter" onSelect={onSelect} />
    );
    fireEvent.click(quarter(container, 3));
    expect(ymd(onSelect.mock.calls[0][0])).toEqual([2024, 7, 1]);
    expect(quarter(container, 3)).toHaveAttribute('aria-selected', 'true');
    expect(quarter(container, 3)).toHaveClass('is-selected');
    expect(quarter(container, 2)).toHaveAttribute('aria-selected', 'false');
  });

  it('picks the focused quarter with Enter and Space', () => {
    const onSelect = vi.fn();
    const { container } = render(
      <Grid granularity="quarter" onSelect={onSelect} />
    );
    press(container, 'Enter');
    press(container, ' ');
    expect(onSelect.mock.calls.map(([d]) => ymd(d))).toEqual([
      [2024, 4, 1],
      [2024, 4, 1],
    ]);
  });

  it('shows a value anywhere in a quarter as that quarter', () => {
    const { container } = render(
      <Grid granularity="quarter" initialValue={new Date(2024, 7, 20)} />
    );
    expect(quarter(container, 3)).toHaveAttribute('aria-selected', 'true');
  });

  it.each([
    ['ArrowRight', 'Q3', '2024'],
    ['ArrowLeft', 'Q1', '2024'],
    ['Home', 'Q1', '2024'],
    ['End', 'Q4', '2024'],
    ['ArrowDown', 'Q2', '2025'],
    ['ArrowUp', 'Q2', '2023'],
    ['PageDown', 'Q2', '2025'],
    ['PageUp', 'Q2', '2023'],
  ])('moves focus with %s', (key, name, year) => {
    const { container } = render(<Grid granularity="quarter" />);
    press(container, key);
    expect(focused(container)).toHaveTextContent(name);
    expect(container.querySelector('.dateinput-month-label')!.textContent).toBe(
      year
    );
  });

  it('crosses into the next year from the last quarter', () => {
    const { container } = render(
      <Grid granularity="quarter" focusedDate={new Date(2024, 10, 5)} />
    );
    press(container, 'ArrowRight');
    expect(focused(container)).toHaveTextContent('Q1');
    expect(container.querySelector('.dateinput-month-label')!.textContent).toBe(
      '2025'
    );
  });

  it('ignores a key the grid has no use for', () => {
    const onFocusedDateChange = vi.fn();
    const { container } = render(
      <Grid granularity="quarter" onFocusedDateChange={onFocusedDateChange} />
    );
    press(container, 'a');
    expect(onFocusedDateChange).not.toHaveBeenCalled();
  });

  it('disables a quarter whose every day is, and skips it by key', () => {
    const onSelect = vi.fn();
    const { container } = render(
      <Grid
        granularity="quarter"
        focusedDate={new Date(2024, 1, 10)}
        shouldDisableDate={d => d.getMonth() >= 3 && d.getMonth() <= 5}
        onSelect={onSelect}
      />
    );
    expect(quarter(container, 2)).toBeDisabled();
    expect(quarter(container, 2)).toHaveClass('is-disabled');
    fireEvent.click(quarter(container, 2));
    expect(onSelect).not.toHaveBeenCalled();
    press(container, 'ArrowRight');
    expect(focused(container)).toHaveTextContent('Q3');
  });

  it('keeps the quarters holding min and max, and stops at them', () => {
    const { container } = render(
      <Grid
        granularity="quarter"
        min={new Date(2024, 2, 31)}
        max={new Date(2024, 6, 1)}
      />
    );
    expect(quarter(container, 1)).not.toBeDisabled();
    expect(quarter(container, 3)).not.toBeDisabled();
    expect(quarter(container, 4)).toBeDisabled();
    press(container, 'ArrowRight');
    press(container, 'ArrowRight');
    expect(focused(container)).toHaveTextContent('Q3');
    press(container, 'Home');
    press(container, 'ArrowLeft');
    expect(focused(container)).toHaveTextContent('Q1');
  });

  it('picks nothing with Enter on a quarter that is ruled out', () => {
    const onSelect = vi.fn();
    const { container } = render(
      <Grid
        granularity="quarter"
        shouldDisableDate={() => true}
        onSelect={onSelect}
      />
    );
    press(container, 'Enter');
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('moves the tab stop off a disabled quarter, and focus follows a Tab to it', () => {
    const onFocusedDateChange = vi.fn();
    const { container } = render(
      <Grid
        granularity="quarter"
        shouldDisableDate={d => d.getMonth() >= 3 && d.getMonth() <= 5}
        onFocusedDateChange={onFocusedDateChange}
      />
    );
    // Quarter 2 holds the focused date but can't take focus. At equal
    // distance the later cell wins.
    expect(focused(container)).toHaveTextContent('Q3');
    act(() => focused(container).focus());
    expect(ymd(onFocusedDateChange.mock.calls[0][0])).toEqual([2024, 7, 1]);
  });

  it('marks the current quarter once hydrated', () => {
    const now = new Date();
    const { container } = render(
      <Grid granularity="quarter" focusedDate={now} />
    );
    const current = quarter(container, Math.floor(now.getMonth() / 3) + 1);
    expect(current).toHaveAttribute('aria-current', 'date');
    expect(current).toHaveClass('is-today');
  });

  it('steps a year at a time from the header', () => {
    const { container, getByLabelText } = render(
      <Grid granularity="quarter" />
    );
    fireEvent.click(getByLabelText('Next year'));
    expect(container.querySelector('.dateinput-month-label')!.textContent).toBe(
      '2025'
    );
    fireEvent.click(getByLabelText('Previous year'));
    expect(container.querySelector('.dateinput-month-label')!.textContent).toBe(
      '2024'
    );
  });

  it('opens the year list from the header and comes back to the quarters', () => {
    const { container } = render(<Grid granularity="quarter" />);
    fireEvent.click(container.querySelector('.dateinput-month-trigger')!);
    const year = Array.from(
      container.querySelectorAll<HTMLElement>('[role="option"]')
    ).find(o => o.textContent === '2030')!;
    fireEvent.click(year);
    expect(container.querySelector('[role="listbox"]')).toBeNull();
    expect(cells(container)).toHaveLength(4);
    expect(container.querySelector('.dateinput-month-label')!.textContent).toBe(
      '2030'
    );
  });

  it('writes the quarters from the quarter label, in the locale’s digits', () => {
    const { container } = render(
      <Grid granularity="quarter" locale="ar-EG" labels={{ quarter: 'T' }} />
    );
    const first = cells(container)[0];
    // Its name is the text it shows, so it carries no other.
    expect(first).not.toHaveAttribute('aria-label');
    expect(first.textContent).toBe('T١');
  });
});

// ---------------------------------------------------------------------------
// DateInput
// ---------------------------------------------------------------------------

describe('DateInput week granularity', () => {
  const input = (r: { getByRole: (role: string) => HTMLElement }) =>
    r.getByRole('combobox') as HTMLInputElement;

  it('writes the week as its first day, and names the launcher', () => {
    const r = render(
      <DateInput granularity="week" defaultValue={new Date(2024, 5, 9)} />
    );
    expect(input(r).value).toBe('2024-06-09');
    expect(r.getByLabelText('Choose week')).toHaveAttribute(
      'aria-haspopup',
      'dialog'
    );
  });

  it('names the popover, and takes the name from labels', () => {
    const r = render(
      <DateInput granularity="week" labels={{ chooseWeek: 'Semaine' }} />
    );
    fireEvent.click(input(r));
    expect(r.getByRole('dialog')).toHaveAttribute('aria-label', 'Semaine');
  });

  it('commits the first day of the picked week and closes', () => {
    const onChange = vi.fn();
    const r = render(
      <DateInput
        granularity="week"
        defaultValue={new Date(2024, 5, 9)}
        onChange={onChange}
      />
    );
    fireEvent.click(input(r));
    fireEvent.click(dayCell(r.getByRole('dialog'), 20));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(ymd(onChange.mock.calls[0][0])).toEqual([2024, 6, 16]);
    expect(input(r).value).toBe('2024-06-16');
    expect(r.queryByRole('dialog')).toBeNull();
  });

  it('starts the week where firstDayOfWeek says', () => {
    const onChange = vi.fn();
    const r = render(
      <DateInput
        granularity="week"
        inline
        firstDayOfWeek={1}
        defaultValue={new Date(2024, 5, 10)}
        onChange={onChange}
      />
    );
    fireEvent.click(dayCell(r.container, 23));
    expect(ymd(onChange.mock.calls[0][0])).toEqual([2024, 6, 17]);
  });

  it('starts the week on the locale’s day inside a LocaleProvider', () => {
    const onChange = vi.fn();
    const r = render(
      <LocaleProvider locale="de">
        <DateInput
          granularity="week"
          inline
          defaultValue={new Date(2024, 5, 10)}
          onChange={onChange}
        />
      </LocaleProvider>
    );
    fireEvent.click(dayCell(r.container, 23));
    expect(ymd(onChange.mock.calls[0][0])).toEqual([2024, 6, 17]);
  });

  it('shows a controlled mid-week value as its week without rewriting it', () => {
    const onChange = vi.fn();
    const r = render(
      <DateInput
        granularity="week"
        inline
        value={new Date(2024, 5, 12)}
        onChange={onChange}
      />
    );
    expect(selectedDays(r.container)).toHaveLength(7);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('keeps the month on show when the picked week starts in the month before', () => {
    // 1 June 2024 is a Saturday, so its week starts on 26 May.
    const onChange = vi.fn();
    const r = render(
      <DateInput
        granularity="week"
        inline
        defaultValue={new Date(2024, 5, 16)}
        onChange={onChange}
      />
    );
    fireEvent.click(dayCell(r.container, 1));
    expect(ymd(onChange.mock.calls[0][0])).toEqual([2024, 5, 26]);
    expect(
      r.container.querySelector('.dateinput-month-label')!.textContent
    ).toMatch(/June/);
  });

  it('takes a typed date as free text, as the week holding it', () => {
    const onChange = vi.fn();
    const r = render(
      <DateInput
        granularity="week"
        popover={false}
        defaultValue={new Date(2024, 5, 9)}
        onChange={onChange}
      />
    );
    const field = input(r);
    act(() => field.focus());
    // No segment takes the keys: the text is the user's until it's read.
    fireEvent.change(field, { target: { value: '2024-06-2' } });
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.change(field, { target: { value: '2024-06-20' } });
    fireEvent.blur(field);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(ymd(onChange.mock.calls[0][0])).toEqual([2024, 6, 16]);
    expect(field.value).toBe('2024-06-16');
  });

  it('takes a typed date as free text when a week format includes a time', () => {
    const onChange = vi.fn();
    const r = render(
      <DateInput
        granularity="week"
        format="YYYY-MM-DD HH:mm"
        popover={false}
        defaultValue={new Date(2024, 5, 9)}
        onChange={onChange}
      />
    );
    const field = input(r);
    act(() => field.focus());
    fireEvent.change(field, { target: { value: '2024-06-20 10:00' } });
    fireEvent.blur(field);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(ymd(onChange.mock.calls[0][0])).toEqual([2024, 6, 16]);
    expect(field.value).toBe('2024-06-16 00:00');
  });

  it('commits nothing for a typed date in the week it already holds', () => {
    const onChange = vi.fn();
    const r = render(
      <DateInput
        granularity="week"
        popover={false}
        value={new Date(2024, 5, 12)}
        onChange={onChange}
      />
    );
    const field = input(r);
    act(() => field.focus());
    fireEvent.change(field, { target: { value: '2024-06-14' } });
    fireEvent.blur(field);
    expect(onChange).not.toHaveBeenCalled();
    expect(field.value).toBe('2024-06-09');
  });

  it('refuses a typed date in a week that is ruled out, and takes one in a week that is not', () => {
    const onChange = vi.fn();
    const r = render(
      <DateInput
        granularity="week"
        popover={false}
        defaultValue={new Date(2024, 5, 9)}
        min={new Date(2024, 5, 5)}
        onChange={onChange}
      />
    );
    const field = input(r);
    act(() => field.focus());
    fireEvent.change(field, { target: { value: '2024-05-30' } });
    fireEvent.blur(field);
    expect(onChange).not.toHaveBeenCalled();
    expect(field.value).toBe('2024-06-09');
    // 3 June is before min, but its week holds days that aren't.
    act(() => field.focus());
    fireEvent.change(field, { target: { value: '2024-06-03' } });
    fireEvent.blur(field);
    expect(ymd(onChange.mock.calls[0][0])).toEqual([2024, 6, 2]);
  });

  it('submits an inline week as its first day', () => {
    const r = render(
      <DateInput
        granularity="week"
        inline
        name="week"
        defaultValue={new Date(2024, 5, 12)}
      />
    );
    const hidden = r.container.querySelector<HTMLInputElement>(
      'input[type="hidden"]'
    )!;
    expect(hidden.value).toBe('2024-06-09');
    fireEvent.click(dayCell(r.container, 20));
    expect(hidden.value).toBe('2024-06-16');
  });

  it('passes weekNumbers to its calendar', () => {
    const r = render(<DateInput granularity="week" inline weekNumbers />);
    expect(r.container.querySelectorAll('[role="rowheader"]')).toHaveLength(6);
  });

  describe('native input', () => {
    afterEach(() => vi.restoreAllMocks());
    const native = (container: HTMLElement) =>
      container.querySelector<HTMLInputElement>('input[type="week"]')!;

    it('renders <input type="week"> for a week that starts on Monday', () => {
      const supports = vi.spyOn(nativeInputSupport, 'supportsInputType');
      const { container } = render(
        <DateInput
          granularity="week"
          mobileNative
          firstDayOfWeek={1}
          defaultValue={new Date(2024, 5, 10)}
          min={new Date(2024, 0, 3)}
          max={new Date(2024, 11, 31)}
        />
      );
      expect(supports).toHaveBeenCalledWith('week');
      expect(native(container).value).toBe('2024-W24');
      expect(native(container).min).toBe('2024-W01');
      expect(native(container).max).toBe('2025-W01');
    });

    it('round-trips a change to the week’s Monday, and a clear to null', () => {
      const onChange = vi.fn();
      const { container } = render(
        <DateInput
          granularity="week"
          mobileNative
          firstDayOfWeek={1}
          onChange={onChange}
        />
      );
      fireEvent.change(native(container), { target: { value: '2024-W25' } });
      expect(ymd(onChange.mock.calls[0][0])).toEqual([2024, 6, 17]);
      fireEvent.change(native(container), { target: { value: '' } });
      expect(onChange).toHaveBeenLastCalledWith(null);
    });

    it('renders the calendar when the week starts on another day', () => {
      // The week input picks ISO weeks, which start on Monday.
      const supports = vi.spyOn(nativeInputSupport, 'supportsInputType');
      const { container, getByRole } = render(
        <DateInput
          granularity="week"
          mobileNative
          defaultValue={new Date(2024, 5, 9)}
        />
      );
      expect(native(container)).toBeNull();
      expect((getByRole('combobox') as HTMLInputElement).value).toBe(
        '2024-06-09'
      );
      expect(supports).not.toHaveBeenCalled();
    });

    it('renders the calendar where the browser has no week input', () => {
      vi.spyOn(nativeInputSupport, 'supportsInputType').mockReturnValue(false);
      const { container, getByRole } = render(
        <DateInput granularity="week" mobileNative firstDayOfWeek={1} />
      );
      expect(native(container)).toBeNull();
      expect(getByRole('combobox')).toBeInTheDocument();
    });

    it('renders the calendar on the server, before it can ask', () => {
      const html = renderToStaticMarkup(
        <DateInput granularity="week" mobileNative firstDayOfWeek={1} />
      );
      expect(html).not.toContain('type="week"');
      expect(html).toContain('role="combobox"');
    });
  });
});

describe('DateInput quarter granularity', () => {
  const input = (r: { getByRole: (role: string) => HTMLElement }) =>
    r.getByRole('combobox') as HTMLInputElement;
  const quarter = (root: HTMLElement, n: number) =>
    cells(root).find(c => c.textContent === `Q${n}`)!;

  it('formats the value as YYYY-Q by default, and names the launcher', () => {
    const r = render(
      <DateInput granularity="quarter" defaultValue={new Date(2024, 7, 20)} />
    );
    expect(input(r).value).toBe('2024-Q3');
    expect(r.getByLabelText('Choose quarter')).toBeInTheDocument();
  });

  it('names the popover, and takes the name from labels', () => {
    const r = render(
      <DateInput
        granularity="quarter"
        labels={{ chooseQuarter: 'Trimestre' }}
      />
    );
    fireEvent.click(input(r));
    expect(r.getByRole('dialog')).toHaveAttribute('aria-label', 'Trimestre');
  });

  it('commits the first day of the picked quarter and closes', () => {
    const onChange = vi.fn();
    const r = render(
      <DateInput
        granularity="quarter"
        defaultValue={new Date(2024, 0, 1)}
        onChange={onChange}
      />
    );
    fireEvent.click(input(r));
    fireEvent.click(quarter(r.getByRole('dialog'), 4));
    expect(ymd(onChange.mock.calls[0][0])).toEqual([2024, 10, 1]);
    expect(input(r).value).toBe('2024-Q4');
    expect(r.queryByRole('dialog')).toBeNull();
  });

  it('shows a controlled mid-quarter value as its quarter without rewriting it', () => {
    const onChange = vi.fn();
    const r = render(
      <DateInput
        granularity="quarter"
        value={new Date(2024, 4, 20)}
        onChange={onChange}
      />
    );
    fireEvent.click(input(r));
    expect(input(r).value).toBe('2024-Q2');
    expect(quarter(r.getByRole('dialog'), 2)).toHaveAttribute(
      'aria-selected',
      'true'
    );
    expect(onChange).not.toHaveBeenCalled();
  });

  it('types a quarter into its segment and steps it with the arrows', () => {
    const onChange = vi.fn();
    const r = render(
      <DateInput
        granularity="quarter"
        popover={false}
        defaultValue={new Date(2024, 0, 1)}
        onChange={onChange}
      />
    );
    const field = input(r);
    fireEvent.focus(field);
    fireEvent.keyDown(field, { key: 'ArrowRight' });
    fireEvent.keyDown(field, { key: '3' });
    expect(ymd(onChange.mock.calls[0][0])).toEqual([2024, 7, 1]);
    expect(field.value).toBe('2024-Q3');
    fireEvent.keyDown(field, { key: 'ArrowUp' });
    expect(field.value).toBe('2024-Q4');
    fireEvent.keyDown(field, { key: 'ArrowUp' });
    expect(field.value).toBe('2024-Q1');
  });

  it('types a year and keeps the quarter', () => {
    const r = render(
      <DateInput
        granularity="quarter"
        popover={false}
        defaultValue={new Date(2024, 6, 1)}
      />
    );
    const field = input(r);
    fireEvent.focus(field);
    for (const key of '2031') fireEvent.keyDown(field, { key });
    expect(field.value).toBe('2031-Q3');
  });

  it('skips the month and day of a finer format', () => {
    const onChange = vi.fn();
    const r = render(
      <DateInput
        granularity="quarter"
        popover={false}
        format="YYYY-MM-DD"
        defaultValue={new Date(2024, 3, 1)}
        onChange={onChange}
      />
    );
    const field = input(r);
    fireEvent.focus(field);
    // The year is the only segment the keys stop on.
    fireEvent.keyDown(field, { key: 'ArrowRight' });
    fireEvent.keyDown(field, { key: 'ArrowUp' });
    expect(field.value).toBe('2025-04-01');
    expect(ymd(onChange.mock.calls[0][0])).toEqual([2025, 4, 1]);
  });

  it('takes a pasted quarter whole', () => {
    const onChange = vi.fn();
    const r = render(
      <DateInput
        granularity="quarter"
        popover={false}
        defaultValue={new Date(2024, 0, 1)}
        onChange={onChange}
      />
    );
    const field = input(r);
    fireEvent.focus(field);
    fireEvent.paste(field, { clipboardData: { getData: () => '2025-Q4' } });
    expect(ymd(onChange.mock.calls[0][0])).toEqual([2025, 10, 1]);
    expect(field.value).toBe('2025-Q4');
  });

  it('refuses a typed quarter that is ruled out', () => {
    const onChange = vi.fn();
    const r = render(
      <DateInput
        granularity="quarter"
        popover={false}
        defaultValue={new Date(2024, 0, 1)}
        max={new Date(2024, 5, 30)}
        onChange={onChange}
      />
    );
    const field = input(r);
    fireEvent.focus(field);
    fireEvent.keyDown(field, { key: 'ArrowRight' });
    fireEvent.keyDown(field, { key: '3' });
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.keyDown(field, { key: '2' });
    expect(ymd(onChange.mock.calls[0][0])).toEqual([2024, 4, 1]);
  });

  it('submits an inline quarter as its first day', () => {
    const r = render(
      <DateInput
        granularity="quarter"
        inline
        name="quarter"
        defaultValue={new Date(2024, 4, 20)}
      />
    );
    const hidden = r.container.querySelector<HTMLInputElement>(
      'input[type="hidden"]'
    )!;
    expect(hidden.value).toBe('2024-04-01');
    fireEvent.click(quarter(r.container, 3));
    expect(hidden.value).toBe('2024-07-01');
  });

  it('renders the calendar under mobileNative, since HTML has no quarter input', () => {
    const supports = vi.spyOn(nativeInputSupport, 'supportsInputType');
    const r = render(
      <DateInput
        granularity="quarter"
        mobileNative
        defaultValue={new Date(2024, 0, 1)}
      />
    );
    expect(input(r).value).toBe('2024-Q1');
    expect(supports).not.toHaveBeenCalled();
    supports.mockRestore();
  });
});

describe('week and quarter views under a class prefix', () => {
  const unprefixed = (root: HTMLElement) =>
    Array.from(root.querySelectorAll('[class]'))
      .flatMap(el => Array.from(el.classList))
      .filter(cls => !cls.startsWith('bestax-'));

  it('prefixes the week picker, its band and its week numbers', () => {
    const { container } = render(
      <ConfigProvider classPrefix="bestax-">
        <DateInput
          granularity="week"
          inline
          weekNumbers
          defaultValue={new Date(2024, 5, 12)}
        />
      </ConfigProvider>
    );
    expect(container.querySelector('.bestax-dateinput')).toHaveClass(
      'bestax-is-week-granularity',
      'bestax-has-week-numbers'
    );
    expect(
      container.querySelectorAll('.bestax-dateinput-week-number')
    ).toHaveLength(7);
    expect(container.querySelectorAll('.bestax-is-in-range')).toHaveLength(5);
    expect(unprefixed(container)).toEqual([]);
  });

  it('prefixes the quarter view', () => {
    const { container } = render(
      <ConfigProvider classPrefix="bestax-">
        <DateInput
          granularity="quarter"
          inline
          defaultValue={new Date(2024, 5, 7)}
        />
      </ConfigProvider>
    );
    expect(container.querySelector('.bestax-dateinput-months-row')).toHaveClass(
      'bestax-is-quarters'
    );
    expect(container.querySelector('[aria-selected="true"]')).toHaveClass(
      'bestax-dateinput-month-cell',
      'bestax-is-selected'
    );
    expect(unprefixed(container)).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// Calendar, DateRangeInput and DateTimeInput
// ---------------------------------------------------------------------------

describe('Calendar component week and quarter', () => {
  const JUNE = new Date(2024, 5, 1);

  it('picks a week, and shows it picked', () => {
    const onChange = vi.fn();
    const { container } = render(
      <Calendar
        locale="en-US"
        granularity="week"
        defaultMonth={JUNE}
        onChange={onChange}
      />
    );
    fireEvent.click(dayCell(container, 12));
    expect(ymd(onChange.mock.calls[0][0])).toEqual([2024, 6, 9]);
    expect(selectedDays(container)).toHaveLength(7);
    // The month on show stays, and so does the day the keys are on.
    expect(focused(container).textContent).toBe('12');
  });

  it('shows several months at week granularity, as the day grid does', () => {
    const { container } = render(
      <Calendar
        locale="en-US"
        granularity="week"
        defaultMonth={JUNE}
        monthsToShow={2}
      />
    );
    expect(container.querySelectorAll('[role="grid"]')).toHaveLength(2);
  });

  it('picks a quarter and reads month as its year', () => {
    const onChange = vi.fn();
    const onMonthChange = vi.fn();
    const { container, getByLabelText } = render(
      <Calendar
        locale="en-US"
        granularity="quarter"
        defaultMonth={JUNE}
        monthsToShow={2}
        onChange={onChange}
        onMonthChange={onMonthChange}
      />
    );
    // One panel, whatever monthsToShow says.
    expect(container.querySelectorAll('[role="grid"]')).toHaveLength(1);
    fireEvent.click(cells(container).find(c => c.textContent === 'Q4')!);
    expect(ymd(onChange.mock.calls[0][0])).toEqual([2024, 10, 1]);
    fireEvent.click(getByLabelText('Next year'));
    expect(ymd(onMonthChange.mock.calls[0][0])).toEqual([2025, 1, 1]);
  });

  it('adds week numbers to every month on show', () => {
    const { container } = render(
      <Calendar
        locale="en-US"
        defaultMonth={JUNE}
        monthsToShow={2}
        weekNumbers
        firstDayOfWeek={1}
      />
    );
    const numbers = Array.from(
      container.querySelectorAll('[role="rowheader"]')
    ).map(h => h.textContent);
    expect(numbers).toHaveLength(12);
    // June 2024 from Monday opens with 27 May, in ISO week 22.
    expect(numbers[0]).toBe('22');
    expect(container.querySelectorAll('.has-week-numbers')).toHaveLength(2);
  });

  it('draws no week numbers unless asked', () => {
    const { container } = render(
      <Calendar locale="en-US" defaultMonth={JUNE} />
    );
    expect(container.querySelector('[role="rowheader"]')).toBeNull();
  });
});

describe('weekNumbers on the other pickers', () => {
  it('reaches DateRangeInput’s calendar', () => {
    const on = render(<DateRangeInput inline weekNumbers />);
    expect(
      on.container.querySelectorAll('[role="rowheader"]').length
    ).toBeGreaterThan(0);
    const off = render(<DateRangeInput inline />);
    expect(off.container.querySelector('[role="rowheader"]')).toBeNull();
  });

  it('reaches DateTimeInput’s calendar', () => {
    const on = render(<DateTimeInput inline weekNumbers />);
    expect(on.container.querySelectorAll('[role="rowheader"]')).toHaveLength(6);
    const off = render(<DateTimeInput inline />);
    expect(off.container.querySelector('[role="rowheader"]')).toBeNull();
  });
});

describe('a value inside its week or quarter', () => {
  it('shows and submits a week as its first day', () => {
    const { container } = render(
      <form>
        <DateInput
          name="w"
          granularity="week"
          firstDayOfWeek={1}
          mobileNative={false}
          defaultValue={new Date(2026, 11, 16)}
        />
        <DateInput
          inline
          name="iw"
          granularity="week"
          firstDayOfWeek={1}
          defaultValue={new Date(2026, 11, 16)}
        />
      </form>
    );
    const data = new FormData(container.querySelector('form')!);
    expect(data.get('w')).toBe('2026-12-14');
    expect(data.get('iw')).toBe('2026-12-14');
  });
});

describe('Q outside a quarter picker', () => {
  it('stays a letter in a format, a parse and the segment map', () => {
    expect(formatDate(new Date(2026, 7, 14), 'Q-YYYY-MM-DD')).toBe(
      'Q-2026-08-14'
    );
    expect(ymd(parseDate('Q-2026-08-14', 'Q-YYYY-MM-DD')!)).toEqual([
      2026, 8, 14,
    ]);
    const map = buildSegmentMap('Q-YYYY')!;
    expect(map.segments.map(s => s.kind)).toEqual(['literal', 'year']);
  });

  it('shows a literal Q in a day picker', () => {
    const r = render(
      <DateInput
        format="Q-YYYY-MM-DD"
        mobileNative={false}
        defaultValue={new Date(2026, 7, 14)}
      />
    );
    expect((r.getByRole('combobox') as HTMLInputElement).value).toBe(
      'Q-2026-08-14'
    );
  });
});

describe('a week picker at the edge of a month or a bound', () => {
  it('opens on the month the value names when its week began the month before', () => {
    const r = render(
      <DateInput
        inline
        granularity="week"
        firstDayOfWeek={1}
        defaultValue={new Date(2026, 6, 1)}
      />
    );
    expect(r.container.textContent).toContain('July 2026');
  });

  it('turns the grid to the month of a typed date', () => {
    const r = render(
      <DateInput
        granularity="week"
        firstDayOfWeek={1}
        mobileNative={false}
        defaultValue={new Date(2026, 2, 4)}
      />
    );
    const field = r.getByRole('combobox') as HTMLInputElement;
    act(() => field.focus());
    fireEvent.change(field, { target: { value: '2026-07-01' } });
    fireEvent.keyDown(field, { key: 'Enter' });
    fireEvent.keyDown(field, { key: 'ArrowDown' });
    expect(r.getByRole('dialog').textContent).toContain('July 2026');
  });

  it('moves focus through the days before min in the week that holds it', () => {
    const { container } = render(
      <Grid
        granularity="week"
        firstDayOfWeek={1}
        min={new Date(2026, 6, 1)}
        focusedDate={new Date(2026, 5, 29)}
      />
    );
    const grid = container.querySelector('[role="grid"]')!;
    fireEvent.keyDown(grid, { key: 'ArrowRight' });
    expect(focused(container)).toHaveTextContent('30');
    // The week before is out of reach.
    fireEvent.keyDown(grid, { key: 'ArrowLeft' });
    fireEvent.keyDown(grid, { key: 'ArrowLeft' });
    fireEvent.keyDown(grid, { key: 'ArrowLeft' });
    expect(focused(container)).toHaveTextContent('29');
  });
});

describe('a week picker whose bound falls inside a week', () => {
  it('keeps a week off when its only allowed day is past max', () => {
    // Sunday start: of 7 to 13 June only Saturday the 13th is allowed, and
    // max is the 12th.
    const onSelect = vi.fn();
    const { container } = render(
      <Grid
        granularity="week"
        focusedDate={new Date(2026, 5, 3)}
        max={new Date(2026, 5, 12)}
        shouldDisableDate={d => d.getDay() !== 6}
        onSelect={onSelect}
      />
    );
    const day = dayCell(container, 10);
    expect(day).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(day);
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('leaves focus on a day before min in the week that holds it when the bounds are rewritten', () => {
    const Host = () => {
      const [value, setValue] = React.useState<Date | null>(null);
      return (
        <Calendar
          aria-label="Week"
          granularity="week"
          defaultMonth={new Date(2026, 5, 1)}
          min={new Date(2026, 5, 10)}
          value={value}
          onChange={setValue}
        />
      );
    };
    const { container } = render(<Host />);
    // Monday 8 June is before min, in the week that holds it.
    fireEvent.click(dayCell(container, 8));
    expect(focused(container)).toHaveTextContent('8');
    expect(selectedDays(container)).toHaveLength(7);
  });

  it('clamps focus to the days, or to the weeks holding the bounds', () => {
    const min = new Date(2026, 5, 10);
    const max = new Date(2026, 5, 17);
    expect(ymd(clampFocus(new Date(2026, 5, 8), min, max, 'day'))).toEqual([
      2026, 6, 10,
    ]);
    expect(ymd(clampFocus(new Date(2026, 5, 8), min, max, 'week'))).toEqual([
      2026, 6, 8,
    ]);
    expect(ymd(clampFocus(new Date(2026, 5, 1), min, max, 'week'))).toEqual([
      2026, 6, 7,
    ]);
    expect(ymd(clampFocus(new Date(2026, 5, 30), min, max, 'week', 1))).toEqual(
      [2026, 6, 21]
    );
    // With no bounds a day stays where it is.
    expect(
      ymd(clampFocus(new Date(2026, 5, 30), undefined, undefined, 'week'))
    ).toEqual([2026, 6, 30]);
  });
});

describe('a translated quarter letter', () => {
  it('writes, reads and types the field with the letter the grid shows', () => {
    const onChange = vi.fn();
    const r = render(
      <DateInput
        granularity="quarter"
        labels={{ quarter: 'T' }}
        defaultValue={new Date(2026, 6, 1)}
        onChange={onChange}
      />
    );
    const field = r.getByRole('combobox') as HTMLInputElement;
    expect(field.value).toBe('2026-T3');
    act(() => field.focus());
    fireEvent.change(field, { target: { value: '2026-T4' } });
    expect(ymd(onChange.mock.calls[0][0])).toEqual([2026, 10, 1]);
    expect(field.value).toBe('2026-T4');
  });

  it('sizes the quarter segment to the letter', () => {
    expect(buildSegmentMap('YYYY-Q', 'Qtr')!.segments[2]).toMatchObject({
      kind: 'quarter',
      start: 5,
      end: 9,
    });
    expect(formatDate(new Date(2026, 0, 1), 'Q/YYYY', undefined, '')).toBe(
      '1/2026'
    );
    expect(ymd(parseDate('T.2 2026', 'Q YYYY', undefined, 'T.')!)).toEqual([
      2026, 4, 1,
    ]);
  });
});
