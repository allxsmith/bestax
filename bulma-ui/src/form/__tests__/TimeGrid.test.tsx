import type { MockInstance } from 'vitest';
import React, { createRef, useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import { TimeGrid, getTimeSlots, type TimeGridProps } from '../TimeGrid';
import { getTimeSlots as internalGetTimeSlots } from '../_pickerInternals/timeSlots';
import { Field } from '../Field';
import { Control } from '../Control';
import { Fieldset } from '../Fieldset';
import { ConfigProvider } from '../../helpers/Config';
import { LocaleProvider } from '../../helpers/LocaleProvider';
import { resetDevWarnings } from '../../helpers/devWarnings';

const group = () => screen.getByRole('radiogroup');
const slot = (name: string) => screen.getByRole('radio', { name });
const slotTexts = () =>
  screen.getAllByRole('radio').map(node => node.textContent);
const checkedTexts = () =>
  screen
    .getAllByRole('radio')
    .filter(node => node.getAttribute('aria-checked') === 'true')
    .map(node => node.textContent);
const disabledTexts = () =>
  screen
    .getAllByRole('radio')
    .filter(node => (node as HTMLButtonElement).disabled)
    .map(node => node.textContent);
const hidden = (container: HTMLElement) =>
  container.querySelector<HTMLInputElement>('input[type="hidden"]');

/** A morning of half-hour slots, 09:00 to 11:00. */
const Morning = (props: Partial<TimeGridProps>) => (
  <TimeGrid min="09:00" max="11:00" step={30} {...props} />
);

const at = (hours: number, minutes = 0, seconds = 0) =>
  new Date(2026, 2, 14, hours, minutes, seconds);

let warnSpy: MockInstance;

beforeEach(() => {
  resetDevWarnings();
  warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
  // Nothing here should trip a development warning, SegmentedControl's
  // "no accessible name" one included.
  expect(warnSpy).not.toHaveBeenCalled();
  warnSpy.mockRestore();
  vi.useRealTimers();
});

describe('TimeGrid', () => {
  describe('slots', () => {
    it('builds them from min, max and step', () => {
      render(<Morning />);
      expect(slotTexts()).toEqual([
        '09:00',
        '09:30',
        '10:00',
        '10:30',
        '11:00',
      ]);
      expect(checkedTexts()).toEqual([]);
    });

    it('shows the whole day every half hour with no min, max, step or data', () => {
      render(<TimeGrid />);
      expect(screen.getAllByRole('radio')).toHaveLength(48);
    });

    it('takes min and max as Dates, reading the time of day', () => {
      render(
        <TimeGrid
          min={new Date(2001, 0, 1, 8, 0)}
          max={new Date(1990, 0, 1, 9, 0)}
          step={60}
        />
      );
      expect(slotTexts()).toEqual(['08:00', '09:00']);
    });

    it('shows data in the order given, strings and Dates alike', () => {
      render(<TimeGrid data={['14:00', at(9, 15), '10:00']} step={5} />);
      expect(slotTexts()).toEqual(['14:00', '09:15', '10:00']);
    });

    it('leaves out an entry that is not a time, and a repeat', () => {
      render(<TimeGrid data={['09:00', 'noon', '25:00', '09:00', '10:00']} />);
      expect(slotTexts()).toEqual(['09:00', '10:00']);
    });

    it('drops seconds without enableSeconds, so such slots are one', () => {
      render(<TimeGrid data={['09:00:00', '09:00:30', '09:01']} />);
      expect(slotTexts()).toEqual(['09:00', '09:01']);
    });

    it('asks about a slot at the time it shows, without the dropped seconds', () => {
      const seen: Date[] = [];
      render(
        <TimeGrid
          data={['09:00:30']}
          value={at(8)}
          unselectableTimes={d => {
            seen.push(d);
            return false;
          }}
        />
      );
      expect(seen).toEqual([at(9, 0, 0)]);
    });

    it('drops the seconds of min and max too, so the slot built from min can be picked', () => {
      const { unmount } = render(
        <TimeGrid min="09:00:30" max="10:00:30" step={30} />
      );
      expect(slotTexts()).toEqual(['09:00', '09:30', '10:00']);
      expect(disabledTexts()).toEqual([]);
      unmount();
      render(
        <TimeGrid
          data={['08:59', '09:00', '10:00', '10:01']}
          min="09:00:45"
          max="10:00:45"
        />
      );
      expect(disabledTexts()).toEqual(['08:59', '10:01']);
    });

    it('steps from min without its seconds, so the last slot isn’t pushed past max', () => {
      render(
        <TimeGrid min={new Date(2026, 0, 1, 9, 0, 30)} max="10:00" step={30} />
      );
      expect(slotTexts()).toEqual(['09:00', '09:30', '10:00']);
      expect(disabledTexts()).toEqual([]);
    });

    it('holds min and max to the second with enableSeconds', () => {
      render(
        <TimeGrid
          enableSeconds
          data={['09:00:00', '09:00:45', '10:00:45', '10:00:50']}
          min="09:00:45"
          max="10:00:45"
        />
      );
      expect(disabledTexts()).toEqual(['09:00:00', '10:00:50']);
    });

    it('keeps slots apart by seconds with enableSeconds', () => {
      render(<TimeGrid enableSeconds data={['09:00:00', '09:00:30']} />);
      expect(slotTexts()).toEqual(['09:00:00', '09:00:30']);
    });

    it('renders an empty group for no slots', () => {
      render(<TimeGrid data={[]} />);
      expect(group()).toBeEmptyDOMElement();
    });

    it('disables data slots outside min and max', () => {
      render(
        <TimeGrid
          data={['08:00', '09:00', '10:00', '11:00', '12:00']}
          min="09:00"
          max={at(11)}
        />
      );
      expect(disabledTexts()).toEqual(['08:00', '12:00']);
    });

    it('disables the slots unselectableTimes rules out, asked on the value’s date', () => {
      const seen: Date[] = [];
      render(
        <Morning
          value={at(9)}
          unselectableTimes={d => {
            seen.push(d);
            return d.getHours() === 10;
          }}
        />
      );
      expect(disabledTexts()).toEqual(['10:00', '10:30']);
      expect(seen[1]).toEqual(at(9, 30));
    });

    it('asks unselectableTimes on today’s date while nothing is picked', () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date(2030, 6, 4, 15, 45, 12, 345));
      const seen: Date[] = [];
      render(
        <Morning
          unselectableTimes={d => {
            seen.push(d);
            return false;
          }}
        />
      );
      expect(seen[0]).toEqual(new Date(2030, 6, 4, 9, 0, 0, 0));
    });
  });

  describe('value', () => {
    it('checks the slot at the value’s time of day', () => {
      render(<Morning value={at(10, 30)} />);
      expect(checkedTexts()).toEqual(['10:30']);
      expect(slot('10:30')).toHaveClass('is-selected', 'is-primary');
    });

    it('ignores the value’s seconds without enableSeconds', () => {
      render(<Morning value={at(10, 30, 42)} />);
      expect(checkedTexts()).toEqual(['10:30']);
    });

    it('matches seconds with enableSeconds', () => {
      render(
        <TimeGrid
          enableSeconds
          data={['10:30:00', '10:30:42']}
          value={at(10, 30, 42)}
        />
      );
      expect(checkedTexts()).toEqual(['10:30:42']);
    });

    it('checks nothing for a time that matches no slot, null, or an invalid Date', () => {
      const { rerender } = render(<Morning value={at(10, 10)} />);
      expect(checkedTexts()).toEqual([]);
      rerender(<Morning value={null} />);
      expect(checkedTexts()).toEqual([]);
      rerender(<Morning value={new Date(NaN)} name="time" />);
      expect(checkedTexts()).toEqual([]);
    });

    it('starts from defaultValue and holds its own state', async () => {
      const onChange = vi.fn();
      render(<Morning defaultValue={at(9)} onChange={onChange} />);
      expect(checkedTexts()).toEqual(['09:00']);
      await userEvent.click(slot('10:00'));
      expect(checkedTexts()).toEqual(['10:00']);
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenCalledWith(at(10));
    });

    it('keeps the value’s date and zeroes the seconds and milliseconds', async () => {
      const onChange = vi.fn();
      const value = new Date(2026, 2, 14, 9, 0, 33, 250);
      render(<Morning value={value} onChange={onChange} />);
      await userEvent.click(slot('10:30'));
      expect(onChange).toHaveBeenCalledWith(
        new Date(2026, 2, 14, 10, 30, 0, 0)
      );
    });

    it('reports the slot on today’s date when nothing was picked', () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date(2030, 6, 4, 15, 45, 12, 345));
      const onChange = vi.fn();
      render(<Morning onChange={onChange} />);
      fireEvent.click(slot('09:30'));
      expect(onChange).toHaveBeenCalledWith(new Date(2030, 6, 4, 9, 30, 0, 0));
    });

    it('changes nothing while controlled until the value is passed back', async () => {
      const onChange = vi.fn();
      const { rerender } = render(
        <Morning value={at(9)} onChange={onChange} />
      );
      await userEvent.click(slot('10:00'));
      expect(onChange).toHaveBeenCalledWith(at(10));
      expect(checkedTexts()).toEqual(['09:00']);
      rerender(<Morning value={at(10)} onChange={onChange} />);
      expect(checkedTexts()).toEqual(['10:00']);
    });

    it('does not call onChange for the checked slot without allowDeselect', async () => {
      const onChange = vi.fn();
      render(<Morning defaultValue={at(9)} onChange={onChange} />);
      await userEvent.click(slot('09:00'));
      expect(onChange).not.toHaveBeenCalled();
      expect(checkedTexts()).toEqual(['09:00']);
    });

    it('does not pick a disabled slot', async () => {
      const onChange = vi.fn();
      render(
        <Morning
          onChange={onChange}
          unselectableTimes={d => d.getHours() === 10}
        />
      );
      await userEvent.click(slot('10:00'));
      expect(onChange).not.toHaveBeenCalled();
    });
  });

  describe('allowDeselect', () => {
    it('clears on a click of the checked slot', async () => {
      const onChange = vi.fn();
      render(
        <Morning allowDeselect defaultValue={at(9)} onChange={onChange} />
      );
      await userEvent.click(slot('09:00'));
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenCalledWith(null);
      expect(checkedTexts()).toEqual([]);
    });

    it('clears on Space, and picks again on the next', async () => {
      const onChange = vi.fn();
      render(
        <Morning allowDeselect defaultValue={at(9)} onChange={onChange} />
      );
      slot('09:00').focus();
      await userEvent.keyboard(' ');
      expect(onChange).toHaveBeenLastCalledWith(null);
      await userEvent.keyboard(' ');
      expect(checkedTexts()).toEqual(['09:00']);
    });

    it('still picks another slot', async () => {
      const onChange = vi.fn();
      render(
        <Morning allowDeselect defaultValue={at(9)} onChange={onChange} />
      );
      await userEvent.click(slot('10:00'));
      expect(onChange).toHaveBeenCalledWith(at(10));
      expect(checkedTexts()).toEqual(['10:00']);
    });
  });

  describe('keyboard', () => {
    it('is one tab stop: the checked slot, or the first that can be picked', () => {
      const { unmount } = render(<Morning defaultValue={at(10)} />);
      expect(screen.getAllByRole('radio').map(node => node.tabIndex)).toEqual([
        -1, -1, 0, -1, -1,
      ]);
      unmount();
      render(<Morning unselectableTimes={d => d.getHours() === 9} />);
      expect(screen.getAllByRole('radio').map(node => node.tabIndex)).toEqual([
        -1, -1, 0, -1, -1,
      ]);
    });

    it('moves with the arrow keys, picks as it goes and skips disabled slots', async () => {
      const onChange = vi.fn();
      render(
        <Morning
          defaultValue={at(9)}
          onChange={onChange}
          unselectableTimes={d => d.getHours() === 9 && d.getMinutes() === 30}
        />
      );
      slot('09:00').focus();
      await userEvent.keyboard('{ArrowRight}');
      expect(slot('10:00')).toHaveFocus();
      expect(checkedTexts()).toEqual(['10:00']);
      await userEvent.keyboard('{ArrowDown}');
      expect(checkedTexts()).toEqual(['10:30']);
      await userEvent.keyboard('{ArrowLeft}{ArrowUp}');
      expect(checkedTexts()).toEqual(['09:00']);
      await userEvent.keyboard('{End}');
      expect(checkedTexts()).toEqual(['11:00']);
      await userEvent.keyboard('{ArrowRight}');
      expect(checkedTexts()).toEqual(['09:00']);
      await userEvent.keyboard('{End}{Home}');
      expect(slot('09:00')).toHaveFocus();
      expect(onChange).toHaveBeenLastCalledWith(at(9));
    });

    it('keeps the pick when a key lands on the checked slot it started from', async () => {
      const onChange = vi.fn();
      render(
        <Morning
          allowDeselect
          defaultValue={at(9)}
          onChange={onChange}
          unselectableTimes={d => d.getHours() === 10}
        />
      );
      slot('09:00').focus();
      await userEvent.keyboard('{Home}');
      expect(checkedTexts()).toEqual(['09:00']);
      await userEvent.keyboard('{End}{End}');
      expect(checkedTexts()).toEqual(['11:00']);
      expect(onChange).not.toHaveBeenCalledWith(null);
    });

    it('keeps the pick when the arrows wrap onto the only slot that can be picked', async () => {
      const onChange = vi.fn();
      render(
        <Morning
          allowDeselect
          defaultValue={at(9)}
          onChange={onChange}
          unselectableTimes={d => d.getHours() !== 9 || d.getMinutes() !== 0}
        />
      );
      slot('09:00').focus();
      await userEvent.keyboard('{ArrowRight}{ArrowLeft}');
      expect(checkedTexts()).toEqual(['09:00']);
      expect(onChange).not.toHaveBeenCalled();
    });

    it('keeps the pick when an arrow comes back to it from a slot the caller didn’t take', async () => {
      const onChange = vi.fn();
      // Controlled, and the caller keeps 09:00 whatever is picked.
      render(<Morning allowDeselect value={at(9)} onChange={onChange} />);
      slot('09:00').focus();
      await userEvent.keyboard('{ArrowRight}');
      expect(slot('09:30')).toHaveFocus();
      await userEvent.keyboard('{ArrowLeft}');
      expect(slot('09:00')).toHaveFocus();
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).not.toHaveBeenCalledWith(null);
    });

    it('picks with the arrows under allowDeselect, never clearing', async () => {
      const onChange = vi.fn();
      render(
        <Morning allowDeselect defaultValue={at(9)} onChange={onChange} />
      );
      slot('09:00').focus();
      await userEvent.keyboard('{ArrowRight}{ArrowLeft}');
      expect(checkedTexts()).toEqual(['09:00']);
      expect(onChange).not.toHaveBeenCalledWith(null);
    });
  });

  describe('disabled', () => {
    it('disables every slot, says so, and takes the grid out of the tab order', () => {
      const { container } = render(
        <Morning disabled defaultValue={at(9)} name="time" />
      );
      expect(disabledTexts()).toHaveLength(5);
      expect(group()).toHaveAttribute('aria-disabled', 'true');
      expect(
        screen.getAllByRole('radio').every(node => node.tabIndex === -1)
      ).toBe(true);
      expect(hidden(container)).toBeDisabled();
    });

    it('is not aria-disabled otherwise', () => {
      const { container } = render(<Morning name="time" />);
      expect(group()).not.toHaveAttribute('aria-disabled');
      expect(hidden(container)).not.toBeDisabled();
    });

    it('follows a disabled Fieldset', () => {
      render(
        <Fieldset legend="Booking" disabled>
          <Morning />
        </Fieldset>
      );
      expect(disabledTexts()).toHaveLength(5);
    });
  });

  describe('form value', () => {
    it('renders no hidden input without a name', () => {
      const { container } = render(<Morning defaultValue={at(9)} />);
      expect(hidden(container)).toBeNull();
    });

    it('sends the picked time as HH:mm under the name', async () => {
      const { container } = render(
        <form>
          <Morning name="time" hourFormat="12" defaultValue={at(9)} />
        </form>
      );
      const form = container.querySelector('form') as HTMLFormElement;
      expect(new FormData(form).get('time')).toBe('09:00');
      await userEvent.click(slot('10:30 AM'));
      expect(new FormData(form).get('time')).toBe('10:30');
    });

    it('sends an empty string while nothing is picked', () => {
      const { container } = render(<Morning name="time" form="booking" />);
      expect(hidden(container)).toHaveValue('');
      expect(hidden(container)).toHaveAttribute('form', 'booking');
    });

    it('puts the hidden input before the grid, which stays its parent’s last child', () => {
      // Bulma gives `.buttons` a bottom margin when something follows it.
      const { container } = render(<Morning name="time" />);
      expect(group().nextElementSibling).toBeNull();
      expect(group().previousElementSibling).toBe(hidden(container));
    });

    it('sends an empty string for a value no slot shows as checked', () => {
      // A day picked on a calendar beside the grid, at midnight.
      const { container } = render(
        <Morning name="time" value={new Date(2026, 2, 14)} />
      );
      expect(checkedTexts()).toEqual([]);
      expect(hidden(container)).toHaveValue('');
    });

    it('sends a checked slot that is disabled, since it shows as picked', () => {
      const { container } = render(
        <Morning
          name="time"
          value={at(10)}
          unselectableTimes={d => d.getHours() === 10}
        />
      );
      expect(checkedTexts()).toEqual(['10:00']);
      expect(hidden(container)).toHaveValue('10:00');
    });

    it('sends seconds with enableSeconds', () => {
      const { container } = render(
        <TimeGrid
          name="time"
          enableSeconds
          data={['09:30:00', '09:30:05']}
          defaultValue={at(9, 30, 5)}
        />
      );
      expect(hidden(container)).toHaveValue('09:30:05');
    });

    it('keeps the hidden input outside the radio group', () => {
      const { container } = render(<Morning name="time" />);
      expect(group()).not.toContainElement(hidden(container));
    });
  });

  describe('slot text', () => {
    it('writes the 12-hour clock with AM and PM', () => {
      render(
        <TimeGrid hourFormat="12" data={['00:00', '09:05', '12:00', '15:30']} />
      );
      expect(slotTexts()).toEqual([
        '12:00 AM',
        '09:05 AM',
        '12:00 PM',
        '03:30 PM',
      ]);
    });

    it('writes seconds with enableSeconds, on either clock', () => {
      const { rerender } = render(
        <TimeGrid enableSeconds data={['15:30:07']} />
      );
      expect(slotTexts()).toEqual(['15:30:07']);
      rerender(<TimeGrid enableSeconds hourFormat="12" data={['15:30:07']} />);
      expect(slotTexts()).toEqual(['03:30:07 PM']);
    });

    it('writes a token format as given', () => {
      render(<TimeGrid format="h:mm a" data={['15:30']} />);
      expect(slotTexts()).toEqual(['3:30 pm']);
    });

    it('writes Intl options in the locale', () => {
      render(
        <TimeGrid
          format={{ hour: 'numeric', minute: '2-digit', hour12: false }}
          locale="en-GB"
          data={['15:30']}
        />
      );
      expect(slotTexts()).toEqual(['15:30']);
    });

    it('writes the locale’s digits and its words for AM and PM', () => {
      render(
        <TimeGrid locale="ar-EG" hourFormat="12" data={['09:30', '15:00']} />
      );
      expect(slotTexts()).toEqual(['٠٩:٣٠ ص', '٠٣:٠٠ م']);
    });

    it('takes a LocaleProvider’s locale, and its own over that', () => {
      const { rerender } = render(
        <LocaleProvider locale="ar-EG">
          <TimeGrid data={['09:30']} />
        </LocaleProvider>
      );
      expect(slotTexts()).toEqual(['٠٩:٣٠']);
      expect(group()).not.toHaveAttribute('lang');
      rerender(
        <LocaleProvider locale="ar-EG">
          <TimeGrid data={['09:30']} locale="en-US" />
        </LocaleProvider>
      );
      expect(slotTexts()).toEqual(['09:30']);
      expect(group()).toHaveAttribute('lang', 'en-US');
      expect(group()).toHaveAttribute('dir', 'ltr');
    });
  });

  describe('name and description', () => {
    it('is named by its label', () => {
      render(<Morning label="Pick a time" />);
      expect(screen.getByRole('radiogroup', { name: 'Pick a time' })).toBe(
        group()
      );
      expect(group()).not.toHaveAttribute('aria-label');
      expect(group().closest('.field')).not.toBeNull();
      expect(group().parentElement).toHaveClass('control');
    });

    it('uses labelProps.id for the label', () => {
      render(<Morning label="Pick a time" labelProps={{ id: 'when' }} />);
      expect(group()).toHaveAttribute('aria-labelledby', 'when');
    });

    it('is named by a labeled Field around it, and renders no Field of its own', () => {
      const { container } = render(
        <Field label="Arrival">
          <Morning />
        </Field>
      );
      expect(screen.getByRole('radiogroup', { name: 'Arrival' })).toBe(group());
      expect(container.querySelectorAll('.field')).toHaveLength(1);
    });

    it('lets aria-label win over the label', () => {
      render(<Morning label="Pick a time" aria-label="Start time" />);
      expect(screen.getByRole('radiogroup', { name: 'Start time' })).toBe(
        group()
      );
      expect(group()).not.toHaveAttribute('aria-labelledby');
    });

    it('lets aria-labelledby win over the label', () => {
      render(
        <>
          <h2 id="heading">Free times</h2>
          <Morning label="Pick a time" aria-labelledby="heading" />
        </>
      );
      expect(screen.getByRole('radiogroup', { name: 'Free times' })).toBe(
        group()
      );
      expect(group()).not.toHaveAttribute('aria-label');
    });

    it('falls back to labels.chooseTime when nothing names it', () => {
      const { rerender } = render(<Morning />);
      expect(group()).toHaveAttribute('aria-label', 'Choose time');
      rerender(<Morning labels={{ chooseTime: 'Heure' }} />);
      expect(group()).toHaveAttribute('aria-label', 'Heure');
      rerender(<Morning aria-labelledby={undefined} />);
      expect(group()).toHaveAttribute('aria-label', 'Choose time');
    });

    it('is described by its message, after ids of the caller’s', () => {
      render(
        <Morning
          label="Pick a time"
          message="Times are in your time zone"
          messageColor="info"
          aria-describedby="more"
        />
      );
      const message = screen.getByText('Times are in your time zone');
      expect(message).toHaveClass('help', 'is-info');
      expect(group()).toHaveAttribute('aria-describedby', `more ${message.id}`);
    });

    it('renders no Control inside one, and no Field in a bare Control', () => {
      const { container } = render(
        <Control>
          <Morning />
        </Control>
      );
      expect(container.querySelectorAll('.control')).toHaveLength(1);
      expect(container.querySelector('.field')).toBeNull();
    });

    it('passes the Field props to its Field', () => {
      const { container } = render(
        <Morning
          label="Pick a time"
          labelSize="small"
          horizontal
          fieldClassName="booking"
        />
      );
      expect(container.querySelector('.field')).toHaveClass(
        'is-horizontal',
        'booking'
      );
      expect(container.querySelector('.field-label')).toHaveClass('is-small');
    });
  });

  describe('layout and looks', () => {
    it('is a .buttons row with the time-grid class and no addons', () => {
      render(<Morning />);
      expect(group()).toHaveClass('buttons', 'time-grid');
      expect(group()).not.toHaveClass('has-addons');
      expect(group().getAttribute('style')).toBeNull();
    });

    it('writes each columns prop as its variable, as a whole number of 1 or more', () => {
      render(
        <Morning
          columns={4}
          columnsMobile={2.7}
          columnsTablet={0}
          columnsDesktop={5}
          columnsWidescreen={6}
          columnsFullhd={8}
        />
      );
      const style = group().style;
      expect(style.getPropertyValue('--bulma-time-grid-columns')).toBe('4');
      expect(style.getPropertyValue('--bulma-time-grid-columns-mobile')).toBe(
        '2'
      );
      expect(style.getPropertyValue('--bulma-time-grid-columns-tablet')).toBe(
        '1'
      );
      expect(style.getPropertyValue('--bulma-time-grid-columns-desktop')).toBe(
        '5'
      );
      expect(
        style.getPropertyValue('--bulma-time-grid-columns-widescreen')
      ).toBe('6');
      expect(style.getPropertyValue('--bulma-time-grid-columns-fullhd')).toBe(
        '8'
      );
    });

    it('lets style override a variable, and keeps the rest of it', () => {
      render(
        <Morning
          columns={4}
          style={
            {
              '--bulma-time-grid-columns': '3',
              maxWidth: '20rem',
            } as React.CSSProperties
          }
        />
      );
      expect(group().style.getPropertyValue('--bulma-time-grid-columns')).toBe(
        '3'
      );
      expect(group().style.maxWidth).toBe('20rem');
    });

    it('takes a color for the checked slot and a size for every slot', () => {
      render(<Morning color="success" size="small" defaultValue={at(9)} />);
      expect(slot('09:00')).toHaveClass('is-success');
      expect(slot('09:30')).not.toHaveClass('is-success');
      expect(group()).toHaveClass('are-small');
    });

    it('puts className, helper props, other attributes and the ref on the grid', () => {
      const ref = createRef<HTMLDivElement>();
      render(
        <TimeGrid
          ref={ref}
          data={['09:00']}
          className="mine"
          mt="3"
          data-testid="grid"
          id="g"
        />
      );
      expect(ref.current).toBe(group());
      expect(group()).toHaveClass('mine', 'mt-3');
      expect(group()).toHaveAttribute('data-testid', 'grid');
      expect(group()).toHaveAttribute('id', 'g');
    });

    it('keeps the radiogroup role over one passed along', () => {
      render(<Morning {...({ role: 'list' } as object)} />);
      expect(group()).toBeInTheDocument();
    });

    it('applies classPrefix when provided via ConfigProvider', () => {
      const { container } = render(
        <ConfigProvider classPrefix="bestax-">
          <Morning
            label="Pick a time"
            message="Help"
            size="small"
            mt="2"
            defaultValue={at(9)}
          />
        </ConfigProvider>
      );
      expect(group()).toHaveClass(
        'bestax-buttons',
        'bestax-time-grid',
        'bestax-are-small',
        'bestax-mt-2'
      );
      expect(group()).not.toHaveClass('time-grid');
      expect(slot('09:00')).toHaveClass(
        'bestax-button',
        'bestax-is-primary',
        'bestax-is-selected'
      );
      expect(container.querySelector('.bestax-field')).not.toBeNull();
      expect(container.querySelector('.bestax-control')).not.toBeNull();
      expect(container.querySelector('.bestax-help')).not.toBeNull();
    });
  });

  it('renders on the server, checked slot and form value included', () => {
    const html = renderToString(
      <Morning label="Pick a time" name="time" defaultValue={at(10)} />
    );
    expect(html).toContain('role="radiogroup"');
    expect(html).toMatch(/aria-checked="true"[^>]*>10:00</);
    expect(html).toMatch(/type="hidden"[^>]*value="10:00"/);
  });

  it('works as a controlled input held in state', async () => {
    function Booking() {
      const [time, setTime] = useState<Date | null>(null);
      return (
        <>
          <Morning value={time} onChange={setTime} allowDeselect />
          <output>{time ? time.getHours() : 'none'}</output>
        </>
      );
    }
    render(<Booking />);
    await userEvent.click(slot('10:00'));
    expect(screen.getByRole('status')).toHaveTextContent('10');
    await userEvent.click(slot('10:00'));
    expect(screen.getByRole('status')).toHaveTextContent('none');
  });

  it('names slots with getSlotLabel while keeping their visible text', () => {
    const seen: Array<[number, string, boolean]> = [];
    render(
      <TimeGrid
        data={['09:00', '10:00']}
        defaultValue={at(9)}
        unselectableTimes={d => d.getHours() === 10}
        getSlotLabel={(d, label, { isDisabled }) => {
          seen.push([d.getHours(), label, isDisabled]);
          return isDisabled ? `${label}, taken` : label;
        }}
      />
    );
    expect(seen).toEqual([
      [9, '09:00', false],
      [10, '10:00', true],
    ]);
    const free = slot('09:00');
    const taken = slot('10:00, taken');
    expect(free).toHaveTextContent('09:00');
    expect(free).toHaveAttribute('aria-label', '09:00');
    expect(taken).toHaveTextContent('10:00');
    expect(taken).toBeDisabled();
  });

  it('omits aria-label on slots when getSlotLabel is not passed', () => {
    render(<TimeGrid data={['09:00']} />);
    expect(slot('09:00')).not.toHaveAttribute('aria-label');
  });

  it('exports getTimeSlots beside the component', () => {
    expect(getTimeSlots).toBe(internalGetTimeSlots);
  });

  it('has a displayName', () => {
    expect(TimeGrid.displayName).toBe('TimeGrid');
  });
});
