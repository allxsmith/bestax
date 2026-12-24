// A picker's calendar turns to a value that changes from outside (#3244).
import { useState, type ReactElement } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DateInput } from '../DateInput';
import { DateRangeInput } from '../DateRangeInput';
import { DateTimeInput } from '../DateTimeInput';
import { DateTimeRangeInput } from '../DateTimeRangeInput';
import { MultiDateInput } from '../MultiDateInput';

type Props = Record<string, unknown>;
interface Picker {
  name: string;
  /** Renders the picker with `day` as its value, or none. */
  show: (day: Date | null, props?: Props) => ReactElement;
  /** Renders it holding its own value, starting from `day`. */
  own: (day: Date | null, props?: Props) => ReactElement;
  /** Whether a pick takes two clicks, a start and an end. */
  isRange?: boolean;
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
  {
    name: 'DateRangeInput',
    show: (day, props) => <DateRangeInput value={[day, day]} {...props} />,
    own: (day, props) => (
      <DateRangeInput defaultValue={[day, day]} {...props} />
    ),
    isRange: true,
  },
  {
    name: 'DateTimeRangeInput',
    show: (day, props) => <DateTimeRangeInput value={[day, day]} {...props} />,
    own: (day, props) => (
      <DateTimeRangeInput defaultValue={[day, day]} {...props} />
    ),
    isRange: true,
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
/** Lets the look at where focus went, a task after it moved, happen. */
const settle = () => act(() => new Promise(done => setTimeout(done)));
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

beforeAll(() => {
  // jsdom has no layout, and the year list scrolls its year into view.
  HTMLElement.prototype.scrollIntoView = vi.fn();
});

describe.each(PICKERS)('$name', ({ show, own, isRange }) => {
  const pick = (n: number) => {
    fireEvent.click(day(n));
    if (isRange) fireEvent.click(day(n));
  };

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

  it('waits for focus to leave an inline calendar', async () => {
    const { rerender } = render(show(MARCH, inline));
    act(() => nextMonth().focus());
    rerender(show(JUNE, inline));
    shows('March 2026');
    act(() => day(20).focus());
    await settle();
    shows('March 2026');
    act(() => (document.activeElement as HTMLElement).blur());
    await settle();
    shows('June 2027');
  });

  it('lets Tab leave the calendar it turns', async () => {
    const user = userEvent.setup();
    const { rerender } = render(show(MARCH, inline));
    const { container } = render(<button type="button">After</button>);
    act(() => day(12).focus());
    rerender(show(JUNE, inline));
    while (document.activeElement !== container.firstChild) {
      expect(document.activeElement).not.toBe(document.body);
      await user.tab();
    }
    await settle();
    shows('June 2027');
    expect(container.firstChild).toHaveFocus();
  });

  it('waits while the keys page the calendar', async () => {
    const { rerender } = render(show(MARCH, inline));
    act(() => day(12).focus());
    rerender(show(JUNE, inline));
    // Chrome sends this as the page of days with focus is replaced.
    fireEvent.keyDown(day(12), { key: 'PageDown' });
    fireEvent.focusOut(screen.getByRole('grid'));
    await settle();
    shows('April 2026');
  });

  it('turns once a press lands elsewhere, where focus left unheard', async () => {
    const { rerender } = render(show(MARCH, inline));
    act(() => nextMonth().focus());
    rerender(show(JUNE, inline));
    // The browser drops focus from a button as it's disabled.
    const focus = vi
      .spyOn(document, 'activeElement', 'get')
      .mockReturnValue(document.body);
    try {
      nextMonth().toggleAttribute('disabled', true);
      fireEvent.focusOut(nextMonth());
      await settle();
      shows('March 2026');
      fireEvent.pointerDown(day(20));
      await settle();
      shows('March 2026');
      fireEvent.pointerDown(document.body);
      await settle();
      shows('June 2027');
    } finally {
      focus.mockRestore();
    }
  });

  it('waits while focus is away with the window', async () => {
    const { rerender } = render(show(MARCH, inline));
    act(() => nextMonth().focus());
    rerender(show(JUNE, inline));
    // The window's own blur leaves the page's focused element as it was.
    fireEvent.focusOut(nextMonth());
    await settle();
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
      pick(20);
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
    pick(20);
    const picked = new Date(2026, 2, 20);
    rerender(show(picked, props));
    rerender(show(JUNE, props));
    shows('June 2027');
    rerender(show(picked, props));
    shows('March 2026');
    expect(dates).toHaveLength(1);
  });

  it('turns to a date it once turned down', () => {
    const { rerender } = render(show(MARCH));
    toggle();
    pick(20);
    if (!screen.queryByRole('grid')) toggle();
    fireEvent.click(nextMonth());
    fireEvent.click(nextMonth());
    toggle();
    rerender(show(new Date(2026, 2, 20)));
    toggle();
    shows('March 2026');
  });

  it('turns an inline calendar to a date it once turned down', async () => {
    const { rerender } = render(show(MARCH, inline));
    act(() => day(20).focus());
    pick(20);
    act(() => nextMonth().focus());
    fireEvent.click(nextMonth());
    act(() => nextMonth().blur());
    await settle();
    rerender(show(new Date(2026, 2, 20), inline));
    shows('March 2026');
  });

  it('counts a date it turned down as its own once it has set another', async () => {
    const { rerender } = render(show(MARCH, inline));
    act(() => day(20).focus());
    pick(20);
    act(() => nextMonth().focus());
    fireEvent.click(nextMonth());
    rerender(show(JUNE, inline));
    rerender(show(new Date(2026, 2, 20), inline));
    act(() => nextMonth().blur());
    await settle();
    shows('March 2026');
  });

  it('counts a date it turned down as its own once it has cleared', async () => {
    const { rerender } = render(show(MARCH, inline));
    act(() => day(20).focus());
    pick(20);
    act(() => nextMonth().focus());
    fireEvent.click(nextMonth());
    rerender(show(null, inline));
    rerender(show(new Date(2026, 2, 20), inline));
    act(() => nextMonth().blur());
    await settle();
    shows('March 2026');
  });

  it('drops a waiting turn once the user picks', async () => {
    // The app keeps its own value, so the pick changes nothing it holds.
    const { rerender } = render(show(MARCH, inline));
    act(() => day(20).focus());
    rerender(show(JUNE, inline));
    pick(20);
    act(() => (document.activeElement as HTMLElement).blur());
    await settle();
    shows('March 2026');
  });

  it('turns back with a form reset', () => {
    vi.useFakeTimers();
    try {
      render(<form>{own(MARCH, inline)}</form>);
      fireEvent.click(nextMonth());
      pick(20);
      shows('April 2026');
      act(() => document.querySelector('form')!.reset());
      act(() => void vi.runAllTimers());
      shows('March 2026');
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('MultiDateInput, with several dates', () => {
  const JAN = new Date(2026, 0, 5);
  const AUG = new Date(2026, 7, 10);
  const DEC = new Date(2026, 11, 1);
  const multi = (...value: Date[]) => <MultiDateInput inline value={value} />;

  it('turns to the date that was added, and to none for one taken away', () => {
    const { rerender } = render(multi(JAN));
    rerender(multi(JAN, AUG));
    shows('August 2026');
    rerender(multi(JAN, AUG, DEC));
    shows('December 2026');
    rerender(multi(JAN, AUG));
    shows('December 2026');
  });

  it('still turns after the user takes another date away', () => {
    const onChange = vi.fn();
    const picker = (...value: Date[]) => (
      <MultiDateInput value={value} onChange={onChange} />
    );
    const { rerender } = render(picker(MARCH));
    toggle();
    rerender(picker(MARCH, JUNE));
    fireEvent.click(day(12));
    expect(onChange).toHaveBeenLastCalledWith([JUNE]);
    shows('March 2026');
    rerender(picker(JUNE));
    toggle();
    toggle();
    shows('June 2027');
  });

  it('forgets a waiting date the app takes away again', async () => {
    const { rerender } = render(multi(JAN));
    act(() => nextMonth().focus());
    rerender(multi(JAN, AUG));
    rerender(multi(JAN));
    act(() => nextMonth().blur());
    await settle();
    shows('January 2026');
  });
});

it('takes late answers to two picks as the picks they are', () => {
  const { rerender } = render(<DateInput inline value={MARCH} />);
  fireEvent.click(day(20));
  fireEvent.click(nextMonth());
  fireEvent.click(day(10));
  fireEvent.click(nextMonth());
  shows('May 2026');
  rerender(<DateInput inline value={new Date(2026, 2, 20)} />);
  rerender(<DateInput inline value={new Date(2026, 3, 10)} />);
  shows('May 2026');
});

it('keeps a range of weeks on its month for the same week by its first day', () => {
  // Friday 1 May 2026 is in the week of Sunday 26 April.
  const friday = new Date(2026, 4, 1);
  const { rerender } = render(
    <DateRangeInput inline granularity="week" value={[friday, friday]} />
  );
  shows('May 2026');
  const sunday = new Date(2026, 3, 26);
  rerender(
    <DateRangeInput inline granularity="week" value={[sunday, sunday]} />
  );
  shows('May 2026');
});

describe.each([
  ['DateRangeInput', DateRangeInput],
  ['DateTimeRangeInput', DateTimeRangeInput],
] as const)('%s, by its two ends', (_name, Picker) => {
  const at = (month: number, n: number) => new Date(2026, month, n);
  const months = () =>
    screen
      .getAllByRole('grid')
      .map(el => document.getElementById(el.getAttribute('aria-labelledby')!))
      .map(el => el?.textContent);
  const range = (from: Date | null, to: Date | null, monthsToShow = 1) => (
    <Picker inline value={[from, to]} monthsToShow={monthsToShow} />
  );

  it('turns to the start, or to an end that alone is new', () => {
    const { rerender } = render(range(at(0, 5), at(0, 8)));
    rerender(range(at(4, 5), at(7, 8)));
    shows('May 2026');
    rerender(range(at(4, 5), at(9, 8)));
    shows('October 2026');
    rerender(range(at(4, 5), null));
    shows('October 2026');
  });

  it('shows a start as the first of several months, and an end as the last', () => {
    const { rerender } = render(range(at(0, 5), at(0, 8), 2));
    const [first] = months();
    rerender(range(at(4, 5), at(4, 8), 2));
    expect(months()).not.toContain(first);
    expect(months()).toEqual(['May 2026', 'June 2026']);
    rerender(range(at(4, 5), at(9, 8), 2));
    expect(months()).toEqual(['September 2026', 'October 2026']);
  });

  it('leaves several months alone where they show the date already', () => {
    const { rerender } = render(range(at(0, 5), at(0, 8), 2));
    rerender(range(at(1, 5), at(1, 8), 2));
    expect(months()).toEqual(['January 2026', 'February 2026']);
  });

  it('turns to a start that was the end before', () => {
    const { rerender } = render(range(at(0, 1), at(1, 1)));
    rerender(range(at(1, 1), at(2, 1)));
    shows('February 2026');
  });

  it('turns to the start of a range set an end at a time', async () => {
    const { rerender } = render(range(at(0, 5), at(0, 8)));
    act(() => nextMonth().focus());
    rerender(range(at(4, 5), null));
    rerender(range(at(4, 5), at(9, 8)));
    act(() => nextMonth().blur());
    await settle();
    shows('May 2026');
  });

  it('keeps a start picked while a turn waits', async () => {
    const onChange = vi.fn();
    const at20 = (to: Date) => (
      <Picker inline value={[to, to]} onChange={onChange} />
    );
    const { rerender } = render(at20(at(2, 12)));
    act(() => day(12).focus());
    rerender(at20(at(5, 10)));
    fireEvent.click(day(20));
    act(() => (document.activeElement as HTMLElement).blur());
    await settle();
    shows('March 2026');
    fireEvent.click(day(25));
    const [[[from, to]]] = onChange.mock.calls as [[[Date, Date]]];
    expect([from.getDate(), to.getDate()]).toEqual([20, 25]);
  });

  it('still turns a popover closed on a start picked while a turn waits', () => {
    const { rerender } = render(<Picker value={[MARCH, MARCH]} />);
    toggle();
    rerender(<Picker value={[JUNE, JUNE]} />);
    fireEvent.click(day(20));
    toggle();
    toggle();
    shows('June 2027');
  });

  it('closes the year list opened from the header', () => {
    const { rerender } = render(range(at(0, 5), at(0, 8)));
    fireEvent.click(screen.getByRole('button', { name: /January 2026/ }));
    act(() => (document.activeElement as HTMLElement).blur());
    rerender(range(at(4, 5), at(4, 8)));
    shows('May 2026');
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

it('closes the year list opened from the header with a form reset', () => {
  vi.useFakeTimers();
  try {
    render(
      <form>
        <DateTimeInput inline defaultValue={MARCH} />
      </form>
    );
    fireEvent.click(day(20));
    fireEvent.click(screen.getByRole('button', { name: /March 2026/ }));
    expect(day(12)).toBeUndefined();
    act(() => (document.activeElement as HTMLElement).blur());
    act(() => document.querySelector('form')!.reset());
    act(() => void vi.runAllTimers());
    shows('March 2026');
    expect(day(12)).toHaveAttribute('aria-selected', 'true');
  } finally {
    vi.useRealTimers();
  }
});

it('still turns after the time of day is changed while a turn waits', () => {
  const onChange = vi.fn();
  const picker = (from: Date, to: Date) => (
    <DateTimeRangeInput value={[from, to]} onChange={onChange} />
  );
  const { rerender } = render(picker(MARCH, MARCH));
  toggle();
  rerender(picker(JUNE, new Date(2027, 5, 12)));
  fireEvent.click(document.querySelector('.datetimeinput-footer-time')!);
  fireEvent.keyDown(screen.getAllByRole('spinbutton')[0], { key: 'ArrowUp' });
  expect(onChange).toHaveBeenCalledOnce();
  const [[[from, to]]] = onChange.mock.calls as [[[Date, Date]]];
  expect(from.getDate()).toBe(JUNE.getDate());
  rerender(picker(from, to));
  toggle();
  toggle();
  shows('June 2027');
});

it.each([
  [
    'DateInput',
    (from: Date) => <DateInput inline defaultValue={from} granularity="week" />,
    1,
  ],
  [
    'MultiDateInput',
    (from: Date) => (
      <MultiDateInput inline defaultValue={[from]} granularity="week" />
    ),
    1,
  ],
  [
    'DateRangeInput',
    (from: Date) => (
      <DateRangeInput
        inline
        defaultValue={[from, new Date(2026, 4, 8)]}
        granularity="week"
      />
    ),
    2,
  ],
])(
  '%s goes back to the month a week of its default names',
  (_name, make, picks) => {
    vi.useFakeTimers();
    try {
      // Friday 1 May 2026, in the week of Sunday 26 April.
      render(<form>{make(new Date(2026, 4, 1))}</form>);
      fireEvent.click(nextMonth());
      fireEvent.click(day(10));
      if (picks > 1) fireEvent.click(day(17));
      fireEvent.click(nextMonth());
      act(() => document.querySelector('form')!.reset());
      act(() => void vi.runAllTimers());
      shows('May 2026');
    } finally {
      vi.useRealTimers();
    }
  }
);

it.each([
  [
    'DateInput',
    (d: Date) => <DateInput inline granularity="month" value={d} />,
  ],
  [
    'MultiDateInput',
    (d: Date) => <MultiDateInput inline granularity="month" value={[d]} />,
  ],
  [
    'DateRangeInput',
    (d: Date) => (
      <DateRangeInput inline granularity="month" value={[null, d]} />
    ),
  ],
])(
  '%s takes a month given by its last day as the one it was',
  (_name, make) => {
    const { rerender } = render(make(new Date(2027, 1, 1)));
    fireEvent.click(screen.getByRole('button', { name: 'Next year' }));
    rerender(make(new Date(2027, 1, 28)));
    shows('2028');
    rerender(make(new Date(2027, 2, 31)));
    shows('2027');
  }
);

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
