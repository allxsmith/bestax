// A picker's calendar turns to a value that changes from outside (#3244).
import { useState, type ReactElement } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { DateInput } from '../DateInput';
import { DateTimeInput } from '../DateTimeInput';
import { MultiDateInput } from '../MultiDateInput';

type Props = Record<string, unknown>;
interface Picker {
  name: string;
  /** Renders the picker with `day` as its value, or none. */
  show: (day: Date | null, props?: Props) => ReactElement;
  /** Renders it holding its own value, starting from `day`. */
  own: (day: Date | null, props?: Props) => ReactElement;
}

const PICKERS: Picker[] = [
  {
    name: 'DateInput',
    show: (day, props) => <DateInput value={day} {...props} />,
    own: (day, props) => <DateInput defaultValue={day} {...props} />,
  },
  {
    name: 'DateTimeInput',
    show: (day, props) => <DateTimeInput value={day} {...props} />,
    own: (day, props) => <DateTimeInput defaultValue={day} {...props} />,
  },
  {
    name: 'MultiDateInput',
    show: (day, props) => (
      <MultiDateInput value={day ? [day] : []} {...props} />
    ),
    own: (day, props) => (
      <MultiDateInput defaultValue={day ? [day] : []} {...props} />
    ),
  },
];

const MARCH = new Date(2026, 2, 12);
const JUNE = new Date(2027, 5, 10);
const inline = { inline: true };

const shows = (month: string) =>
  expect(screen.getByRole('grid')).toHaveAccessibleName(month);
const day = (n: number) =>
  Array.from(document.querySelectorAll('button[role="gridcell"]')).find(
    cell => cell.textContent?.trim() === String(n)
  ) as HTMLElement;
const nextMonth = () => screen.getByRole('button', { name: 'Next month' });
const trigger = () =>
  document.querySelector<HTMLElement>(
    '.dateinput-trigger, .datetimeinput-trigger'
  )!;
const toggle = () => fireEvent.click(trigger());

/** An app that takes a pick a task after it's made. */
const AnswersLate = ({ show }: Pick<Picker, 'show'>) => {
  const [value, setValue] = useState<unknown>();
  return show(MARCH, {
    ...inline,
    ...(value !== undefined && { value }),
    onChange: (next: unknown) => setTimeout(() => setValue(next)),
  });
};

describe.each(PICKERS)('$name', ({ show, own }) => {
  it('opens its popover on a value set after it mounts', () => {
    const { rerender } = render(show(MARCH));
    rerender(show(JUNE));
    toggle();
    shows('June 2027');
    expect(day(10)).toHaveAttribute('aria-selected', 'true');
  });

  it('turns an inline calendar to it', () => {
    const { rerender } = render(show(null, inline));
    rerender(show(JUNE, inline));
    shows('June 2027');
  });

  it('stays on its month for the same day in a new Date', () => {
    const { rerender } = render(show(MARCH, inline));
    fireEvent.click(nextMonth());
    rerender(show(new Date(MARCH), inline));
    shows('April 2026');
  });

  it('stays on its month when the value is cleared', () => {
    const { rerender } = render(show(MARCH, inline));
    fireEvent.click(nextMonth());
    rerender(show(null, inline));
    shows('April 2026');
  });

  it('keeps to the bounds', () => {
    const max = new Date(2026, 7, 20);
    const { rerender } = render(show(MARCH, { ...inline, max }));
    rerender(show(JUNE, { ...inline, max }));
    shows('August 2026');
  });

  it('waits for focus to leave an inline calendar', () => {
    const { rerender } = render(show(MARCH, inline));
    act(() => nextMonth().focus());
    rerender(show(JUNE, inline));
    shows('March 2026');
    act(() => day(20).focus());
    shows('March 2026');
    act(() => (document.activeElement as HTMLElement).blur());
    shows('June 2027');
  });

  it('waits while focus is away with the window', () => {
    const { rerender } = render(show(MARCH, inline));
    act(() => nextMonth().focus());
    rerender(show(JUNE, inline));
    // The window's own blur leaves the page's focused element as it was.
    fireEvent.focusOut(nextMonth());
    shows('March 2026');
  });

  it('waits for an open popover to close', () => {
    const { rerender } = render(show(MARCH));
    toggle();
    rerender(show(JUNE));
    shows('March 2026');
    toggle();
    expect(screen.queryByRole('grid')).toBeNull();
    toggle();
    shows('June 2027');
  });

  it("doesn't turn again for a pick coming back as the value", () => {
    vi.useFakeTimers();
    try {
      render(<AnswersLate show={show} />);
      fireEvent.click(day(20));
      // Paged on before the app answers.
      fireEvent.click(nextMonth());
      shows('April 2026');
      act(() => void vi.runAllTimers());
      shows('April 2026');
    } finally {
      vi.useRealTimers();
    }
  });

  it('turns to a day the user picked before, once the app has moved on', () => {
    const dates: unknown[] = [];
    const props = { ...inline, onChange: (d: unknown) => dates.push(d) };
    const { rerender } = render(show(null, props));
    rerender(show(MARCH, props));
    fireEvent.click(day(20));
    const picked = new Date(2026, 2, 20);
    rerender(show(picked, props));
    rerender(show(JUNE, props));
    shows('June 2027');
    rerender(show(picked, props));
    shows('March 2026');
    expect(dates).toHaveLength(1);
  });

  it('drops a waiting turn once the user picks', () => {
    // The app keeps its own value, so the pick changes nothing it holds.
    const { rerender } = render(show(MARCH, inline));
    act(() => day(20).focus());
    rerender(show(JUNE, inline));
    fireEvent.click(day(20));
    act(() => (document.activeElement as HTMLElement).blur());
    shows('March 2026');
  });

  it('turns back with a form reset', () => {
    vi.useFakeTimers();
    try {
      render(<form>{own(MARCH, inline)}</form>);
      fireEvent.click(nextMonth());
      fireEvent.click(day(20));
      shows('April 2026');
      act(() => document.querySelector('form')!.reset());
      act(() => void vi.runAllTimers());
      shows('March 2026');
    } finally {
      vi.useRealTimers();
    }
  });
});

it('turns a year list to a year it does not hold', () => {
  const { rerender } = render(
    <DateInput inline granularity="year" value={MARCH} />
  );
  rerender(
    <DateInput inline granularity="year" value={new Date(1850, 0, 1)} />
  );
  expect(
    document.querySelector(
      '[role="grid"] [tabindex="0"], [role="listbox"] [tabindex="0"]'
    )
  ).toHaveTextContent('1850');
});

it('turns a year list back with a form reset', () => {
  vi.useFakeTimers();
  try {
    render(
      <form>
        <DateInput
          inline
          granularity="year"
          defaultValue={new Date(1850, 0, 1)}
          presets={[{ label: 'Now', value: MARCH }]}
        />
      </form>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Now' }));
    act(() => document.querySelector('form')!.reset());
    act(() => void vi.runAllTimers());
    expect(
      document.querySelector('.dateinput [tabindex="0"]')
    ).toHaveTextContent('1850');
  } finally {
    vi.useRealTimers();
  }
});

it('stays put for a time of day that changes on the same day', () => {
  const { rerender } = render(<DateTimeInput inline value={MARCH} />);
  fireEvent.click(nextMonth());
  rerender(<DateTimeInput inline value={new Date(2026, 2, 12, 9, 30)} />);
  shows('April 2026');
});

it('keeps a week that began the month before on the month named', () => {
  const { rerender } = render(
    <DateInput inline granularity="week" value={JUNE} />
  );
  // Friday 1 May 2026, in the week of Sunday 26 April.
  rerender(
    <DateInput inline granularity="week" value={new Date(2026, 4, 1)} />
  );
  shows('May 2026');
});
