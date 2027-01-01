import type { Mock } from 'vitest';
import React from 'react';
import { render, fireEvent, act, screen, within } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { DateTimeRangeInput } from '../DateTimeRangeInput';
import {
  DateTimeRangeInputBase,
  type DateTimeRangeValue,
} from '../DateTimeRangeInputBase';
import { Field } from '../Field';
import { Control } from '../Control';
import { ConfigProvider } from '../../helpers/Config';
import { LocaleProvider } from '../../helpers/LocaleProvider';

const realMatchMedia = window.matchMedia;
/** Answers every media query with `matches(query)`. */
const stubMatchMedia = (matches: (query: string) => boolean) => {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (query: string) =>
      ({
        matches: matches(query),
        media: query,
        addEventListener: () => {},
        removeEventListener: () => {},
        addListener: () => {},
        removeListener: () => {},
        dispatchEvent: () => true,
        onchange: null,
      }) as unknown as MediaQueryList,
  });
};
beforeEach(() => stubMatchMedia(() => false));
afterAll(() => {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: realMatchMedia,
  });
});

/** A day of June 2024, at a time. */
const on = (day: number, hours = 0, minutes = 0, seconds = 0) =>
  new Date(2024, 5, day, hours, minutes, seconds);
/** A stay from 15:00 on the 10th to 11:00 on the 13th. */
const stay = (): DateTimeRangeValue => [on(10, 15), on(13, 11)];

const startInput = () =>
  screen.getByRole('combobox', { name: 'Start date' }) as HTMLInputElement;
const endInput = () =>
  screen.getByRole('combobox', { name: 'End date' }) as HTMLInputElement;
const launcher = () =>
  screen.getByRole('button', { name: 'Choose date and time range' });
const timeButton = (end: 'Start time' | 'End time') =>
  screen.getByRole('button', { name: new RegExp(`^${end}`) });

/** The cell for `day` of the month on show, skipping nearby months' days. */
const cell = (day: number) =>
  Array.from(
    document.querySelectorAll<HTMLButtonElement>('[role="gridcell"]')
  ).find(
    c =>
      !c.className.includes('is-other-month') && c.textContent === String(day)
  )!;
const pick = (day: number) => {
  act(() => {
    fireEvent.click(cell(day));
  });
};

/** The open wheels, by the name of their group. */
const wheels = (end: 'Start time' | 'End time') =>
  within(screen.getByRole('group', { name: end })).getAllByRole('spinbutton');
const openWheels = (end: 'Start time' | 'End time') => {
  act(() => {
    fireEvent.click(timeButton(end));
  });
  return wheels(end);
};
const turn = (wheel: HTMLElement, key: 'ArrowUp' | 'ArrowDown') => {
  act(() => {
    fireEvent.keyDown(wheel, { key });
  });
};

/** Types `keys` into `input` one key at a time, the way segmented entry reads them. */
const typeInto = (input: HTMLInputElement, keys: string) => {
  act(() => {
    input.focus();
  });
  for (const key of keys) fireEvent.keyDown(input, { key });
};

/** The last range `onChange` reported. */
const lastRange = (handler: Mock): DateTimeRangeValue =>
  handler.mock.calls[handler.mock.calls.length - 1][0];

const open = () => {
  act(() => {
    fireEvent.click(launcher());
  });
};

describe('DateTimeRangeInput', () => {
  describe('rendering', () => {
    it('renders two named inputs in one Bulma input, with a separator', () => {
      const { container } = render(<DateTimeRangeInput />);
      const field = container.querySelector('.daterangeinput-field')!;
      expect(field).toHaveClass('input');
      expect(field).toContainElement(startInput());
      expect(field).toContainElement(endInput());
      const separator = container.querySelector('.daterangeinput-separator')!;
      expect(separator).toHaveTextContent('–');
      expect(separator).toHaveAttribute('aria-hidden', 'true');
    });

    it("carries its own class, the range field's and DateTimeInput's container", () => {
      const { container } = render(<DateTimeRangeInput />);
      expect(container.querySelector('.datetimerangeinput')).toHaveClass(
        'daterangeinput',
        'datetimeinput-container'
      );
    });

    it('prefixes its classes', () => {
      const { container } = render(
        <ConfigProvider classPrefix="bestax-">
          <DateTimeRangeInput
            color="success"
            size="large"
            isRounded
            disabled
            inline={false}
          />
        </ConfigProvider>
      );
      expect(container.querySelector('.bestax-datetimerangeinput')).toHaveClass(
        'bestax-daterangeinput',
        'bestax-datetimeinput-container'
      );
      expect(
        container.querySelector('.bestax-daterangeinput-field')
      ).toHaveClass(
        'bestax-input',
        'bestax-is-success',
        'bestax-is-large',
        'bestax-is-rounded',
        'bestax-is-disabled'
      );
      expect(
        container.querySelector('.bestax-datetimeinput-trigger')
      ).toBeDisabled();
    });

    it('shows each end as a date and time, in 24 hours by default', () => {
      render(<DateTimeRangeInput defaultValue={stay()} />);
      expect(startInput()).toHaveValue('2024-06-10 15:00');
      expect(endInput()).toHaveValue('2024-06-13 11:00');
    });

    it('follows hourFormat and enableSeconds, and an explicit format over both', () => {
      const { rerender } = render(
        <DateTimeRangeInput hourFormat="12" defaultValue={stay()} />
      );
      expect(startInput()).toHaveValue('2024-06-10 03:00 PM');
      rerender(
        <DateTimeRangeInput
          hourFormat="12"
          enableSeconds
          defaultValue={stay()}
        />
      );
      expect(startInput()).toHaveValue('2024-06-10 03:00:00 PM');
      rerender(<DateTimeRangeInput enableSeconds defaultValue={stay()} />);
      expect(startInput()).toHaveValue('2024-06-10 15:00:00');
      rerender(
        <DateTimeRangeInput format="DD/MM/YYYY HH:mm" defaultValue={stay()} />
      );
      expect(endInput()).toHaveValue('13/06/2024 11:00');
    });

    it('shows a controlled value as it changes, and an emptied end as empty', () => {
      const { rerender } = render(<DateTimeRangeInput value={stay()} />);
      rerender(<DateTimeRangeInput value={[on(11, 9), null]} />);
      expect(startInput()).toHaveValue('2024-06-11 09:00');
      expect(endInput()).toHaveValue('');
      rerender(<DateTimeRangeInput value={[null, on(12, 9)]} />);
      expect(startInput()).toHaveValue('');
      expect(endInput()).toHaveValue('2024-06-12 09:00');
    });

    it('forwards the ref to the start input and ids both', () => {
      const ref = React.createRef<HTMLInputElement>();
      render(<DateTimeRangeInput ref={ref} id="when" />);
      expect(ref.current).toBe(startInput());
      expect(startInput()).toHaveAttribute('id', 'when');
      expect(endInput()).toHaveAttribute('id', 'when-end');
    });

    it('renders on the server', () => {
      const html = renderToStaticMarkup(
        <DateTimeRangeInput label="Stay" defaultValue={stay()} name="stay" />
      );
      expect(html).toContain('value="2024-06-10 15:00"');
      expect(html).toContain('name="stay[end]"');
    });

    it('hides the launcher on request, and for a loading Control', () => {
      const { rerender } = render(<DateTimeRangeInput triggerIcon={false} />);
      expect(
        screen.queryByRole('button', { name: 'Choose date and time range' })
      ).toBeNull();
      rerender(<DateTimeRangeInput isLoading />);
      expect(
        screen.queryByRole('button', { name: 'Choose date and time range' })
      ).toBeNull();
      rerender(<DateTimeRangeInput isLoading triggerIcon />);
      expect(launcher()).toBeTruthy();
    });

    it('renders no popover or launcher with popover off', () => {
      render(<DateTimeRangeInput popover={false} />);
      expect(
        screen.queryByRole('button', { name: 'Choose date and time range' })
      ).toBeNull();
      act(() => {
        fireEvent.click(startInput());
      });
      expect(screen.queryByRole('dialog')).toBeNull();
    });

    it("takes a LocaleProvider's locale and direction", () => {
      const { container } = render(
        <LocaleProvider locale="ar" dir="rtl">
          <DateTimeRangeInput locale="en-US" dir="ltr" />
        </LocaleProvider>
      );
      const root = container.querySelector('.datetimerangeinput')!;
      expect(root).toHaveAttribute('dir', 'ltr');
      expect(root).toHaveAttribute('lang', 'en-US');
    });
  });

  describe('label', () => {
    it('names the group, and each input keeps its own name', () => {
      render(<DateTimeRangeInput label="Stay" />);
      const group = screen.getByRole('group', { name: 'Stay' });
      expect(group).toContainElement(startInput());
      expect(group).toContainElement(endInput());
    });

    it('takes the labels for the inputs, the separator and the launcher', () => {
      const { container } = render(
        <DateTimeRangeInput
          labels={{
            rangeStart: 'Arrive',
            rangeEnd: 'Leave',
            rangeSeparator: 'to',
            chooseDateTimeRange: 'Pick the stay',
          }}
        />
      );
      expect(screen.getByRole('combobox', { name: 'Arrive' })).toBeTruthy();
      expect(screen.getByRole('combobox', { name: 'Leave' })).toBeTruthy();
      expect(
        container.querySelector('.daterangeinput-separator')
      ).toHaveTextContent('to');
      fireEvent.click(screen.getByRole('button', { name: 'Pick the stay' }));
      expect(
        screen.getByRole('dialog', { name: 'Pick the stay' })
      ).toBeTruthy();
    });

    it("is named by a labeled Field's label when composed as a base", () => {
      render(
        <Field label="Stay">
          <Control>
            <DateTimeRangeInputBase />
          </Control>
        </Field>
      );
      expect(screen.getByRole('group', { name: 'Stay' })).toBeTruthy();
    });

    it("keeps the caller's aria-label over the label", () => {
      render(<DateTimeRangeInput label="Stay" aria-label="Booking window" />);
      expect(
        screen.getByRole('group', { name: 'Booking window' })
      ).toBeTruthy();
    });

    it('puts aria-invalid on both inputs and other attributes on the group', () => {
      render(
        <DateTimeRangeInput label="Stay" aria-invalid data-testid="range" />
      );
      expect(startInput()).toHaveAttribute('aria-invalid', 'true');
      expect(endInput()).toHaveAttribute('aria-invalid', 'true');
      expect(screen.getByTestId('range')).toHaveAttribute('role', 'group');
      expect(screen.getByTestId('range')).not.toHaveAttribute('aria-invalid');
    });
  });

  describe('the calendar', () => {
    it('opens on the calendar, with focus on a day', () => {
      render(<DateTimeRangeInput defaultValue={stay()} />);
      open();
      const dialog = screen.getByRole('dialog', {
        name: 'Choose date and time range',
      });
      expect(within(dialog).getByRole('grid')).toBeTruthy();
      expect(document.activeElement).toBe(cell(10));
      expect(screen.queryByRole('spinbutton')).toBeNull();
    });

    it('commits a finished range of days in one call, at midnight for a new range', () => {
      const onChange = vi.fn();
      render(
        <DateTimeRangeInput
          defaultValue={[on(3, 0), null]}
          onChange={onChange}
        />
      );
      open();
      // The range's own start is already picked, so this ends it.
      pick(12);
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(lastRange(onChange)).toEqual([on(3), on(12)]);
      // The next pick only marks a start inside the calendar.
      pick(20);
      expect(onChange).toHaveBeenCalledTimes(1);
      pick(22);
      expect(lastRange(onChange)).toEqual([on(20), on(22)]);
    });

    it("keeps each end's time of day as the days change", () => {
      const onChange = vi.fn();
      render(<DateTimeRangeInput defaultValue={stay()} onChange={onChange} />);
      open();
      pick(18);
      pick(21);
      expect(lastRange(onChange)).toEqual([on(18, 15), on(21, 11)]);
      expect(startInput()).toHaveValue('2024-06-18 15:00');
      expect(endInput()).toHaveValue('2024-06-21 11:00');
    });

    it('keeps the seconds an end carries, shown or not', () => {
      const onChange = vi.fn();
      render(
        <DateTimeRangeInput
          defaultValue={[on(10, 15, 0, 30), on(13, 11, 0, 45)]}
          onChange={onChange}
        />
      );
      open();
      pick(18);
      pick(21);
      expect(lastRange(onChange)).toEqual([
        on(18, 15, 0, 30),
        on(21, 11, 0, 45),
      ]);
    });

    it("ends a one-day range at the start's time when the end's time comes first", () => {
      const onChange = vi.fn();
      render(<DateTimeRangeInput defaultValue={stay()} onChange={onChange} />);
      open();
      pick(18);
      pick(18);
      expect(lastRange(onChange)).toEqual([on(18, 15), on(18, 15)]);
    });

    it('keeps both times on a one-day range they already order', () => {
      const onChange = vi.fn();
      render(
        <DateTimeRangeInput
          defaultValue={[on(10, 9), on(13, 17)]}
          onChange={onChange}
        />
      );
      open();
      pick(18);
      pick(18);
      expect(lastRange(onChange)).toEqual([on(18, 9), on(18, 17)]);
    });

    it('moves a kept time into min and max', () => {
      const onChange = vi.fn();
      render(
        <DateTimeRangeInput
          defaultValue={[on(11, 8), on(12, 20)]}
          min={on(10, 9)}
          max={on(14, 18)}
          onChange={onChange}
        />
      );
      open();
      pick(10);
      pick(14);
      expect(lastRange(onChange)).toEqual([on(10, 9), on(14, 18)]);
    });

    it('stays open after the range is picked, and closes with closeOnSelect', () => {
      const { unmount } = render(<DateTimeRangeInput defaultValue={stay()} />);
      open();
      pick(18);
      pick(21);
      expect(screen.getByRole('dialog')).toBeTruthy();
      unmount();
      render(<DateTimeRangeInput defaultValue={stay()} closeOnSelect />);
      open();
      pick(18);
      expect(screen.getByRole('dialog')).toBeTruthy();
      pick(21);
      expect(screen.queryByRole('dialog')).toBeNull();
    });

    it('disables the days outside min and max and the ones the caller rules out', () => {
      render(
        <DateTimeRangeInput
          defaultValue={stay()}
          min={on(5, 9)}
          max={on(25, 18)}
          shouldDisableDate={d => d.getDate() === 15}
          unselectableDates={[on(16)]}
        />
      );
      open();
      expect(cell(4)).toHaveAttribute('aria-disabled', 'true');
      expect(cell(5)).not.toHaveAttribute('aria-disabled', 'true');
      expect(cell(26)).toHaveAttribute('aria-disabled', 'true');
      expect(cell(15)).toHaveAttribute('aria-disabled', 'true');
      expect(cell(16)).toHaveAttribute('aria-disabled', 'true');
    });

    it('shows several months, with the start in the first', () => {
      render(
        <DateTimeRangeInput
          defaultValue={[on(10, 15), new Date(2024, 6, 3, 11)]}
          monthsToShow={2}
        />
      );
      open();
      const grids = screen.getAllByRole('grid');
      expect(grids).toHaveLength(2);
      expect(screen.getByText('June 2024')).toBeTruthy();
      expect(screen.getByText('July 2024')).toBeTruthy();
    });

    it('opens several months on an end with no start as the last month', () => {
      render(
        <DateTimeRangeInput
          defaultValue={[null, on(10, 15)]}
          monthsToShow={2}
        />
      );
      open();
      expect(screen.getByText('May 2024')).toBeTruthy();
      expect(screen.getByText('June 2024')).toBeTruthy();
    });

    it('brings a typed end in as the last of several months', () => {
      render(
        <DateTimeRangeInput
          defaultValue={[on(10, 15), null]}
          monthsToShow={2}
        />
      );
      open();
      act(() => {
        fireEvent.paste(endInput(), {
          clipboardData: { getData: () => '2024-10-03 11:00' },
        });
      });
      expect(endInput()).toHaveValue('2024-10-03 11:00');
      expect(screen.getByText('September 2024')).toBeTruthy();
      expect(screen.getByText('October 2024')).toBeTruthy();
    });

    it('turns the page of several months from the header', () => {
      render(<DateTimeRangeInput defaultValue={stay()} monthsToShow={2} />);
      open();
      act(() => {
        fireEvent.click(screen.getByRole('button', { name: 'Next month' }));
      });
      // The header turns a whole page.
      expect(screen.getByRole('dialog')).toHaveTextContent('August 2024');
      expect(screen.getByRole('dialog')).toHaveTextContent('September 2024');
      expect(screen.getByRole('dialog')).not.toHaveTextContent('June 2024');
    });

    it("takes no granularity, which DateRangeInput's props would lend it", () => {
      // @ts-expect-error each end is a day and a time
      render(<DateTimeRangeInput granularity="month" />);
      expect(startInput()).toBeInTheDocument();
    });

    it('adds the week number column on request', () => {
      const { container, rerender } = render(
        <DateTimeRangeInput inline defaultValue={stay()} />
      );
      expect(container.querySelector('[role="rowheader"]')).toBeNull();
      rerender(<DateTimeRangeInput inline weekNumbers defaultValue={stay()} />);
      expect(container.querySelector('[role="rowheader"]')).toHaveAttribute(
        'aria-label',
        'Week 22'
      );
      // The prop goes to the calendar, not onto the root as an attribute.
      expect(
        container.querySelector('.datetimerangeinput')
      ).not.toHaveAttribute('weeknumbers');
    });

    it('re-clamps the focused day when the bounds change', () => {
      const { rerender } = render(
        <DateTimeRangeInput defaultValue={stay()} inline />
      );
      rerender(
        <DateTimeRangeInput
          defaultValue={stay()}
          inline
          min={on(20)}
          max={on(25)}
        />
      );
      expect(
        document.querySelector('[role="gridcell"][tabindex="0"]')
      ).toHaveTextContent('20');
    });
  });

  describe('the time buttons', () => {
    it("show each end's time, and a dash for an empty end", () => {
      render(<DateTimeRangeInput defaultValue={[on(10, 15), null]} />);
      open();
      expect(timeButton('Start time')).toHaveTextContent('Start time15:00');
      expect(timeButton('End time')).toHaveTextContent('End time—');
    });

    it('show the time in the hour cycle of the format, with seconds when on', () => {
      render(
        <DateTimeRangeInput
          hourFormat="12"
          enableSeconds
          defaultValue={stay()}
        />
      );
      open();
      expect(timeButton('Start time')).toHaveTextContent('03:00:00 PM');
    });

    it("open that end's wheels over an inert calendar, focused on the hours", () => {
      render(<DateTimeRangeInput defaultValue={stay()} />);
      open();
      const button = timeButton('End time');
      expect(button).toHaveAttribute('aria-expanded', 'false');
      expect(button).not.toHaveAttribute('aria-controls');
      const [hours, minutes] = openWheels('End time');
      expect(button).toHaveAttribute('aria-expanded', 'true');
      expect(
        document.getElementById(button.getAttribute('aria-controls')!)
      ).not.toBeNull();
      expect(hours).toHaveAttribute('aria-valuenow', '11');
      expect(minutes).toHaveAttribute('aria-valuenow', '0');
      expect(document.activeElement).toBe(hours);
      expect(screen.getByRole('grid').closest('[inert]')).not.toBeNull();
      expect(timeButton('Start time')).toHaveAttribute(
        'aria-expanded',
        'false'
      );
    });

    it("switch from one end's wheels to the other's", () => {
      render(<DateTimeRangeInput defaultValue={stay()} />);
      open();
      openWheels('Start time');
      const [hours] = openWheels('End time');
      expect(hours).toHaveAttribute('aria-valuenow', '11');
      expect(screen.queryByRole('group', { name: 'Start time' })).toBeNull();
    });

    it('close the wheels on a second press, and hand focus back', () => {
      render(<DateTimeRangeInput defaultValue={stay()} />);
      open();
      openWheels('Start time');
      act(() => {
        fireEvent.click(timeButton('Start time'));
      });
      expect(screen.queryByRole('spinbutton')).toBeNull();
      expect(document.activeElement).toBe(timeButton('Start time'));
    });

    it('close the wheels on the first Escape and the popover on the second', () => {
      render(<DateTimeRangeInput defaultValue={stay()} />);
      open();
      const [hours] = openWheels('End time');
      act(() => {
        fireEvent.keyDown(hours, { key: 'Escape' });
      });
      expect(screen.queryByRole('spinbutton')).toBeNull();
      expect(screen.getByRole('dialog')).toBeTruthy();
      expect(document.activeElement).toBe(timeButton('End time'));
      act(() => {
        fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
      });
      expect(screen.queryByRole('dialog')).toBeNull();
    });

    it('close the wheels on a press beside the card, and not on the card', () => {
      render(<DateTimeRangeInput defaultValue={stay()} />);
      open();
      const [hours] = openWheels('Start time');
      const overlay = document.querySelector('.datetimeinput-time-overlay')!;
      act(() => {
        fireEvent.click(hours);
      });
      expect(screen.getAllByRole('spinbutton').length).toBeGreaterThan(0);
      act(() => {
        fireEvent.click(overlay);
      });
      expect(screen.queryByRole('spinbutton')).toBeNull();
    });

    it('leave focus where the keys moved it when the wheels close', () => {
      render(<DateTimeRangeInput defaultValue={stay()} />);
      open();
      openWheels('Start time');
      const done = screen.getByRole('button', { name: 'Done' });
      act(() => {
        done.focus();
        fireEvent.keyDown(done, { key: 'Escape' });
      });
      expect(screen.queryByRole('spinbutton')).toBeNull();
      expect(document.activeElement).toBe(done);
    });

    it('are closed again the next time the popover opens', () => {
      render(<DateTimeRangeInput defaultValue={stay()} />);
      open();
      openWheels('Start time');
      act(() => {
        fireEvent.click(screen.getByRole('button', { name: 'Done' }));
      });
      open();
      expect(screen.queryByRole('spinbutton')).toBeNull();
    });

    it('are disabled on a read-only inline picker', () => {
      render(<DateTimeRangeInput inline readOnly defaultValue={stay()} />);
      expect(timeButton('Start time')).toBeDisabled();
    });
  });

  describe('the wheels', () => {
    it("set the start's time and keep its day", () => {
      const onChange = vi.fn();
      render(<DateTimeRangeInput defaultValue={stay()} onChange={onChange} />);
      open();
      const [hours] = openWheels('Start time');
      turn(hours, 'ArrowUp');
      expect(lastRange(onChange)).toEqual([on(10, 16), on(13, 11)]);
      expect(startInput()).toHaveValue('2024-06-10 16:00');
    });

    it("set the end's time and keep its day", () => {
      const onChange = vi.fn();
      render(<DateTimeRangeInput defaultValue={stay()} onChange={onChange} />);
      open();
      const [, minutes] = openWheels('End time');
      turn(minutes, 'ArrowUp');
      expect(lastRange(onChange)).toEqual([on(10, 15), on(13, 11, 1)]);
    });

    it('start an empty start on the focused day, at the whole minute', () => {
      const onChange = vi.fn();
      render(
        <DateTimeRangeInput
          inline
          defaultValue={[null, on(13, 11)]}
          onChange={onChange}
        />
      );
      const [hours] = openWheels('Start time');
      expect(hours).toHaveAttribute('aria-valuenow', '0');
      turn(hours, 'ArrowUp');
      expect(lastRange(onChange)).toEqual([on(13, 1), on(13, 11)]);
    });

    it("rest an empty end's wheels on the start, and start it on the start's day", () => {
      const onChange = vi.fn();
      render(
        <DateTimeRangeInput
          defaultValue={[on(10, 15, 30), null]}
          onChange={onChange}
        />
      );
      open();
      const [hours, minutes] = openWheels('End time');
      expect(hours).toHaveAttribute('aria-valuenow', '15');
      expect(minutes).toHaveAttribute('aria-valuenow', '30');
      turn(hours, 'ArrowUp');
      expect(lastRange(onChange)).toEqual([on(10, 15, 30), on(10, 16, 30)]);
    });

    it('start an empty end on the focused day with no start', () => {
      const onChange = vi.fn();
      render(<DateTimeRangeInput inline onChange={onChange} />);
      const today = new Date();
      const [hours] = openWheels('End time');
      turn(hours, 'ArrowUp');
      const [start, end] = lastRange(onChange);
      expect(start).toBeNull();
      expect(end!.getDate()).toBe(today.getDate());
      expect(end!.getHours()).toBe(1);
      expect(end!.getSeconds()).toBe(0);
    });

    it("skip the times before the start on the end's wheels when both are on one day", () => {
      const onChange = vi.fn();
      render(
        <DateTimeRangeInput
          defaultValue={[on(10, 15), on(10, 16)]}
          onChange={onChange}
        />
      );
      open();
      const [hours] = openWheels('End time');
      turn(hours, 'ArrowDown');
      expect(lastRange(onChange)).toEqual([on(10, 15), on(10, 15)]);
      turn(hours, 'ArrowDown');
      // Nothing earlier in the day can end the range, so the wheel wraps on
      // to the last hour it can be.
      expect(lastRange(onChange)).toEqual([on(10, 15), on(10, 23)]);
    });

    it("leave the end's wheels free when the end is on a later day", () => {
      const onChange = vi.fn();
      render(<DateTimeRangeInput defaultValue={stay()} onChange={onChange} />);
      open();
      const [hours] = openWheels('End time');
      turn(hours, 'ArrowDown');
      expect(lastRange(onChange)).toEqual([on(10, 15), on(13, 10)]);
    });

    it('skip what unselectableTimes blocks, on both ends', () => {
      const onChange = vi.fn();
      render(
        <DateTimeRangeInput
          defaultValue={[on(10, 15), on(10, 17)]}
          unselectableTimes={d => d.getHours() === 16}
          onChange={onChange}
        />
      );
      open();
      turn(openWheels('End time')[0], 'ArrowDown');
      expect(lastRange(onChange)).toEqual([on(10, 15), on(10, 15)]);
      turn(openWheels('Start time')[0], 'ArrowDown');
      expect(lastRange(onChange)[0]).toEqual(on(10, 14));
    });

    it('clear the end when the start passes it, and bring it back when the start returns', () => {
      const onChange = vi.fn();
      render(
        <DateTimeRangeInput
          defaultValue={[on(10, 15), on(10, 16)]}
          onChange={onChange}
        />
      );
      open();
      const [hours] = openWheels('Start time');
      turn(hours, 'ArrowUp');
      expect(lastRange(onChange)).toEqual([on(10, 16), on(10, 16)]);
      turn(hours, 'ArrowUp');
      expect(lastRange(onChange)).toEqual([on(10, 17), null]);
      expect(endInput()).toHaveValue('');
      turn(hours, 'ArrowDown');
      expect(lastRange(onChange)).toEqual([on(10, 16), on(10, 16)]);
    });

    it('bring a cleared end back after turns of several steps at once', () => {
      const onChange = vi.fn();
      render(
        <DateTimeRangeInput
          defaultValue={[on(10, 10), on(10, 11)]}
          onChange={onChange}
        />
      );
      open();
      const [hours] = openWheels('Start time');
      // Each event crosses two steps, and reports both before a render.
      const wheel = (deltaY: number) =>
        act(() => {
          fireEvent.wheel(hours, { deltaY });
        });
      wheel(120);
      expect(lastRange(onChange)).toEqual([on(10, 12), null]);
      wheel(120);
      expect(lastRange(onChange)).toEqual([on(10, 14), null]);
      wheel(-120);
      wheel(-120);
      expect(lastRange(onChange)).toEqual([on(10, 10), on(10, 11)]);
    });

    it('forget a cleared end once the wheels close', () => {
      const onChange = vi.fn();
      render(
        <DateTimeRangeInput
          defaultValue={[on(10, 15), on(10, 15)]}
          onChange={onChange}
        />
      );
      open();
      const [hours] = openWheels('Start time');
      turn(hours, 'ArrowUp');
      expect(lastRange(onChange)).toEqual([on(10, 16), null]);
      act(() => {
        fireEvent.keyDown(hours, { key: 'Escape' });
      });
      turn(openWheels('Start time')[0], 'ArrowDown');
      expect(lastRange(onChange)).toEqual([on(10, 15), null]);
    });

    it("forget a cleared end when the other end's wheels open", () => {
      const onChange = vi.fn();
      render(
        <DateTimeRangeInput
          defaultValue={[on(10, 15), on(10, 15)]}
          onChange={onChange}
        />
      );
      open();
      turn(openWheels('Start time')[0], 'ArrowUp');
      openWheels('End time');
      turn(openWheels('Start time')[0], 'ArrowDown');
      expect(lastRange(onChange)).toEqual([on(10, 15), null]);
    });

    it('forget a cleared end once the popover closes', () => {
      const onChange = vi.fn();
      render(
        <DateTimeRangeInput
          defaultValue={[on(10, 15), on(10, 15)]}
          onChange={onChange}
        />
      );
      open();
      turn(openWheels('Start time')[0], 'ArrowUp');
      act(() => {
        fireEvent.click(screen.getByRole('button', { name: 'Done' }));
      });
      open();
      turn(openWheels('Start time')[0], 'ArrowDown');
      expect(lastRange(onChange)).toEqual([on(10, 15), null]);
    });

    it('order the ends to the minute, and to the second with enableSeconds', () => {
      const onChange = vi.fn();
      const { unmount } = render(
        <DateTimeRangeInput
          defaultValue={[on(10, 15, 0, 10), on(10, 15, 1, 5)]}
          onChange={onChange}
        />
      );
      open();
      // 15:01:10 is in the end's minute, so the end stays.
      turn(openWheels('Start time')[1], 'ArrowUp');
      expect(lastRange(onChange)).toEqual([
        on(10, 15, 1, 10),
        on(10, 15, 1, 5),
      ]);
      unmount();
      render(
        <DateTimeRangeInput
          enableSeconds
          defaultValue={[on(10, 15, 0, 10), on(10, 15, 1, 5)]}
          onChange={onChange}
        />
      );
      open();
      turn(openWheels('Start time')[1], 'ArrowUp');
      expect(lastRange(onChange)).toEqual([on(10, 15, 1, 10), null]);
    });

    it('leave the calendar on the page it was turned to', () => {
      render(<DateTimeRangeInput defaultValue={stay()} />);
      open();
      act(() => {
        fireEvent.click(screen.getByRole('button', { name: 'Next month' }));
      });
      expect(screen.getByText('July 2024')).toBeInTheDocument();
      // A wheel changes a time and no day, so there is nothing to turn back
      // to June for.
      turn(openWheels('Start time')[0], 'ArrowUp');
      expect(screen.getByText('July 2024')).toBeInTheDocument();
      turn(openWheels('End time')[0], 'ArrowUp');
      expect(screen.getByText('July 2024')).toBeInTheDocument();
      expect(screen.queryByText('June 2024')).not.toBeInTheDocument();
    });

    it('refuse a turn past min or max', () => {
      const onChange = vi.fn();
      render(
        <DateTimeRangeInput
          defaultValue={[on(10, 15), on(13, 11)]}
          min={on(10, 14, 30)}
          max={on(13, 11, 30)}
          onChange={onChange}
        />
      );
      open();
      turn(openWheels('Start time')[0], 'ArrowDown');
      expect(onChange).not.toHaveBeenCalled();
      turn(openWheels('End time')[0], 'ArrowUp');
      expect(onChange).not.toHaveBeenCalled();
    });

    it('start the calendar over from the range, past a first pick', () => {
      const onChange = vi.fn();
      render(<DateTimeRangeInput defaultValue={stay()} onChange={onChange} />);
      open();
      pick(20);
      const [hours] = openWheels('Start time');
      turn(hours, 'ArrowUp');
      expect(lastRange(onChange)).toEqual([on(10, 16), on(13, 11)]);
      act(() => {
        fireEvent.keyDown(hours, { key: 'Escape' });
      });
      // The wheels changed the range, so the 20th is no longer waiting and
      // this pick starts a range of its own.
      pick(22);
      expect(lastRange(onChange)).toEqual([on(10, 16), on(13, 11)]);
      pick(24);
      expect(lastRange(onChange)).toEqual([on(22, 16), on(24, 11)]);
    });

    it('take any time on a day the calendar lets you pick', () => {
      const onChange = vi.fn();
      render(
        <DateTimeRangeInput
          inline
          defaultValue={[on(18), on(20)]}
          shouldDisableDate={d => d > on(20)}
          onChange={onChange}
        />
      );
      turn(openWheels('End time')[0], 'ArrowUp');
      expect(lastRange(onChange)).toEqual([on(18), on(20, 1)]);
    });

    it('commit no time on a day the caller disabled', () => {
      const onChange = vi.fn();
      render(
        <DateTimeRangeInput
          inline
          defaultValue={[null, on(13, 11)]}
          shouldDisableDate={d => d.getDate() === 13}
          onChange={onChange}
        />
      );
      // The focused day is the end's, which is disabled.
      turn(openWheels('Start time')[0], 'ArrowUp');
      expect(onChange).not.toHaveBeenCalled();
    });

    it('commit nothing once read-only, for a wheel already turning', () => {
      const onChange = vi.fn();
      const { rerender } = render(
        <DateTimeRangeInput inline defaultValue={stay()} onChange={onChange} />
      );
      const [hours] = openWheels('Start time');
      rerender(
        <DateTimeRangeInput
          inline
          readOnly
          defaultValue={stay()}
          onChange={onChange}
        />
      );
      turn(hours, 'ArrowUp');
      expect(onChange).not.toHaveBeenCalled();
    });

    it('commit nothing from a drag already under way when disabled turns on', () => {
      const onChange = vi.fn();
      const { rerender } = render(
        <DateTimeRangeInput inline defaultValue={stay()} onChange={onChange} />
      );
      const [hours] = openWheels('Start time');
      // jsdom has no pointer capture, which a drag takes as it starts.
      hours.setPointerCapture = vi.fn();
      hours.releasePointerCapture = vi.fn();
      fireEvent.pointerDown(hours, { pointerId: 1, clientY: 200 });
      rerender(
        <DateTimeRangeInput
          inline
          disabled
          defaultValue={stay()}
          onChange={onChange}
        />
      );
      fireEvent.pointerMove(hours, { pointerId: 1, clientY: 168 });
      expect(onChange).not.toHaveBeenCalled();
    });

    // The wheels ask about a time on today's date, and a turn lands on the
    // end's own: a rule that reads the date has to be asked about that one.
    describe("with times blocked on an end's own date", () => {
      const blockedOn = (day: number, hour: number) => (d: Date) =>
        d.getDate() === day && d.getHours() === hour;
      const item = (wheel: HTMLElement, text: string) =>
        Array.from(
          wheel.querySelectorAll<HTMLButtonElement>('.timeinput-wheel-item')
        ).find(el => el.textContent === text)!;

      it('step the start past one, and dim it', () => {
        const onChange = vi.fn();
        render(
          <DateTimeRangeInput
            inline
            defaultValue={stay()}
            unselectableTimes={blockedOn(10, 16)}
            onChange={onChange}
          />
        );
        const [hours] = openWheels('Start time');
        expect(item(hours, '16')).toBeDisabled();
        turn(hours, 'ArrowUp');
        expect(lastRange(onChange)).toEqual([on(10, 17), on(13, 11)]);
      });

      it('step the end past one, and dim it', () => {
        const onChange = vi.fn();
        render(
          <DateTimeRangeInput
            inline
            defaultValue={stay()}
            unselectableTimes={blockedOn(13, 12)}
            onChange={onChange}
          />
        );
        const [hours] = openWheels('End time');
        expect(item(hours, '12')).toBeDisabled();
        turn(hours, 'ArrowUp');
        expect(lastRange(onChange)).toEqual([on(10, 15), on(13, 13)]);
      });

      it("ask for an empty end on the start's date, which it takes", () => {
        const onChange = vi.fn();
        render(
          <DateTimeRangeInput
            inline
            defaultValue={[on(10, 15), null]}
            unselectableTimes={blockedOn(10, 16)}
            onChange={onChange}
          />
        );
        const [hours] = openWheels('End time');
        expect(item(hours, '16')).toBeDisabled();
        turn(hours, 'ArrowUp');
        expect(lastRange(onChange)).toEqual([on(10, 15), on(10, 17)]);
      });

      it('dim nothing for a rule about every other date, today included', () => {
        const onChange = vi.fn();
        render(
          <DateTimeRangeInput
            inline
            defaultValue={stay()}
            unselectableTimes={d => d.getDate() !== 10 && d.getHours() === 16}
            onChange={onChange}
          />
        );
        const [hours] = openWheels('Start time');
        expect(item(hours, '16')).not.toBeDisabled();
        turn(hours, 'ArrowUp');
        expect(lastRange(onChange)).toEqual([on(10, 16), on(13, 11)]);
      });
    });

    it('give back no held end unselectableTimes has since blocked', () => {
      const onChange = vi.fn();
      const range: DateTimeRangeValue = [on(10, 16), on(10, 17)];
      const { rerender } = render(
        <DateTimeRangeInput inline defaultValue={range} onChange={onChange} />
      );
      const [hours] = openWheels('Start time');
      turn(hours, 'ArrowUp');
      turn(hours, 'ArrowUp');
      expect(lastRange(onChange)).toEqual([on(10, 18), null]);
      rerender(
        <DateTimeRangeInput
          inline
          defaultValue={range}
          unselectableTimes={d => d.getHours() === 17}
          onChange={onChange}
        />
      );
      // The wheel steps over 17:00, which is blocked for the start too.
      turn(hours, 'ArrowDown');
      turn(hours, 'ArrowDown');
      expect(lastRange(onChange)).toEqual([on(10, 15), null]);
    });

    it('go to the nearer input on a press beside them, right to left too', () => {
      const { container } = render(<DateTimeRangeInput openOnFocus={false} />);
      const box = (left: number, right: number) =>
        ({ left, right, top: 0, bottom: 30 }) as DOMRect;
      vi.spyOn(startInput(), 'getBoundingClientRect').mockReturnValue(
        box(120, 210)
      );
      vi.spyOn(endInput(), 'getBoundingClientRect').mockReturnValue(
        box(10, 100)
      );
      const field = container.querySelector('.daterangeinput-field')!;
      fireEvent.mouseDown(field, { clientX: 2 });
      expect(endInput()).toHaveFocus();
      fireEvent.mouseDown(field, { clientX: 215 });
      expect(startInput()).toHaveFocus();
      vi.restoreAllMocks();
    });

    it('go to the nearer input on a press beside them, stacked', () => {
      const { container } = render(<DateTimeRangeInput openOnFocus={false} />);
      const box = (top: number, bottom: number) =>
        ({ left: 40, right: 300, top, bottom }) as DOMRect;
      vi.spyOn(startInput(), 'getBoundingClientRect').mockReturnValue(
        box(0, 30)
      );
      vi.spyOn(endInput(), 'getBoundingClientRect').mockReturnValue(
        box(34, 64)
      );
      const field = container.querySelector('.daterangeinput-field')!;
      fireEvent.mouseDown(field, { clientX: 10, clientY: 50 });
      expect(endInput()).toHaveFocus();
      fireEvent.mouseDown(field, { clientX: 310, clientY: 10 });
      expect(startInput()).toHaveFocus();
      vi.restoreAllMocks();
    });

    it('take the 12-hour cycle from the format', () => {
      render(
        <DateTimeRangeInput format="YYYY-MM-DD hh:mm A" defaultValue={stay()} />
      );
      open();
      expect(openWheels('Start time')).toHaveLength(3);
    });

    it('show a seconds wheel with enableSeconds', () => {
      render(<DateTimeRangeInput enableSeconds defaultValue={stay()} />);
      open();
      expect(openWheels('Start time')).toHaveLength(3);
    });

    it('rest on midnight, seconds too, with nothing to rest on', () => {
      render(<DateTimeRangeInput inline enableSeconds />);
      for (const wheel of openWheels('End time')) {
        expect(wheel).toHaveAttribute('aria-valuenow', '0');
      }
    });

    it('close the popover on Enter, and only the wheels inline', () => {
      const { unmount } = render(<DateTimeRangeInput defaultValue={stay()} />);
      open();
      const [hours] = openWheels('Start time');
      act(() => {
        fireEvent.keyDown(hours, { key: 'Enter' });
      });
      expect(screen.queryByRole('dialog')).toBeNull();
      unmount();
      render(<DateTimeRangeInput inline defaultValue={stay()} />);
      const [inlineHours] = openWheels('Start time');
      act(() => {
        fireEvent.keyDown(inlineHours, { key: 'Enter' });
      });
      expect(screen.queryByRole('spinbutton')).toBeNull();
      expect(screen.getByRole('grid')).toBeTruthy();
    });

    it('play the audio tick for haptics only where the browser cannot vibrate', () => {
      // Without `navigator.vibrate`, as in jsdom, haptics falls back to the
      // tick; the wheels take the flag and still turn.
      const onChange = vi.fn();
      render(
        <DateTimeRangeInput haptics defaultValue={stay()} onChange={onChange} />
      );
      open();
      turn(openWheels('Start time')[0], 'ArrowUp');
      expect(lastRange(onChange)[0]).toEqual(on(10, 16));
    });
  });

  describe('the footer', () => {
    it('Reset puts back the range the popover opened with', () => {
      const onChange = vi.fn();
      render(<DateTimeRangeInput defaultValue={stay()} onChange={onChange} />);
      open();
      turn(openWheels('Start time')[0], 'ArrowUp');
      pick(20);
      pick(22);
      act(() => {
        fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
      });
      expect(lastRange(onChange)).toEqual(stay());
      expect(screen.getByRole('dialog')).toBeTruthy();
    });

    it('Reset takes back a start picked in the calendar', () => {
      const onChange = vi.fn();
      render(<DateTimeRangeInput defaultValue={stay()} onChange={onChange} />);
      open();
      pick(15);
      const reset = screen.getByRole('button', { name: 'Reset' });
      act(() => {
        reset.focus();
        fireEvent.click(reset);
      });
      expect(reset).toHaveFocus();
      onChange.mockClear();
      // A first pick again, so there's no range from the 15th to report.
      pick(20);
      expect(onChange).not.toHaveBeenCalled();
      pick(22);
      expect(lastRange(onChange)).toEqual([on(20, 15), on(22, 11)]);
    });

    it('Done closes the popover and returns focus to the field', () => {
      const onClose = vi.fn();
      render(<DateTimeRangeInput defaultValue={stay()} onClose={onClose} />);
      act(() => {
        fireEvent.mouseDown(endInput());
        endInput().focus();
        fireEvent.click(endInput());
      });
      act(() => {
        fireEvent.click(screen.getByRole('button', { name: 'Done' }));
      });
      expect(screen.queryByRole('dialog')).toBeNull();
      expect(onClose).toHaveBeenCalledTimes(1);
      expect(document.activeElement).toBe(endInput());
    });
  });

  describe('opening and closing', () => {
    it('fires onOpen and onClose once each', () => {
      const onOpen = vi.fn();
      const onClose = vi.fn();
      render(<DateTimeRangeInput onOpen={onOpen} onClose={onClose} />);
      open();
      open();
      expect(onOpen).toHaveBeenCalledTimes(1);
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('opens as focus arrives in the field, and not with openOnFocus off', () => {
      const { unmount } = render(<DateTimeRangeInput />);
      act(() => {
        startInput().focus();
      });
      expect(screen.getByRole('dialog')).toBeTruthy();
      unmount();
      render(<DateTimeRangeInput openOnFocus={false} />);
      act(() => {
        startInput().focus();
      });
      expect(screen.queryByRole('dialog')).toBeNull();
    });

    it('stays closed while disabled or read-only', () => {
      const { rerender } = render(<DateTimeRangeInput disabled />);
      expect(launcher()).toBeDisabled();
      expect(startInput()).toBeDisabled();
      rerender(<DateTimeRangeInput readOnly />);
      expect(launcher()).toBeDisabled();
      expect(startInput()).toHaveAttribute('readonly');
    });

    it('marks the inputs read-only when not editable, and still opens', () => {
      render(<DateTimeRangeInput editable={false} />);
      expect(startInput()).toHaveAttribute('readonly');
      open();
      expect(screen.getByRole('dialog')).toBeTruthy();
    });

    it('keeps required non-editable inputs in constraint validation (#3349)', () => {
      const { rerender } = render(
        <DateTimeRangeInput required editable={false} />
      );
      for (const input of [startInput(), endInput()]) {
        expect(input).not.toHaveAttribute('readonly');
        expect(input).toHaveAttribute('aria-readonly', 'true');
        expect(input).toHaveAttribute('inputmode', 'none');
        expect(input.checkValidity()).toBe(false);
      }
      fireEvent.change(startInput(), { target: { value: '2024-06-07 13:45' } });
      expect(startInput()).toHaveValue('');

      rerender(<DateTimeRangeInput required editable={false} readOnly />);
      for (const input of [startInput(), endInput()]) {
        expect(input).toHaveAttribute('readonly');
        expect(input).not.toHaveAttribute('aria-readonly');
        expect(input).not.toHaveAttribute('inputmode');
        expect(input.checkValidity()).toBe(true);
      }

      rerender(
        <DateTimeRangeInput required editable={false} popover={false} />
      );
      for (const input of [startInput(), endInput()]) {
        expect(input).toHaveAttribute('readonly');
        expect(input).not.toHaveAttribute('aria-readonly');
        expect(input).not.toHaveAttribute('inputmode');
        expect(input.checkValidity()).toBe(true);
      }
    });

    it('calls the caller focus handlers', () => {
      const onFocus = vi.fn();
      const onFocusCapture = vi.fn();
      render(
        <DateTimeRangeInput onFocus={onFocus} onFocusCapture={onFocusCapture} />
      );
      act(() => {
        endInput().focus();
      });
      expect(onFocus).toHaveBeenCalled();
      expect(onFocusCapture).toHaveBeenCalled();
    });
  });

  describe('typing', () => {
    it('types a start a segment at a time', () => {
      const onChange = vi.fn();
      render(<DateTimeRangeInput openOnFocus={false} onChange={onChange} />);
      typeInto(startInput(), '202406101530');
      expect(startInput()).toHaveValue('2024-06-10 15:30');
      expect(lastRange(onChange)).toEqual([on(10, 15, 30), null]);
    });

    it('starts an empty end from the start', () => {
      const onChange = vi.fn();
      render(
        <DateTimeRangeInput
          openOnFocus={false}
          defaultValue={[on(10, 15, 30), null]}
          onChange={onChange}
        />
      );
      const input = endInput();
      act(() => {
        input.focus();
      });
      fireEvent.keyDown(input, { key: 'ArrowRight' });
      fireEvent.keyDown(input, { key: 'ArrowRight' });
      fireEvent.keyDown(input, { key: 'ArrowUp' });
      expect(lastRange(onChange)).toEqual([on(10, 15, 30), on(11, 15, 30)]);
    });

    it('starts an empty end from now with no start', () => {
      const onChange = vi.fn();
      render(<DateTimeRangeInput openOnFocus={false} onChange={onChange} />);
      const input = endInput();
      act(() => {
        input.focus();
      });
      fireEvent.keyDown(input, { key: 'ArrowUp' });
      const end = lastRange(onChange)[1]!;
      expect(end.getSeconds()).toBe(0);
      expect(end.getMilliseconds()).toBe(0);
    });

    it('keeps the seconds of now for an empty start with enableSeconds', () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date(2024, 5, 10, 15, 30, 42, 500));
      try {
        const onChange = vi.fn();
        render(
          <DateTimeRangeInput
            openOnFocus={false}
            enableSeconds
            onChange={onChange}
          />
        );
        const input = startInput();
        act(() => {
          input.focus();
        });
        fireEvent.keyDown(input, { key: 'ArrowUp' });
        const start = lastRange(onChange)[0]!;
        expect(start.getSeconds()).toBe(42);
        expect(start.getMilliseconds()).toBe(0);
      } finally {
        vi.useRealTimers();
      }
    });

    it('waits for the next digit before a typed start costs the end', () => {
      const onChange = vi.fn();
      render(
        <DateTimeRangeInput
          openOnFocus={false}
          defaultValue={[on(10, 15), on(10, 15)]}
          onChange={onChange}
        />
      );
      const input = startInput();
      act(() => {
        input.focus();
      });
      for (let i = 0; i < 4; i++)
        fireEvent.keyDown(input, { key: 'ArrowRight' });
      // 15:03 is past the end, and the minute may still become 30.
      fireEvent.keyDown(input, { key: '3' });
      expect(onChange).not.toHaveBeenCalled();
      fireEvent.keyDown(input, { key: '0' });
      expect(lastRange(onChange)).toEqual([on(10, 15, 30), null]);
    });

    it('refuses a pasted end before the start', () => {
      const onChange = vi.fn();
      render(<DateTimeRangeInput defaultValue={stay()} onChange={onChange} />);
      act(() => {
        fireEvent.paste(endInput(), {
          clipboardData: { getData: () => '2024-06-10 14:00' },
        });
      });
      expect(onChange).not.toHaveBeenCalled();
      act(() => {
        fireEvent.paste(endInput(), {
          clipboardData: { getData: () => '2024-06-10 15:00' },
        });
      });
      expect(lastRange(onChange)).toEqual([on(10, 15), on(10, 15)]);
    });

    it('clears the end when a pasted start passes it', () => {
      const onChange = vi.fn();
      render(<DateTimeRangeInput defaultValue={stay()} onChange={onChange} />);
      act(() => {
        fireEvent.paste(startInput(), {
          clipboardData: { getData: () => '2024-06-14 09:00' },
        });
      });
      expect(lastRange(onChange)).toEqual([on(14, 9), null]);
    });

    it('forgets a cleared end once focus leaves the start input', () => {
      const onChange = vi.fn();
      render(
        <DateTimeRangeInput
          openOnFocus={false}
          defaultValue={stay()}
          onChange={onChange}
        />
      );
      act(() => {
        startInput().focus();
        fireEvent.paste(startInput(), {
          clipboardData: { getData: () => '2024-06-14 09:00' },
        });
      });
      act(() => {
        fireEvent.blur(startInput());
      });
      act(() => {
        fireEvent.paste(startInput(), {
          clipboardData: { getData: () => '2024-06-10 09:00' },
        });
      });
      expect(lastRange(onChange)).toEqual([on(10, 9), null]);
    });

    it('forgets a held end when the app sets and clears another one', () => {
      const onChange = vi.fn();
      let setRange!: (next: DateTimeRangeValue) => void;
      function Controlled() {
        const [range, set] = React.useState<DateTimeRangeValue>(stay());
        setRange = set;
        return (
          <DateTimeRangeInput
            openOnFocus={false}
            mobileNative={false}
            value={range}
            onChange={next => {
              onChange(next);
              set(next);
            }}
          />
        );
      }
      render(<Controlled />);
      act(() => {
        startInput().focus();
        fireEvent.paste(startInput(), {
          clipboardData: { getData: () => '2024-06-14 09:00' },
        });
      });
      expect(lastRange(onChange)).toEqual([on(14, 9), null]);
      act(() => setRange([on(14, 9), on(15, 11)]));
      act(() => setRange([on(14, 9), null]));
      act(() => {
        fireEvent.paste(startInput(), {
          clipboardData: { getData: () => '2024-06-10 15:00' },
        });
      });
      expect(lastRange(onChange)).toEqual([on(10, 15), null]);
    });

    it('keeps a held end when the app leaves it cleared', () => {
      const onChange = vi.fn();
      function Controlled() {
        const [range, set] = React.useState<DateTimeRangeValue>(stay());
        return (
          <DateTimeRangeInput
            openOnFocus={false}
            mobileNative={false}
            value={range}
            onChange={next => {
              onChange(next);
              set(next);
            }}
          />
        );
      }
      render(<Controlled />);
      act(() => {
        startInput().focus();
        fireEvent.paste(startInput(), {
          clipboardData: { getData: () => '2024-06-14 09:00' },
        });
      });
      expect(lastRange(onChange)).toEqual([on(14, 9), null]);
      act(() => {
        fireEvent.paste(startInput(), {
          clipboardData: { getData: () => '2024-06-10 15:00' },
        });
      });
      expect(lastRange(onChange)).toEqual([on(10, 15), on(13, 11)]);
    });

    it('refuses a pasted day the caller disabled, a blocked time, and one out of bounds', () => {
      const onChange = vi.fn();
      render(
        <DateTimeRangeInput
          min={on(5)}
          max={on(25)}
          shouldDisableDate={d => d.getDate() === 15}
          unselectableDates={[on(16)]}
          unselectableTimes={d => d.getHours() === 3}
          onChange={onChange}
        />
      );
      for (const text of [
        '2024-06-15 10:00',
        '2024-06-16 10:00',
        '2024-06-17 03:00',
        '2024-06-26 10:00',
      ]) {
        act(() => {
          fireEvent.paste(startInput(), {
            clipboardData: { getData: () => text },
          });
        });
      }
      expect(onChange).not.toHaveBeenCalled();
    });

    it('refuses an end over a disabled day, and allows it with allowDisabledInRange', () => {
      const onChange = vi.fn();
      const props = {
        defaultValue: [on(10, 15), null] as DateTimeRangeValue,
        shouldDisableDate: (d: Date) => d.getDate() === 12,
        onChange,
      };
      const { unmount } = render(<DateTimeRangeInput {...props} />);
      const paste = () =>
        act(() => {
          fireEvent.paste(endInput(), {
            clipboardData: { getData: () => '2024-06-13 11:00' },
          });
        });
      paste();
      expect(onChange).not.toHaveBeenCalled();
      unmount();
      render(<DateTimeRangeInput {...props} allowDisabledInRange />);
      paste();
      expect(lastRange(onChange)).toEqual([on(10, 15), on(13, 11)]);
    });

    it('reads typed text through parse', () => {
      const onChange = vi.fn();
      render(
        <DateTimeRangeInput
          format={{ dateStyle: 'short', timeStyle: 'short' }}
          locale="en-US"
          parse={s => (s === 'opening' ? on(10, 9) : null)}
          onChange={onChange}
        />
      );
      fireEvent.change(startInput(), { target: { value: 'opening' } });
      fireEvent.blur(startInput());
      expect(lastRange(onChange)[0]).toEqual(on(10, 9));
      fireEvent.change(endInput(), { target: { value: '   ' } });
      fireEvent.blur(endInput());
      expect(lastRange(onChange)[1]).toBeNull();
    });

    it('reads free-form text in the default format when the format is Intl', () => {
      const onChange = vi.fn();
      render(
        <DateTimeRangeInput
          format={{ dateStyle: 'short', timeStyle: 'short' }}
          locale="en-US"
          onChange={onChange}
        />
      );
      fireEvent.change(startInput(), { target: { value: '2024-06-10 09:00' } });
      fireEvent.blur(startInput());
      expect(lastRange(onChange)[0]).toEqual(on(10, 9));
    });
  });

  describe('forms', () => {
    it('submits both ends as hidden date-times', () => {
      const { container } = render(
        <DateTimeRangeInput name="stay" form="f" defaultValue={stay()} />
      );
      const start = container.querySelector('input[name="stay[start]"]')!;
      expect(start).toHaveAttribute('type', 'hidden');
      expect(start).toHaveValue('2024-06-10T15:00');
      expect(start).toHaveAttribute('form', 'f');
      expect(container.querySelector('input[name="stay[end]"]')).toHaveValue(
        '2024-06-13T11:00'
      );
      expect(startInput()).not.toHaveAttribute('name');
    });

    it('submits seconds with enableSeconds, and an empty end as empty', () => {
      const { container } = render(
        <DateTimeRangeInput
          name="stay"
          enableSeconds
          defaultValue={[on(10, 15, 0, 7), null]}
        />
      );
      expect(container.querySelector('input[name="stay[start]"]')).toHaveValue(
        '2024-06-10T15:00:07'
      );
      expect(container.querySelector('input[name="stay[end]"]')).toHaveValue(
        ''
      );
    });

    it('takes startName and endName over name, and renders none without a name', () => {
      const { container, rerender } = render(
        <DateTimeRangeInput name="stay" startName="from" endName="to" />
      );
      expect(container.querySelector('input[name="from"]')).not.toBeNull();
      expect(container.querySelector('input[name="to"]')).not.toBeNull();
      rerender(<DateTimeRangeInput />);
      expect(container.querySelector('input[type="hidden"]')).toBeNull();
    });

    it('marks both inputs required', () => {
      render(<DateTimeRangeInput required />);
      expect(startInput()).toBeRequired();
      expect(endInput()).toBeRequired();
    });

    it('disables inside a disabled Fieldset-like ancestor through the prop', () => {
      render(<DateTimeRangeInput disabled defaultValue={stay()} name="s" />);
      expect(endInput()).toBeDisabled();
    });
  });

  describe('inline', () => {
    it('renders the calendar and the time buttons, with no inputs, Reset or Done', () => {
      const { container } = render(
        <DateTimeRangeInput
          inline
          label="Stay"
          name="stay"
          defaultValue={stay()}
          aria-invalid
        />
      );
      const group = screen.getByRole('group', { name: 'Stay' });
      expect(group).toHaveAttribute('aria-invalid', 'true');
      expect(screen.queryByRole('combobox')).toBeNull();
      expect(screen.getByRole('grid')).toBeTruthy();
      expect(timeButton('Start time')).toBeTruthy();
      expect(screen.queryByRole('button', { name: 'Reset' })).toBeNull();
      expect(screen.queryByRole('button', { name: 'Done' })).toBeNull();
      expect(container.querySelector('input[name="stay[start]"]')).toHaveValue(
        '2024-06-10T15:00'
      );
    });

    it('picks a range and calls the caller focus handlers', () => {
      const onChange = vi.fn();
      const onFocus = vi.fn();
      render(
        <DateTimeRangeInput
          inline
          defaultValue={stay()}
          onChange={onChange}
          onFocus={onFocus}
        />
      );
      act(() => {
        cell(10).focus();
      });
      expect(onFocus).toHaveBeenCalled();
      pick(18);
      pick(21);
      expect(lastRange(onChange)).toEqual([on(18, 15), on(21, 11)]);
    });
  });

  describe('native inputs', () => {
    const nativeStart = () =>
      screen.getByLabelText('Start date') as HTMLInputElement;
    const nativeEnd = () =>
      screen.getByLabelText('End date') as HTMLInputElement;

    it('renders two datetime-local inputs with a separator', () => {
      const { container } = render(
        <DateTimeRangeInput
          mobileNative
          id="stay"
          name="stay"
          required
          defaultValue={stay()}
        />
      );
      expect(nativeStart()).toHaveAttribute('type', 'datetime-local');
      expect(nativeStart()).toHaveValue('2024-06-10T15:00');
      expect(nativeStart()).toHaveAttribute('id', 'stay');
      expect(nativeStart()).toBeRequired();
      expect(nativeEnd()).toHaveValue('2024-06-13T11:00');
      expect(nativeEnd()).toHaveAttribute('id', 'stay-end');
      expect(
        container.querySelector('.daterangeinput-separator')
      ).not.toBeNull();
      expect(screen.getByRole('group')).toBeTruthy();
      expect(container.querySelector('input[name="stay[start]"]')).toHaveValue(
        '2024-06-10T15:00'
      );
    });

    it('bounds the start by min and max and the end by the start', () => {
      const { rerender } = render(
        <DateTimeRangeInput
          mobileNative
          min={on(5, 8)}
          max={on(25, 20)}
          incrementMinutes={15}
          defaultValue={[on(10, 9), null]}
        />
      );
      expect(nativeStart()).toHaveAttribute('min', '2024-06-05T08:00');
      expect(nativeStart()).toHaveAttribute('max', '2024-06-25T20:00');
      expect(nativeStart()).toHaveAttribute('step', '900');
      expect(nativeEnd()).toHaveAttribute('min', '2024-06-10T09:00');
      rerender(
        <DateTimeRangeInput
          key="seconds"
          mobileNative
          enableSeconds
          incrementSeconds={10}
          min={on(5, 8)}
        />
      );
      expect(nativeEnd()).toHaveAttribute('min', '2024-06-05T08:00:00');
      expect(nativeEnd()).toHaveAttribute('step', '10');
      expect(nativeEnd()).not.toHaveAttribute('max');
      rerender(<DateTimeRangeInput mobileNative />);
      expect(nativeStart()).not.toHaveAttribute('min');
    });

    it('commits a change, clears on empty, and holds it to the rules of typing', () => {
      const onChange = vi.fn();
      render(
        <DateTimeRangeInput
          mobileNative
          defaultValue={stay()}
          max={on(25)}
          unselectableTimes={d => d.getHours() === 3}
          onChange={onChange}
        />
      );
      fireEvent.change(nativeEnd(), { target: { value: '2024-06-10T14:00' } });
      fireEvent.change(nativeEnd(), { target: { value: '2024-06-26T10:00' } });
      fireEvent.change(nativeStart(), {
        target: { value: '2024-06-09T03:00' },
      });
      expect(onChange).not.toHaveBeenCalled();
      fireEvent.change(nativeEnd(), { target: { value: '2024-06-12T10:00' } });
      expect(lastRange(onChange)).toEqual([on(10, 15), on(12, 10)]);
      fireEvent.change(nativeStart(), {
        target: { value: '2024-06-12T12:00' },
      });
      expect(lastRange(onChange)).toEqual([on(12, 12), null]);
      fireEvent.blur(nativeStart());
      fireEvent.change(nativeStart(), { target: { value: '' } });
      expect(lastRange(onChange)).toEqual([null, null]);
    });

    it('calls the caller focus handlers and carries aria-invalid', () => {
      const onFocus = vi.fn();
      render(
        <DateTimeRangeInput mobileNative onFocus={onFocus} aria-invalid />
      );
      act(() => {
        nativeEnd().focus();
      });
      expect(onFocus).toHaveBeenCalled();
      expect(nativeEnd()).toHaveAttribute('aria-invalid', 'true');
    });

    it('is the default on a small touch device, with taller wheels left to the popover', () => {
      stubMatchMedia(() => true);
      render(<DateTimeRangeInput defaultValue={stay()} />);
      expect(nativeStart()).toHaveAttribute('type', 'datetime-local');
    });

    it('keeps the calendar on a small viewport with mobileNative off', () => {
      stubMatchMedia(() => true);
      render(<DateTimeRangeInput mobileNative={false} defaultValue={stay()} />);
      open();
      expect(openWheels('Start time').length).toBeGreaterThan(0);
    });
  });

  describe('context-aware wrapping', () => {
    it('renders no Control of its own inside one', () => {
      const { container } = render(
        <Field>
          <Control>
            <DateTimeRangeInput />
          </Control>
        </Field>
      );
      expect(container.querySelectorAll('.control')).toHaveLength(1);
      expect(container.querySelectorAll('.field')).toHaveLength(1);
    });

    it('lays out horizontally with its own Field, and passes Control props through', () => {
      const { container } = render(
        <DateTimeRangeInput
          label="Stay"
          horizontal
          isExpanded
          controlClassName="mine"
          fieldClassName="row"
        />
      );
      expect(container.querySelector('.field')).toHaveClass(
        'is-horizontal',
        'row'
      );
      expect(container.querySelector('.control')).toHaveClass(
        'is-expanded',
        'mine'
      );
    });

    it('shows a calendar icon by default, and none inline', () => {
      const { container, rerender } = render(<DateTimeRangeInput />);
      expect(container.querySelector('.icon.is-left')).not.toBeNull();
      rerender(<DateTimeRangeInput inline />);
      expect(container.querySelector('.icon.is-left')).toBeNull();
    });
  });
});
