// A time of day on min (#2995) or the clock (#3055) must leave the first
// and last days in reach.
import { act, fireEvent, render, screen } from '@testing-library/react';
import {
  isDayUnselectable,
  isPeriodUnselectable,
  makeDate,
} from '../_pickerInternals/dateUtils';
import { Calendar } from '../Calendar';
import { DateInput } from '../DateInput';
import { DateRangeInput } from '../DateRangeInput';
import { DateTimeInput } from '../DateTimeInput';
import { DateTimeRangeInput } from '../DateTimeRangeInput';

/** A moment in December 2026. */
const dec = (day: number, h = 0, m = 0, s = 0, ms = 0) =>
  new Date(2026, 11, day, h, m, s, ms);
/** Wednesday 16 December 2026, partway through the afternoon. */
const NOW = dec(16, 15, 7, 23, 456);

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW);
});

afterEach(() => {
  vi.useRealTimers();
});

/** The current month's cell for a day, by the number it shows. */
const cell = (day: number): HTMLButtonElement => {
  const found = Array.from(
    document.querySelectorAll<HTMLButtonElement>('[role="gridcell"]')
  ).find(
    c =>
      c.textContent === String(day) && !c.className.includes('is-other-month')
  );
  if (!found) throw new Error(`no cell for ${day}`);
  return found;
};
/** The grid's one tab stop. */
const tabStop = () =>
  document.querySelector<HTMLElement>('[role="gridcell"][tabindex="0"]')!;
const press = (key: string) => {
  act(() => {
    fireEvent.keyDown(tabStop(), { key });
  });
};
const field = () => screen.getByRole<HTMLInputElement>('combobox');
/** Writes a whole value into a field without focus, as autofill does. */
const write = (input: HTMLElement, value: string) =>
  fireEvent.change(input, { target: { value } });

describe('isDayUnselectable', () => {
  it('counts min in whole days', () => {
    const c = { min: dec(16, 15) };
    expect(isDayUnselectable(dec(16), c)).toBe(false);
    expect(isDayUnselectable(dec(16, 9), c)).toBe(false);
    expect(isDayUnselectable(dec(17), c)).toBe(false);
    expect(isDayUnselectable(dec(15), c)).toBe(true);
    expect(isDayUnselectable(dec(15, 23, 59, 59, 999), c)).toBe(true);
  });

  it("still rules min's day out by the other rules", () => {
    const min = dec(16, 15);
    expect(
      isDayUnselectable(dec(16), { min, unselectableDates: [dec(16)] })
    ).toBe(true);
    expect(
      isDayUnselectable(dec(16), { min, shouldDisableDate: () => true })
    ).toBe(true);
    expect(isDayUnselectable(dec(16), { min, max: dec(15) })).toBe(true);
  });

  it('keeps a min in a year below 100', () => {
    const min = makeDate(19, 5, 10);
    min.setHours(15);
    expect(isDayUnselectable(makeDate(19, 5, 10), { min })).toBe(false);
    expect(isDayUnselectable(makeDate(19, 5, 9), { min })).toBe(true);
  });

  it('agrees with the rule for periods', () => {
    const min = dec(31, 15);
    expect(isPeriodUnselectable(dec(1), 'day', { min })).toBe(true);
    expect(isPeriodUnselectable(dec(31), 'day', { min })).toBe(false);
    expect(isPeriodUnselectable(dec(1), 'month', { min })).toBe(false);
  });
});

describe('Calendar', () => {
  it('picks today under min={new Date()}, and no earlier day', () => {
    const onChange = vi.fn();
    render(<Calendar min={new Date()} onChange={onChange} />);
    expect(cell(16)).toBeEnabled();
    expect(cell(16)).toHaveAttribute('aria-disabled', 'false');
    expect(cell(15)).toBeDisabled();
    fireEvent.click(cell(15));
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(cell(16));
    expect(onChange).toHaveBeenCalledExactlyOnceWith(dec(16));
  });

  it('adds today to several days', () => {
    const onChange = vi.fn();
    render(
      <Calendar selectionMode="multiple" min={new Date()} onChange={onChange} />
    );
    fireEvent.click(cell(18));
    fireEvent.click(cell(15));
    fireEvent.click(cell(16));
    expect(onChange).toHaveBeenLastCalledWith([dec(16), dec(18)]);
  });

  it('starts and ends a range on today', () => {
    const onChange = vi.fn();
    render(
      <Calendar selectionMode="range" min={new Date()} onChange={onChange} />
    );
    fireEvent.click(cell(16));
    fireEvent.click(cell(18));
    expect(onChange).toHaveBeenLastCalledWith([dec(16), dec(18)]);
    fireEvent.click(cell(16));
    fireEvent.click(cell(16));
    expect(onChange).toHaveBeenLastCalledWith([dec(16), dec(16)]);
  });

  it('moves the keys to today and stops there', () => {
    const onChange = vi.fn();
    render(
      <Calendar min={new Date()} defaultValue={dec(18)} onChange={onChange} />
    );
    for (let i = 0; i < 3; i++) press('ArrowLeft');
    expect(tabStop()).toHaveTextContent('16');
    press('Enter');
    expect(onChange).toHaveBeenCalledExactlyOnceWith(dec(16));
  });
});

describe.each([
  ['DateInput', DateInput],
  ['DateRangeInput', DateRangeInput],
  ['DateTimeInput', DateTimeInput],
  ['DateTimeRangeInput', DateTimeRangeInput],
] as const)('%s with no value and max at midnight', (_, Picker) => {
  it('reaches max with ArrowRight and stops there', () => {
    render(<Picker inline max={dec(18)} />);
    for (const day of [17, 18, 18]) {
      press('ArrowRight');
      expect(tabStop()).toBe(cell(day));
    }
  });

  it('reaches max with End', () => {
    render(<Picker inline max={dec(19)} firstDayOfWeek={0} />);
    press('End');
    expect(tabStop()).toBe(cell(19));
  });

  it('reaches max with PageDown', () => {
    render(<Picker inline max={new Date(2027, 0, 16)} locale="en-US" />);
    press('PageDown');
    expect(screen.getByRole('grid')).toHaveAccessibleName('January 2027');
    expect(tabStop()).toBe(cell(16));
  });
});

describe('DateInput', () => {
  it('picks today with a click, at midnight', () => {
    const onChange = vi.fn();
    render(<DateInput min={new Date()} onChange={onChange} />);
    fireEvent.click(field());
    expect(cell(15)).toBeDisabled();
    fireEvent.click(cell(16));
    expect(onChange).toHaveBeenCalledExactlyOnceWith(dec(16));
    expect(field()).toHaveValue('2026-12-16');
  });

  it('opens on today and picks it with Enter', () => {
    const onChange = vi.fn();
    render(<DateInput min={new Date()} onChange={onChange} />);
    fireEvent.click(field());
    expect(tabStop()).toHaveTextContent('16');
    press('Enter');
    expect(onChange).toHaveBeenCalledExactlyOnceWith(dec(16));
  });

  it('takes today typed, and refuses yesterday', () => {
    const onChange = vi.fn();
    render(<DateInput min={new Date()} onChange={onChange} />);
    write(field(), '2026-12-15');
    expect(onChange).not.toHaveBeenCalled();
    write(field(), '2026-12-16');
    expect(onChange).toHaveBeenCalledExactlyOnceWith(dec(16));
  });

  it('steps down to today and no further by segment', () => {
    const onChange = vi.fn();
    render(
      <DateInput
        min={new Date()}
        defaultValue={dec(17)}
        format="DD/MM/YYYY"
        popover={false}
        onChange={onChange}
      />
    );
    fireEvent.focus(field());
    fireEvent.keyDown(field(), { key: 'ArrowDown' });
    expect(onChange).toHaveBeenCalledExactlyOnceWith(dec(16));
    fireEvent.keyDown(field(), { key: 'ArrowDown' });
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(field()).toHaveValue('16/12/2026');
  });
});

describe('DateRangeInput', () => {
  const startField = () => screen.getAllByRole('combobox')[0];

  it('picks a range that starts today', () => {
    const onChange = vi.fn();
    render(<DateRangeInput min={new Date()} onChange={onChange} />);
    fireEvent.click(startField());
    expect(cell(15)).toBeDisabled();
    fireEvent.click(cell(16));
    fireEvent.click(cell(18));
    expect(onChange).toHaveBeenCalledExactlyOnceWith([dec(16), dec(18)]);
  });

  it('takes today typed for either end, and refuses yesterday', () => {
    const onChange = vi.fn();
    render(<DateRangeInput min={new Date()} onChange={onChange} />);
    const [start, end] = screen.getAllByRole('combobox');
    write(start, '2026-12-15');
    expect(onChange).not.toHaveBeenCalled();
    write(start, '2026-12-16');
    expect(onChange).toHaveBeenLastCalledWith([dec(16), null]);
    write(end, '2026-12-16');
    expect(onChange).toHaveBeenLastCalledWith([dec(16), dec(16)]);
  });

  it('takes today from the native inputs, and refuses yesterday', () => {
    const onChange = vi.fn();
    const { container } = render(
      <DateRangeInput mobileNative min={new Date()} onChange={onChange} />
    );
    const start = container.querySelector('input[type="date"]')!;
    expect(start).toHaveAttribute('min', '2026-12-16');
    write(start as HTMLElement, '2026-12-15');
    expect(onChange).not.toHaveBeenCalled();
    write(start as HTMLElement, '2026-12-16');
    expect(onChange).toHaveBeenCalledExactlyOnceWith([dec(16), null]);
  });
});

describe('DateTimeInput', () => {
  it("picks today at min's time in an empty field", () => {
    const onChange = vi.fn();
    render(<DateTimeInput min={new Date()} onChange={onChange} />);
    fireEvent.click(field());
    expect(cell(15)).toBeDisabled();
    fireEvent.click(cell(16));
    expect(onChange).toHaveBeenCalledExactlyOnceWith(NOW);
    expect(field()).toHaveValue('2026-12-16 15:07');
  });

  it("picks today with Enter, at min's time", () => {
    const onChange = vi.fn();
    render(<DateTimeInput min={new Date()} onChange={onChange} />);
    fireEvent.click(field());
    press('Enter');
    expect(onChange).toHaveBeenCalledExactlyOnceWith(NOW);
  });

  it("keeps a later time of the value's on min's day, and moves an earlier one up", () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <DateTimeInput
        inline
        min={new Date()}
        value={dec(20, 18, 30)}
        onChange={onChange}
      />
    );
    fireEvent.click(cell(16));
    expect(onChange).toHaveBeenLastCalledWith(dec(16, 18, 30));
    rerender(
      <DateTimeInput
        inline
        min={NOW}
        value={dec(20, 9, 30)}
        onChange={onChange}
      />
    );
    fireEvent.click(cell(16));
    expect(onChange).toHaveBeenLastCalledWith(NOW);
    // Another day keeps the time as it is.
    fireEvent.click(cell(17));
    expect(onChange).toHaveBeenLastCalledWith(dec(17, 9, 30));
  });

  it("still refuses a time before min on min's day, typed or by the wheels", () => {
    const onChange = vi.fn();
    render(
      <DateTimeInput
        min={dec(16, 15)}
        defaultValue={dec(16, 15, 30)}
        onChange={onChange}
      />
    );
    write(field(), '2026-12-16 14:59');
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(field());
    fireEvent.click(screen.getByRole('button', { name: /Time/ }));
    const [hours] = screen.getAllByRole('spinbutton');
    fireEvent.keyDown(hours, { key: 'ArrowDown' });
    expect(onChange).not.toHaveBeenCalled();
    // The refused turn left the wheel on 15, so 16 is the next step.
    fireEvent.keyDown(hours, { key: 'ArrowUp' });
    expect(onChange).toHaveBeenLastCalledWith(dec(16, 16, 30));
  });

  it("picks no time when min's own is past max", () => {
    const onChange = vi.fn();
    render(
      <DateTimeInput
        inline
        min={dec(16, 15)}
        max={dec(16, 9)}
        onChange={onChange}
      />
    );
    fireEvent.click(cell(16));
    expect(onChange).not.toHaveBeenCalled();
  });
});
