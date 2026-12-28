import React, { useState } from 'react';
import { render, fireEvent, act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DateInput } from '../DateInput';
import { DateTimeInput } from '../DateTimeInput';
import { DateRangeInput } from '../DateRangeInput';
import type { DateRangeValue } from '../DateRangeInputBase';

// A day typed before its month or year is clamped to the month on show then.
// The month or year that follows clamps the day the user typed, not the day
// the clamp left, so February 29 can be typed day first (#3094).

type Picker = React.ComponentType<{
  value?: Date | null;
  defaultValue?: Date | null;
  onChange?: (value: Date | null) => void;
  mobileNative?: boolean;
  openOnFocus?: boolean;
  format?: string;
  min?: Date;
  max?: Date;
  shouldDisableDate?: (d: Date) => boolean;
  'aria-label'?: string;
}>;

const field = () => screen.getByRole<HTMLInputElement>('combobox');
const type = (...keys: string[]) => {
  for (const key of keys) fireEvent.keyDown(field(), { key });
};
const digits = (s: string) => type(...s);
const ymd = (d: Date) => [d.getFullYear(), d.getMonth() + 1, d.getDate()];

beforeEach(() => {
  // A year with no February 29.
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 23, 10, 5));
});
afterEach(() => {
  vi.useRealTimers();
});

describe.each([
  ['DateInput', DateInput as Picker, ''],
  ['DateTimeInput', DateTimeInput as Picker, ' HH:mm'],
])('%s, a day typed before its month or year', (_name, Picker, time) => {
  const setup = (format: string, props: React.ComponentProps<Picker> = {}) => {
    const onChange = vi.fn();
    render(
      <Picker
        aria-label="When"
        mobileNative={false}
        openOnFocus={false}
        format={format + time}
        onChange={onChange}
        {...props}
      />
    );
    act(() => field().focus());
    return {
      onChange,
      last: () => ymd(onChange.mock.lastCall![0] as Date),
      shown: () => field().value.slice(0, 10),
    };
  };

  it.each([
    ['MM/DD/YYYY', '02292000', '02/29/2000'],
    ['DD/MM/YYYY', '29022000', '29/02/2000'],
  ])('keeps a leap day in %s', (format, keys, text) => {
    const { last, shown } = setup(format);
    digits(keys);
    expect(shown()).toBe(text);
    expect(last()).toEqual([2000, 2, 29]);
    act(() => field().blur());
    expect(shown()).toBe(text);
  });

  it('ends on the 28th in a year with no February 29', () => {
    const { last, shown } = setup('MM/DD/YYYY');
    digits('02292001');
    expect(shown()).toBe('02/28/2001');
    expect(last()).toEqual([2001, 2, 28]);
  });

  it('brings a 31 back after a shorter month', () => {
    const { last, shown } = setup('DD/MM/YYYY');
    digits('3104');
    expect(shown()).toBe('30/04/2026');
    type('ArrowLeft');
    digits('05');
    expect(shown()).toBe('31/05/2026');
    expect(last()).toEqual([2026, 5, 31]);
  });

  it('keeps a leap day typed over a value', () => {
    const { last } = setup('MM/DD/YYYY', {
      defaultValue: new Date(2027, 0, 15, 9, 30),
    });
    digits('02292028');
    expect(last()).toEqual([2028, 2, 29]);
  });

  // An owner that waits for a whole year turns each shorter one down.
  it('keeps a leap day while the owner turns unfinished years down', () => {
    const taken = vi.fn();
    const Owner = () => {
      const [value, setValue] = useState<Date | null>(null);
      return (
        <Picker
          aria-label="When"
          mobileNative={false}
          openOnFocus={false}
          format={'MM/DD/YYYY' + time}
          value={value}
          onChange={next => {
            if (!next || next.getFullYear() < 1900) return;
            taken(next);
            setValue(next);
          }}
        />
      );
    };
    render(<Owner />);
    act(() => field().focus());
    digits('02292000');
    expect(ymd(taken.mock.lastCall![0] as Date)).toEqual([2000, 2, 29]);
    expect(field().value.slice(0, 10)).toBe('02/29/2000');
  });

  it('takes a day February refuses in the month typed next, not an older day', () => {
    const { last, shown } = setup('DD/MM/YYYY', {
      min: new Date(2026, 1, 10),
    });
    digits('3103');
    type('ArrowLeft');
    digits('02');
    expect(shown()).toBe('28/02/2026');
    type('ArrowLeft', 'ArrowLeft');
    digits('5');
    expect(shown()).toBe('28/02/2026');
    digits('04');
    expect(last()).toEqual([2026, 4, 5]);
  });

  it('forgets the typed day on an arrow step', () => {
    const { last } = setup('MM/DD/YYYY');
    digits('0229');
    // A year up and back down, to the date the typing had left.
    type('ArrowUp', 'ArrowDown');
    digits('2000');
    expect(last()).toEqual([2000, 2, 28]);
  });

  it('forgets the typed day once the user leaves', () => {
    const { last } = setup('MM/DD/YYYY');
    digits('0229');
    act(() => field().blur());
    act(() => field().focus());
    type('ArrowRight', 'ArrowRight');
    digits('2000');
    expect(last()).toEqual([2000, 2, 28]);
  });

  it('forgets the typed day on a pick, the same day included', async () => {
    const user = userEvent.setup();
    const { last } = setup('MM/DD/YYYY');
    digits('0229');
    fireEvent.keyDown(field(), { key: 'ArrowDown', altKey: true });
    const cells = [
      ...screen
        .getByRole('dialog')
        .querySelectorAll<HTMLElement>('[role="gridcell"]'),
    ];
    await user.click(cells.find(cell => cell.textContent === '28')!);
    expect(last()).toEqual([2026, 2, 28]);
    act(() => field().focus());
    fireEvent.click(field());
    type('ArrowRight', 'ArrowRight');
    digits('2000');
    expect(last()).toEqual([2000, 2, 28]);
  });

  it('forgets the typed day when a whole date is pasted', () => {
    const { last } = setup('MM/DD/YYYY');
    digits('0229');
    fireEvent.paste(field(), {
      clipboardData: {
        getData: () => `02/28/2026${time && ' 10:05'}`,
      },
    });
    digits('2000');
    expect(last()).toEqual([2000, 2, 28]);
  });

  // A reset the app makes, with focus still in the field.
  it('forgets the typed day on a form reset', async () => {
    const onChange = vi.fn();
    const { container } = render(
      <form>
        <Picker
          aria-label="When"
          mobileNative={false}
          openOnFocus={false}
          format={'MM/DD/YYYY' + time}
          defaultValue={new Date(2026, 1, 28)}
          onChange={onChange}
        />
      </form>
    );
    act(() => field().focus());
    digits('0229');
    // The picker answers a reset a task later, once it has gone ahead.
    await act(async () => {
      container.querySelector('form')!.reset();
      await new Promise(resolve => setTimeout(resolve, 0));
    });
    digits('2028');
    expect(ymd(onChange.mock.lastCall![0] as Date)).toEqual([2028, 2, 28]);
  });

  it('checks the bounds against the day it commits', () => {
    const { last } = setup('MM/DD/YYYY', { min: new Date(2000, 1, 29) });
    digits('02292000');
    expect(last()).toEqual([2000, 2, 29]);
  });

  it('takes the 28th for a leap day past the max', () => {
    const max = new Date(2000, 1, 28, 23, 59);
    const { last, onChange } = setup('MM/DD/YYYY', {
      defaultValue: new Date(1999, 1, 10),
      max,
    });
    digits('02292000');
    expect(last()).toEqual([2000, 2, 28]);
    for (const [d] of onChange.mock.calls) {
      expect((d as Date).getTime()).toBeLessThanOrEqual(max.getTime());
    }
  });

  it('takes the 28th for a leap day the picker disables', () => {
    const { last, onChange } = setup('MM/DD/YYYY', {
      shouldDisableDate: d => d.getMonth() === 1 && d.getDate() === 29,
    });
    digits('02292000');
    expect(last()).toEqual([2000, 2, 28]);
    for (const [d] of onChange.mock.calls) {
      expect(ymd(d as Date).slice(1)).not.toEqual([2, 29]);
    }
  });
});

it.each([
  ['start', 0],
  ['end', 1],
])('DateRangeInput keeps a leap day typed into its %s', (_end, index) => {
  const onChange = vi.fn();
  render(
    <DateRangeInput
      aria-label="Stay"
      mobileNative={false}
      openOnFocus={false}
      format="MM/DD/YYYY"
      defaultValue={[new Date(1999, 0, 5), new Date(2001, 0, 5)]}
      onChange={onChange}
    />
  );
  const input = screen.getAllByRole<HTMLInputElement>('combobox')[index];
  act(() => input.focus());
  for (const key of '02292000') fireEvent.keyDown(input, { key });
  const range = onChange.mock.lastCall![0] as DateRangeValue;
  expect(ymd(range[index]!)).toEqual([2000, 2, 29]);
});
