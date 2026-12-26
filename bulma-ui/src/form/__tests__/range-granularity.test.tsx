// Ranges of weeks, months, quarters and years (#2906): `granularity` on
// DateRangeInput and on Calendar with selectionMode="range".
import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { canCloseRange } from '../_pickerInternals/dateUtils';
import type {
  DateGranularity,
  DateRangeValue,
} from '../_pickerInternals/pickerTypes';
import * as nativeInputSupport from '../_pickerInternals/nativeInputSupport';
import { Calendar } from '../Calendar';
import type { CalendarRangeProps } from '../Calendar';
import { DateRangeInput } from '../DateRangeInput';
import { ConfigProvider } from '../../helpers/Config';
import { cascade, compilePartial } from '../../__tests__/css-cascade';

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

afterEach(() => {
  vi.restoreAllMocks();
});

/** `month` from 1, as a person writes a date. */
const date = (year: number, month = 1, day = 1) =>
  new Date(year, month - 1, day);

type RangeInputProps = React.ComponentProps<typeof DateRangeInput>;

/** The cells or options on show, skipping nearby months' days. */
const cells = () =>
  Array.from(
    document.querySelectorAll<HTMLButtonElement>(
      'button[role="gridcell"], button[role="option"]'
    )
  ).filter(c => !c.className.includes('is-other-month'));
const cell = (text: string) => cells().find(c => c.textContent === text)!;
const click = (text: string) => fireEvent.click(cell(text));
const withClass = (name: string) =>
  cells()
    .filter(c => c.classList.contains(name))
    .map(c => c.textContent);
const selected = () =>
  cells()
    .filter(c => c.getAttribute('aria-selected') === 'true')
    .map(c => c.textContent);
/** The text an element's `aria-describedby` points at. */
const description = (el: Element) =>
  (el.getAttribute('aria-describedby') ?? '')
    .split(/\s+/)
    .filter(Boolean)
    .map(id => document.getElementById(id)?.textContent)
    .join(' ');
const surface = () =>
  document.querySelector<HTMLElement>('[role="grid"], [role="listbox"]')!;
const key = (name: string) =>
  fireEvent.keyDown(
    document.querySelector(
      '[data-focused="true"], [data-focused-year="true"]'
    )!,
    { key: name }
  );

const startInput = () => screen.getByLabelText<HTMLInputElement>('Start date');
const endInput = () => screen.getByLabelText<HTMLInputElement>('End date');
const typeKeys = (input: HTMLInputElement, keys: string) => {
  for (const k of keys) fireEvent.keyDown(input, { key: k });
};
/** Types free text into `input` and leaves it. */
const enter = (input: HTMLInputElement, text: string) => {
  act(() => input.focus());
  fireEvent.change(input, { target: { value: text } });
  act(() => input.blur());
};

describe('canCloseRange by period', () => {
  const weekends = (d: Date) => d.getDay() === 0 || d.getDay() === 6;
  const offIn = (month: number) => (d: Date) => d.getMonth() === month - 1;

  it('compares periods, not the days given in them', () => {
    // The end's day comes before the start's, in the same month.
    expect(canCloseRange(date(2026, 6, 20), date(2026, 6, 5), {})).toBe(false);
    expect(
      canCloseRange(date(2026, 6, 20), date(2026, 6, 5), {}, false, 'month')
    ).toBe(true);
    expect(
      canCloseRange(date(2026, 6, 20), date(2026, 5, 31), {}, false, 'month')
    ).toBe(false);
  });

  it('stops only at a period whose every day is disabled', () => {
    const from = date(2026, 6);
    const to = date(2026, 8);
    const run = (shouldDisableDate: (d: Date) => boolean, allow = false) =>
      canCloseRange(from, to, { shouldDisableDate }, allow, 'month');
    expect(run(weekends)).toBe(true);
    expect(run(offIn(7))).toBe(false);
    expect(run(offIn(7), true)).toBe(true);
  });

  it('reads a week by the day it starts on', () => {
    // Sunday 14 June 2026 starts a week, or ends the one from Monday.
    const run = (firstDayOfWeek: 0 | 1) =>
      canCloseRange(
        date(2026, 6, 14),
        date(2026, 6, 9),
        {},
        false,
        'week',
        firstDayOfWeek
      );
    expect(run(0)).toBe(false);
    expect(run(1)).toBe(true);
  });
});

describe('picking a range of periods', () => {
  /** An inline picker, with the range the last pick reported. */
  const renderInline = (props: RangeInputProps) => {
    const onChange = vi.fn();
    const view = render(
      <DateRangeInput
        inline
        name="period"
        locale="en-US"
        onChange={onChange}
        {...props}
      />
    );
    return { onChange, ...view };
  };

  it.each<[DateGranularity, string, string, DateRangeValue]>([
    ['week', '9', '24', [date(2026, 6, 7), date(2026, 6, 21)]],
    ['month', 'Mar', 'Aug', [date(2026, 3), date(2026, 8)]],
    ['quarter', 'Q2', 'Q4', [date(2026, 4), date(2026, 10)]],
    ['year', '2024', '2027', [date(2024), date(2027)]],
  ])('gives the first day of each end by %s', (granularity, a, b, range) => {
    const { onChange } = renderInline({
      granularity,
      defaultValue: [date(2026, 6, 17), date(2026, 6, 17)],
    });
    click(a);
    expect(onChange).not.toHaveBeenCalled();
    click(b);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith(range);
  });

  it('takes one period as both ends', () => {
    const { onChange } = renderInline({
      granularity: 'month',
      defaultValue: [date(2026, 1), date(2026, 2)],
    });
    click('Jun');
    click('Jun');
    expect(onChange).toHaveBeenCalledWith([date(2026, 6), date(2026, 6)]);
    expect(selected()).toEqual(['Jun']);
    expect(description(cell('Jun'))).toBe('Start date End date');
  });

  it('starts over with a pick before the start', () => {
    const { onChange } = renderInline({
      granularity: 'month',
      defaultValue: [date(2026, 1), date(2026, 2)],
    });
    click('Jun');
    click('Mar');
    expect(onChange).not.toHaveBeenCalled();
    expect(withClass('is-range-start')).toEqual(['Mar']);
    click('Apr');
    expect(onChange).toHaveBeenCalledWith([date(2026, 3), date(2026, 4)]);
  });

  it.each<[DateGranularity, string[], string]>([
    [
      'month',
      ['May', 'Jun', 'Jul', 'Aug'],
      'Start date: May 2026, End date: August 2026',
    ],
    ['quarter', ['Q2', 'Q3'], 'Start date: Q2 2026, End date: Q3 2026'],
    ['year', ['2026', '2027', '2028'], 'Start date: 2026, End date: 2028'],
  ])('shows and says a committed %s range', (granularity, on, words) => {
    renderInline({
      granularity,
      // Neither end is the first day of its period.
      value: [
        date(2026, 5, 20),
        granularity === 'year' ? date(2028, 3, 3) : date(2026, 8, 9),
      ],
    });
    expect(selected()).toEqual(on);
    expect(withClass('is-selected')).toEqual([on[0], on[on.length - 1]]);
    expect(withClass('is-in-range')).toEqual(on.slice(1, -1));
    expect(description(cell(on[0]))).toBe('Start date');
    expect(description(cell(on[on.length - 1]))).toBe('End date');
    expect(surface()).toHaveAttribute('aria-multiselectable', 'true');
    expect(description(surface())).toBe(words);
  });

  it('shows and says a committed week range to the last day of its last week', () => {
    renderInline({
      granularity: 'week',
      value: [date(2026, 6, 10), date(2026, 6, 16)],
    });
    expect(selected()).toEqual(
      Array.from({ length: 14 }, (_, i) => String(i + 7))
    );
    expect(withClass('is-selected')).toEqual(['7', '20']);
    // Focus can be on any day of a week, so each one says which end it is.
    expect(description(cell('10'))).toBe('Start date');
    expect(description(cell('16'))).toBe('End date');
    expect(description(surface())).toBe(
      'Start date: Week 24, June 7, 2026, End date: Week 25, June 14, 2026'
    );
  });

  it('shows a week that is an end on its own whole', () => {
    const { rerender } = renderInline({
      granularity: 'week',
      readOnly: true,
      value: [date(2026, 6, 10), null],
    });
    const week = ['7', '8', '9', '10', '11', '12', '13'];
    expect(selected()).toEqual(week);
    rerender(
      <DateRangeInput
        inline
        granularity="week"
        value={[null, date(2026, 6, 10)]}
      />
    );
    expect(selected()).toEqual(week);
    expect(description(cell('9'))).toBe('End date');
  });

  it.each<[DateGranularity, string, string, string[], string]>([
    ['month', 'Feb', 'May', ['Mar', 'Apr', 'May'], 'Feb'],
    ['quarter', 'Q1', 'Q3', ['Q2', 'Q3'], 'Q1'],
    ['year', '2026', '2029', ['2027', '2028', '2029'], '2026'],
  ])(
    'previews a %s range to the hovered cell',
    (granularity, start, over, preview, picked) => {
      renderInline({ granularity, defaultValue: [date(2026), date(2026)] });
      click(start);
      fireEvent.mouseOver(cell(over));
      expect(withClass('is-preview')).toEqual(preview);
      expect(selected()).toEqual([picked]);
      expect(description(cell(over))).toBe('Choose as end date');
      fireEvent.mouseLeave(surface());
      expect(withClass('is-preview')).toEqual([]);
    }
  );

  it('previews whole weeks, and keeps the first one drawn as picked', () => {
    renderInline({
      granularity: 'week',
      defaultValue: [date(2026, 6, 1), date(2026, 6, 1)],
    });
    click('10');
    const week = ['7', '8', '9', '10', '11', '12', '13'];
    expect(selected()).toEqual(week);
    expect(withClass('is-preview')).toEqual([]);
    expect(withClass('is-selected')).toEqual(['7', '13']);

    fireEvent.mouseOver(cell('16'));
    expect(selected()).toEqual(week);
    expect(withClass('is-preview')).toEqual([
      '14',
      '15',
      '16',
      '17',
      '18',
      '19',
      '20',
    ]);
    // The day under the pointer says what a pick does, wherever in the week.
    expect(description(cell('16'))).toBe('Choose as end date');

    // A week before the start can't end it, and the start stays whole.
    fireEvent.mouseOver(cell('3'));
    expect(withClass('is-preview')).toEqual([]);
    expect(selected()).toEqual(week);
  });

  it.each<[DateGranularity, string, string[], DateRangeValue]>([
    ['week', 'ArrowDown', ['ArrowDown'], [date(2026, 6, 7), date(2026, 6, 21)]],
    ['month', 'ArrowRight', ['ArrowDown'], [date(2026, 6), date(2026, 10)]],
    ['quarter', 'ArrowRight', [], [date(2026, 4), date(2026, 7)]],
    ['year', 'ArrowRight', ['ArrowDown'], [date(2026), date(2031)]],
  ])(
    'previews and picks by keyboard, by %s',
    (granularity, first, rest, range) => {
      const { onChange } = renderInline({
        granularity,
        defaultValue: [date(2026, 6, 10), date(2026, 6, 10)],
      });
      // The year list's cells are buttons that Enter clicks.
      const pick = () =>
        granularity === 'year'
          ? fireEvent.click(
              document.querySelector('[data-focused-year="true"]')!
            )
          : key('Enter');
      pick();
      expect(onChange).not.toHaveBeenCalled();
      for (const k of [first, ...rest]) key(k);
      const focused = document.querySelector(
        '[data-focused="true"], [data-focused-year="true"]'
      )!;
      expect(focused).toHaveClass('is-preview');
      expect(description(focused)).toBe('Choose as end date');
      pick();
      expect(onChange).toHaveBeenCalledWith(range);
    }
  );

  it.each<DateGranularity>(['week', 'month', 'quarter', 'year'])(
    'takes a pending %s back on Escape, and stops the key there',
    granularity => {
      const outer = vi.fn();
      const { onChange } = renderInline({
        granularity,
        defaultValue: [date(2026, 6, 10), date(2026, 6, 10)],
        onKeyDown: outer,
      });
      fireEvent.click(
        document.querySelector(
          '[tabindex="0"][data-focused], [data-focused-year="true"]'
        )!
      );
      expect(description(surface())).not.toContain('End date');
      key('Escape');
      expect(outer).not.toHaveBeenCalled();
      expect(description(surface())).toContain('End date');
      // With nothing pending the key goes on, to close a popover.
      key('Escape');
      expect(outer).toHaveBeenCalledTimes(1);
      expect(onChange).not.toHaveBeenCalled();
    }
  );

  it('keeps a pending month while the year turns', () => {
    const { onChange } = renderInline({
      granularity: 'month',
      defaultValue: [date(2026, 1), date(2026, 1)],
    });
    click('Nov');
    fireEvent.click(screen.getByRole('button', { name: 'Next year' }));
    // The preview runs on from the year before.
    expect(withClass('is-in-range').length).toBeGreaterThan(0);
    click('Feb');
    expect(onChange).toHaveBeenCalledWith([date(2026, 11), date(2027, 2)]);
  });

  it('refuses a period out of bounds and takes the ones the bounds fall in', () => {
    const { onChange } = renderInline({
      granularity: 'month',
      defaultValue: [date(2026, 6), date(2026, 6)],
      min: date(2026, 3, 15),
      max: date(2026, 9, 10),
    });
    expect(cell('Feb')).toBeDisabled();
    expect(cell('Oct')).toBeDisabled();
    click('Mar');
    click('Sep');
    // March's first day comes before `min`, as DateInput's does.
    expect(onChange).toHaveBeenCalledWith([date(2026, 3), date(2026, 9)]);
  });

  it('takes the weeks the bounds fall in, from any of their days', () => {
    const { onChange } = renderInline({
      granularity: 'week',
      defaultValue: [date(2026, 6, 17), date(2026, 6, 17)],
      min: date(2026, 6, 10),
      max: date(2026, 6, 23),
    });
    expect(cell('6')).toBeDisabled();
    expect(cell('28')).toBeDisabled();
    click('8');
    click('26');
    expect(onChange).toHaveBeenCalledWith([
      date(2026, 6, 7),
      date(2026, 6, 21),
    ]);
  });

  it('keeps a pending week the week of the day picked when weeks start anew', () => {
    const onChange = vi.fn();
    const weeks = (firstDayOfWeek: 0 | 1) => (
      <Calendar
        aria-label="Sprints"
        selectionMode="range"
        granularity="week"
        firstDayOfWeek={firstDayOfWeek}
        defaultMonth={date(2026, 6)}
        onChange={onChange}
      />
    );
    const { rerender } = render(weeks(0));
    click('10');
    rerender(weeks(1));
    expect(withClass('is-range-start')).toEqual(['8']);
    click('17');
    expect(onChange).toHaveBeenCalledExactlyOnceWith([
      date(2026, 6, 8),
      date(2026, 6, 15),
    ]);
  });

  describe('disabled periods', () => {
    const offInJuly = (d: Date) => d.getMonth() === 6;

    it("doesn't run a range over a month with every day disabled", () => {
      const { onChange } = renderInline({
        granularity: 'month',
        defaultValue: [date(2026, 1), date(2026, 1)],
        shouldDisableDate: offInJuly,
      });
      click('May');
      fireEvent.mouseOver(cell('Aug'));
      expect(withClass('is-preview')).toEqual([]);
      click('Aug');
      expect(onChange).not.toHaveBeenCalled();
      expect(withClass('is-range-start')).toEqual(['Aug']);
    });

    it('runs it over one with allowDisabledInRange, which still ends no range', () => {
      const { onChange } = renderInline({
        granularity: 'month',
        defaultValue: [date(2026, 1), date(2026, 1)],
        shouldDisableDate: offInJuly,
        allowDisabledInRange: true,
      });
      click('May');
      fireEvent.mouseOver(cell('Jul'));
      expect(withClass('is-preview')).toEqual([]);
      click('Aug');
      expect(onChange).toHaveBeenCalledWith([date(2026, 5), date(2026, 8)]);
    });

    it('runs it over a month with some days disabled', () => {
      const { onChange } = renderInline({
        granularity: 'month',
        defaultValue: [date(2026, 1), date(2026, 1)],
        shouldDisableDate: d => d.getDay() === 0 || d.getDay() === 6,
      });
      click('May');
      click('Aug');
      expect(onChange).toHaveBeenCalledWith([date(2026, 5), date(2026, 8)]);
    });

    it("doesn't run a range of years over a disabled one", () => {
      const { onChange } = renderInline({
        granularity: 'year',
        defaultValue: [date(2025), date(2025)],
        shouldDisableDate: d => d.getFullYear() === 2027,
      });
      click('2026');
      click('2028');
      expect(onChange).not.toHaveBeenCalled();
      click('2029');
      expect(onChange).toHaveBeenCalledWith([date(2028), date(2029)]);
    });
  });

  it.each<[DateGranularity, number]>([
    ['day', 2],
    ['week', 2],
    ['month', 1],
    ['quarter', 1],
    ['year', 1],
  ])('shows monthsToShow only over days, by %s', (granularity, panels) => {
    const { container } = renderInline({
      granularity,
      monthsToShow: 2,
      defaultValue: [date(2026, 6, 10), date(2026, 6, 10)],
    });
    expect(container.querySelectorAll('.dateinput')).toHaveLength(panels);
  });

  it('reaches the month before min in the week that holds min', () => {
    // 1 July 2026 is a Wednesday, in the week from Sunday 28 June.
    renderInline({
      granularity: 'week',
      monthsToShow: 2,
      min: date(2026, 7, 1),
      defaultValue: [date(2026, 7, 8), date(2026, 7, 8)],
    });
    const prev = screen.getByRole('button', { name: 'Previous month' });
    fireEvent.click(prev);
    expect(prev).toBeDisabled();
    expect(document.querySelector('.dateinput-month-label')).toHaveTextContent(
      'June 2026'
    );
  });

  it('stays on the month a week was picked in', () => {
    // Wednesday 1 July 2026 is in a week that began in June.
    const { onChange } = renderInline({
      granularity: 'week',
      defaultValue: [date(2026, 7, 8), date(2026, 7, 8)],
    });
    click('1');
    click('2');
    expect(onChange).toHaveBeenCalledWith([
      date(2026, 6, 28),
      date(2026, 6, 28),
    ]);
    expect(document.querySelector('.dateinput-month-label')).toHaveTextContent(
      'July 2026'
    );
  });

  it('starts over on the new grid when the granularity changes', () => {
    const { rerender } = render(
      <DateRangeInput
        inline
        granularity="month"
        defaultValue={[date(2026, 5), date(2026, 8)]}
      />
    );
    expect(surface()).toHaveClass('dateinput-months-grid');
    rerender(<DateRangeInput inline granularity="year" />);
    expect(surface()).toHaveClass('dateinput-years-grid');
    expect(selected()).toEqual(['2026']);
  });

  it.each<[DateGranularity, string, string]>([
    ['day', '2026-05-20', '2026-08-09'],
    ['week', '2026-05-17', '2026-08-09'],
    ['month', '2026-05', '2026-08'],
    ['quarter', '2026-04-01', '2026-07-01'],
    ['year', '2026', '2026'],
  ])('submits a %s range', (granularity, start, end) => {
    const { container } = renderInline({
      granularity,
      value: [date(2026, 5, 20), date(2026, 8, 9)],
    });
    const hidden = Array.from(
      container.querySelectorAll<HTMLInputElement>('input[type="hidden"]')
    ).map(i => [i.name, i.value]);
    expect(hidden).toEqual([
      ['period[start]', start],
      ['period[end]', end],
    ]);
  });
});

describe('the range field by period', () => {
  const field = (props: RangeInputProps) => {
    const onChange = vi.fn();
    const view = render(
      <DateRangeInput openOnFocus={false} onChange={onChange} {...props} />
    );
    return { onChange, ...view };
  };

  it.each<[DateGranularity, string, string]>([
    ['week', '2026-05-17', '2026-08-09'],
    ['month', '2026-05', '2026-08'],
    ['quarter', '2026-Q2', '2026-Q3'],
    ['year', '2026', '2026'],
  ])('writes a %s range by its own format', (granularity, start, end) => {
    field({ granularity, value: [date(2026, 5, 20), date(2026, 8, 9)] });
    expect(startInput()).toHaveValue(start);
    expect(endInput()).toHaveValue(end);
  });

  it('writes and types a quarter with the letter the label gives', () => {
    const { onChange } = field({
      granularity: 'quarter',
      labels: { quarter: 'T' },
      defaultValue: [date(2026, 5), date(2026, 8)],
    });
    expect(startInput()).toHaveValue('2026-T2');
    act(() => endInput().focus());
    fireEvent.paste(endInput(), {
      clipboardData: { getData: () => '2026-T4' },
    });
    expect(endInput()).toHaveValue('2026-T4');
    expect(onChange).toHaveBeenLastCalledWith([date(2026, 4), date(2026, 10)]);
  });

  it('writes a custom format from the first day of each period', () => {
    field({
      granularity: 'quarter',
      format: 'DD/MM/YYYY',
      value: [date(2026, 5, 20), date(2026, 8, 9)],
    });
    expect(startInput()).toHaveValue('01/04/2026');
    expect(endInput()).toHaveValue('01/07/2026');
  });

  it('opens a popover that closes on the second pick', () => {
    const { onChange } = field({
      granularity: 'month',
      defaultValue: [date(2026, 1), date(2026, 1)],
    });
    fireEvent.click(screen.getByRole('button', { name: 'Choose date range' }));
    click('May');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    click('Aug');
    expect(onChange).toHaveBeenCalledWith([date(2026, 5), date(2026, 8)]);
    expect(endInput()).toHaveValue('2026-08');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('types months, and skips the day of a finer format', () => {
    const { onChange } = field({
      granularity: 'month',
      format: 'YYYY-MM-DD',
      defaultValue: [date(2026, 5), date(2026, 8)],
    });
    act(() => endInput().focus());
    fireEvent.keyDown(endInput(), { key: 'ArrowRight' });
    typeKeys(endInput(), '10');
    expect(onChange).toHaveBeenLastCalledWith([date(2026, 5), date(2026, 10)]);
    // The day after the month isn't a segment, so more digits do nothing to it.
    fireEvent.keyDown(endInput(), { key: 'ArrowRight' });
    fireEvent.keyDown(endInput(), { key: 'ArrowUp' });
    expect(endInput()).toHaveValue('2026-11-01');
  });

  it('types a quarter', () => {
    const { onChange } = field({
      granularity: 'quarter',
      defaultValue: [date(2026, 4), date(2026, 7)],
    });
    act(() => endInput().focus());
    fireEvent.keyDown(endInput(), { key: 'ArrowRight' });
    typeKeys(endInput(), '4');
    expect(onChange).toHaveBeenLastCalledWith([date(2026, 4), date(2026, 10)]);
    expect(endInput()).toHaveValue('2026-Q4');
  });

  it('starts an empty end from the start, and an empty start from this period', () => {
    vi.useFakeTimers({ now: date(2026, 5, 20), toFake: ['Date'] });
    try {
      field({ granularity: 'month' });
      act(() => startInput().focus());
      expect(startInput()).toHaveValue('2026-05');
      fireEvent.keyDown(startInput(), { key: 'ArrowUp' });
      expect(startInput()).toHaveValue('2027-05');
      act(() => endInput().focus());
      expect(endInput()).toHaveValue('2027-05');
    } finally {
      vi.useRealTimers();
    }
  });

  it('reads a date typed for a week as the week holding it', () => {
    const { onChange } = field({
      granularity: 'week',
      firstDayOfWeek: 1,
      defaultValue: [date(2026, 6, 1), date(2026, 6, 8)],
    });
    enter(endInput(), '2026-06-24');
    expect(onChange).toHaveBeenLastCalledWith([
      date(2026, 6, 1),
      date(2026, 6, 22),
    ]);
    expect(endInput()).toHaveValue('2026-06-22');
    enter(startInput(), '2026-06-10');
    expect(onChange).toHaveBeenLastCalledWith([
      date(2026, 6, 8),
      date(2026, 6, 22),
    ]);
  });

  it('reads a typed week as free text when the format includes a time', () => {
    const { onChange } = field({
      granularity: 'week',
      firstDayOfWeek: 1,
      format: 'YYYY-MM-DD HH:mm',
      defaultValue: [date(2026, 6, 1), date(2026, 6, 8)],
    });
    enter(endInput(), '2026-06-24 10:00');
    expect(onChange).toHaveBeenLastCalledWith([
      date(2026, 6, 1),
      date(2026, 6, 22),
    ]);
    expect(endInput()).toHaveValue('2026-06-22 00:00');
  });

  it('commits nothing for a date in the period an end already holds', () => {
    const { onChange } = field({
      granularity: 'week',
      value: [date(2026, 6, 10), date(2026, 6, 17)],
    });
    enter(startInput(), '2026-06-12');
    enter(endInput(), '2026-06-15');
    expect(onChange).not.toHaveBeenCalled();
    expect(startInput()).toHaveValue('2026-06-07');
    expect(endInput()).toHaveValue('2026-06-14');
  });

  it('reads any date a parse gives as its period', () => {
    const { onChange } = field({
      granularity: 'month',
      format: { month: 'long', year: 'numeric' },
      locale: 'en-US',
      parse: s => (s === 'mid June' ? date(2026, 6, 15) : null),
      defaultValue: [date(2026, 5), date(2026, 8)],
    });
    enter(startInput(), 'mid June');
    expect(onChange).toHaveBeenCalledWith([date(2026, 6), date(2026, 8)]);
    expect(startInput()).toHaveValue('June 2026');
  });

  it('refuses a typed period out of bounds, disabled or before the start', () => {
    const { onChange } = field({
      granularity: 'week',
      defaultValue: [date(2026, 6, 7), date(2026, 6, 14)],
      min: date(2026, 6, 3),
      max: date(2026, 7, 8),
      shouldDisableDate: d => d >= date(2026, 6, 28) && d < date(2026, 7, 5),
    });
    enter(startInput(), '2026-05-30');
    enter(endInput(), '2026-06-06');
    enter(endInput(), '2026-06-30');
    // Allowed itself, but past the disabled week.
    enter(endInput(), '2026-07-06');
    enter(endInput(), '2026-07-15');
    expect(onChange).not.toHaveBeenCalled();
    expect(endInput()).toHaveValue('2026-06-14');
    // The week that holds `min` is in, from a day before it too.
    enter(startInput(), '2026-06-01');
    expect(onChange).toHaveBeenCalledWith([
      date(2026, 5, 31),
      date(2026, 6, 14),
    ]);
  });

  it('clears an end the new start passes', () => {
    const { onChange } = field({
      granularity: 'week',
      defaultValue: [date(2026, 6, 7), date(2026, 6, 14)],
    });
    enter(startInput(), '2026-06-24');
    expect(onChange).toHaveBeenCalledWith([date(2026, 6, 21), null]);
  });
});

describe('native inputs by period', () => {
  const natives = (container: HTMLElement) =>
    Array.from(
      container.querySelectorAll<HTMLInputElement>('input:not([type="hidden"])')
    );

  it('uses two month inputs', () => {
    vi.spyOn(nativeInputSupport, 'supportsInputType').mockReturnValue(true);
    const onChange = vi.fn();
    const { container } = render(
      <DateRangeInput
        mobileNative
        name="period"
        granularity="month"
        defaultValue={[date(2026, 5, 20), date(2026, 8)]}
        min={date(2026, 3, 15)}
        max={date(2026, 11, 10)}
        onChange={onChange}
      />
    );
    const [start, end] = natives(container);
    for (const input of [start, end]) {
      expect(input).toHaveAttribute('type', 'month');
      expect(input).toHaveAttribute('max', '2026-11');
    }
    expect(start).toHaveValue('2026-05');
    expect(start).toHaveAttribute('min', '2026-03');
    expect(end).toHaveAttribute('min', '2026-05');
    // The month of `min` is in reach, though its first day comes before it.
    fireEvent.change(start, { target: { value: '2026-03' } });
    expect(onChange).toHaveBeenLastCalledWith([date(2026, 3), date(2026, 8)]);
    fireEvent.change(end, { target: { value: '2026-02' } });
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('keeps an end when a text box in place of a month input holds no month', () => {
    vi.spyOn(nativeInputSupport, 'supportsInputType').mockReturnValue(true);
    const onChange = vi.fn();
    const { container } = render(
      <DateRangeInput
        mobileNative
        granularity="month"
        defaultValue={[date(2026, 6), date(2026, 8)]}
        onChange={onChange}
      />
    );
    const end = natives(container)[1];
    // jsdom empties a month input of what isn't a month. Desktop Safari
    // draws a text box, which keeps it.
    end.type = 'text';
    fireEvent.change(end, { target: { value: '2026-0' } });
    expect(onChange).not.toHaveBeenCalled();
    expect(end).toHaveValue('2026-08');
    fireEvent.change(end, { target: { value: '' } });
    expect(onChange).toHaveBeenCalledExactlyOnceWith([date(2026, 6), null]);
  });

  it('uses two week inputs only for a week that starts on Monday', () => {
    vi.spyOn(nativeInputSupport, 'supportsInputType').mockReturnValue(true);
    const onChange = vi.fn();
    const props: RangeInputProps = {
      mobileNative: true,
      granularity: 'week',
      defaultValue: [date(2026, 6, 10), date(2026, 6, 17)],
      onChange,
    };
    const { container, rerender } = render(
      <DateRangeInput {...props} firstDayOfWeek={1} />
    );
    const [start, end] = natives(container);
    expect(start).toHaveAttribute('type', 'week');
    expect(start).toHaveValue('2026-W24');
    fireEvent.change(end, { target: { value: '2026-W27' } });
    expect(onChange).toHaveBeenCalledWith([
      date(2026, 6, 8),
      date(2026, 6, 29),
    ]);
    rerender(<DateRangeInput {...props} firstDayOfWeek={0} />);
    expect(natives(container)[0]).toHaveAttribute('role', 'combobox');
  });

  it.each<DateGranularity>(['quarter', 'year'])(
    'keeps its own calendar for a %s, which HTML has no input for',
    granularity => {
      const { container } = render(
        <DateRangeInput mobileNative granularity={granularity} />
      );
      expect(natives(container)[0]).toHaveAttribute('role', 'combobox');
    }
  );

  it('keeps its own calendar where the browser has no month input', () => {
    vi.spyOn(nativeInputSupport, 'supportsInputType').mockReturnValue(false);
    const { container } = render(
      <DateRangeInput mobileNative granularity="month" />
    );
    expect(natives(container)[0]).toHaveAttribute('role', 'combobox');
  });
});

describe('Calendar selectionMode="range" by period', () => {
  const calendar = (props: Partial<CalendarRangeProps>) => {
    const onChange = vi.fn();
    const view = render(
      <Calendar
        selectionMode="range"
        locale="en-US"
        onChange={onChange}
        {...props}
      />
    );
    return { onChange, ...view };
  };

  it.each<[DateGranularity, string, string, DateRangeValue]>([
    ['week', '9', '24', [date(2026, 6, 7), date(2026, 6, 21)]],
    ['month', 'Mar', 'Aug', [date(2026, 3), date(2026, 8)]],
    ['quarter', 'Q2', 'Q4', [date(2026, 4), date(2026, 10)]],
    ['year', '2024', '2027', [date(2024), date(2027)]],
  ])('picks a range by %s', (granularity, a, b, range) => {
    const { onChange } = calendar({ granularity, defaultMonth: date(2026, 6) });
    // The days are named in full, and show their number.
    click(a);
    click(b);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith(range);
  });

  it("previews a month range, and holds it across the calendar's header", () => {
    const { container } = calendar({
      granularity: 'month',
      defaultMonth: date(2026, 6),
    });
    click('Mar');
    fireEvent.mouseOver(cell('May'));
    const header = container.querySelector('.dateinput-header');
    fireEvent.mouseLeave(surface(), { relatedTarget: header });
    expect(withClass('is-preview')).toEqual(['Apr', 'May']);
    fireEvent.mouseLeave(container.querySelector('.calendar-months')!);
    expect(withClass('is-preview')).toEqual([]);
  });

  it('opens the year list on `month`, as one-year picking does', () => {
    calendar({
      granularity: 'year',
      month: date(2030),
      value: [date(2026), date(2027)],
    });
    expect(document.querySelector('[data-focused-year]')).toHaveTextContent(
      '2030'
    );
    expect(selected()).toEqual(['2026', '2027']);
  });

  it('picks nothing read-only', () => {
    const { onChange } = calendar({
      granularity: 'month',
      defaultMonth: date(2026, 6),
      readOnly: true,
    });
    click('Mar');
    click('May');
    expect(onChange).not.toHaveBeenCalled();
    expect(selected()).toEqual([]);
  });

  it('keeps the year list that jumps a month grid out of the range', () => {
    calendar({
      granularity: 'month',
      value: [date(2026, 3), date(2026, 5)],
    });
    fireEvent.click(screen.getByRole('button', { name: /2026/ }));
    const list = screen.getByRole('listbox');
    expect(list).not.toHaveAttribute('aria-multiselectable');
    expect(list).not.toHaveAttribute('aria-describedby');
    click('2027');
    expect(selected()).toEqual([]);
  });
});

describe('range styles on month and year cells', () => {
  it.each(['', 'bestax-'])('draws the band and the preview (%s)', prefix => {
    const css = compilePartial('form/dateinput', prefix);
    const { container } = render(
      <ConfigProvider classPrefix={prefix || undefined}>
        <DateRangeInput
          inline
          granularity="month"
          defaultValue={[date(2026, 2), date(2026, 5)]}
        />
      </ConfigProvider>
    );
    const resolve = (text: string, property: string, forcedColors = false) =>
      cascade(
        cell(text),
        css,
        [property],
        (style, p) => style.getPropertyValue(p) || undefined,
        { forcedColors }
      );
    expect(container.querySelector(`.${prefix}is-in-range`)).toBe(cell('Mar'));
    expect(resolve('Mar', 'background-color')).toBe(
      'var(--bulma-dateinput-cell-range-bg)'
    );
    // Forced colors draws the whole of a picked range as picked.
    for (const month of ['Feb', 'Mar', 'Apr', 'May']) {
      expect(resolve(month, 'background-color', true)).toBe('highlight');
    }
    click('Feb');
    fireEvent.mouseOver(cell('Apr'));
    expect(resolve('Mar', 'background-color')).toBe(
      'var(--bulma-dateinput-cell-range-preview-bg)'
    );
    expect(resolve('Mar', 'background-color', true)).not.toBe('highlight');
    expect(resolve('Apr', 'border-style')).toBe('dashed');
    for (const kind of ['month', 'year']) {
      expect(css).toContain(
        `.${prefix}dateinput-${kind}-cell.${prefix}is-in-range:not(.${prefix}is-preview)`
      );
    }
  });
});
