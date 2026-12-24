// Ready-made values beside a picker's calendar (#2905).
import { createRef, StrictMode, type ReactElement } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { compilePartial } from '../../__tests__/css-cascade';
import { ConfigProvider } from '../../helpers/Config';
import { Calendar } from '../Calendar';
import { DateInput } from '../DateInput';
import { DateRangeInput } from '../DateRangeInput';
import { DateTimeInput } from '../DateTimeInput';
import { MultiDateInput } from '../MultiDateInput';
import type { DateRangeValue } from '../DateRangeInputBase';

beforeAll(() => {
  // jsdom has no layout, and the year list scrolls its year into view.
  HTMLElement.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
  vi.useRealTimers();
});

const june = (day: number, hours = 0, minutes = 0) =>
  new Date(2024, 5, day, hours, minutes);
const button = (name: string) => screen.getByRole('button', { name });
const list = () => screen.getByRole('list', { name: 'Presets' });
const grid = () => screen.getByRole('grid');
/** A year picker with presets a long way back. */
const FAR = {
  granularity: 'year' as const,
  presets: [
    { label: 'Founded', value: new Date(1850, 0, 1) },
    { label: 'Later', value: new Date(1900, 0, 1) },
  ],
};
const picked = () =>
  Array.from(document.querySelectorAll('[aria-selected="true"]')).map(
    el => el.textContent
  );

describe('the list of presets', () => {
  it('is a named list of buttons before the calendar', () => {
    render(
      <DateInput
        inline
        presets={[
          { label: 'Release day', value: june(5) },
          { label: 'Clear', value: null },
        ]}
      />
    );
    expect(
      within(list())
        .getAllByRole('button')
        .map(el => el.textContent)
    ).toEqual(['Release day', 'Clear']);
    expect(
      list().compareDocumentPosition(grid()) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
  });

  it('takes its name from labels.presets, and a class prefix', () => {
    const { container } = render(
      <ConfigProvider classPrefix="bestax-">
        <DateInput
          inline
          size="large"
          labels={{ presets: 'Raccourcis' }}
          presets={[{ label: 'Clear', value: null }]}
        />
      </ConfigProvider>
    );
    const el = screen.getByRole('list', { name: 'Raccourcis' });
    expect(el).toHaveClass('bestax-dateinput-presets', 'bestax-is-large');
    expect(
      container.querySelector(
        '.bestax-dateinput-with-presets > .bestax-dateinput'
      )
    ).not.toBeNull();
    expect(button('Clear')).toHaveClass('bestax-dateinput-preset');
  });

  it('changes nothing without the prop', () => {
    const { container } = render(<DateInput inline />);
    expect(screen.queryByRole('list')).toBeNull();
    expect(
      container.querySelector('.dateinput-container > .dateinput')
    ).not.toBeNull();
  });

  it('keeps the calendar as it is when an empty list fills in', () => {
    const { rerender } = render(<DateRangeInput inline presets={[]} />);
    expect(screen.queryByRole('list')).toBeNull();
    const before = grid();
    act(() => before.querySelector<HTMLElement>('[tabindex="0"]')?.focus());
    const focused = document.activeElement;
    rerender(
      <DateRangeInput
        inline
        presets={[{ label: 'Clear', value: [null, null] }]}
      />
    );
    expect(button('Clear')).toBeInTheDocument();
    expect(grid()).toBe(before);
    expect(document.activeElement).toBe(focused);
    expect(focused).not.toBe(document.body);
  });

  it.each([
    [
      'DateInput',
      (p: object) => (
        <DateInput inline presets={[{ label: 'P', value: null }]} {...p} />
      ),
    ],
    [
      'DateRangeInput',
      (p: object) => (
        <DateRangeInput
          inline
          presets={[{ label: 'P', value: [null, null] }]}
          {...p}
        />
      ),
    ],
    [
      'DateTimeInput',
      (p: object) => (
        <DateTimeInput inline presets={[{ label: 'P', value: null }]} {...p} />
      ),
    ],
    [
      'MultiDateInput',
      (p: object) => (
        <MultiDateInput inline presets={[{ label: 'P', value: [] }]} {...p} />
      ),
    ],
    [
      'Calendar',
      (p: object) => (
        <Calendar presets={[{ label: 'P', value: null }]} {...p} />
      ),
    ],
  ])('is off while %s is disabled or read-only', (_name, el) => {
    const { rerender } = render(el({}));
    expect(button('P')).toBeEnabled();
    rerender(el({ disabled: true }));
    expect(button('P')).toBeDisabled();
    rerender(el({ readOnly: true }));
    expect(button('P')).toBeDisabled();
  });

  it('works a function out on the click', () => {
    vi.useFakeTimers({ now: june(10, 23, 59), toFake: ['Date'] });
    const onChange = vi.fn();
    render(
      <DateInput
        inline
        onChange={onChange}
        presets={[{ label: 'Today', value: () => new Date() }]}
      />
    );
    vi.setSystemTime(june(11, 0, 1));
    fireEvent.click(button('Today'));
    expect(onChange).toHaveBeenCalledWith(june(11));
  });

  it('picks nothing a function has moved out of bounds since', () => {
    vi.useFakeTimers({ now: june(10), toFake: ['Date'] });
    const onChange = vi.fn();
    render(
      <MultiDateInput
        inline
        max={june(10)}
        onChange={onChange}
        presets={[{ label: 'Today', value: () => [new Date()] }]}
      />
    );
    expect(button('Today')).toBeEnabled();
    vi.setSystemTime(june(11));
    fireEvent.click(button('Today'));
    expect(onChange).not.toHaveBeenCalled();
  });

  it('hydrates a function the server’s clock ruled out', async () => {
    vi.useFakeTimers({ now: june(20), toFake: ['Date'] });
    const el: ReactElement = (
      <DateInput
        inline
        locale="en-US"
        defaultValue={june(5)}
        max={june(10)}
        presets={[
          { label: 'Today', value: () => new Date() },
          { label: 'Too late', value: june(20) },
        ]}
      />
    );
    const container = document.createElement('div');
    container.innerHTML = renderToString(el);
    expect(
      Array.from(
        container.querySelectorAll<HTMLButtonElement>('li button')
      ).map(b => b.disabled)
    ).toEqual([false, true]);
    vi.setSystemTime(june(8));
    document.body.appendChild(container);
    // Watched from here on: React 18 warns about layout effects in the server
    // render above, which under jsdom uses the client's.
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    let root: ReturnType<typeof hydrateRoot> | undefined;
    try {
      await act(async () => {
        root = hydrateRoot(container, el);
      });
      expect(errorSpy).not.toHaveBeenCalled();
      expect(button('Today')).toBeEnabled();
    } finally {
      errorSpy.mockRestore();
      await act(async () => root?.unmount());
      container.remove();
    }
  });
});

describe('DateInput presets', () => {
  it('picks one as a click on the calendar does, and closes', () => {
    const onChange = vi.fn();
    const onClose = vi.fn();
    render(
      <DateInput
        label="Due"
        mobileNative={false}
        defaultValue={june(20)}
        onChange={onChange}
        onClose={onClose}
        presets={[{ label: 'Kick-off', value: new Date(2024, 8, 2, 14, 30) }]}
      />
    );
    fireEvent.click(screen.getByLabelText('Due'));
    fireEvent.click(button('Kick-off'));
    expect(onChange).toHaveBeenCalledWith(new Date(2024, 8, 2));
    expect(screen.getByLabelText('Due')).toHaveValue('2024-09-02');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.getByLabelText('Due')).toHaveFocus();
  });

  it('stays open on the date without closeOnSelect, and keeps focus', () => {
    render(
      <DateInput
        label="Due"
        mobileNative={false}
        closeOnSelect={false}
        defaultValue={june(20)}
        presets={[
          { label: 'Kick-off', value: new Date(2024, 8, 2) },
          { label: 'Clear', value: null },
        ]}
      />
    );
    fireEvent.click(screen.getByLabelText('Due'));
    act(() => button('Kick-off').focus());
    fireEvent.click(button('Kick-off'));
    expect(grid()).toHaveAccessibleName('September 2024');
    expect(picked()).toEqual(['2']);
    expect(button('Kick-off')).toHaveFocus();
    fireEvent.click(button('Clear'));
    expect(screen.getByLabelText('Due')).toHaveValue('');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('clears with null, and closes', () => {
    const onChange = vi.fn();
    render(
      <DateInput
        label="Due"
        mobileNative={false}
        defaultValue={june(20)}
        onChange={onChange}
        presets={[{ label: 'Clear', value: null }]}
      />
    );
    fireEvent.click(screen.getByLabelText('Due'));
    fireEvent.click(button('Clear'));
    expect(onChange).toHaveBeenCalledWith(null);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('disables what the calendar can’t pick', () => {
    render(
      <DateInput
        inline
        min={june(5)}
        max={june(25)}
        shouldDisableDate={d => d.getDate() === 12}
        unselectableDates={[june(13)]}
        presets={[
          { label: 'Early', value: june(4) },
          { label: 'First', value: june(5) },
          { label: 'Twelfth', value: june(12) },
          { label: 'Thirteenth', value: june(13) },
          { label: 'Last', value: june(25, 18) },
          { label: 'Late', value: june(26) },
          { label: 'Broken', value: new Date(NaN) },
        ]}
      />
    );
    expect(
      within(list())
        .getAllByRole<HTMLButtonElement>('button')
        .filter(b => !b.disabled)
        .map(b => b.textContent)
    ).toEqual(['First', 'Last']);
  });

  it('picks the day a min with a time of day falls on, as its cell does', () => {
    const onChange = vi.fn();
    render(
      <DateInput
        inline
        min={june(5, 18)}
        onChange={onChange}
        presets={[
          { label: 'Before', value: june(4, 20) },
          { label: 'First', value: june(5, 9) },
        ]}
      />
    );
    expect(button('Before')).toBeDisabled();
    fireEvent.click(button('First'));
    expect(onChange).toHaveBeenCalledWith(june(5));
  });

  it('picks the period a date is in, by the same rules', () => {
    const onChange = vi.fn();
    render(
      <DateInput
        inline
        granularity="month"
        min={june(15)}
        onChange={onChange}
        presets={[
          { label: 'May', value: new Date(2024, 4, 31) },
          { label: 'June', value: june(3) },
        ]}
      />
    );
    expect(button('May')).toBeDisabled();
    fireEvent.click(button('June'));
    expect(onChange).toHaveBeenCalledWith(june(1));
  });
});

describe('DateRangeInput presets', () => {
  const open = (props: object, presets: [string, DateRangeValue][]) => {
    const onChange = vi.fn();
    render(
      <DateRangeInput
        label="Stay"
        mobileNative={false}
        onChange={onChange}
        presets={presets.map(([label, value]) => ({ label, value }))}
        {...props}
      />
    );
    fireEvent.click(button('Choose date range'));
    return onChange;
  };
  const inputs = () =>
    screen.getAllByRole<HTMLInputElement>('combobox').map(el => el.value);

  it('picks both ends in one call, and closes', () => {
    const onChange = open({}, [['First week', [june(3, 9), june(9, 17)]]]);
    fireEvent.click(button('First week'));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith([june(3), june(9)]);
    expect(inputs()).toEqual(['2024-06-03', '2024-06-09']);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('shows the month the range starts in', () => {
    open(
      { closeOnSelect: false, monthsToShow: 2, defaultValue: [june(1), null] },
      [['Autumn', [new Date(2024, 8, 28), new Date(2024, 9, 3)]]]
    );
    fireEvent.click(button('Autumn'));
    expect(screen.getAllByRole('grid')[0]).toHaveAccessibleName(
      'September 2024'
    );
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('stays open for the end of one that has only a start', () => {
    const onChange = open({}, [['From the 3rd', [june(3), null]]]);
    fireEvent.click(button('From the 3rd'));
    expect(onChange).toHaveBeenCalledWith([june(3), null]);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('takes one with only an end', () => {
    const onChange = open({}, [['Until the 9th', [null, june(9)]]]);
    fireEvent.click(button('Until the 9th'));
    expect(onChange).toHaveBeenCalledWith([null, june(9)]);
  });

  it('clears the date focus put in the start input to type over', () => {
    render(
      <DateRangeInput
        label="Stay"
        mobileNative={false}
        presets={[{ label: 'Until the 9th', value: [null, june(9)] }]}
      />
    );
    act(() => screen.getAllByRole('combobox')[0].focus());
    expect(inputs()[0]).not.toBe('');
    fireEvent.click(button('Until the 9th'));
    expect(inputs()).toEqual(['', '2024-06-09']);
  });

  it('clears with two nulls', () => {
    const onChange = open({ defaultValue: [june(3), june(9)] }, [
      ['Clear', [null, null]],
    ]);
    fireEvent.click(button('Clear'));
    expect(onChange).toHaveBeenCalledWith([null, null]);
    expect(inputs()).toEqual(['', '']);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it.each([
    [false, ['Within']],
    [true, ['Within', 'Across']],
  ])(
    'disables one the calendar can’t pick, allowDisabledInRange %s',
    (allowDisabledInRange, on) => {
      open(
        {
          min: june(2),
          max: june(28),
          unselectableDates: [june(12)],
          allowDisabledInRange,
        },
        [
          ['Within', [june(3), june(9)]],
          ['Across', [june(10), june(14)]],
          ['Onto', [june(10), june(12)]],
          ['Too early', [june(1), june(9)]],
          ['Too late', [june(20), june(30)]],
          ['Backwards', [june(9), june(3)]],
        ]
      );
      expect(
        within(list())
          .getAllByRole<HTMLButtonElement>('button')
          .filter(b => !b.disabled)
          .map(b => b.textContent)
      ).toEqual(on);
    }
  );
});

describe('DateTimeInput presets', () => {
  it('keeps the time of day, and stays open unless told to close', () => {
    const onChange = vi.fn();
    const presets = [
      { label: 'Stand-up', value: june(11, 9, 30) },
      { label: 'Clear', value: null },
    ];
    const { rerender } = render(
      <DateTimeInput
        label="When"
        mobileNative={false}
        onChange={onChange}
        presets={presets}
      />
    );
    fireEvent.click(button('Choose date and time'));
    fireEvent.click(button('Stand-up'));
    expect(onChange).toHaveBeenLastCalledWith(june(11, 9, 30));
    expect(screen.getByLabelText('When')).toHaveValue('2024-06-11 09:30');
    expect(grid()).toHaveAccessibleName('June 2024');
    rerender(
      <DateTimeInput
        label="When"
        mobileNative={false}
        onChange={onChange}
        presets={presets}
        closeOnSelect
      />
    );
    fireEvent.click(button('Clear'));
    expect(onChange).toHaveBeenLastCalledWith(null);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('collapses open time wheels on Escape from a preset, and stays there', () => {
    render(
      <DateTimeInput
        label="When"
        mobileNative={false}
        presets={[{ label: 'Kick-off', value: june(11, 9) }]}
      />
    );
    fireEvent.click(button('Choose date and time'));
    fireEvent.click(screen.getByRole('button', { name: /^Time/ }));
    expect(screen.getAllByRole('spinbutton').length).toBeGreaterThan(0);
    act(() => button('Kick-off').focus());
    fireEvent.keyDown(button('Kick-off'), { key: 'Escape' });
    expect(screen.queryAllByRole('spinbutton')).toEqual([]);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(button('Kick-off')).toHaveFocus();
    fireEvent.keyDown(button('Kick-off'), { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('holds a preset to its day’s cell, judged at midnight', () => {
    render(
      <DateTimeInput
        inline
        shouldDisableDate={d => d.getTime() === june(12).getTime()}
        presets={[
          { label: 'Closed', value: june(12, 9) },
          { label: 'Open', value: june(13, 9) },
        ]}
      />
    );
    expect(button('Closed')).toBeDisabled();
    expect(button('Open')).toBeEnabled();
  });

  it('leaves the time of day out of a rule on days, as the calendar does', () => {
    render(
      <DateTimeInput
        inline
        shouldDisableDate={d => d.getTime() > june(12).getTime()}
        presets={[
          { label: 'Last day', value: june(12, 9) },
          { label: 'Day after', value: june(13, 9) },
        ]}
      />
    );
    expect(button('Last day')).toBeEnabled();
    expect(button('Day after')).toBeDisabled();
  });

  it('judges a preset to the minute', () => {
    render(
      <DateTimeInput
        inline
        min={june(10, 9)}
        max={june(20, 17)}
        shouldDisableDate={d => d.getDate() === 12}
        unselectableTimes={d => d.getHours() === 13}
        presets={[
          { label: 'Before', value: june(10, 8, 59) },
          { label: 'Opening', value: june(10, 9) },
          { label: 'Closed day', value: june(12, 10) },
          { label: 'Lunch', value: june(13, 13) },
          { label: 'After', value: june(20, 17, 1) },
          { label: 'Broken', value: new Date(NaN) },
        ]}
      />
    );
    expect(
      within(list())
        .getAllByRole<HTMLButtonElement>('button')
        .filter(b => !b.disabled)
        .map(b => b.textContent)
    ).toEqual(['Opening']);
  });
});

describe('MultiDateInput presets', () => {
  it('puts a preset’s dates in place of the picked ones', () => {
    const onChange = vi.fn();
    render(
      <MultiDateInput
        label="Days"
        maxSelected={3}
        defaultValue={[june(20)]}
        onChange={onChange}
        shouldDisableDate={d => d.getDay() === 0}
        presets={[
          { label: 'Mondays', value: [june(10), june(3), june(17)] },
          {
            label: 'Four',
            value: [june(3), june(4), june(5), june(6)],
          },
          { label: 'With a Sunday', value: [june(3), june(9)] },
          { label: 'Clear', value: [] },
        ]}
      />
    );
    fireEvent.click(screen.getByLabelText('Days'));
    expect(button('Four')).toBeDisabled();
    expect(button('With a Sunday')).toBeDisabled();
    fireEvent.click(button('Mondays'));
    expect(onChange).toHaveBeenLastCalledWith([june(3), june(10), june(17)]);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.click(button('Clear'));
    expect(onChange).toHaveBeenLastCalledWith([]);
  });

  it('closes on one with closeOnSelect', () => {
    render(
      <MultiDateInput
        label="Days"
        closeOnSelect
        presets={[{ label: 'Two', value: [june(3), june(4)] }]}
      />
    );
    fireEvent.click(screen.getByLabelText('Days'));
    fireEvent.click(button('Two'));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByLabelText('Days')).toHaveValue('2024-06-03, 2024-06-04');
  });
});

describe('Calendar presets', () => {
  it('picks a day and turns to its month', () => {
    const onChange = vi.fn();
    const onMonthChange = vi.fn();
    render(
      <Calendar
        defaultMonth={june(1)}
        onChange={onChange}
        onMonthChange={onMonthChange}
        max={new Date(2024, 11, 31)}
        presets={[
          { label: 'Autumn', value: new Date(2024, 8, 2, 9) },
          { label: 'Next year', value: new Date(2025, 0, 1) },
          { label: 'Clear', value: null },
        ]}
      />
    );
    expect(button('Next year')).toBeDisabled();
    fireEvent.click(button('Autumn'));
    expect(onChange).toHaveBeenLastCalledWith(new Date(2024, 8, 2));
    expect(onMonthChange).toHaveBeenCalledTimes(1);
    expect(onMonthChange).toHaveBeenCalledWith(new Date(2024, 8, 1));
    expect(grid()).toHaveAccessibleName('September 2024');
    expect(picked()).toEqual(['2']);
    fireEvent.click(button('Clear'));
    expect(onChange).toHaveBeenLastCalledWith(null);
    expect(onMonthChange).toHaveBeenCalledTimes(1);
    expect(picked()).toEqual([]);
  });

  it('leaves a month held outside alone, and only asks for it', () => {
    const onMonthChange = vi.fn();
    render(
      <Calendar
        month={june(1)}
        onMonthChange={onMonthChange}
        presets={[
          { label: 'Autumn', value: new Date(2024, 8, 2) },
          { label: 'This month', value: june(9) },
        ]}
      />
    );
    fireEvent.click(button('This month'));
    expect(onMonthChange).not.toHaveBeenCalled();
    fireEvent.click(button('Autumn'));
    expect(onMonthChange).toHaveBeenCalledWith(new Date(2024, 8, 1));
    expect(grid()).toHaveAccessibleName('June 2024');
  });

  it('picks a range', () => {
    const onChange = vi.fn();
    render(
      <Calendar
        selectionMode="range"
        defaultMonth={june(1)}
        onChange={onChange}
        unselectableDates={[june(12)]}
        presets={[
          { label: 'Week', value: [june(3, 9), june(5)] },
          { label: 'Across', value: [june(10), june(14)] },
          { label: 'Clear', value: [null, null] },
        ]}
      />
    );
    expect(button('Across')).toBeDisabled();
    fireEvent.click(button('Week'));
    expect(onChange).toHaveBeenCalledWith([june(3), june(5)]);
    expect(picked()).toEqual(['3', '4', '5']);
    fireEvent.click(button('Clear'));
    expect(onChange).toHaveBeenLastCalledWith([null, null]);
  });

  it('picks several days', () => {
    const onChange = vi.fn();
    render(
      <Calendar
        selectionMode="multiple"
        maxSelected={2}
        defaultMonth={june(1)}
        onChange={onChange}
        presets={[
          { label: 'Two', value: [june(4), june(3)] },
          { label: 'Three', value: [june(3), june(4), june(5)] },
        ]}
      />
    );
    expect(button('Three')).toBeDisabled();
    fireEvent.click(button('Two'));
    expect(onChange).toHaveBeenCalledWith([june(3), june(4)]);
  });

  it.each([
    ['month', new Date(2026, 4, 1)],
    ['quarter', new Date(2026, 3, 1)],
  ] as const)('turns a %s grid by the year', (granularity, start) => {
    const onChange = vi.fn();
    const onMonthChange = vi.fn();
    render(
      <Calendar
        granularity={granularity}
        defaultMonth={june(1)}
        onChange={onChange}
        onMonthChange={onMonthChange}
        presets={[
          { label: 'This year', value: june(20) },
          { label: 'Later', value: new Date(2026, 4, 9) },
        ]}
      />
    );
    fireEvent.click(button('This year'));
    expect(onMonthChange).not.toHaveBeenCalled();
    fireEvent.click(button('Later'));
    expect(onChange).toHaveBeenLastCalledWith(start);
    expect(onMonthChange).toHaveBeenCalledWith(new Date(2026, 0, 1));
    expect(picked()).toHaveLength(1);
  });

  it('picks a year, with no month to turn to', () => {
    const onChange = vi.fn();
    const onMonthChange = vi.fn();
    render(
      <Calendar
        granularity="year"
        defaultMonth={june(1)}
        onChange={onChange}
        onMonthChange={onMonthChange}
        presets={[{ label: 'Vintage', value: new Date(2019, 5, 1) }]}
      />
    );
    fireEvent.click(button('Vintage'));
    expect(onChange).toHaveBeenCalledWith(new Date(2019, 0, 1));
    expect(onMonthChange).not.toHaveBeenCalled();
  });

  it.each([
    ['Calendar', <Calendar key="c" {...FAR} />],
    ['DateInput', <DateInput key="d" inline {...FAR} />],
  ])('lists a year far from where the list of %s opened', (_name, el) => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(june(1));
    render(el);
    const year = (name: string) => screen.queryByRole('option', { name });
    expect(year('1850')).toBeNull();
    act(() => button('Founded').focus());
    fireEvent.click(button('Founded'));
    expect(year('1850')).toHaveAttribute('aria-selected', 'true');
    expect(button('Founded')).toHaveFocus();
    // One the list already holds leaves it where it is.
    fireEvent.click(button('Later'));
    expect(year('1900')).toHaveAttribute('aria-selected', 'true');
    expect(year('1750')).not.toBeNull();
  });

  it('leaves a list that runs back to min where it is', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(june(1));
    render(<Calendar {...FAR} min={new Date(1800, 0, 1)} />);
    fireEvent.click(button('Founded'));
    const year = (name: string) => screen.queryByRole('option', { name });
    expect(year('1850')).toHaveAttribute('aria-selected', 'true');
    expect(year('2124')).not.toBeNull();
  });

  it('disables half a range, since onChange promises both ends', () => {
    const onChange = vi.fn();
    render(
      <Calendar
        selectionMode="range"
        onChange={onChange}
        presets={[
          { label: 'From', value: [june(3), null] },
          { label: 'Until', value: [null, june(9)] },
          { label: 'Clear', value: [null, null] },
        ]}
      />
    );
    expect(button('From')).toBeDisabled();
    expect(button('Until')).toBeDisabled();
    fireEvent.click(button('Clear'));
    expect(onChange).toHaveBeenCalledWith([null, null]);
  });

  it('scrolls a year list to the year, and leaves focus alone', () => {
    render(
      <Calendar
        granularity="year"
        defaultMonth={june(1)}
        presets={[{ label: 'Vintage', value: new Date(1990, 0, 1) }]}
      />
    );
    const years = screen.getByRole('listbox');
    const rect = vi
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockImplementation(function (this: HTMLElement) {
        return new DOMRect(0, this.textContent === '1990' ? -400 : 0, 10, 10);
      });
    act(() => button('Vintage').focus());
    fireEvent.click(button('Vintage'));
    rect.mockRestore();
    expect(years.scrollTop).toBeLessThan(-300);
    expect(button('Vintage')).toHaveFocus();
  });

  it('forwards its ref to the root still', () => {
    const ref = createRef<HTMLDivElement>();
    render(<Calendar ref={ref} presets={[{ label: 'Clear', value: null }]} />);
    expect(ref.current).toHaveClass('calendar');
  });
});

describe('a preset over what was in progress', () => {
  const day = (n: number) =>
    screen
      .getAllByRole('gridcell')
      .filter(el => el.textContent === String(n))[0];
  const week: DateRangeValue = [june(3), june(5)];

  it.each([
    [
      'DateRangeInput',
      (value: DateRangeValue, onChange: () => void) => (
        <DateRangeInput
          inline
          defaultValue={value}
          onChange={onChange}
          presets={[
            { label: 'Clear', value: [null, null] },
            { label: 'Week', value: week },
          ]}
        />
      ),
    ],
    [
      'Calendar',
      (value: DateRangeValue, onChange: () => void) => (
        <Calendar
          selectionMode="range"
          defaultValue={value}
          defaultMonth={june(1)}
          onChange={onChange}
          presets={[
            { label: 'Clear', value: [null, null] },
            { label: 'Week', value: week },
          ]}
        />
      ),
    ],
  ])('drops a range half picked in %s', (_name, el) => {
    vi.useFakeTimers({ now: june(15), toFake: ['Date'] });
    const onChange = vi.fn();
    const { unmount } = render(el([null, null], onChange));
    fireEvent.click(day(20));
    expect(picked()).toEqual(['20']);
    fireEvent.click(button('Clear'));
    expect(picked()).toEqual([]);
    onChange.mockClear();
    fireEvent.click(day(22));
    expect(onChange).not.toHaveBeenCalled();
    unmount();

    render(el(week, onChange));
    fireEvent.click(day(20));
    expect(picked()).toEqual(['20']);
    fireEvent.click(button('Week'));
    expect(picked()).toEqual(['3', '4', '5']);
  });

  it.each([
    [
      'DateInput',
      <DateInput
        key="d"
        inline
        defaultValue={june(5)}
        presets={[{ label: 'P', value: june(9) }]}
      />,
    ],
    [
      'DateTimeInput',
      <DateTimeInput
        key="t"
        inline
        defaultValue={june(5)}
        presets={[{ label: 'P', value: june(9) }]}
      />,
    ],
    [
      'MultiDateInput',
      <MultiDateInput
        key="m"
        inline
        defaultValue={[june(5)]}
        presets={[{ label: 'P', value: [june(9)] }]}
      />,
    ],
    [
      'Calendar',
      <Calendar
        key="c"
        defaultValue={june(5)}
        presets={[{ label: 'P', value: june(9) }]}
      />,
    ],
  ])('closes the year list of %s', (_name, el) => {
    render(el);
    fireEvent.click(screen.getByRole('button', { name: /June 2024/ }));
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    fireEvent.click(button('P'));
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(picked()).toEqual(['9']);
  });

  it('keeps focus on itself as it closes an open popover’s year list', () => {
    render(
      <MultiDateInput
        label="Days off"
        defaultValue={[june(5)]}
        presets={[{ label: 'P', value: [june(9)] }]}
      />
    );
    fireEvent.click(screen.getByLabelText('Days off'));
    fireEvent.click(screen.getByRole('button', { name: /June 2024/ }));
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    act(() => button('P').focus());
    fireEvent.click(button('P'));
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(button('P')).toHaveFocus();
  });

  it.each([
    [
      'DateInput',
      'Choose week',
      '2026-12-25',
      (onChange: () => void) => (
        <DateInput
          label="When"
          mobileNative={false}
          granularity="week"
          openOnFocus={false}
          onChange={onChange}
          presets={[{ label: 'Clear', value: null }]}
        />
      ),
    ],
    [
      'DateTimeInput',
      'Choose date and time',
      'December 25, 2026 9:00',
      (onChange: () => void) => (
        <DateTimeInput
          label="When"
          mobileNative={false}
          closeOnSelect
          openOnFocus={false}
          format={{ dateStyle: 'medium' }}
          parse={s => new Date(s)}
          onChange={onChange}
          presets={[{ label: 'Clear', value: null }]}
        />
      ),
    ],
  ])('drops text typed in %s and not committed', (_n, launcher, text, el) => {
    const onChange = vi.fn();
    render(el(onChange));
    const input = screen.getByLabelText('When');
    act(() => input.focus());
    fireEvent.change(input, { target: { value: text } });
    expect(input).toHaveValue(text);
    fireEvent.click(button(launcher));
    fireEvent.click(button('Clear'));
    expect(input).toHaveValue('');
    act(() => input.blur());
    for (const [next] of onChange.mock.calls) expect(next).toBeNull();
  });

  it('drops text typed in DateRangeInput and not committed', () => {
    const onChange = vi.fn();
    render(
      <DateRangeInput
        label="Stay"
        mobileNative={false}
        openOnFocus={false}
        format={{ dateStyle: 'medium' }}
        parse={s => new Date(s)}
        onChange={onChange}
        presets={[{ label: 'Clear', value: [null, null] }]}
      />
    );
    const [start] = screen.getAllByRole('combobox');
    act(() => start.focus());
    fireEvent.change(start, { target: { value: 'June 3, 2024' } });
    fireEvent.click(button('Choose date range'));
    fireEvent.click(button('Clear'));
    expect(start).toHaveValue('');
  });
});

// A typed day is kept until its month or year arrives (#3094). A preset takes
// its place, so nothing typed before the click comes back after it.
describe('a preset clicked after a date was typed', () => {
  const PRESET = new Date(2027, 2, 9, 14, 30);
  const END = new Date(2027, 2, 12);
  const fields = () => screen.getAllByRole<HTMLInputElement>('combobox');

  beforeEach(() => {
    // A year with no February 29.
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 23, 10, 5));
  });

  const pickers: [
    string,
    string,
    (props: { openOnFocus: boolean; onChange: () => void }) => ReactElement,
    unknown,
    string[],
  ][] = [
    [
      'DateInput',
      'Choose date',
      props => (
        <DateInput
          label="When"
          mobileNative={false}
          format="MM/DD/YYYY"
          presets={[{ label: 'P', value: PRESET }]}
          {...props}
        />
      ),
      new Date(2027, 2, 9),
      ['03/09/2027'],
    ],
    [
      'DateTimeInput',
      'Choose date and time',
      props => (
        <DateTimeInput
          label="When"
          mobileNative={false}
          format="MM/DD/YYYY HH:mm"
          presets={[{ label: 'P', value: PRESET }]}
          {...props}
        />
      ),
      PRESET,
      ['03/09/2027 14:30'],
    ],
    [
      'DateRangeInput',
      'Choose date range',
      props => (
        <DateRangeInput
          label="When"
          mobileNative={false}
          format="MM/DD/YYYY"
          presets={[{ label: 'P', value: [PRESET, END] }]}
          {...props}
        />
      ),
      [new Date(2027, 2, 9), END],
      ['03/09/2027', '03/12/2027'],
    ],
  ];

  describe.each(pickers)('in %s', (_name, launcher, picker, value, shown) => {
    it.each([
      ['one digit of a month', '1'],
      ['a February 29 with no year yet', '0229'],
      ['a February 29 with half its year', '022920'],
      ['a whole February 29', '02292028'],
    ])('stays as focus leaves, over %s', async (_typed, keys) => {
      for (const openOnFocus of [true, false]) {
        const user = userEvent.setup();
        const onChange = vi.fn();
        const { unmount } = render(
          <>
            {picker({ openOnFocus, onChange })}
            <button type="button">Outside</button>
          </>
        );
        act(() => fields()[0]!.focus());
        // Opening moved focus into the calendar: back to the field to type.
        if (openOnFocus) act(() => fields()[0]!.focus());
        expect(fields()[0]).toHaveFocus();
        await user.keyboard(keys);
        expect(onChange).toHaveBeenCalled();
        if (!openOnFocus) await user.click(button(launcher));
        await user.click(button('P'));
        expect(onChange).toHaveBeenLastCalledWith(value);
        expect(fields().map(el => el.value)).toEqual(shown);
        onChange.mockClear();

        await user.click(button('Outside'));
        expect(onChange).not.toHaveBeenCalled();
        expect(fields().map(el => el.value)).toEqual(shown);
        unmount();
      }
    });
  });

  it('forgets the typed 29 where the preset is the 28th it was shown as', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <DateInput
        label="When"
        mobileNative={false}
        openOnFocus={false}
        format="MM/DD/YYYY"
        onChange={onChange}
        presets={[{ label: 'P', value: new Date(2026, 1, 28) }]}
      />
    );
    const [input] = fields();
    act(() => input!.focus());
    await user.keyboard('0229');
    expect(input).toHaveValue('02/28/2026');
    await user.click(button('Choose date'));
    await user.click(button('P'));
    act(() => input!.focus());
    // The month again, over the day to the year.
    await user.keyboard('02{ArrowRight}2028');
    expect(input).toHaveValue('02/28/2028');
  });
});

describe.each([
  ['no prefix', ''],
  ['a class prefix', 'bestax-'],
])('the styles of presets, with %s', (_name, prefix) => {
  const css = (partial: string) => compilePartial(partial, prefix);

  it('sets the list beside the calendar, and above it on a narrow screen', () => {
    const sheet = css('form/dateinput').replace(/\s+/g, ' ');
    expect(sheet).toMatch(
      new RegExp(`\\.${prefix}dateinput-with-presets { display: flex;`)
    );
    expect(sheet).toMatch(
      new RegExp(
        `@media screen and \\(max-width: 768px\\) { \\.${prefix}dateinput-with-presets { flex-direction: column;`
      )
    );
  });

  it('gives a popover holding one the width it needs', () => {
    expect(css('form/picker-popover').replace(/\s+/g, ' ')).toContain(
      `.${prefix}picker-popover:has(> .${prefix}dateinput-with-presets) { width: max-content;`
    );
  });
});

// Ranges of weeks, months, quarters and years (#2971): a preset's ends are
// read as the periods they fall in, as the calendar's picks are.
describe.each([
  ['Calendar', (p: object) => <Calendar selectionMode="range" {...p} />],
  ['DateRangeInput', (p: object) => <DateRangeInput inline {...p} />],
])('a range preset with granularity, on %s', (_name, make) => {
  const day = (month: number, d: number, hours = 0) =>
    new Date(2024, month, d, hours);
  const summer: DateRangeValue = [day(5, 10, 9), day(7, 20)];

  it.each([
    ['month', [day(5, 1), day(7, 1)], ['Jun', 'Jul', 'Aug']],
    ['quarter', [day(3, 1), day(6, 1)], ['Q2', 'Q3']],
    ['year', [day(0, 1), day(0, 1)], ['2024']],
  ])('picks the first day of each %s', (granularity, ends, cells) => {
    const onChange = vi.fn();
    render(
      make({
        granularity,
        onChange,
        presets: [{ label: 'Summer', value: summer }],
      })
    );
    fireEvent.click(button('Summer'));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith(ends);
    expect(picked()).toEqual(cells);
  });

  it('picks whole weeks, by the day the week starts on', () => {
    const onChange = vi.fn();
    render(
      make({
        granularity: 'week',
        firstDayOfWeek: 1,
        onChange,
        presets: [{ label: 'Fortnight', value: [june(5), june(12)] }],
      })
    );
    fireEvent.click(button('Fortnight'));
    expect(onChange).toHaveBeenCalledWith([june(3), june(10)]);
    expect(picked()).toEqual(
      Array.from({ length: 14 }, (_, i) => String(3 + i))
    );
  });

  it('is ruled out by whole periods, not by one day in them', () => {
    render(
      make({
        granularity: 'month',
        min: day(5, 15),
        shouldDisableDate: (d: Date) =>
          d.getMonth() === 9 || d.getDate() === 20,
        presets: [
          { label: 'Summer', value: summer },
          { label: 'Out of order in a month', value: [day(6, 20), day(6, 5)] },
          { label: 'Past October', value: [day(8, 1), day(10, 1)] },
          { label: 'Spring', value: [day(3, 1), day(5, 30)] },
        ],
      })
    );
    expect(button('Summer')).toBeEnabled();
    expect(button('Out of order in a month')).toBeEnabled();
    expect(button('Past October')).toBeDisabled();
    expect(button('Spring')).toBeDisabled();
  });
});

it('writes a range preset in the format of its granularity', () => {
  render(
    <DateRangeInput
      granularity="quarter"
      labels={{ quarter: 'T' }}
      presets={[
        { label: 'First half', value: [new Date(2024, 1, 9), june(30)] },
      ]}
    />
  );
  const [start, end] = screen.getAllByRole<HTMLInputElement>('combobox');
  fireEvent.click(button('Choose date range'));
  fireEvent.click(button('First half'));
  expect([start.value, end.value]).toEqual(['2024-T1', '2024-T2']);
  // Picked again it changes no date, and the inputs still show it.
  fireEvent.click(button('Choose date range'));
  fireEvent.click(button('First half'));
  expect([start.value, end.value]).toEqual(['2024-T1', '2024-T2']);
});

describe('a preset picker with an error message', () => {
  const props = { message: 'Pick a day', messageColor: 'danger' as const };
  const presets = [{ label: 'Release day', value: june(5) }];

  it('marks its field as invalid, and the preset still picks', () => {
    render(<DateInput label="Due" presets={presets} {...props} />);
    const field = screen.getByRole<HTMLInputElement>('combobox');
    expect(field).toHaveAttribute('aria-invalid', 'true');
    expect(field).toHaveAccessibleDescription('Pick a day');
    fireEvent.click(button('Choose date'));
    expect(list()).not.toHaveAttribute('aria-invalid');
    expect(button('Release day')).not.toHaveAttribute('aria-invalid');
    fireEvent.click(button('Release day'));
    expect(field).toHaveValue('2024-06-05');
    expect(field).toHaveAttribute('aria-invalid', 'true');
  });

  it('marks nothing inline, where a group takes no invalid state', () => {
    render(<DateInput label="Due" inline presets={presets} {...props} />);
    expect(screen.getByRole('group')).toHaveAccessibleDescription('Pick a day');
    expect(document.querySelector('[aria-invalid]')).toBeNull();
  });
});

it('picks under StrictMode with no warning from React', () => {
  const error = vi.spyOn(console, 'error').mockImplementation(() => {});
  try {
    const onChange = vi.fn();
    render(
      <StrictMode>
        <DateInput inline onChange={onChange} {...FAR} />
      </StrictMode>
    );
    fireEvent.click(button('Founded'));
    fireEvent.click(button('Later'));
    expect(onChange.mock.calls.map(([d]) => (d as Date).getFullYear())).toEqual(
      [1850, 1900]
    );
    expect(picked()).toEqual(['1900']);
    expect(error).not.toHaveBeenCalled();
  } finally {
    error.mockRestore();
  }
});
