import type { Mock } from 'vitest';
import React from 'react';
import { render, fireEvent, act, screen, within } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { TimeRangeInput } from '../TimeRangeInput';
import { TimeRangeInputBase, type TimeRangeValue } from '../TimeRangeInputBase';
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

/** A time on 10 June 2024. */
const at = (hours: number, minutes = 0, seconds = 0) =>
  new Date(2024, 5, 10, hours, minutes, seconds);
/** The same time a day later. */
const nextDayAt = (hours: number, minutes = 0) =>
  new Date(2024, 5, 11, hours, minutes);

const startInput = () =>
  screen.getByRole('combobox', { name: 'Start time' }) as HTMLInputElement;
const endInput = () =>
  screen.getByRole('combobox', { name: 'End time' }) as HTMLInputElement;
const launcher = () =>
  screen.getByRole('button', { name: 'Choose time range' });

/** One end's wheels, by the name of its group. */
const wheels = (end: 'Start time' | 'End time') =>
  within(screen.getByRole('group', { name: end })).getAllByRole('spinbutton');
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
const lastRange = (handler: Mock): TimeRangeValue =>
  handler.mock.calls[handler.mock.calls.length - 1][0];

const open = () => {
  act(() => {
    fireEvent.click(launcher());
  });
};

describe('TimeRangeInput', () => {
  describe('rendering', () => {
    it('renders two named inputs in one Bulma input, with a separator', () => {
      const { container } = render(<TimeRangeInput />);
      const field = container.querySelector('.daterangeinput-field')!;
      expect(field).toHaveClass('input');
      expect(field).toContainElement(startInput());
      expect(field).toContainElement(endInput());
      expect(startInput()).not.toHaveClass('input');
      const separator = container.querySelector('.daterangeinput-separator')!;
      expect(separator).toHaveTextContent('–');
      expect(separator).toHaveAttribute('aria-hidden', 'true');
    });

    it('is a group inside a Field and a Control with a clock icon', () => {
      const { container } = render(<TimeRangeInput />);
      const root = container.querySelector('.timerangeinput')!;
      expect(root).toHaveAttribute('role', 'group');
      // The range field's variables, and the launcher's place.
      expect(root).toHaveClass('daterangeinput', 'timeinput-container');
      expect(root.parentElement).toHaveClass('control', 'has-icons-left');
      expect(container.querySelector('.icon.is-left')).not.toBeNull();
    });

    it('gives each input combobox semantics for the popover', () => {
      render(<TimeRangeInput id="hours" />);
      for (const input of [startInput(), endInput()]) {
        expect(input).toHaveAttribute('aria-haspopup', 'dialog');
        expect(input).toHaveAttribute('aria-expanded', 'false');
        expect(input).toHaveAttribute('aria-controls', 'hours-popover');
        expect(input).toHaveAttribute('autocomplete', 'off');
      }
      expect(startInput()).toHaveAttribute('id', 'hours');
      expect(endInput()).toHaveAttribute('id', 'hours-end');
    });

    it('carries color, size, rounded and disabled on the field', () => {
      const { container } = render(
        <TimeRangeInput color="danger" size="small" isRounded disabled />
      );
      expect(container.querySelector('.daterangeinput-field')).toHaveClass(
        'is-danger',
        'is-small',
        'is-rounded',
        'is-disabled'
      );
      expect(startInput()).toBeDisabled();
      expect(endInput()).toBeDisabled();
      expect(launcher()).toBeDisabled();
    });

    it('puts helper props and className on the root', () => {
      const { container } = render(
        <TimeRangeInputBase m="2" className="custom" data-testid="root" />
      );
      expect(screen.getByTestId('root')).toHaveClass('m-2', 'custom');
      expect(container.firstElementChild).toBe(screen.getByTestId('root'));
    });

    it('takes its words from labels', () => {
      const { container } = render(
        <TimeRangeInput
          labels={{
            timeRangeStart: 'Ouverture',
            timeRangeEnd: 'Fermeture',
            rangeSeparator: 'à',
            chooseTimeRange: 'Choisir',
          }}
        />
      );
      expect(screen.getByRole('combobox', { name: 'Ouverture' })).toBeTruthy();
      expect(screen.getByRole('combobox', { name: 'Fermeture' })).toBeTruthy();
      expect(
        container.querySelector('.daterangeinput-separator')
      ).toHaveTextContent('à');
      fireEvent.click(screen.getByRole('button', { name: 'Choisir' }));
      expect(screen.getByRole('dialog', { name: 'Choisir' })).toBeTruthy();
      expect(screen.getByRole('group', { name: 'Ouverture' })).toBeTruthy();
      expect(screen.getByRole('group', { name: 'Fermeture' })).toBeTruthy();
    });

    it('shows the placeholder in both inputs', () => {
      render(<TimeRangeInput placeholder="HH:mm" />);
      expect(startInput()).toHaveAttribute('placeholder', 'HH:mm');
      expect(endInput()).toHaveAttribute('placeholder', 'HH:mm');
    });

    it('prefixes every class under a ConfigProvider classPrefix', () => {
      const { container } = render(
        <ConfigProvider classPrefix="bestax-">
          <TimeRangeInput color="link" defaultValue={[at(9), at(17)]} inline />
          <TimeRangeInput />
        </ConfigProvider>
      );
      open();
      const classes = Array.from(
        new Set(
          Array.from(document.body.querySelectorAll('[class]')).flatMap(el =>
            Array.from(el.classList)
          )
        )
      );
      // The icons' glyph classes are the icon library's own.
      expect(
        classes.filter(c => !c.startsWith('bestax-') && !c.startsWith('fa'))
      ).toEqual([]);
      for (const name of [
        'timerangeinput',
        'timerangeinput-panel',
        'timerangeinput-ends',
        'timerangeinput-end',
        'timerangeinput-heading',
        'daterangeinput-field',
        'timeinput-trigger',
      ]) {
        expect(classes).toContain(`bestax-${name}`);
      }
      expect(container.querySelector('.timerangeinput')).toBeNull();
    });

    it('forwards its ref to the start input', () => {
      const ref = React.createRef<HTMLInputElement>();
      render(<TimeRangeInput ref={ref} />);
      expect(ref.current).toBe(startInput());
    });

    it('renders on the server', () => {
      const html = renderToStaticMarkup(
        <TimeRangeInput label="Hours" defaultValue={[at(9), at(17)]} />
      );
      expect(html).toContain('value="09:00"');
      expect(html).toContain('value="17:00"');
    });

    it('carries its own locale and direction inside a LocaleProvider', () => {
      const { container } = render(
        <LocaleProvider locale="ar-EG">
          <TimeRangeInput inline aria-label="Hours" locale="fr" />
        </LocaleProvider>
      );
      expect(container.querySelector('.timerangeinput')).toHaveAttribute(
        'lang',
        'fr'
      );
    });
  });

  describe('label', () => {
    it('names the group, not either input', () => {
      render(<TimeRangeInput label="Opening hours" />);
      expect(screen.getByRole('group', { name: 'Opening hours' })).toHaveClass(
        'timerangeinput'
      );
      expect(startInput()).toHaveAccessibleName('Start time');
    });

    it('names an inline picker too', () => {
      render(<TimeRangeInput inline label="Opening hours" />);
      expect(screen.getByRole('group', { name: 'Opening hours' })).toHaveClass(
        'timerangeinput'
      );
    });

    it("takes a labeled Field's label when composed by hand", () => {
      render(
        <Field label="Opening hours">
          <Control>
            <TimeRangeInputBase />
          </Control>
        </Field>
      );
      expect(screen.getByRole('group', { name: 'Opening hours' })).toHaveClass(
        'timerangeinput'
      );
    });

    it('leaves the group to a name the caller gave it', () => {
      render(
        <Field label="Opening hours">
          <TimeRangeInputBase aria-label="Shift" />
        </Field>
      );
      expect(screen.getByRole('group', { name: 'Shift' })).toBeTruthy();
    });

    it('renders a message that describes the group', () => {
      render(
        <TimeRangeInput
          label="Opening hours"
          message="Local time"
          messageColor="info"
        />
      );
      expect(screen.getByText('Local time')).toHaveClass('help', 'is-info');
      expect(screen.getByRole('group')).toHaveAccessibleDescription(
        'Local time'
      );
    });
  });

  describe('value', () => {
    it('shows a default range in the two inputs', () => {
      render(<TimeRangeInput defaultValue={[at(9), at(17, 30)]} />);
      expect(startInput()).toHaveValue('09:00');
      expect(endInput()).toHaveValue('17:30');
    });

    it('follows a controlled range and waits for it back', () => {
      const onChange = vi.fn();
      const { rerender } = render(
        <TimeRangeInput
          value={[at(9), at(17)]}
          onChange={onChange}
          openOnFocus={false}
        />
      );
      typeInto(startInput(), '10');
      expect(lastRange(onChange)).toEqual([at(10), at(17)]);
      expect(lastRange(onChange)[0]).not.toBe(lastRange(onChange)[1]);
      rerender(
        <TimeRangeInput
          value={[at(8), at(12)]}
          onChange={onChange}
          openOnFocus={false}
        />
      );
      expect(startInput()).toHaveValue('08:00');
      expect(endInput()).toHaveValue('12:00');
    });

    it('follows hourFormat and enableSeconds in its default format', () => {
      const { rerender } = render(
        <TimeRangeInput hourFormat="12" defaultValue={[at(9), at(17, 5)]} />
      );
      expect(startInput()).toHaveValue('09:00 AM');
      expect(endInput()).toHaveValue('05:05 PM');
      rerender(
        <TimeRangeInput
          hourFormat="12"
          enableSeconds
          defaultValue={[at(9), at(17, 5)]}
        />
      );
      expect(endInput()).toHaveValue('05:05:00 PM');
      rerender(
        <TimeRangeInput enableSeconds defaultValue={[at(9), at(17, 5)]} />
      );
      expect(endInput()).toHaveValue('17:05:00');
    });

    it('takes a format, whose hour cycle the wheels follow', () => {
      render(<TimeRangeInput format="h:mm A" defaultValue={[at(9), at(17)]} />);
      expect(endInput()).toHaveValue('5:00 PM');
      open();
      // Hours, minutes and AM/PM.
      expect(wheels('Start time')).toHaveLength(3);
    });

    it('formats with Intl options and the locale', () => {
      render(
        <TimeRangeInput
          format={{ hour: '2-digit', minute: '2-digit', hour12: false }}
          locale="en-GB"
          defaultValue={[at(9), at(17)]}
        />
      );
      expect(startInput()).toHaveValue('09:00');
    });
  });

  describe('the wheels', () => {
    it('shows a set per end in one dialog, each a named group', () => {
      render(<TimeRangeInput id="hours" defaultValue={[at(9), at(17)]} />);
      open();
      const dialog = screen.getByRole('dialog', { name: 'Choose time range' });
      expect(dialog).toHaveAttribute('id', 'hours-popover');
      expect(wheels('Start time')[0]).toHaveAttribute('aria-valuenow', '9');
      expect(wheels('End time')[0]).toHaveAttribute('aria-valuenow', '17');
      expect(dialog.querySelector('#hours-popover-start')).not.toBeNull();
      expect(dialog.querySelector('#hours-popover-end')).not.toBeNull();
    });

    it('commits each end as its wheels turn', () => {
      const onChange = vi.fn();
      render(
        <TimeRangeInput defaultValue={[at(9), at(17)]} onChange={onChange} />
      );
      open();
      turn(wheels('Start time')[0], 'ArrowUp');
      expect(lastRange(onChange)).toEqual([at(10), at(17)]);
      turn(wheels('End time')[1], 'ArrowUp');
      expect(lastRange(onChange)).toEqual([at(10), at(17, 1)]);
      expect(endInput()).toHaveValue('17:01');
    });

    it('starts an empty start from today, at the whole minute', () => {
      const onChange = vi.fn();
      render(<TimeRangeInput onChange={onChange} />);
      open();
      turn(wheels('Start time')[0], 'ArrowUp');
      const [start, end] = lastRange(onChange);
      const now = new Date();
      expect(start!.getHours()).toBe(1);
      expect(start!.getSeconds()).toBe(0);
      expect(start!.getMilliseconds()).toBe(0);
      expect(start!.getDate()).toBe(now.getDate());
      expect(end).toBeNull();
    });

    it("rests an empty end's wheels on the start and starts it from there", () => {
      const onChange = vi.fn();
      render(
        <TimeRangeInput defaultValue={[at(9, 30), null]} onChange={onChange} />
      );
      open();
      expect(wheels('End time')[0]).toHaveAttribute('aria-valuenow', '9');
      expect(wheels('End time')[1]).toHaveAttribute('aria-valuenow', '30');
      turn(wheels('End time')[0], 'ArrowUp');
      expect(lastRange(onChange)).toEqual([at(9, 30), at(10, 30)]);
    });

    it('keeps the end from turning to before the start', () => {
      const onChange = vi.fn();
      render(
        <TimeRangeInput defaultValue={[at(9), at(9)]} onChange={onChange} />
      );
      open();
      turn(wheels('End time')[0], 'ArrowDown');
      // 08:00 is before the start, so the wheel skips on to a time that
      // isn't, or stays: either way the end never lands before 09:00.
      for (const [range] of onChange.mock.calls) {
        expect(range[1].getHours()).toBeGreaterThanOrEqual(9);
      }
      expect(endInput()).not.toHaveValue('08:00');
    });

    it('clears the end when the start turns past it', () => {
      const onChange = vi.fn();
      render(
        <TimeRangeInput defaultValue={[at(9), at(9, 30)]} onChange={onChange} />
      );
      open();
      turn(wheels('Start time')[0], 'ArrowUp');
      expect(lastRange(onChange)).toEqual([at(10), null]);
      expect(endInput()).toHaveValue('');
    });

    it('lets the end come before the start with allowOvernight', () => {
      const onChange = vi.fn();
      render(
        <TimeRangeInput
          allowOvernight
          defaultValue={[at(22), at(23)]}
          onChange={onChange}
        />
      );
      open();
      turn(wheels('End time')[0], 'ArrowUp');
      expect(lastRange(onChange)).toEqual([at(22), at(0)]);
      turn(wheels('Start time')[0], 'ArrowUp');
      expect(lastRange(onChange)).toEqual([at(23), at(0)]);
    });

    it('skips unselectable times on both sets', () => {
      const onChange = vi.fn();
      const lunch = (d: Date) => d.getHours() === 12;
      render(
        <TimeRangeInput
          defaultValue={[at(11), at(11)]}
          unselectableTimes={lunch}
          onChange={onChange}
        />
      );
      open();
      turn(wheels('End time')[0], 'ArrowUp');
      expect(lastRange(onChange)).toEqual([at(11), at(13)]);
      turn(wheels('Start time')[0], 'ArrowUp');
      expect(lastRange(onChange)).toEqual([at(13), at(13)]);
    });

    it('refuses a turn out of min and max', () => {
      const onChange = vi.fn();
      render(
        <TimeRangeInput
          defaultValue={[at(9), at(17)]}
          min={at(9)}
          max={at(17)}
          onChange={onChange}
        />
      );
      open();
      turn(wheels('Start time')[0], 'ArrowDown');
      turn(wheels('End time')[0], 'ArrowUp');
      expect(onChange).not.toHaveBeenCalled();
    });

    it('steps by the increments and shows seconds when asked', () => {
      const onChange = vi.fn();
      render(
        <TimeRangeInput
          enableSeconds
          incrementHours={2}
          incrementMinutes={15}
          incrementSeconds={30}
          defaultValue={[at(8), at(10)]}
          onChange={onChange}
        />
      );
      open();
      const [hours, minutes, seconds] = wheels('Start time');
      turn(hours, 'ArrowUp');
      turn(minutes, 'ArrowUp');
      turn(seconds, 'ArrowUp');
      expect(lastRange(onChange)).toEqual([at(10, 15, 30), null]);
    });

    it('orders the ends to the minute without seconds, and to the second with', () => {
      const onChange = vi.fn();
      const { rerender } = render(
        <TimeRangeInput
          openOnFocus={false}
          defaultValue={[at(9, 0, 40), at(9, 30, 10)]}
          onChange={onChange}
        />
      );
      // 09:30:40 to 09:30:10 is in order to the minute.
      typeInto(startInput(), '0930');
      expect(lastRange(onChange)).toEqual([at(9, 30, 40), at(9, 30, 10)]);
      rerender(
        <TimeRangeInput
          enableSeconds
          openOnFocus={false}
          value={[at(9, 0, 40), at(9, 30, 10)]}
          onChange={onChange}
        />
      );
      act(() => {
        startInput().blur();
      });
      typeInto(startInput(), '0930');
      expect(lastRange(onChange)).toEqual([at(9, 30, 40), null]);
    });

    it('turns nothing while read-only', () => {
      const onChange = vi.fn();
      const { rerender } = render(
        <TimeRangeInput
          inline
          defaultValue={[at(9), at(17)]}
          onChange={onChange}
        />
      );
      const hours = wheels('Start time')[0];
      rerender(
        <TimeRangeInput
          inline
          readOnly
          defaultValue={[at(9), at(17)]}
          onChange={onChange}
        />
      );
      expect(hours).toHaveAttribute('aria-readonly', 'true');
      turn(hours, 'ArrowUp');
      expect(onChange).not.toHaveBeenCalled();
    });

    it('commits nothing from a drag already under way when readOnly turns on', () => {
      const onChange = vi.fn();
      const { rerender } = render(
        <TimeRangeInput
          inline
          defaultValue={[at(9), at(17)]}
          onChange={onChange}
        />
      );
      const hours = wheels('Start time')[0];
      // jsdom has no pointer capture, which a drag takes as it starts.
      hours.setPointerCapture = vi.fn();
      hours.releasePointerCapture = vi.fn();
      fireEvent.pointerDown(hours, { pointerId: 1, clientY: 200 });
      rerender(
        <TimeRangeInput
          inline
          readOnly
          defaultValue={[at(9), at(17)]}
          onChange={onChange}
        />
      );
      fireEvent.pointerMove(hours, { pointerId: 1, clientY: 168 });
      expect(onChange).not.toHaveBeenCalled();
    });

    it('rests the wheels of an empty range on midnight, seconds too', () => {
      render(<TimeRangeInput inline enableSeconds />);
      for (const wheel of screen.getAllByRole('spinbutton')) {
        expect(wheel).toHaveAttribute('aria-valuenow', '0');
      }
    });

    it('carries the color and size to both sets', () => {
      render(<TimeRangeInput inline color="success" size="large" />);
      const sets = document.querySelectorAll('.timeinput.is-success.is-large');
      expect(sets).toHaveLength(2);
    });

    it('plays the audio tick under haptics only where nothing vibrates', () => {
      // jsdom has no navigator.vibrate, so haptics routes to the audio tick;
      // it has no AudioContext either, so the tick is a no-op that must not
      // throw as a wheel turns.
      render(<TimeRangeInput inline haptics defaultValue={[at(9), at(17)]} />);
      turn(wheels('Start time')[0], 'ArrowUp');
      expect(wheels('Start time')[0]).toHaveAttribute('aria-valuenow', '10');
    });

    it("gives the end back when the start's wheel comes back to before it", () => {
      const onChange = vi.fn();
      render(
        <TimeRangeInput defaultValue={[at(16), at(17)]} onChange={onChange} />
      );
      open();
      const hours = wheels('Start time')[0];
      // On its way somewhere the wheel passes the end, which clears it.
      turn(hours, 'ArrowUp');
      turn(hours, 'ArrowUp');
      expect(lastRange(onChange)).toEqual([at(18), null]);
      turn(hours, 'ArrowDown');
      turn(hours, 'ArrowDown');
      turn(hours, 'ArrowDown');
      expect(lastRange(onChange)).toEqual([at(15), at(17)]);
      expect(endInput()).toHaveValue('17:00');
    });

    it('gives the end back after turns of several steps at once', () => {
      const onChange = vi.fn();
      render(
        <TimeRangeInput defaultValue={[at(10), at(11)]} onChange={onChange} />
      );
      open();
      const hours = wheels('Start time')[0];
      // Each event crosses two steps, and reports both before a render.
      const wheel = (deltaY: number) =>
        act(() => {
          fireEvent.wheel(hours, { deltaY });
        });
      wheel(120);
      wheel(120);
      expect(lastRange(onChange)).toEqual([at(14), null]);
      wheel(-120);
      wheel(-120);
      expect(lastRange(onChange)).toEqual([at(10), at(11)]);
    });

    it('gives back no held end the bounds have since ruled out', () => {
      const onChange = vi.fn();
      const props = {
        hourFormat: '12' as const,
        openOnFocus: false,
        defaultValue: [at(14), at(15)] as TimeRangeValue,
        onChange,
      };
      const { rerender } = render(<TimeRangeInput {...props} />);
      typeInto(startInput(), '1100');
      expect(lastRange(onChange)).toEqual([at(23), null]);
      // While the end is held, 3:00 PM stops being a time the picker takes.
      rerender(<TimeRangeInput {...props} max={at(14, 30)} />);
      fireEvent.keyDown(startInput(), { key: 'a' });
      expect(lastRange(onChange)).toEqual([at(11), null]);
    });

    it('gives back no held end unselectableTimes has since blocked', () => {
      const onChange = vi.fn();
      const { rerender } = render(
        <TimeRangeInput defaultValue={[at(16), at(17)]} onChange={onChange} />
      );
      open();
      const hours = () => wheels('Start time')[0];
      turn(hours(), 'ArrowUp');
      turn(hours(), 'ArrowUp');
      rerender(
        <TimeRangeInput
          defaultValue={[at(16), at(17)]}
          unselectableTimes={d => d.getHours() === 17}
          onChange={onChange}
        />
      );
      // The wheel steps over 17:00, which is blocked for the start too.
      turn(hours(), 'ArrowDown');
      turn(hours(), 'ArrowDown');
      expect(lastRange(onChange)).toEqual([at(15), null]);
    });

    // The wheels ask about a time on today's date, and the range here is on
    // another: a rule that reads the date has to be asked about that one.
    describe("with times blocked on the range's own date", () => {
      const blockedOnThe10th = (hour: number) => (d: Date) =>
        d.getDate() === 10 && d.getHours() === hour;
      const item = (wheel: HTMLElement, text: string) =>
        Array.from(
          wheel.querySelectorAll<HTMLButtonElement>('.timeinput-wheel-item')
        ).find(el => el.textContent === text)!;

      it('steps the start past one, and dims it', () => {
        const onChange = vi.fn();
        render(
          <TimeRangeInput
            inline
            defaultValue={[at(9), at(17)]}
            unselectableTimes={blockedOnThe10th(10)}
            onChange={onChange}
          />
        );
        const hours = wheels('Start time')[0];
        expect(item(hours, '10')).toBeDisabled();
        expect(item(hours, '11')).not.toBeDisabled();
        turn(hours, 'ArrowUp');
        expect(lastRange(onChange)).toEqual([at(11), at(17)]);
      });

      it('steps the end past one, and dims it', () => {
        const onChange = vi.fn();
        render(
          <TimeRangeInput
            inline
            defaultValue={[at(9), at(17)]}
            unselectableTimes={blockedOnThe10th(16)}
            onChange={onChange}
          />
        );
        const hours = wheels('End time')[0];
        expect(item(hours, '16')).toBeDisabled();
        turn(hours, 'ArrowDown');
        expect(lastRange(onChange)).toEqual([at(9), at(15)]);
      });

      it("asks for an empty end on the start's date, which it takes", () => {
        const onChange = vi.fn();
        render(
          <TimeRangeInput
            inline
            defaultValue={[at(9), null]}
            unselectableTimes={blockedOnThe10th(10)}
            onChange={onChange}
          />
        );
        const hours = wheels('End time')[0];
        expect(item(hours, '10')).toBeDisabled();
        turn(hours, 'ArrowUp');
        expect(lastRange(onChange)).toEqual([at(9), at(11)]);
      });

      it('dims nothing for a rule about every other date, today included', () => {
        const onChange = vi.fn();
        render(
          <TimeRangeInput
            inline
            defaultValue={[at(9), at(17)]}
            unselectableTimes={d => d.getDate() !== 10 && d.getHours() === 10}
            onChange={onChange}
          />
        );
        const hours = wheels('Start time')[0];
        expect(item(hours, '10')).not.toBeDisabled();
        turn(hours, 'ArrowUp');
        expect(lastRange(onChange)).toEqual([at(10), at(17)]);
      });
    });

    it('commits nothing from a drag already under way when disabled turns on', () => {
      const onChange = vi.fn();
      const { rerender } = render(
        <TimeRangeInput
          inline
          defaultValue={[at(9), at(17)]}
          onChange={onChange}
        />
      );
      const hours = wheels('Start time')[0];
      hours.setPointerCapture = vi.fn();
      hours.releasePointerCapture = vi.fn();
      fireEvent.pointerDown(hours, { pointerId: 1, clientY: 200 });
      rerender(
        <TimeRangeInput
          inline
          disabled
          defaultValue={[at(9), at(17)]}
          onChange={onChange}
        />
      );
      fireEvent.pointerMove(hours, { pointerId: 1, clientY: 168 });
      expect(onChange).not.toHaveBeenCalled();
    });

    it('forgets an end the start passed once the popover closes', () => {
      const onChange = vi.fn();
      render(
        <TimeRangeInput defaultValue={[at(16), at(17)]} onChange={onChange} />
      );
      open();
      turn(wheels('Start time')[0], 'ArrowUp');
      turn(wheels('Start time')[0], 'ArrowUp');
      act(() => {
        fireEvent.click(screen.getByRole('button', { name: 'OK' }));
      });
      open();
      turn(wheels('Start time')[0], 'ArrowDown');
      turn(wheels('Start time')[0], 'ArrowDown');
      expect(lastRange(onChange)).toEqual([at(16), null]);
    });

    it('forgets an end the start passed once another end is set', () => {
      const onChange = vi.fn();
      render(
        <TimeRangeInput defaultValue={[at(16), at(17)]} onChange={onChange} />
      );
      open();
      turn(wheels('Start time')[0], 'ArrowUp');
      turn(wheels('Start time')[0], 'ArrowUp');
      turn(wheels('End time')[0], 'ArrowUp');
      expect(lastRange(onChange)).toEqual([at(18), at(19)]);
      turn(wheels('Start time')[0], 'ArrowDown');
      expect(lastRange(onChange)).toEqual([at(17), at(19)]);
    });

    it('sends a wheel back from a turn out of min and max', () => {
      render(
        <TimeRangeInput
          min={at(8)}
          max={at(20)}
          defaultValue={[at(8), at(17)]}
        />
      );
      open();
      const hours = wheels('Start time')[0];
      turn(hours, 'ArrowDown');
      expect(hours).toHaveAttribute('aria-valuenow', '8');
      expect(startInput()).toHaveValue('08:00');
    });

    it('forgets an end the start passed once focus leaves its wheels', () => {
      const onChange = vi.fn();
      render(
        <TimeRangeInput
          inline
          defaultValue={[at(16), at(17)]}
          onChange={onChange}
        />
      );
      const [hours, minutes] = wheels('Start time');
      turn(hours, 'ArrowUp');
      turn(hours, 'ArrowUp');
      // From one of the start's wheels to the other is still the start.
      fireEvent.blur(hours, { relatedTarget: minutes });
      turn(hours, 'ArrowDown');
      turn(hours, 'ArrowDown');
      expect(lastRange(onChange)).toEqual([at(16), at(17)]);
      turn(hours, 'ArrowUp');
      turn(hours, 'ArrowUp');
      fireEvent.blur(hours, { relatedTarget: wheels('End time')[0] });
      turn(hours, 'ArrowDown');
      turn(hours, 'ArrowDown');
      expect(lastRange(onChange)).toEqual([at(16), null]);
    });

    it('brings no end back to a start set from outside', () => {
      const onChange = vi.fn();
      const { rerender } = render(
        <TimeRangeInput inline value={[at(17), at(17)]} onChange={onChange} />
      );
      turn(wheels('Start time')[0], 'ArrowUp');
      expect(lastRange(onChange)).toEqual([at(18), null]);
      rerender(
        <TimeRangeInput inline value={[at(18), null]} onChange={onChange} />
      );
      // Another range arrives, with no end of its own.
      rerender(
        <TimeRangeInput inline value={[at(12), null]} onChange={onChange} />
      );
      turn(wheels('Start time')[0], 'ArrowDown');
      expect(lastRange(onChange)).toEqual([at(11), null]);
    });

    it("sends the end's AM/PM wheel back from the half of the day before the start", () => {
      const onChange = vi.fn();
      render(
        <TimeRangeInput
          hourFormat="12"
          defaultValue={[at(9), at(17)]}
          onChange={onChange}
        />
      );
      open();
      const ampm = wheels('End time')[2];
      expect(ampm).toHaveAttribute('aria-valuetext', 'PM');
      // 5:00 AM is before the start, so the turn commits nothing and the
      // wheel goes back to the half the end is in.
      turn(ampm, 'ArrowDown');
      expect(onChange).not.toHaveBeenCalled();
      expect(ampm).toHaveAttribute('aria-valuetext', 'PM');
      expect(endInput()).toHaveValue('05:00 PM');
      // The half it can't take is dimmed, as a blocked hour is.
      const am = Array.from(ampm.querySelectorAll('button')).filter(
        b => b.textContent === 'AM'
      );
      expect(am.length).toBeGreaterThan(0);
      am.forEach(b => expect(b).toBeDisabled());
    });

    it("keeps the end's minutes on their step as they skip the start's", () => {
      const onChange = vi.fn();
      render(
        <TimeRangeInput
          incrementMinutes={15}
          defaultValue={[at(10, 15), at(10, 45)]}
          onChange={onChange}
        />
      );
      open();
      const minutes = wheels('End time')[1];
      // Up from 45 wraps to 00, and 10:00 is before the start.
      turn(minutes, 'ArrowUp');
      for (const [range] of onChange.mock.calls) {
        expect(range[1].getMinutes() % 15).toBe(0);
        expect(range[1].getTime()).toBeGreaterThanOrEqual(at(10, 15).getTime());
      }
      // The wheel shows the minute the end holds.
      const end = endInput().value;
      expect(minutes).toHaveAttribute('aria-valuetext', end.slice(3));
    });
  });

  describe('the footer', () => {
    it('closes on OK and keeps the range', () => {
      const onChange = vi.fn();
      const onClose = vi.fn();
      render(
        <TimeRangeInput
          defaultValue={[at(9), at(17)]}
          onChange={onChange}
          onClose={onClose}
        />
      );
      open();
      turn(wheels('Start time')[0], 'ArrowUp');
      act(() => {
        fireEvent.click(screen.getByRole('button', { name: 'OK' }));
      });
      expect(screen.queryByRole('dialog')).toBeNull();
      expect(onClose).toHaveBeenCalledTimes(1);
      expect(startInput()).toHaveValue('10:00');
      expect(screen.queryByRole('button', { name: 'Now' })).toBeNull();
    });

    it('puts the range back on Cancel', () => {
      const onChange = vi.fn();
      render(
        <TimeRangeInput defaultValue={[at(9), at(17)]} onChange={onChange} />
      );
      open();
      turn(wheels('Start time')[0], 'ArrowUp');
      turn(wheels('End time')[0], 'ArrowUp');
      act(() => {
        fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
      });
      expect(lastRange(onChange)).toEqual([at(9), at(17)]);
      expect(startInput()).toHaveValue('09:00');
      expect(endInput()).toHaveValue('17:00');
      expect(screen.queryByRole('dialog')).toBeNull();
    });

    it('closes on Enter from a wheel', () => {
      render(<TimeRangeInput defaultValue={[at(9), at(17)]} />);
      open();
      act(() => {
        fireEvent.keyDown(wheels('End time')[0], { key: 'Enter' });
      });
      expect(screen.queryByRole('dialog')).toBeNull();
    });

    it('is Reset and Done on a small viewport', () => {
      stubMatchMedia(query => query.includes('max-width'));
      const onChange = vi.fn();
      render(
        <TimeRangeInput
          mobileNative={false}
          defaultValue={[at(9), at(17)]}
          onChange={onChange}
        />
      );
      open();
      expect(screen.queryByRole('button', { name: 'OK' })).toBeNull();
      turn(wheels('Start time')[0], 'ArrowUp');
      act(() => {
        fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
      });
      expect(lastRange(onChange)).toEqual([at(9), at(17)]);
      expect(screen.queryByRole('dialog')).toBeNull();
      open();
      act(() => {
        fireEvent.click(screen.getByRole('button', { name: 'Done' }));
      });
      expect(screen.queryByRole('dialog')).toBeNull();
    });
  });

  describe('opening and closing', () => {
    it('opens as focus arrives, and fires onOpen and onClose', () => {
      const onOpen = vi.fn();
      const onClose = vi.fn();
      render(<TimeRangeInput onOpen={onOpen} onClose={onClose} />);
      act(() => {
        startInput().focus();
      });
      expect(screen.getByRole('dialog')).toBeInTheDocument();
      expect(onOpen).toHaveBeenCalledTimes(1);
      act(() => {
        fireEvent.keyDown(document, { key: 'Escape' });
      });
      expect(screen.queryByRole('dialog')).toBeNull();
      expect(onClose).toHaveBeenCalledTimes(1);
      // The focus the closing popover hands back opens nothing.
      expect(startInput()).toHaveFocus();
    });

    it('opens nothing as focus moves from one input to the other', () => {
      render(<TimeRangeInput />);
      act(() => {
        startInput().focus();
      });
      act(() => {
        fireEvent.keyDown(document, { key: 'Escape' });
      });
      act(() => {
        endInput().focus();
      });
      expect(screen.queryByRole('dialog')).toBeNull();
    });

    it('hands focus back to the input that opened it', () => {
      render(<TimeRangeInput />);
      act(() => {
        endInput().focus();
      });
      act(() => {
        fireEvent.keyDown(document, { key: 'Escape' });
      });
      expect(endInput()).toHaveFocus();
    });

    it('stays closed on focus with openOnFocus off, and opens on Alt+ArrowDown', () => {
      render(<TimeRangeInput openOnFocus={false} />);
      act(() => {
        startInput().focus();
      });
      expect(screen.queryByRole('dialog')).toBeNull();
      act(() => {
        fireEvent.keyDown(startInput(), { key: 'ArrowDown', altKey: true });
      });
      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });

    it('toggles from the launcher', () => {
      render(<TimeRangeInput />);
      open();
      expect(launcher()).toHaveAttribute('aria-expanded', 'true');
      open();
      expect(screen.queryByRole('dialog')).toBeNull();
    });

    it('drops the launcher for a spinner, or when asked', () => {
      const { rerender } = render(<TimeRangeInput isLoading />);
      expect(screen.queryByRole('button')).toBeNull();
      rerender(<TimeRangeInput triggerIcon={false} />);
      expect(screen.queryByRole('button')).toBeNull();
    });

    it('is input-only without a popover', () => {
      render(<TimeRangeInput popover={false} />);
      expect(screen.queryByRole('button')).toBeNull();
      act(() => {
        startInput().focus();
      });
      expect(screen.queryByRole('dialog')).toBeNull();
    });

    it('is picker-only when not editable, and closed when read-only', () => {
      const { rerender } = render(<TimeRangeInput editable={false} />);
      expect(startInput()).toHaveAttribute('readonly');
      rerender(<TimeRangeInput readOnly />);
      expect(endInput()).toHaveAttribute('readonly');
      expect(launcher()).toBeDisabled();
    });

    it('keeps required non-editable inputs in constraint validation (#3349)', () => {
      const { rerender } = render(<TimeRangeInput required editable={false} />);
      for (const input of [startInput(), endInput()]) {
        expect(input).not.toHaveAttribute('readonly');
        expect(input).toHaveAttribute('aria-readonly', 'true');
        expect(input).toHaveAttribute('inputmode', 'none');
        expect(input.checkValidity()).toBe(false);
      }
      fireEvent.change(startInput(), { target: { value: '13:45' } });
      expect(startInput()).toHaveValue('');

      rerender(<TimeRangeInput required editable={false} readOnly />);
      for (const input of [startInput(), endInput()]) {
        expect(input).toHaveAttribute('readonly');
        expect(input).not.toHaveAttribute('aria-readonly');
        expect(input).not.toHaveAttribute('inputmode');
        expect(input.checkValidity()).toBe(true);
      }

      rerender(<TimeRangeInput required editable={false} popover={false} />);
      for (const input of [startInput(), endInput()]) {
        expect(input).toHaveAttribute('readonly');
        expect(input).not.toHaveAttribute('aria-readonly');
        expect(input).not.toHaveAttribute('inputmode');
        expect(input.checkValidity()).toBe(true);
      }
    });

    it('can render the popover into the body', () => {
      const { container } = render(<TimeRangeInput appendToBody />);
      open();
      expect(container).not.toContainElement(screen.getByRole('dialog'));
    });

    it('takes a press on the field around the inputs as one on the nearer input', () => {
      const { container } = render(<TimeRangeInput />);
      const box = (left: number, right: number) =>
        ({ left, right, top: 0, bottom: 30 }) as DOMRect;
      vi.spyOn(startInput(), 'getBoundingClientRect').mockReturnValue(
        box(10, 100)
      );
      vi.spyOn(endInput(), 'getBoundingClientRect').mockReturnValue(
        box(120, 210)
      );
      act(() => {
        fireEvent.mouseDown(container.querySelector('.daterangeinput-field')!, {
          clientX: 215,
        });
      });
      // The press went to the end input, which opened the popover on the
      // end's wheels.
      expect(screen.getByRole('dialog')).toBeInTheDocument();
      expect(wheels('End time')[0]).toHaveFocus();
      vi.restoreAllMocks();
    });

    it('takes such a press right to left, where the start is on the right', () => {
      const { container } = render(<TimeRangeInput openOnFocus={false} />);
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
      fireEvent.mouseDown(field, { clientX: 108 });
      expect(endInput()).toHaveFocus();
      vi.restoreAllMocks();
    });

    it("opens on the wheels of the input focused last, the start's from the launcher", () => {
      render(<TimeRangeInput />);
      open();
      expect(wheels('Start time')[0]).toHaveFocus();
      act(() => {
        fireEvent.keyDown(document, { key: 'Escape' });
      });
      act(() => {
        endInput().focus();
      });
      act(() => {
        fireEvent.click(endInput());
      });
      expect(wheels('End time')[0]).toHaveFocus();
      act(() => {
        fireEvent.keyDown(document, { key: 'Escape' });
      });
      act(() => {
        startInput().focus();
      });
      act(() => {
        fireEvent.click(startInput());
      });
      expect(wheels('Start time')[0]).toHaveFocus();
    });

    it('leaves focus in an input focused while the popover is open', () => {
      render(<TimeRangeInput />);
      act(() => {
        startInput().focus();
      });
      act(() => {
        fireEvent.click(startInput());
      });
      expect(wheels('Start time')[0]).toHaveFocus();
      // Focusing the other input to type into it moves nothing else.
      act(() => {
        endInput().focus();
      });
      expect(endInput()).toHaveFocus();
      act(() => {
        startInput().focus();
      });
      expect(startInput()).toHaveFocus();
    });

    it('opens next on the input focused while it was last open', () => {
      render(<TimeRangeInput />);
      act(() => {
        endInput().focus();
      });
      act(() => {
        fireEvent.click(endInput());
      });
      expect(wheels('End time')[0]).toHaveFocus();
      act(() => {
        startInput().focus();
      });
      act(() => {
        fireEvent.keyDown(document, { key: 'Escape' });
      });
      act(() => {
        fireEvent.keyDown(startInput(), { key: 'ArrowDown', altKey: true });
      });
      expect(wheels('Start time')[0]).toHaveFocus();
    });
  });

  describe('typing', () => {
    it('commits a typed start on its own, on today', () => {
      const onChange = vi.fn();
      render(<TimeRangeInput openOnFocus={false} onChange={onChange} />);
      typeInto(startInput(), '0915');
      const [start, end] = lastRange(onChange);
      expect([start!.getHours(), start!.getMinutes()]).toEqual([9, 15]);
      expect(start!.getDate()).toBe(new Date().getDate());
      expect(end).toBeNull();
      expect(startInput()).toHaveValue('09:15');
    });

    it("starts an empty end from the start, on the start's date", () => {
      const onChange = vi.fn();
      render(
        <TimeRangeInput
          openOnFocus={false}
          defaultValue={[at(9), null]}
          onChange={onChange}
        />
      );
      act(() => {
        endInput().focus();
      });
      expect(endInput()).toHaveValue('09:00');
      typeInto(endInput(), '1730');
      expect(lastRange(onChange)).toEqual([at(9), at(17, 30)]);
    });

    it('starts an empty end from today with no start', () => {
      const onChange = vi.fn();
      render(<TimeRangeInput openOnFocus={false} onChange={onChange} />);
      typeInto(endInput(), '1730');
      const end = lastRange(onChange)[1]!;
      expect([end.getHours(), end.getMinutes()]).toEqual([17, 30]);
    });

    it('refuses an end before the start', () => {
      const onChange = vi.fn();
      render(
        <TimeRangeInput
          openOnFocus={false}
          defaultValue={[at(9), at(17)]}
          onChange={onChange}
        />
      );
      typeInto(endInput(), '08');
      for (const [range] of onChange.mock.calls) {
        expect(range[1].getHours()).toBeGreaterThanOrEqual(9);
      }
    });

    it('takes an end before the start with allowOvernight', () => {
      const onChange = vi.fn();
      render(
        <TimeRangeInput
          allowOvernight
          openOnFocus={false}
          defaultValue={[at(22), null]}
          onChange={onChange}
        />
      );
      typeInto(endInput(), '0600');
      // The end keeps the start's date: the component adds no day.
      expect(lastRange(onChange)).toEqual([at(22), at(6)]);
    });

    it('orders by time of day whatever dates the ends are on', () => {
      const onChange = vi.fn();
      render(
        <TimeRangeInput
          openOnFocus={false}
          defaultValue={[at(9), nextDayAt(17)]}
          onChange={onChange}
        />
      );
      typeInto(endInput(), '08');
      for (const [range] of onChange.mock.calls) {
        expect(range[1].getHours()).toBeGreaterThanOrEqual(9);
      }
      act(() => {
        endInput().blur();
      });
      typeInto(endInput(), '18');
      expect(lastRange(onChange)).toEqual([at(9), nextDayAt(18)]);
    });

    it('clears the end when a finished start moves past it', () => {
      const onChange = vi.fn();
      render(
        <TimeRangeInput
          openOnFocus={false}
          defaultValue={[at(9), at(12)]}
          onChange={onChange}
        />
      );
      typeInto(startInput(), '13');
      expect(lastRange(onChange)).toEqual([at(13), null]);
    });

    it('forgets a held end when the app sets and clears another one', () => {
      const onChange = vi.fn();
      let setRange!: (next: TimeRangeValue) => void;
      function Controlled() {
        const [range, set] = React.useState<TimeRangeValue>([at(9), at(11)]);
        setRange = set;
        return (
          <TimeRangeInput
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
      typeInto(startInput(), '12');
      expect(lastRange(onChange)).toEqual([at(12), null]);
      act(() => setRange([at(12), at(13)]));
      act(() => setRange([at(12), null]));
      fireEvent.keyDown(startInput(), { key: 'ArrowLeft' });
      fireEvent.keyDown(startInput(), { key: '0' });
      fireEvent.keyDown(startInput(), { key: '9' });
      expect(lastRange(onChange)).toEqual([at(9), null]);
    });

    it('keeps a held end when the app leaves it cleared', () => {
      const onChange = vi.fn();
      function Controlled() {
        const [range, set] = React.useState<TimeRangeValue>([at(9), at(11)]);
        return (
          <TimeRangeInput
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
      typeInto(startInput(), '12');
      expect(lastRange(onChange)).toEqual([at(12), null]);
      fireEvent.keyDown(startInput(), { key: 'ArrowLeft' });
      fireEvent.keyDown(startInput(), { key: '0' });
      fireEvent.keyDown(startInput(), { key: '9' });
      expect(lastRange(onChange)).toEqual([at(9), at(11)]);
    });

    it('keeps the end while the digits of a start hour are still coming', () => {
      const onChange = vi.fn();
      render(
        <TimeRangeInput
          openOnFocus={false}
          defaultValue={[at(1), at(2)]}
          onChange={onChange}
        />
      );
      // "2" alone is hour 2, then "20" would pass the end: the first digit
      // commits, since 02:00 keeps the end, and the second clears it.
      typeInto(startInput(), '0');
      expect(lastRange(onChange)).toEqual([at(0), at(2)]);
    });

    it('holds a half-typed start hour that would cost the end', () => {
      const onChange = vi.fn();
      render(
        <TimeRangeInput
          openOnFocus={false}
          defaultValue={[at(11), at(10 + 12)]}
          onChange={onChange}
        />
      );
      // 23 is past the end: "2" is unfinished and commits as hour 2, which
      // keeps the end, and "23" finishes the segment and clears it.
      typeInto(startInput(), '2');
      expect(lastRange(onChange)).toEqual([at(2), at(22)]);
      fireEvent.keyDown(startInput(), { key: '3' });
      expect(lastRange(onChange)).toEqual([at(23), null]);
    });

    it('refuses an unselectable time at either end', () => {
      const onChange = vi.fn();
      render(
        <TimeRangeInput
          openOnFocus={false}
          defaultValue={[at(9), at(17)]}
          unselectableTimes={d => d.getHours() === 12}
          onChange={onChange}
        />
      );
      typeInto(startInput(), '12');
      typeInto(endInput(), '12');
      for (const [range] of onChange.mock.calls) {
        expect(range[0].getHours()).not.toBe(12);
        expect(range[1]?.getHours()).not.toBe(12);
      }
    });

    it('takes a whole time the browser writes into an input', () => {
      const onChange = vi.fn();
      render(<TimeRangeInput openOnFocus={false} onChange={onChange} />);
      fireEvent.change(startInput(), { target: { value: '10:30' } });
      const start = lastRange(onChange)[0]!;
      expect([start.getHours(), start.getMinutes()]).toEqual([10, 30]);
    });

    it('reads free-form text with a parser as focus leaves', () => {
      const onChange = vi.fn();
      const parse = vi.fn((s: string) => (s === 'noon' ? at(12) : null));
      render(
        <TimeRangeInput
          openOnFocus={false}
          format={{ hour: 'numeric', minute: '2-digit' }}
          parse={parse}
          onChange={onChange}
        />
      );
      act(() => {
        startInput().focus();
      });
      fireEvent.change(startInput(), { target: { value: 'noon' } });
      act(() => {
        startInput().blur();
      });
      expect(lastRange(onChange)).toEqual([at(12), null]);
    });

    it('reads 24-hour text under an Intl format with no parser', () => {
      const onChange = vi.fn();
      render(
        <TimeRangeInput
          openOnFocus={false}
          format={{ hour: 'numeric', minute: '2-digit' }}
          onChange={onChange}
        />
      );
      act(() => {
        startInput().focus();
      });
      fireEvent.change(startInput(), { target: { value: '14:45' } });
      fireEvent.keyDown(startInput(), { key: 'Enter' });
      const start = lastRange(onChange)[0]!;
      expect([start.getHours(), start.getMinutes()]).toEqual([14, 45]);
      // Blank text reads as no time, which commits nothing here.
      const calls = onChange.mock.calls.length;
      fireEvent.change(startInput(), { target: { value: '   ' } });
      fireEvent.keyDown(startInput(), { key: 'Enter' });
      expect(onChange).toHaveBeenCalledTimes(calls);
    });

    it('reads a 12-hour end hour in the half of the day the end is in', () => {
      const onChange = vi.fn();
      render(
        <TimeRangeInput
          hourFormat="12"
          openOnFocus={false}
          defaultValue={[at(9), null]}
          onChange={onChange}
        />
      );
      // An empty end starts from the start, in the morning, where 5:00 is
      // before it. 11:00 isn't.
      typeInto(endInput(), '05');
      expect(lastRange(onChange)).toEqual([at(9), at(9)]);
      act(() => {
        endInput().blur();
      });
      typeInto(endInput(), '11');
      expect(lastRange(onChange)).toEqual([at(9), at(11)]);
      // The P first puts the hour in the afternoon.
      act(() => {
        endInput().blur();
      });
      typeInto(endInput(), '05');
      fireEvent.keyDown(endInput(), { key: 'ArrowRight' });
      fireEvent.keyDown(endInput(), { key: 'ArrowRight' });
      fireEvent.keyDown(endInput(), { key: 'p' });
      act(() => {
        endInput().blur();
      });
      typeInto(endInput(), '05');
      expect(lastRange(onChange)).toEqual([at(9), at(17)]);
    });

    it('gives the end back when a typed start comes back to before it', () => {
      const onChange = vi.fn();
      render(
        <TimeRangeInput
          hourFormat="12"
          openOnFocus={false}
          defaultValue={[at(14), at(15)]}
          onChange={onChange}
        />
      );
      // The start is in the afternoon, so 11 reads as 11:00 PM until the A.
      typeInto(startInput(), '1100');
      expect(lastRange(onChange)).toEqual([at(23), null]);
      fireEvent.keyDown(startInput(), { key: 'a' });
      expect(lastRange(onChange)).toEqual([at(11), at(15)]);
    });

    it('forgets an end the typed start passed once focus leaves the start', () => {
      const onChange = vi.fn();
      render(
        <TimeRangeInput
          hourFormat="12"
          openOnFocus={false}
          defaultValue={[at(14), at(15)]}
          onChange={onChange}
        />
      );
      typeInto(startInput(), '11');
      expect(lastRange(onChange)).toEqual([at(23), null]);
      act(() => {
        startInput().blur();
      });
      typeInto(startInput(), '01');
      expect(lastRange(onChange)).toEqual([at(13), null]);
    });

    it("puts text read into an end on that end's date, or the start's", () => {
      const onChange = vi.fn();
      render(
        <TimeRangeInput
          openOnFocus={false}
          defaultValue={[at(9), null]}
          onChange={onChange}
        />
      );
      fireEvent.change(endInput(), { target: { value: '17:30' } });
      expect(lastRange(onChange)).toEqual([at(9), at(17, 30)]);
      fireEvent.change(startInput(), { target: { value: '08:15' } });
      expect(lastRange(onChange)).toEqual([at(8, 15), at(17, 30)]);
    });
  });

  describe('forms', () => {
    it('submits the range from two hidden inputs named after name', () => {
      const { container } = render(
        <form>
          <TimeRangeInput name="hours" defaultValue={[at(9), at(17, 30)]} />
        </form>
      );
      const data = new FormData(container.querySelector('form')!);
      expect(Array.from(data.entries())).toEqual([
        ['hours[start]', '09:00'],
        ['hours[end]', '17:30'],
      ]);
      expect(startInput()).not.toHaveAttribute('name');
    });

    it('submits seconds with enableSeconds, and an empty end as empty', () => {
      const { container } = render(
        <TimeRangeInput
          name="hours"
          enableSeconds
          defaultValue={[at(9, 0, 5), null]}
        />
      );
      expect(container.querySelector('input[name="hours[start]"]')).toHaveValue(
        '09:00:05'
      );
      expect(container.querySelector('input[name="hours[end]"]')).toHaveValue(
        ''
      );
    });

    it('takes a name per end, and a form', () => {
      const { container } = render(
        <TimeRangeInput
          startName="opens"
          endName="closes"
          form="shop"
          defaultValue={[at(9), at(17)]}
        />
      );
      const opens = container.querySelector('input[name="opens"]');
      expect(opens).toHaveValue('09:00');
      expect(opens).toHaveAttribute('form', 'shop');
      expect(container.querySelector('input[name="closes"]')).toHaveValue(
        '17:00'
      );
    });

    it('renders no hidden input without a name', () => {
      const { container } = render(<TimeRangeInput />);
      expect(container.querySelector('input[type="hidden"]')).toBeNull();
    });

    it('marks both inputs required', () => {
      render(<TimeRangeInput required />);
      expect(startInput()).toBeRequired();
      expect(endInput()).toBeRequired();
    });
  });

  describe('inline', () => {
    it('renders both sets of wheels with no inputs, Control or footer', () => {
      const { container } = render(
        <TimeRangeInput
          inline
          id="hours"
          name="hours"
          defaultValue={[at(9), at(17)]}
        />
      );
      expect(screen.queryByRole('combobox')).toBeNull();
      expect(container.querySelector('.control')).toBeNull();
      expect(screen.queryByRole('button', { name: 'OK' })).toBeNull();
      expect(wheels('Start time')).toHaveLength(2);
      expect(wheels('End time')).toHaveLength(2);
      expect(container.querySelector('#hours-popover-start')).not.toBeNull();
      expect(container.querySelector('input[name="hours[end]"]')).toHaveValue(
        '17:00'
      );
    });

    it('commits turns, and turns nothing when disabled', () => {
      const onChange = vi.fn();
      const { rerender } = render(
        <TimeRangeInput
          inline
          defaultValue={[at(9), at(17)]}
          onChange={onChange}
        />
      );
      turn(wheels('End time')[0], 'ArrowUp');
      expect(lastRange(onChange)).toEqual([at(9), at(18)]);
      onChange.mockClear();
      rerender(
        <TimeRangeInput
          inline
          disabled
          defaultValue={[at(9), at(17)]}
          onChange={onChange}
        />
      );
      turn(wheels('End time')[0], 'ArrowUp');
      expect(onChange).not.toHaveBeenCalled();
    });

    it('keeps aria-invalid on the root, with no input to take it', () => {
      render(<TimeRangeInputBase inline aria-label="Hours" aria-invalid />);
      expect(screen.getByRole('group', { name: 'Hours' })).toHaveAttribute(
        'aria-invalid',
        'true'
      );
    });
  });

  describe('native inputs', () => {
    const nativeStart = () =>
      screen.getByLabelText('Start time') as HTMLInputElement;
    const nativeEnd = () =>
      screen.getByLabelText('End time') as HTMLInputElement;

    it("give an input a bound only on the bound's own day", () => {
      // A time input compares times of day, so yesterday's 20:00 as its min
      // would refuse this morning, which the picker takes.
      const yesterdayEvening = new Date(2024, 5, 9, 20);
      const tomorrowMorning = new Date(2024, 5, 11, 6);
      const { rerender } = render(
        <TimeRangeInput
          mobileNative
          allowOvernight
          defaultValue={[at(9), at(17)]}
          min={yesterdayEvening}
          max={tomorrowMorning}
        />
      );
      for (const input of [nativeStart(), nativeEnd()]) {
        expect(input).not.toHaveAttribute('min');
        expect(input).not.toHaveAttribute('max');
        expect(input.validity.valid).toBe(true);
      }
      rerender(
        <TimeRangeInput
          mobileNative
          allowOvernight
          defaultValue={[at(9), at(17)]}
          min={at(8)}
          max={at(18)}
        />
      );
      for (const input of [nativeStart(), nativeEnd()]) {
        expect(input).toHaveAttribute('min', '08:00');
        expect(input).toHaveAttribute('max', '18:00');
      }
    });

    it('keeps the year of a date before year 100 when a time is picked', () => {
      const onChange = vi.fn();
      const early = (hours: number) => {
        const d = new Date(2024, 5, 10, hours);
        d.setFullYear(1);
        return d;
      };
      render(
        <TimeRangeInput
          mobileNative
          defaultValue={[early(9), early(17)]}
          onChange={onChange}
        />
      );
      fireEvent.change(nativeStart(), { target: { value: '10:00' } });
      expect(lastRange(onChange)[0]).toEqual(early(10));
      expect(lastRange(onChange)[0]?.getFullYear()).toBe(1);
    });

    it('renders two time inputs with a separator', () => {
      const { container } = render(
        <TimeRangeInput
          mobileNative
          id="hours"
          name="hours"
          required
          defaultValue={[at(9), at(17)]}
        />
      );
      expect(nativeStart()).toHaveAttribute('type', 'time');
      expect(nativeStart()).toHaveValue('09:00');
      expect(nativeStart()).toHaveAttribute('id', 'hours');
      expect(nativeStart()).toBeRequired();
      expect(nativeEnd()).toHaveValue('17:00');
      expect(nativeEnd()).toHaveAttribute('id', 'hours-end');
      expect(
        container.querySelector('.daterangeinput-separator')
      ).not.toBeNull();
      expect(screen.getByRole('group')).toBeTruthy();
      expect(container.querySelector('input[name="hours[start]"]')).toHaveValue(
        '09:00'
      );
    });

    it('bounds the start by min and max and the end by the start', () => {
      const { rerender } = render(
        <TimeRangeInput
          mobileNative
          min={at(8)}
          max={at(20)}
          incrementMinutes={15}
          defaultValue={[at(9), null]}
        />
      );
      expect(nativeStart()).toHaveAttribute('min', '08:00');
      expect(nativeStart()).toHaveAttribute('max', '20:00');
      expect(nativeStart()).toHaveAttribute('step', '900');
      expect(nativeEnd()).toHaveAttribute('min', '09:00');
      rerender(
        <TimeRangeInput
          mobileNative
          allowOvernight
          enableSeconds
          incrementSeconds={10}
          min={at(8)}
          defaultValue={[at(9), null]}
        />
      );
      expect(nativeEnd()).toHaveAttribute('min', '08:00:00');
      expect(nativeEnd()).toHaveAttribute('step', '10');
      expect(nativeEnd()).not.toHaveAttribute('max');
    });

    it('commits changes by the typing rules', () => {
      const onChange = vi.fn();
      render(
        <TimeRangeInput
          mobileNative
          min={at(8)}
          defaultValue={[at(9), null]}
          unselectableTimes={d => d.getHours() === 12}
          onChange={onChange}
        />
      );
      // The end lands on the start's date.
      fireEvent.change(nativeEnd(), { target: { value: '17:00' } });
      expect(lastRange(onChange)).toEqual([at(9), at(17)]);
      onChange.mockClear();
      // Before the start, unselectable, and under min: all refused.
      fireEvent.change(nativeEnd(), { target: { value: '08:30' } });
      fireEvent.change(nativeEnd(), { target: { value: '12:10' } });
      fireEvent.change(nativeStart(), { target: { value: '07:00' } });
      expect(onChange).not.toHaveBeenCalled();
      fireEvent.change(nativeStart(), { target: { value: '18:00' } });
      expect(lastRange(onChange)).toEqual([at(18), null]);
    });

    it('clears an end, and starts an empty range on today', () => {
      const onChange = vi.fn();
      const { unmount } = render(
        <TimeRangeInput
          mobileNative
          defaultValue={[at(9), at(17)]}
          onChange={onChange}
        />
      );
      fireEvent.change(nativeEnd(), { target: { value: '' } });
      expect(lastRange(onChange)).toEqual([at(9), null]);
      unmount();
      render(<TimeRangeInput mobileNative onChange={onChange} />);
      fireEvent.change(nativeStart(), { target: { value: '10:15' } });
      const start = lastRange(onChange)[0]!;
      expect(start.getDate()).toBe(new Date().getDate());
      expect([start.getHours(), start.getMinutes()]).toEqual([10, 15]);
    });

    it('keeps the end when the start is cleared, and brings none back', () => {
      const onChange = vi.fn();
      render(
        <TimeRangeInput
          mobileNative
          defaultValue={[at(9), at(17)]}
          onChange={onChange}
        />
      );
      fireEvent.change(nativeStart(), { target: { value: '' } });
      expect(lastRange(onChange)).toEqual([null, at(17)]);
      // A start past the end clears it, and clearing the start then leaves
      // it cleared.
      fireEvent.change(nativeStart(), { target: { value: '18:00' } });
      expect(lastRange(onChange)[1]).toBeNull();
      fireEvent.change(nativeStart(), { target: { value: '' } });
      expect(lastRange(onChange)).toEqual([null, null]);
      fireEvent.change(nativeStart(), { target: { value: '08:00' } });
      expect(lastRange(onChange)[1]).toBeNull();
    });

    it('forgets an end the start passed once focus leaves the start', () => {
      const onChange = vi.fn();
      render(
        <TimeRangeInput
          mobileNative
          defaultValue={[at(9), at(17)]}
          onChange={onChange}
        />
      );
      fireEvent.change(nativeStart(), { target: { value: '18:00' } });
      fireEvent.change(nativeStart(), { target: { value: '16:00' } });
      expect(lastRange(onChange)[1]).toEqual(at(17));
      fireEvent.change(nativeStart(), { target: { value: '18:00' } });
      fireEvent.blur(nativeStart());
      fireEvent.change(nativeStart(), { target: { value: '16:00' } });
      expect(lastRange(onChange)[1]).toBeNull();
    });

    it('stays wheels when inline', () => {
      render(<TimeRangeInput mobileNative inline />);
      expect(screen.getAllByRole('spinbutton')).toHaveLength(4);
    });
  });

  describe('context-aware wrapping', () => {
    it('renders no Control of its own inside one', () => {
      const { container } = render(
        <Field>
          <Control>
            <TimeRangeInput />
          </Control>
        </Field>
      );
      expect(container.querySelectorAll('.control')).toHaveLength(1);
      expect(container.querySelectorAll('.field')).toHaveLength(1);
    });

    it('lays out horizontally with its own Field, and passes Control props through', () => {
      const { container } = render(
        <TimeRangeInput
          label="Hours"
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
  });
});
