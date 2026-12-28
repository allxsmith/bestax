// Picking several dates (#2905): `Calendar selectionMode="multiple"` and
// `MultiDateInput`, which draw the same grid.
import { renderToStaticMarkup } from 'react-dom/server';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { ConfigProvider } from '../../helpers/Config';
import { LocaleProvider } from '../../helpers/LocaleProvider';
import { Calendar } from '../Calendar';
import { Control } from '../Control';
import { Field } from '../Field';
import { Fieldset } from '../Fieldset';
import { MultiDateInput } from '../MultiDateInput';
import { MultiDateInputBase } from '../MultiDateInputBase';
import {
  makeDate,
  pickedPeriods,
  togglePicked,
} from '../_pickerInternals/dateUtils';

beforeAll(() => {
  // jsdom has no layout, and the year list scrolls its year into view.
  HTMLElement.prototype.scrollIntoView = vi.fn();
});

const june = (day: number, ...time: number[]) =>
  new Date(2024, 5, day, ...(time as [number?]));
const ymd = (d: Date) => [d.getFullYear(), d.getMonth() + 1, d.getDate()];

/** The days shown as picked, by the number each shows. */
const pickedCells = () =>
  Array.from(document.querySelectorAll('[aria-selected="true"]')).map(
    el => el.textContent
  );
/** The day of the month on show with this number. */
const day = (n: number) =>
  Array.from(
    document.querySelectorAll<HTMLButtonElement>(
      '.dateinput-cell:not(.is-other-month)'
    )
  ).find(el => el.textContent === String(n))!;
const grid = () => screen.getByRole('grid');
const status = () =>
  document.querySelector('.dateinput [aria-live="polite"][id$="summary"]');
const field = () => screen.getByRole<HTMLInputElement>('combobox');
const posted = (container: HTMLElement) =>
  Array.from(new FormData(container.querySelector('form')!).entries());

describe('pickedPeriods and togglePicked', () => {
  it('gives each period once, by its first day, earliest first', () => {
    expect(
      pickedPeriods([june(20, 9), june(3), june(20)]).map(d => d.getTime())
    ).toEqual([june(3).getTime(), june(20).getTime()]);
    expect(
      pickedPeriods([june(20), june(3)], 'month').map(d => ymd(d))
    ).toEqual([[2024, 6, 1]]);
    // 12 and 15 June share a week from Monday, and 9 June is in the one before.
    expect(
      pickedPeriods([june(15), june(12), june(9)], 'week', 1).map(d => ymd(d))
    ).toEqual([
      [2024, 6, 3],
      [2024, 6, 10],
    ]);
  });

  it('leaves out what is not a date', () => {
    expect(
      pickedPeriods([null, new Date(NaN), 'x' as unknown as Date, june(3)])
    ).toEqual([june(3)]);
  });

  it('adds a date in its place and takes one out', () => {
    const picked = [june(3), june(20)];
    expect(togglePicked(picked, june(10))).toEqual([
      june(3),
      june(10),
      june(20),
    ]);
    expect(togglePicked(picked, june(3))).toEqual([june(20)]);
    expect(picked).toHaveLength(2);
  });
});

describe('Calendar selectionMode="multiple"', () => {
  it('adds a day to the list and takes it out again, holding its own state', () => {
    const onChange = vi.fn();
    render(
      <Calendar
        selectionMode="multiple"
        defaultValue={[june(20, 15, 30)]}
        onChange={onChange}
      />
    );
    expect(pickedCells()).toEqual(['20']);
    fireEvent.click(day(5));
    expect(onChange).toHaveBeenLastCalledWith([june(5), june(20)]);
    expect(pickedCells()).toEqual(['5', '20']);
    expect(day(5)).toHaveClass('is-selected');
    fireEvent.click(day(20));
    expect(onChange).toHaveBeenLastCalledWith([june(5)]);
    fireEvent.click(day(5));
    expect(onChange).toHaveBeenLastCalledWith([]);
    expect(pickedCells()).toEqual([]);
  });

  it('only reports a pick while you hold the value', () => {
    const onChange = vi.fn();
    const value = [june(20), june(3)];
    const { rerender } = render(
      <Calendar selectionMode="multiple" value={value} onChange={onChange} />
    );
    fireEvent.click(day(5));
    expect(onChange).toHaveBeenCalledWith([june(3), june(5), june(20)]);
    expect(pickedCells()).toEqual(['3', '20']);
    rerender(<Calendar selectionMode="multiple" value={[]} />);
    expect(pickedCells()).toEqual([]);
  });

  it('picks with Enter and Space, and keeps the time of day out', () => {
    const onChange = vi.fn();
    render(
      <Calendar
        selectionMode="multiple"
        defaultValue={[june(12, 9)]}
        onChange={onChange}
      />
    );
    fireEvent.keyDown(grid(), { key: 'ArrowRight' });
    fireEvent.keyDown(grid(), { key: 'Enter' });
    expect(onChange).toHaveBeenLastCalledWith([june(12), june(13)]);
    fireEvent.keyDown(grid(), { key: ' ' });
    expect(onChange).toHaveBeenLastCalledWith([june(12)]);
  });

  it('marks the grid multiselectable and says how many are picked', () => {
    render(
      <Calendar selectionMode="multiple" defaultValue={[june(3), june(4)]} />
    );
    expect(grid()).toHaveAttribute('aria-multiselectable', 'true');
    expect(status()).toHaveTextContent('Selected dates: 2');
    expect(grid()).toHaveAccessibleDescription('Selected dates: 2');
    fireEvent.click(day(3));
    expect(status()).toHaveTextContent('Selected dates: 1');
  });

  it('says nothing of the kind when it picks one day', () => {
    render(<Calendar defaultValue={june(3)} />);
    expect(grid()).not.toHaveAttribute('aria-multiselectable');
    expect(grid()).not.toHaveAttribute('aria-describedby');
    expect(status()).toBeNull();
  });

  it('writes the count in the digits of its locale, with your words', () => {
    render(
      <Calendar
        selectionMode="multiple"
        locale="ar-EG"
        labels={{ selectedDates: 'المختارة' }}
        defaultValue={[june(3), june(4)]}
        maxSelected={5}
      />
    );
    expect(status()).toHaveTextContent('المختارة: ٢ / ٥');
  });

  it('opens on the month of the first day picked', () => {
    render(
      <Calendar
        selectionMode="multiple"
        defaultValue={[new Date(2024, 8, 1), june(3)]}
      />
    );
    expect(grid()).toHaveAccessibleName('June 2024');
  });

  it('picks across several months on show', () => {
    const onChange = vi.fn();
    render(
      <Calendar
        selectionMode="multiple"
        monthsToShow={2}
        defaultValue={[june(28)]}
        onChange={onChange}
      />
    );
    const july = screen.getAllByRole('grid')[1];
    fireEvent.click(
      Array.from(july.querySelectorAll<HTMLElement>('.dateinput-cell')).find(
        el => el.textContent === '2'
      )!
    );
    expect(onChange).toHaveBeenCalledWith([june(28), new Date(2024, 6, 2)]);
    // One live region, however many months are on show.
    expect(document.querySelectorAll('[id$="picked-summary"]')).toHaveLength(1);
  });

  it('picks nothing while it is read-only', () => {
    const onChange = vi.fn();
    render(
      <Calendar
        selectionMode="multiple"
        readOnly
        value={[june(3)]}
        onChange={onChange}
      />
    );
    fireEvent.click(day(5));
    fireEvent.keyDown(grid(), { key: 'Enter' });
    expect(onChange).not.toHaveBeenCalled();
  });

  it('warns about a value that is not a list, and shows none', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(
      <Calendar
        selectionMode="multiple"
        value={june(3) as unknown as Date[]}
        month={june(1)}
      />
    );
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toContain("isn't an array of Dates");
    expect(pickedCells()).toEqual([]);
    warn.mockRestore();
  });

  it('works with a class prefix', () => {
    const { container } = render(
      <ConfigProvider classPrefix="bestax-">
        <Calendar
          selectionMode="multiple"
          defaultValue={[june(3), june(9)]}
          maxSelected={2}
        />
      </ConfigProvider>
    );
    expect(container.querySelectorAll('.bestax-is-selected')).toHaveLength(2);
    expect(container.querySelector('.bestax-is-disabled')).not.toBeNull();
    expect(container.querySelector('.is-disabled, .is-selected')).toBeNull();
  });
});

// What both share, whichever holds the value.
describe.each([
  ['Calendar', (p: object) => <Calendar selectionMode="multiple" {...p} />],
  ['MultiDateInput', (p: object) => <MultiDateInput inline {...p} />],
])('the keys of %s', (_name, el) => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('opens a week on the month of the day given, not of its first day', () => {
    render(el({ granularity: 'week', defaultValue: [new Date(2026, 9, 1)] }));
    // The week starts on 27 September.
    expect(grid()).toHaveAccessibleName('October 2026');
  });

  it('reaches the last day of max, whatever the time is', () => {
    vi.useFakeTimers({ now: june(10, 16), toFake: ['Date'] });
    const onChange = vi.fn();
    render(el({ max: june(12), onChange }));
    for (let i = 0; i < 12; i++) {
      fireEvent.keyDown(grid(), { key: 'ArrowRight' });
    }
    fireEvent.keyDown(grid(), { key: 'Enter' });
    expect(onChange).toHaveBeenCalledWith([june(12)]);
  });

  it.each(['day', 'month'])('toggles a %s once for a held key', granularity => {
    const onChange = vi.fn();
    render(el({ granularity, defaultValue: [june(3)], onChange }));
    fireEvent.keyDown(grid(), { key: 'Enter' });
    fireEvent.keyDown(grid(), { key: 'Enter', repeat: true });
    fireEvent.keyDown(grid(), { key: 'Enter', repeat: true });
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith([]);
  });

  it('keeps a held Enter from clicking a year again', () => {
    render(el({ granularity: 'year', defaultValue: [june(3)] }));
    const year = screen.getByRole('option', { name: '2024' });
    // `fireEvent` gives false once a handler stops the button's own click.
    expect(fireEvent.keyDown(year, { key: 'Enter' })).toBe(true);
    expect(fireEvent.keyDown(year, { key: 'Enter', repeat: true })).toBe(false);
  });
});

describe('a min with a time of day', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: june(10, 16), toFake: ['Date'] });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('allows its day in a MultiDateInput, by click and by key', () => {
    const onChange = vi.fn();
    render(<MultiDateInput inline min={new Date()} onChange={onChange} />);
    expect(day(9)).toBeDisabled();
    fireEvent.click(day(10));
    expect(onChange).toHaveBeenLastCalledWith([june(10)]);
    fireEvent.keyDown(grid(), { key: 'ArrowLeft' });
    fireEvent.keyDown(grid(), { key: 'Enter' });
    expect(onChange).toHaveBeenLastCalledWith([]);
  });

  it('allows its day in a Calendar, whose keys stop there', () => {
    const onChange = vi.fn();
    render(
      <Calendar
        selectionMode="multiple"
        min={june(9, 12)}
        onChange={onChange}
      />
    );
    expect(day(8)).toBeDisabled();
    fireEvent.keyDown(grid(), { key: 'ArrowLeft' });
    fireEvent.keyDown(grid(), { key: 'ArrowLeft' });
    fireEvent.keyDown(grid(), { key: 'Enter' });
    expect(onChange).toHaveBeenCalledExactlyOnceWith([june(9)]);
  });
});

describe('maxSelected', () => {
  it('stops another pick until one is taken out', () => {
    const onChange = vi.fn();
    render(
      <Calendar
        selectionMode="multiple"
        maxSelected={2}
        defaultValue={[june(3)]}
        onChange={onChange}
      />
    );
    expect(day(5)).toHaveAttribute('aria-disabled', 'false');
    fireEvent.click(day(5));
    expect(status()).toHaveTextContent('Selected dates: 2 / 2');
    onChange.mockClear();

    fireEvent.click(day(6));
    fireEvent.keyDown(grid(), { key: 'Enter' });
    expect(onChange).not.toHaveBeenCalled();
    expect(day(6)).toHaveAttribute('aria-disabled', 'true');
    expect(day(6)).toHaveClass('is-disabled');
    // A picked one still can be, to take it out.
    expect(day(5)).toHaveAttribute('aria-disabled', 'false');
    fireEvent.click(day(5));
    expect(onChange).toHaveBeenLastCalledWith([june(3)]);
    expect(day(6)).toHaveAttribute('aria-disabled', 'false');
  });

  it('leaves the days it rules out to the keys', () => {
    render(
      <Calendar
        selectionMode="multiple"
        maxSelected={1}
        defaultValue={[june(3)]}
      />
    );
    act(() => day(3).focus());
    fireEvent.keyDown(day(3), { key: 'ArrowRight' });
    expect(day(4)).toHaveFocus();
    expect(day(4)).not.toBeDisabled();
    fireEvent.keyDown(day(4), { key: 'PageDown' });
    expect(grid()).toHaveAccessibleName('July 2024');
  });

  it('keeps a longer value, and lets each of its days be taken out', () => {
    const onChange = vi.fn();
    render(
      <Calendar
        selectionMode="multiple"
        maxSelected={1}
        value={[june(3), june(4), june(5)]}
        onChange={onChange}
      />
    );
    expect(pickedCells()).toEqual(['3', '4', '5']);
    fireEvent.click(day(4));
    expect(onChange).toHaveBeenCalledWith([june(3), june(5)]);
  });

  it('tells dayTemplate the day can’t be picked', () => {
    render(
      <Calendar
        selectionMode="multiple"
        maxSelected={1}
        defaultValue={[june(3)]}
        dayTemplate={(_, state) => (state.isDisabled ? 'off' : 'on')}
      />
    );
    const drawn = (n: number) =>
      Array.from(
        document.querySelectorAll('.dateinput-cell:not(.is-other-month)')
      )[n - 1].textContent;
    expect(drawn(3)).toBe('3 on');
    expect(drawn(4)).toBe('4 off');
  });
});

describe('several weeks, months, quarters and years', () => {
  it('picks whole weeks', () => {
    const onChange = vi.fn();
    render(
      <Calendar
        selectionMode="multiple"
        granularity="week"
        firstDayOfWeek={1}
        maxSelected={2}
        defaultValue={[june(12)]}
        onChange={onChange}
      />
    );
    expect(pickedCells()).toEqual(['10', '11', '12', '13', '14', '15', '16']);
    fireEvent.click(day(27));
    expect(onChange).toHaveBeenLastCalledWith([june(10), june(24)]);
    expect(pickedCells()).toHaveLength(14);
    // Each week is a band of its own.
    expect(day(10)).toHaveClass('is-range-start');
    expect(day(16)).toHaveClass('is-range-end');
    expect(day(20)).not.toHaveClass('is-in-range');
    expect(day(24)).toHaveClass('is-range-start');
    expect(day(27)).toHaveClass('is-in-range');
    expect(day(20)).toHaveAttribute('aria-disabled', 'true');
    // Any day of a picked week takes the week out.
    fireEvent.click(day(16));
    expect(onChange).toHaveBeenLastCalledWith([june(24)]);
  });

  it.each([
    ['month', 'Aug', new Date(2024, 7, 1), new Date(2024, 5, 1)],
    ['quarter', 'Q4', new Date(2024, 9, 1), new Date(2024, 3, 1)],
  ] as const)('picks several %ss', (granularity, name, picked, first) => {
    const onChange = vi.fn();
    render(
      <Calendar
        selectionMode="multiple"
        granularity={granularity}
        maxSelected={2}
        defaultValue={[june(12)]}
        onChange={onChange}
      />
    );
    expect(grid()).toHaveAttribute('aria-multiselectable', 'true');
    expect(grid()).toHaveAccessibleDescription('Selected dates: 1 / 2');
    fireEvent.click(screen.getByText(name));
    expect(onChange).toHaveBeenLastCalledWith([first, picked]);
    expect(pickedCells()).toHaveLength(2);
    onChange.mockClear();
    // The rest are out of reach of a pick, by click or key.
    const other = screen.getByText(granularity === 'month' ? 'Jan' : 'Q1');
    expect(other).toHaveAttribute('aria-disabled', 'true');
    expect(other).toHaveClass('is-disabled');
    fireEvent.click(other);
    fireEvent.keyDown(grid(), { key: 'Enter' });
    expect(onChange).not.toHaveBeenCalled();
  });

  it('picks several years', () => {
    const onChange = vi.fn();
    render(
      <Calendar
        selectionMode="multiple"
        granularity="year"
        maxSelected={2}
        defaultValue={[june(12)]}
        onChange={onChange}
      />
    );
    const list = screen.getByRole('listbox');
    expect(list).toHaveAttribute('aria-multiselectable', 'true');
    expect(list).toHaveAccessibleDescription('Selected dates: 1 / 2');
    fireEvent.click(screen.getByText('2026'));
    expect(onChange).toHaveBeenLastCalledWith([
      new Date(2024, 0, 1),
      new Date(2026, 0, 1),
    ]);
    expect(pickedCells()).toEqual(['2024', '2026']);
    const other = screen.getByText('2025');
    expect(other).toHaveAttribute('aria-disabled', 'true');
    expect(other).toHaveClass('is-disabled');
    onChange.mockClear();
    fireEvent.click(other);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('leaves the header’s year list as it is', () => {
    render(
      <Calendar
        selectionMode="multiple"
        maxSelected={1}
        defaultValue={[june(3)]}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'June 2024' }));
    const list = screen.getByRole('listbox');
    expect(list).not.toHaveAttribute('aria-multiselectable');
    expect(list).not.toHaveAttribute('aria-describedby');
    expect(screen.getByText('2025')).not.toHaveClass('is-disabled');
    // The count stays mounted, so a pick after it is still announced.
    expect(status()).toHaveTextContent('Selected dates: 1 / 1');
  });
});

describe('MultiDateInput', () => {
  it('opens from the field, takes several picks and shows them in order', () => {
    const onChange = vi.fn();
    const onOpen = vi.fn();
    const onClose = vi.fn();
    render(
      <MultiDateInput
        label="Days off"
        placeholder="Pick your days"
        defaultValue={[june(20)]}
        onChange={onChange}
        onOpen={onOpen}
        onClose={onClose}
      />
    );
    expect(screen.getByLabelText('Days off')).toBe(field());
    expect(field()).toHaveValue('2024-06-20');
    expect(field()).toHaveAttribute('readonly');
    act(() => field().focus());
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('dialog', { name: 'Choose dates' })).toBeVisible();
    expect(day(20)).toHaveFocus();
    fireEvent.click(day(3));
    fireEvent.click(day(12));
    expect(onChange).toHaveBeenLastCalledWith([june(3), june(12), june(20)]);
    expect(field()).toHaveValue('2024-06-03, 2024-06-12, 2024-06-20');
    // Several picks in one go: it stays open until it's dismissed.
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.keyDown(day(12), { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(field()).toHaveFocus();
  });

  it('closes after each pick with closeOnSelect', () => {
    render(<MultiDateInput defaultValue={[june(20)]} closeOnSelect />);
    fireEvent.click(field());
    fireEvent.click(day(3));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(field()).toHaveValue('2024-06-03, 2024-06-20');
  });

  it('opens and closes from the launcher and the keys', () => {
    render(<MultiDateInput label="Days off" openOnFocus={false} />);
    act(() => field().focus());
    fireEvent.click(field());
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.keyDown(field(), { key: 'ArrowDown' });
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.keyDown(field(), { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    const launcher = screen.getByRole('button', { name: 'Choose dates' });
    fireEvent.click(launcher);
    expect(launcher).toHaveAttribute('aria-expanded', 'true');
    fireEvent.click(launcher);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('reads no text into the list', () => {
    const onChange = vi.fn();
    render(
      <MultiDateInput
        required
        openOnFocus={false}
        defaultValue={[june(3)]}
        onChange={onChange}
      />
    );
    act(() => field().focus());
    fireEvent.change(field(), { target: { value: '2024-06-04' } });
    fireEvent.keyDown(field(), { key: 'Enter' });
    act(() => field().blur());
    expect(field()).toHaveValue('2024-06-03');
    expect(onChange).not.toHaveBeenCalled();
  });

  it.each(['keys', 'field', 'launcher'] as const)(
    'reads no free text as the %s open the popover, in a format of words',
    from => {
      const onChange = vi.fn();
      const onOpen = vi.fn();
      render(
        <MultiDateInput
          required
          openOnFocus={from === 'field'}
          locale="en-US"
          format={{ dateStyle: 'medium' }}
          defaultValue={[june(3)]}
          onChange={onChange}
          onOpen={onOpen}
        />
      );
      fireEvent.change(field(), { target: { value: 'Jun 4, 2024' } });
      if (from === 'keys') {
        fireEvent.keyDown(field(), { key: 'ArrowDown', altKey: true });
      } else if (from === 'field') {
        fireEvent.click(field());
      } else {
        act(() => field().focus());
        act(() => screen.getByRole('button', { name: 'Choose dates' }).focus());
        fireEvent.click(screen.getByRole('button', { name: 'Choose dates' }));
      }
      expect(onOpen).toHaveBeenCalledTimes(1);
      expect(day(3)).toHaveFocus();
      expect(field()).toHaveValue('Jun 3, 2024');
      expect(onChange).not.toHaveBeenCalled();
    }
  );

  it('is held to required, though it takes no text', () => {
    render(<MultiDateInput required label="Days off" />);
    // jsdom, like a browser, bars a read-only input from validation.
    expect(field()).not.toHaveAttribute('readonly');
    expect(field()).toHaveAttribute('aria-readonly', 'true');
    expect(field()).toHaveAttribute('inputmode', 'none');
    expect(field().checkValidity()).toBe(false);
    fireEvent.click(field());
    fireEvent.click(document.querySelector('[data-focused="true"]')!);
    expect(field().checkValidity()).toBe(true);
  });

  it('shows and keeps the value you hold', () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <MultiDateInput value={[june(20), june(3)]} onChange={onChange} />
    );
    expect(field()).toHaveValue('2024-06-03, 2024-06-20');
    fireEvent.click(field());
    fireEvent.click(day(3));
    expect(onChange).toHaveBeenCalledWith([june(20)]);
    expect(field()).toHaveValue('2024-06-03, 2024-06-20');
    rerender(<MultiDateInput value={[]} onChange={onChange} />);
    expect(field()).toHaveValue('');
  });

  it('writes the dates in your format, with your separator', () => {
    render(
      <MultiDateInput
        value={[june(3), june(4)]}
        locale="en-US"
        format={{ month: 'short', day: 'numeric', year: 'numeric' }}
        labels={{ dateSeparator: '; ', chooseDates: 'Pick days' }}
      />
    );
    expect(field()).toHaveValue('Jun 3, 2024; Jun 4, 2024');
    expect(screen.getByRole('button', { name: 'Pick days' })).toBeEnabled();
  });

  it('writes its quarters with the letter the grid shows', () => {
    render(
      <MultiDateInput
        granularity="quarter"
        labels={{ quarter: 'T' }}
        value={[june(3)]}
      />
    );
    expect(field()).toHaveValue('2024-T2');
  });

  it('caps the list with maxSelected', () => {
    const onChange = vi.fn();
    render(
      <MultiDateInput
        defaultValue={[june(3)]}
        maxSelected={2}
        onChange={onChange}
      />
    );
    fireEvent.click(field());
    fireEvent.click(day(4));
    fireEvent.click(day(5));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(status()).toHaveTextContent('Selected dates: 2 / 2');
  });

  it.each([
    ['day', '2024-06-12, 2024-09-02', ['2024-06-12', '2024-09-02']],
    ['week', '2024-06-10, 2024-09-02', ['2024-06-10', '2024-09-02']],
    ['month', '2024-06, 2024-09', ['2024-06', '2024-09']],
    ['quarter', '2024-Q2, 2024-Q3', ['2024-04-01', '2024-07-01']],
    ['year', '2024', ['2024']],
  ] as const)(
    'shows and submits each %s it holds',
    (granularity, text, values) => {
      const { container } = render(
        <form>
          <MultiDateInput
            name="when"
            granularity={granularity}
            firstDayOfWeek={1}
            defaultValue={[new Date(2024, 8, 2), june(12)]}
          />
        </form>
      );
      expect(field()).toHaveValue(text);
      expect(posted(container)).toEqual(values.map(v => ['when', v]));
    }
  );

  it('submits nothing when nothing is picked, or when it is disabled', () => {
    const { container, rerender } = render(
      <form>
        <MultiDateInput name="when" />
      </form>
    );
    expect(posted(container)).toEqual([]);
    for (const inline of [false, true]) {
      rerender(
        <form>
          <MultiDateInput name="when" value={[june(3)]} inline={inline} />
        </form>
      );
      expect(posted(container)).toEqual([['when', '2024-06-03']]);
      rerender(
        <form>
          <MultiDateInput
            name="when"
            value={[june(3)]}
            inline={inline}
            disabled
          />
        </form>
      );
      expect(posted(container)).toEqual([]);
    }
  });

  it.each([
    ['disabled', <MultiDateInput key="d" disabled required />],
    ['readOnly', <MultiDateInput key="r" readOnly required />],
    [
      'a disabled Fieldset',
      <Fieldset key="f" disabled>
        <MultiDateInput />
      </Fieldset>,
    ],
  ])('stays closed with %s', (_name, el) => {
    render(el);
    act(() => field().focus());
    fireEvent.click(field());
    fireEvent.keyDown(field(), { key: 'ArrowDown' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(field()).toHaveAttribute('readonly');
    expect(screen.getByRole('button', { name: 'Choose dates' })).toBeDisabled();
  });

  it('renders inline as a group its label names', () => {
    const onChange = vi.fn();
    render(
      <MultiDateInput
        inline
        label="Days off"
        message="Weekdays only"
        defaultValue={[june(3)]}
        onChange={onChange}
      />
    );
    const group = screen.getByRole('group', { name: 'Days off' });
    expect(group).toHaveClass('multidateinput', 'dateinput-container');
    expect(group).toHaveAccessibleDescription('Weekdays only');
    expect(screen.queryByRole('combobox')).toBeNull();
    fireEvent.click(day(4));
    expect(onChange).toHaveBeenCalledWith([june(3), june(4)]);
  });

  it('is no group inline with nothing to name it', () => {
    const { container } = render(<MultiDateInputBase inline />);
    expect(container.firstElementChild).not.toHaveAttribute('role');
  });

  it('keeps an inline label wired by hand off the group', () => {
    render(
      <MultiDateInput
        inline
        label="Days off"
        labelProps={{ htmlFor: 'elsewhere' }}
      />
    );
    expect(screen.queryByRole('group')).toBeNull();
    expect(screen.getByText('Days off')).toHaveAttribute('for', 'elsewhere');
  });

  it('pulls its focused day back inside bounds that change', () => {
    const { rerender } = render(
      <MultiDateInput defaultValue={[june(20)]} openOnFocus={false} />
    );
    rerender(
      <MultiDateInput
        defaultValue={[june(20)]}
        openOnFocus={false}
        max={june(10)}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Choose dates' }));
    expect(day(10)).toHaveFocus();
  });

  it('starts over on its own view when granularity changes', () => {
    const { rerender } = render(
      <MultiDateInput inline defaultValue={[june(20)]} />
    );
    rerender(
      <MultiDateInput inline defaultValue={[june(20)]} granularity="month" />
    );
    expect(screen.getByRole('gridcell', { name: 'June' })).toHaveAttribute(
      'aria-selected',
      'true'
    );
  });

  it('hides its launcher while it loads, or when you say so', () => {
    const { rerender } = render(<MultiDateInput isLoading />);
    expect(screen.queryByRole('button')).toBeNull();
    rerender(<MultiDateInput isLoading triggerIcon />);
    expect(screen.getByRole('button')).toBeInTheDocument();
    rerender(<MultiDateInput triggerIcon={false} />);
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('renders no Field or Control of its own inside yours', () => {
    const { container } = render(
      <Field label="Days off">
        <Control>
          <MultiDateInput label="Dropped" />
        </Control>
      </Field>
    );
    expect(container.querySelectorAll('.field')).toHaveLength(1);
    expect(container.querySelectorAll('.control')).toHaveLength(1);
    expect(screen.getByLabelText('Days off')).toBe(field());
  });

  it('starts its week on the day of its LocaleProvider', () => {
    render(
      <LocaleProvider locale="de">
        <MultiDateInput inline aria-label="Tage" />
      </LocaleProvider>
    );
    expect(screen.getAllByRole('columnheader')[0]).toHaveAccessibleName(
      'Montag'
    );
  });

  it('takes a color, a size and a class prefix', () => {
    const { container } = render(
      <ConfigProvider classPrefix="bestax-">
        <MultiDateInput color="link" size="small" isRounded />
      </ConfigProvider>
    );
    expect(container.querySelector('.bestax-multidateinput')).toHaveClass(
      'bestax-dateinput-container'
    );
    expect(field()).toHaveClass(
      'bestax-input',
      'bestax-is-link',
      'bestax-is-small',
      'bestax-is-rounded'
    );
    expect(container.querySelector('.multidateinput, .input')).toBeNull();
  });

  it('renders on the server', () => {
    const html = renderToStaticMarkup(
      <MultiDateInput name="when" value={[makeDate(2024, 5, 3)]} />
    );
    expect(html).toContain('value="2024-06-03"');
  });
});
