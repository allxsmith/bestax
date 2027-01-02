import type { Mock } from 'vitest';
import React from 'react';
import { render, fireEvent, act } from '@testing-library/react';
import { TimeInput } from '../TimeInput';
import { Field } from '../Field';
import { Control } from '../Control';
import { TimeInputBase } from '../TimeInputBase';
import { ConfigProvider } from '../../helpers/Config';
import { LocaleProvider } from '../../helpers/LocaleProvider';
import { __resetAudioTickForTest } from '../_pickerInternals/audioTick';
import { makeDate } from '../_pickerInternals/dateUtils';
import { dayPeriods } from './dayPeriods';

beforeAll(() => {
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

const at = (h: number, m: number, s = 0) => {
  const d = new Date();
  d.setHours(h, m, s, 0);
  return d;
};

describe('TimeInput', () => {
  it('renders an input with role=combobox', () => {
    const { getByRole } = render(<TimeInput label="Time" />);
    expect(getByRole('combobox')).toBeInTheDocument();
  });

  it('inside an existing Field renders bare content with the help message', () => {
    const { container, getByText } = render(
      <Field label="When">
        <TimeInput message="Required" messageColor="danger" />
      </Field>
    );
    // No nested Field wrapper: exactly one field element.
    expect(container.querySelectorAll('.field').length).toBe(1);
    const help = getByText('Required');
    expect(help.className).toContain('help');
    expect(help.className).toContain('is-danger');
  });

  it('formats default 24h value into the input', () => {
    const { getByRole } = render(<TimeInput defaultValue={at(13, 45)} />);
    expect((getByRole('combobox') as HTMLInputElement).value).toBe('13:45');
  });

  it('formats 12h with AM/PM when hourFormat="12"', () => {
    const { getByRole } = render(
      <TimeInput defaultValue={at(13, 45)} hourFormat="12" />
    );
    expect((getByRole('combobox') as HTMLInputElement).value).toBe('01:45 PM');
  });

  it('names the AM/PM wheel "AM/PM" by default', () => {
    const { getByRole } = render(
      <TimeInput defaultValue={at(13, 45)} hourFormat="12" />
    );
    fireEvent.click(getByRole('combobox'));
    expect(getByRole('spinbutton', { name: 'AM/PM' })).toHaveAttribute(
      'aria-valuetext',
      'PM'
    );
  });

  it('labels.ampm renames the AM/PM wheel', () => {
    const { getByRole, queryByRole } = render(
      <TimeInput
        defaultValue={at(9, 15)}
        hourFormat="12"
        labels={{ ampm: 'Période' }}
      />
    );
    fireEvent.click(getByRole('combobox'));
    expect(getByRole('spinbutton', { name: 'Période' })).toHaveAttribute(
      'aria-valuetext',
      'AM'
    );
    expect(queryByRole('spinbutton', { name: 'AM/PM' })).toBeNull();
  });

  it("keeps the AM/PM wheel's name when labels.ampm is undefined", () => {
    // A locale table that has no `ampm` yet spreads in as an undefined key.
    const { getByRole } = render(
      <TimeInput
        defaultValue={at(13, 45)}
        hourFormat="12"
        labels={{ ampm: undefined }}
      />
    );
    fireEvent.click(getByRole('combobox'));
    expect(getByRole('spinbutton', { name: 'AM/PM' })).toHaveAttribute(
      'aria-valuetext',
      'PM'
    );
  });

  it('renders three wheels when enableSeconds=true', () => {
    const { getByRole, getAllByRole } = render(
      <TimeInput defaultValue={at(10, 20, 30)} enableSeconds />
    );
    fireEvent.click(getByRole('combobox'));
    // hours + minutes + seconds = 3 spinbuttons (no AM/PM column in 24h)
    expect(getAllByRole('spinbutton').length).toBe(3);
  });

  it('renders four wheels when hourFormat=12 + enableSeconds', () => {
    const { getByRole, getAllByRole } = render(
      <TimeInput defaultValue={at(13, 20, 30)} hourFormat="12" enableSeconds />
    );
    fireEvent.click(getByRole('combobox'));
    expect(getAllByRole('spinbutton').length).toBe(4);
  });

  it('a 12h format string drives a 12h wheel even when hourFormat is unset', () => {
    // The displayed format is the source of truth: the input shows 12h + AM/PM,
    // so the wheels must too (hours + minutes + AM/PM = 3 spinbuttons), despite
    // hourFormat defaulting to '24'.
    const { getByRole, getAllByRole } = render(
      <TimeInput defaultValue={at(13, 45)} format="hh:mm A" />
    );
    expect((getByRole('combobox') as HTMLInputElement).value).toBe('01:45 PM');
    fireEvent.click(getByRole('combobox'));
    expect(getAllByRole('spinbutton').length).toBe(3);
  });

  it('a 12h format string with seconds drives a 12h + seconds wheel', () => {
    const { getByRole, getAllByRole } = render(
      <TimeInput
        defaultValue={at(13, 20, 30)}
        format="hh:mm:ss A"
        enableSeconds
      />
    );
    fireEvent.click(getByRole('combobox'));
    // hours + minutes + seconds + AM/PM = 4 spinbuttons.
    expect(getAllByRole('spinbutton').length).toBe(4);
  });

  it('an explicit 24h format string wins over hourFormat="12" for the wheels', () => {
    // Inverse desync: the input renders 24h, so the wheels follow (no AM/PM
    // column → 2 spinbuttons), even though hourFormat="12" was passed.
    const { getByRole, getAllByRole } = render(
      <TimeInput defaultValue={at(13, 45)} format="HH:mm" hourFormat="12" />
    );
    expect((getByRole('combobox') as HTMLInputElement).value).toBe('13:45');
    fireEvent.click(getByRole('combobox'));
    expect(getAllByRole('spinbutton').length).toBe(2);
  });

  it('ArrowUp on hours wheel increments the hour', () => {
    const handler = vi.fn();
    const { getByRole, getAllByRole } = render(
      <TimeInput defaultValue={at(10, 0)} onChange={handler} />
    );
    fireEvent.click(getByRole('combobox'));
    const hoursWheel = getAllByRole('spinbutton')[0];
    fireEvent.keyDown(hoursWheel, { key: 'ArrowUp' });
    expect(handler).toHaveBeenCalled();
    const arg: Date = handler.mock.calls[0][0];
    expect(arg.getHours()).toBe(11);
  });

  it('ArrowDown on hours wheel decrements the hour', () => {
    const handler = vi.fn();
    const { getByRole, getAllByRole } = render(
      <TimeInput defaultValue={at(10, 0)} onChange={handler} />
    );
    fireEvent.click(getByRole('combobox'));
    fireEvent.keyDown(getAllByRole('spinbutton')[0], { key: 'ArrowDown' });
    const arg: Date = handler.mock.calls[0][0];
    expect(arg.getHours()).toBe(9);
  });

  it('ArrowRight moves focus from hours wheel to minutes wheel', () => {
    const { getByRole, getAllByRole } = render(
      <TimeInput defaultValue={at(10, 0)} />
    );
    fireEvent.click(getByRole('combobox'));
    const wheels = getAllByRole('spinbutton');
    wheels[0].focus();
    expect(document.activeElement).toBe(wheels[0]);
    fireEvent.keyDown(wheels[0], { key: 'ArrowRight' });
    expect(document.activeElement).toBe(wheels[1]);
  });

  it('ArrowLeft moves focus from minutes wheel to hours wheel', () => {
    const { getByRole, getAllByRole } = render(
      <TimeInput defaultValue={at(10, 0)} />
    );
    fireEvent.click(getByRole('combobox'));
    const wheels = getAllByRole('spinbutton');
    wheels[1].focus();
    fireEvent.keyDown(wheels[1], { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(wheels[0]);
  });

  it('clicking a non-centred item shifts the wheel to that item', () => {
    const handler = vi.fn();
    const { getByRole, getAllByRole } = render(
      <TimeInput defaultValue={at(10, 0)} onChange={handler} />
    );
    fireEvent.click(getByRole('combobox'));
    const hoursWheel = getAllByRole('spinbutton')[0];
    // Wheel renders a buffered window around the current value. Hour 12
    // (offset +2 from 10) is within the buffer.
    const target = Array.from(hoursWheel.querySelectorAll('button')).find(
      b => b.textContent?.trim() === '12'
    );
    fireEvent.click(target!);
    expect(handler).toHaveBeenCalled();
    const arg: Date = handler.mock.calls[0][0];
    expect(arg.getHours()).toBe(12);
  });

  it('hour wheel wraps past 23 to 0, showing both above the centre', () => {
    const { getByRole, getAllByRole } = render(
      <TimeInput defaultValue={at(23, 0)} />
    );
    fireEvent.click(getByRole('combobox'));
    const hoursWheel = getAllByRole('spinbutton')[0];
    const labels = Array.from(hoursWheel.querySelectorAll('button')).map(b =>
      b.textContent?.trim()
    );
    // 23 is centred; the wrap should render 00, 01, 02, … below it.
    expect(labels).toContain('23');
    expect(labels).toContain('00');
    expect(labels).toContain('01');
  });

  it('hour wheel wraps past 0 to 23, showing 23 / 22 above the centre', () => {
    const { getByRole, getAllByRole } = render(
      <TimeInput defaultValue={at(0, 0)} />
    );
    fireEvent.click(getByRole('combobox'));
    const hoursWheel = getAllByRole('spinbutton')[0];
    const labels = Array.from(hoursWheel.querySelectorAll('button')).map(b =>
      b.textContent?.trim()
    );
    expect(labels).toContain('00');
    expect(labels).toContain('23');
    expect(labels).toContain('22');
  });

  it('12-hour wheel shows neighbours wrapping across 12/01', () => {
    const v = new Date();
    v.setHours(12, 0, 0, 0); // displays as 12 PM
    const { getByRole, getAllByRole } = render(
      <TimeInput defaultValue={v} hourFormat="12" />
    );
    fireEvent.click(getByRole('combobox'));
    const hoursWheel = getAllByRole('spinbutton')[0];
    const labels = Array.from(hoursWheel.querySelectorAll('button')).map(b =>
      b.textContent?.trim()
    );
    expect(labels).toContain('12');
    expect(labels).toContain('11');
    expect(labels).toContain('01');
  });

  it('ArrowUp on AM/PM wheel toggles to PM in 12h mode', () => {
    const handler = vi.fn();
    const { getByRole, getAllByRole } = render(
      <TimeInput defaultValue={at(9, 0)} hourFormat="12" onChange={handler} />
    );
    fireEvent.click(getByRole('combobox'));
    const wheels = getAllByRole('spinbutton');
    // hours, minutes, ampm — ampm is last in 12h mode w/o seconds
    const ampmWheel = wheels[wheels.length - 1];
    fireEvent.keyDown(ampmWheel, { key: 'ArrowUp' });
    const arg: Date = handler.mock.calls[0][0];
    expect(arg.getHours()).toBe(21);
  });

  it('Alt+ArrowDown opens the popover from the focused field, and Alt+ArrowUp closes it', () => {
    const handler = vi.fn();
    const { getByRole, queryByRole } = render(
      <TimeInput
        openOnFocus={false}
        defaultValue={at(10, 0)}
        onChange={handler}
      />
    );
    const input = getByRole('combobox') as HTMLInputElement;
    act(() => {
      input.focus();
    });
    fireEvent.keyDown(input, { key: 'ArrowDown', altKey: true });
    expect(getByRole('dialog')).toBeInTheDocument();
    act(() => {
      input.focus();
    });
    fireEvent.keyDown(input, { key: 'ArrowUp', altKey: true });
    expect(queryByRole('dialog')).toBeNull();
    expect(input.value).toBe('10:00');
    expect(handler).not.toHaveBeenCalled();
  });

  it('Alt+ArrowUp on the wheel opening put focus on closes the popover and turns nothing', () => {
    const handler = vi.fn();
    const { getByRole, queryByRole } = render(
      <TimeInput
        openOnFocus={false}
        defaultValue={at(10, 0)}
        onChange={handler}
      />
    );
    const input = getByRole('combobox') as HTMLInputElement;
    act(() => {
      input.focus();
    });
    act(() => {
      fireEvent.keyDown(input, { key: 'ArrowDown', altKey: true });
    });
    const hours = document.activeElement as HTMLElement;
    expect(hours).toHaveAttribute('role', 'spinbutton');
    act(() => {
      fireEvent.keyDown(hours, { key: 'ArrowUp', altKey: true });
    });
    expect(queryByRole('dialog')).toBeNull();
    expect(handler).not.toHaveBeenCalled();
    expect(input).toHaveFocus();
  });

  it('Escape closes the popover', () => {
    const { getByRole, queryByRole } = render(<TimeInput />);
    fireEvent.click(getByRole('combobox'));
    expect(getByRole('dialog')).toBeInTheDocument();
    act(() => {
      fireEvent.keyDown(document, { key: 'Escape' });
    });
    expect(queryByRole('dialog')).toBeNull();
  });

  it('renders <input type="time"> when mobileNative=true', () => {
    const { container } = render(<TimeInput mobileNative={true} />);
    const native = container.querySelector('input[type="time"]');
    expect(native).not.toBeNull();
  });

  it('forwards step=1 when enableSeconds and mobileNative', () => {
    const { container } = render(
      <TimeInput mobileNative={true} enableSeconds />
    );
    const native = container.querySelector(
      'input[type="time"]'
    ) as HTMLInputElement;
    expect(native.step).toBe('1');
  });

  it('forwards step from incrementMinutes on the native input', () => {
    const { container } = render(
      <TimeInput mobileNative={true} incrementMinutes={15} />
    );
    const native = container.querySelector(
      'input[type="time"]'
    ) as HTMLInputElement;
    expect(native.step).toBe('900');
  });

  it('forwards step from incrementSeconds when enableSeconds', () => {
    const { container } = render(
      <TimeInput mobileNative={true} enableSeconds incrementSeconds={10} />
    );
    const native = container.querySelector(
      'input[type="time"]'
    ) as HTMLInputElement;
    expect(native.step).toBe('10');
  });

  it('forwards min and max to the native input', () => {
    const { container } = render(
      <TimeInput mobileNative={true} min={at(9, 0)} max={at(17, 30)} />
    );
    const native = container.querySelector(
      'input[type="time"]'
    ) as HTMLInputElement;
    expect(native.min).toBe('09:00');
    expect(native.max).toBe('17:30');
  });

  it('includes seconds in min/max when enableSeconds', () => {
    const { container } = render(
      <TimeInput
        mobileNative={true}
        enableSeconds
        min={at(9, 0, 15)}
        max={at(17, 30, 45)}
      />
    );
    const native = container.querySelector(
      'input[type="time"]'
    ) as HTMLInputElement;
    expect(native.min).toBe('09:00:15');
    expect(native.max).toBe('17:30:45');
  });

  it('native input renders the value and round-trips changes through onChange', () => {
    const handler = vi.fn();
    const { container } = render(
      <TimeInput
        mobileNative={true}
        defaultValue={at(13, 45)}
        onChange={handler}
      />
    );
    const native = container.querySelector(
      'input[type="time"]'
    ) as HTMLInputElement;
    expect(native.value).toBe('13:45');
    fireEvent.change(native, { target: { value: '14:30' } });
    let committed = handler.mock.calls[0][0] as Date;
    expect(committed.getHours()).toBe(14);
    expect(committed.getMinutes()).toBe(30);
    expect(committed.getSeconds()).toBe(0);
    fireEvent.change(native, { target: { value: '' } });
    expect(handler).toHaveBeenLastCalledWith(null);
  });

  it('native input round-trips seconds when enableSeconds', () => {
    const handler = vi.fn();
    const { container } = render(
      <TimeInput
        mobileNative={true}
        enableSeconds
        defaultValue={at(13, 45, 20)}
        onChange={handler}
      />
    );
    const native = container.querySelector(
      'input[type="time"]'
    ) as HTMLInputElement;
    expect(native.value).toBe('13:45:20');
    fireEvent.change(native, { target: { value: '14:30:55' } });
    const committed = handler.mock.calls[0][0] as Date;
    expect(committed.getHours()).toBe(14);
    expect(committed.getMinutes()).toBe(30);
    expect(committed.getSeconds()).toBe(55);
  });

  it('Now button sets the value to current time and closes', () => {
    const handler = vi.fn();
    const { getByText, getByLabelText, queryByRole } = render(
      <TimeInput openOnFocus={false} onChange={handler} />
    );
    fireEvent.click(getByLabelText('Choose time')); // launcher opens the popover
    fireEvent.click(getByText('Now'));
    expect(handler).toHaveBeenCalled();
    expect(handler.mock.calls[0][0]).toBeInstanceOf(Date);
    expect(queryByRole('dialog')).toBeNull();
  });

  it('Now snaps to the nearest minute increment', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 0, 1, 13, 42, 37));
    try {
      const handler = vi.fn();
      const { getByText, getByLabelText } = render(
        <TimeInput
          incrementMinutes={15}
          openOnFocus={false}
          onChange={handler}
        />
      );
      fireEvent.click(getByLabelText('Choose time')); // launcher opens the popover
      fireEvent.click(getByText('Now'));
      const result = handler.mock.calls[
        handler.mock.calls.length - 1
      ][0] as Date;
      expect(result.getHours()).toBe(13);
      expect(result.getMinutes()).toBe(45);
      expect(result.getSeconds()).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  });

  it('forwards ref to the input element', () => {
    const ref = React.createRef<HTMLInputElement>();
    render(<TimeInput ref={ref} />);
    expect(ref.current).toBeInstanceOf(HTMLInputElement);
  });

  it('Cancel button reverts to value at open time', () => {
    const handler = vi.fn();
    const { getByRole, getAllByRole, getByText } = render(
      <TimeInput defaultValue={at(10, 0)} onChange={handler} />
    );
    fireEvent.click(getByRole('combobox'));
    const hoursWheel = getAllByRole('spinbutton')[0];
    fireEvent.keyDown(hoursWheel, { key: 'ArrowUp' }); // 11
    fireEvent.keyDown(hoursWheel, { key: 'ArrowUp' }); // 12
    fireEvent.click(getByText('Cancel'));
    const last = handler.mock.calls[handler.mock.calls.length - 1][0] as Date;
    expect(last.getHours()).toBe(10);
  });

  it('OK button carries the timeinput-footer-ok marker class for the :has() primed style', () => {
    const { getByRole, getByText } = render(
      <TimeInput defaultValue={at(10, 0)} />
    );
    fireEvent.click(getByRole('combobox'));
    expect(getByText('OK').className).toMatch(/timeinput-footer-ok/);
  });

  it('clicking a wheel item moves focus to the wheel root so :focus emphasis applies', () => {
    const { getByRole, getAllByRole } = render(
      <TimeInput defaultValue={at(10, 0)} />
    );
    fireEvent.click(getByRole('combobox'));
    const hoursWheel = getAllByRole('spinbutton')[0];
    const selected = hoursWheel.querySelector('.is-selected');
    expect(selected).not.toBeNull();
    fireEvent.click(selected!);
    expect(document.activeElement).toBe(hoursWheel);
  });

  it('keeps a press on a wheel item from focusing the hidden item', () => {
    const { getByRole, getAllByRole } = render(
      <TimeInput defaultValue={at(10, 0)} />
    );
    fireEvent.click(getByRole('combobox'));
    const hoursWheel = getAllByRole('spinbutton')[0];
    const item = hoursWheel.querySelector('button:not(.is-selected)')!;
    // fireEvent returns false once a handler prevents the default, which is
    // what stops the browser focusing the item on mousedown.
    expect(fireEvent.mouseDown(item)).toBe(false);
  });

  it('keeps the wheel items out of the spinbutton, which owns no options', () => {
    const { getByRole, getAllByRole, queryAllByRole } = render(
      <TimeInput defaultValue={at(10, 0)} />
    );
    fireEvent.click(getByRole('combobox'));
    expect(queryAllByRole('option')).toHaveLength(0);
    getAllByRole('spinbutton').forEach(wheel => {
      const items = Array.from(wheel.querySelectorAll('button'));
      expect(items.length).toBeGreaterThan(0);
      items.forEach(item => {
        expect(item).toHaveAttribute('aria-hidden', 'true');
        expect(item).not.toHaveAttribute('role');
        expect(item).not.toHaveAttribute('aria-selected');
      });
    });
    // The value travels on the spinbutton itself.
    expect(getAllByRole('spinbutton')[0]).toHaveAttribute(
      'aria-valuetext',
      '10'
    );
  });

  it('Enter on a wheel closes the popover (commits the live value)', () => {
    const { getByRole, getAllByRole, queryByRole } = render(
      <TimeInput defaultValue={at(10, 0)} />
    );
    fireEvent.click(getByRole('combobox'));
    expect(getByRole('dialog')).toBeInTheDocument();
    fireEvent.keyDown(getAllByRole('spinbutton')[0], { key: 'Enter' });
    expect(queryByRole('dialog')).toBeNull();
  });

  it('OK button closes without reverting', () => {
    const { getByRole, getAllByRole, queryByRole, getByText } = render(
      <TimeInput defaultValue={at(10, 0)} />
    );
    fireEvent.click(getByRole('combobox'));
    fireEvent.keyDown(getAllByRole('spinbutton')[0], { key: 'ArrowDown' });
    fireEvent.click(getByText('OK'));
    expect(queryByRole('dialog')).toBeNull();
  });

  it('unselectableTimes renders matching items with the disabled attribute', () => {
    const { getByRole, getAllByRole } = render(
      <TimeInput
        defaultValue={at(11, 30)}
        unselectableTimes={d => d.getHours() === 12}
      />
    );
    fireEvent.click(getByRole('combobox'));
    const hoursWheel = getAllByRole('spinbutton')[0];
    const twelves = Array.from(hoursWheel.querySelectorAll('button')).filter(
      b => b.textContent === '12'
    );
    expect(twelves.length).toBeGreaterThan(0);
    twelves.forEach(b => {
      expect((b as HTMLButtonElement).disabled).toBe(true);
    });
    // A non-blocked hour stays enabled.
    const elevens = Array.from(hoursWheel.querySelectorAll('button')).filter(
      b => b.textContent === '11'
    );
    expect(elevens.length).toBeGreaterThan(0);
    elevens.forEach(b => {
      expect((b as HTMLButtonElement).disabled).toBe(false);
    });
  });

  it('unselectableTimes skip-ahead lands on the next valid hour', () => {
    const handler = vi.fn();
    const { getByRole, getAllByRole } = render(
      <TimeInput
        defaultValue={at(11, 0)}
        unselectableTimes={d => d.getHours() === 12}
        onChange={handler}
      />
    );
    fireEvent.click(getByRole('combobox'));
    fireEvent.keyDown(getAllByRole('spinbutton')[0], { key: 'ArrowUp' });
    const arg: Date = handler.mock.calls[0][0];
    expect(arg.getHours()).toBe(13);
  });

  it('unselectableTimes skip-ahead stays on the minute step', () => {
    const handler = vi.fn();
    const { getByRole, getAllByRole } = render(
      <TimeInput
        defaultValue={at(10, 0)}
        incrementMinutes={15}
        unselectableTimes={d => d.getMinutes() === 15}
        onChange={handler}
      />
    );
    fireEvent.click(getByRole('combobox'));
    fireEvent.keyDown(getAllByRole('spinbutton')[1], { key: 'ArrowUp' });
    const arg: Date = handler.mock.calls[0][0];
    expect(arg.getMinutes()).toBe(30);
  });

  it('unselectableTimes skip-ahead stays on the hour and second steps', () => {
    const handler = vi.fn();
    const { getByRole, getAllByRole } = render(
      <TimeInput
        defaultValue={at(10, 0)}
        hourFormat="12"
        enableSeconds
        incrementHours={2}
        incrementSeconds={20}
        unselectableTimes={d => d.getHours() === 12 || d.getSeconds() === 20}
        onChange={handler}
      />
    );
    fireEvent.click(getByRole('combobox'));
    // The 12-hour wheel steps 1, 3, 5, 7, 9, 11. Its 11 in the morning is
    // free, so stepping from a 10 the wheel doesn't hold lands there.
    fireEvent.keyDown(getAllByRole('spinbutton')[2], { key: 'ArrowUp' });
    expect(handler.mock.calls[0][0].getSeconds()).toBe(40);
  });

  it('sends a wheel back when its turn lands on a time it cannot take', () => {
    const handler = vi.fn();
    const { getByRole, getAllByRole } = render(
      <TimeInput
        defaultValue={at(17, 0)}
        hourFormat="12"
        unselectableTimes={d => d.getHours() < 12}
        onChange={handler}
      />
    );
    fireEvent.click(getByRole('combobox'));
    const ampm = getAllByRole('spinbutton')[2];
    fireEvent.keyDown(ampm, { key: 'ArrowDown' });
    expect(handler).not.toHaveBeenCalled();
    expect(ampm).toHaveAttribute('aria-valuetext', 'PM');
  });

  it('parse callback is invoked on blur', () => {
    const parse = vi.fn(() => at(8, 15));
    const handler = vi.fn();
    const { getByRole } = render(
      <TimeInput openOnFocus={false} parse={parse} onChange={handler} />
    );
    const input = getByRole('combobox') as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'morning' } });
    fireEvent.blur(input);
    expect(parse).toHaveBeenCalledWith('morning');
    expect(handler).toHaveBeenCalled();
  });

  it('uses custom labels for footer buttons', () => {
    const { getByRole, getByText } = render(
      <TimeInput
        labels={{ now: 'Maintenant', cancel: 'Annuler', ok: 'Valider' }}
      />
    );
    fireEvent.click(getByRole('combobox'));
    expect(getByText('Maintenant')).toBeInTheDocument();
    expect(getByText('Annuler')).toBeInTheDocument();
    expect(getByText('Valider')).toBeInTheDocument();
  });

  it('PageUp advances the hour wheel by 5', () => {
    const handler = vi.fn();
    const { getByRole, getAllByRole } = render(
      <TimeInput defaultValue={at(2, 0)} onChange={handler} />
    );
    fireEvent.click(getByRole('combobox'));
    fireEvent.keyDown(getAllByRole('spinbutton')[0], { key: 'PageUp' });
    const arg: Date = handler.mock.calls[handler.mock.calls.length - 1][0];
    expect(arg.getHours()).toBe(7);
  });

  it('Home skips a blocked midnight forward to the first allowed hour', () => {
    const handler = vi.fn();
    const { getAllByRole } = render(
      <TimeInput
        label="Start"
        inline
        mobileNative={false}
        hourFormat="24"
        defaultValue={new Date(2026, 5, 10, 1, 30)}
        unselectableTimes={d => d.getHours() === 0}
        onChange={handler}
      />
    );
    fireEvent.keyDown(getAllByRole('spinbutton')[0], { key: 'Home' });
    const arg: Date = handler.mock.calls[0][0];
    expect(arg.getHours()).toBe(1);
  });

  it('Home jumps to the first hour value', () => {
    const handler = vi.fn();
    const { getByRole, getAllByRole } = render(
      <TimeInput defaultValue={at(15, 0)} onChange={handler} />
    );
    fireEvent.click(getByRole('combobox'));
    fireEvent.keyDown(getAllByRole('spinbutton')[0], { key: 'Home' });
    const arg: Date = handler.mock.calls[0][0];
    expect(arg.getHours()).toBe(0);
  });

  it('End jumps to the last hour value', () => {
    const handler = vi.fn();
    const { getByRole, getAllByRole } = render(
      <TimeInput defaultValue={at(2, 0)} onChange={handler} />
    );
    fireEvent.click(getByRole('combobox'));
    fireEvent.keyDown(getAllByRole('spinbutton')[0], { key: 'End' });
    const arg: Date = handler.mock.calls[0][0];
    expect(arg.getHours()).toBe(23);
  });
});

// -------------------------------------------------------------------------
// Band pulse — the stationary selection band briefly scales + brightens on
// every wheel-item tick so users perceive a body-felt "thunk" even on iOS
// where no haptic API exists. Implemented via Web Animations API in
// TimeWheels.tsx; gated by `prefers-reduced-motion: reduce`.
//
// jsdom does not implement `Element.prototype.animate`, so we mock it.
// `window.matchMedia` is mocked separately per test to flip reduced-motion.
// -------------------------------------------------------------------------

describe('TimeInput band pulse', () => {
  let originalAnimate: typeof HTMLElement.prototype.animate | undefined;
  let originalMatchMedia: typeof window.matchMedia | undefined;
  let animateSpy: Mock;

  const setReducedMotion = (reduced: boolean) => {
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      writable: true,
      value: (query: string) =>
        ({
          matches: query.includes('reduce') ? reduced : false,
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

  beforeEach(() => {
    originalAnimate = HTMLElement.prototype.animate;
    originalMatchMedia = window.matchMedia;
    animateSpy = vi.fn(() => ({ cancel: vi.fn() }) as unknown as Animation);
    (HTMLElement.prototype as unknown as { animate: Mock }).animate =
      animateSpy;
  });

  afterEach(() => {
    if (originalAnimate) {
      HTMLElement.prototype.animate = originalAnimate;
    } else {
      delete (HTMLElement.prototype as unknown as { animate?: unknown })
        .animate;
    }
    if (originalMatchMedia) {
      window.matchMedia = originalMatchMedia;
    }
  });

  it('animates the band on each wheel tick (arrow-down)', () => {
    setReducedMotion(false);
    const { getByRole, getAllByRole } = render(
      <TimeInput defaultValue={at(12, 0)} />
    );
    fireEvent.click(getByRole('combobox'));
    animateSpy.mockClear();
    fireEvent.keyDown(getAllByRole('spinbutton')[0], { key: 'ArrowDown' });
    expect(animateSpy).toHaveBeenCalled();
    // Verify the animation targets scale + brightness (not just any animate).
    const [keyframes, options] = animateSpy.mock.calls[0];
    expect(JSON.stringify(keyframes)).toContain('scale(1.04)');
    expect(JSON.stringify(keyframes)).toContain('brightness(1.15)');
    expect(options).toMatchObject({ duration: 110, composite: 'replace' });
  });

  it('suppresses the pulse when prefers-reduced-motion is set', () => {
    setReducedMotion(true);
    const { getByRole, getAllByRole } = render(
      <TimeInput defaultValue={at(12, 0)} />
    );
    fireEvent.click(getByRole('combobox'));
    animateSpy.mockClear();
    fireEvent.keyDown(getAllByRole('spinbutton')[0], { key: 'ArrowDown' });
    expect(animateSpy).not.toHaveBeenCalled();
  });

  it('does not throw when Element.animate is unavailable', () => {
    setReducedMotion(false);
    delete (HTMLElement.prototype as unknown as { animate?: unknown }).animate;
    const { getByRole, getAllByRole } = render(
      <TimeInput defaultValue={at(12, 0)} />
    );
    fireEvent.click(getByRole('combobox'));
    expect(() =>
      fireEvent.keyDown(getAllByRole('spinbutton')[0], { key: 'ArrowDown' })
    ).not.toThrow();
  });
});

// -------------------------------------------------------------------------
// `haptics` prop — platform-appropriate feedback routing. Opting in:
//   - Android (navigator.vibrate present) → vibrate fires, no audio added
//   - iOS (navigator.vibrate absent)      → audio thunk auto-enabled
// Explicit `audioTick` always wins (manual opt-in overrides detection).
// We verify by mocking the AudioContext so we can detect when `playAudioTick`
// actually fires its oscillator.
// -------------------------------------------------------------------------

describe('TimeInput haptics prop', () => {
  let originalVibrate: typeof navigator.vibrate | undefined;
  let originalAudioContext: typeof window.AudioContext | undefined;
  let audioCtorSpy: Mock;

  const setVibrateAvailable = (available: boolean) => {
    if (available) {
      Object.defineProperty(navigator, 'vibrate', {
        value: vi.fn(),
        configurable: true,
      });
    } else {
      delete (navigator as unknown as { vibrate?: unknown }).vibrate;
    }
  };

  beforeEach(() => {
    // The audioTick module caches a singleton AudioContext across calls;
    // drop it so each test starts fresh and re-invokes our mock ctor.
    __resetAudioTickForTest();
    originalVibrate = navigator.vibrate;
    originalAudioContext = window.AudioContext;
    // Mock AudioContext so playAudioTick's createOscillator call is detectable
    // without actually playing sound.
    const lastOsc = {
      connect: vi.fn().mockReturnThis(),
      start: vi.fn(),
      stop: vi.fn(),
      type: 'triangle',
      frequency: {
        setValueAtTime: vi.fn(),
        exponentialRampToValueAtTime: vi.fn(),
      },
    };
    const mockCtx = {
      state: 'running' as AudioContextState,
      currentTime: 0,
      resume: vi.fn().mockResolvedValue(undefined),
      close: vi.fn().mockResolvedValue(undefined),
      createOscillator: vi.fn(() => lastOsc),
      createGain: vi.fn(() => ({
        gain: {
          setValueAtTime: vi.fn(),
          linearRampToValueAtTime: vi.fn(),
          exponentialRampToValueAtTime: vi.fn(),
        },
        connect: vi.fn().mockReturnThis(),
      })),
      destination: {},
    };
    audioCtorSpy = vi.fn(() => mockCtx);
    (window as unknown as { AudioContext: Mock }).AudioContext = audioCtorSpy;
  });

  afterEach(() => {
    __resetAudioTickForTest();
    if (originalVibrate) {
      Object.defineProperty(navigator, 'vibrate', {
        value: originalVibrate,
        configurable: true,
      });
    } else {
      delete (navigator as unknown as { vibrate?: unknown }).vibrate;
    }
    if (originalAudioContext) {
      window.AudioContext = originalAudioContext;
    } else {
      delete (window as unknown as { AudioContext?: unknown }).AudioContext;
    }
  });

  it('on iOS-like (no navigator.vibrate), haptics={true} enables audio thunk', () => {
    setVibrateAvailable(false);
    const { getByRole, getAllByRole } = render(
      <TimeInput defaultValue={at(12, 0)} haptics />
    );
    fireEvent.click(getByRole('combobox'));
    // Trigger a wheel tick — this calls commitPosition → tickFeedback →
    // playAudioTick → AudioContext construction.
    fireEvent.keyDown(getAllByRole('spinbutton')[0], { key: 'ArrowDown' });
    expect(audioCtorSpy).toHaveBeenCalled();
  });

  it('on Android-like (navigator.vibrate present), haptics={true} does NOT enable audio', () => {
    setVibrateAvailable(true);
    const { getByRole, getAllByRole } = render(
      <TimeInput defaultValue={at(12, 0)} haptics />
    );
    fireEvent.click(getByRole('combobox'));
    fireEvent.keyDown(getAllByRole('spinbutton')[0], { key: 'ArrowDown' });
    // The native vibrate API carries the haptic; no need to layer audio.
    expect(audioCtorSpy).not.toHaveBeenCalled();
  });

  it('audioTick={true} always wins, regardless of haptics or platform', () => {
    setVibrateAvailable(true);
    const { getByRole, getAllByRole } = render(
      <TimeInput defaultValue={at(12, 0)} audioTick />
    );
    fireEvent.click(getByRole('combobox'));
    fireEvent.keyDown(getAllByRole('spinbutton')[0], { key: 'ArrowDown' });
    expect(audioCtorSpy).toHaveBeenCalled();
  });

  it('haptics={false} (default) does not enable audio even without vibrate', () => {
    setVibrateAvailable(false);
    const { getByRole, getAllByRole } = render(
      <TimeInput defaultValue={at(12, 0)} />
    );
    fireEvent.click(getByRole('combobox'));
    fireEvent.keyDown(getAllByRole('spinbutton')[0], { key: 'ArrowDown' });
    expect(audioCtorSpy).not.toHaveBeenCalled();
  });
});

// -------------------------------------------------------------------------
// Segmented manual entry on the input field. Focus selects the hours
// segment; ArrowUp/Down increment; ArrowLeft/Right move; digits overwrite
// with auto-advance; a/p toggle AM/PM.
// -------------------------------------------------------------------------

describe('TimeInput segmented input entry', () => {
  it('selects the hours segment on focus (24h format)', () => {
    const { getByRole } = render(<TimeInput defaultValue={at(13, 45)} />);
    const input = getByRole('combobox') as HTMLInputElement;
    act(() => {
      input.focus();
    });
    expect(input.selectionStart).toBe(0);
    expect(input.selectionEnd).toBe(2);
  });

  it('ArrowUp on the focused input increments the hours segment', () => {
    const handler = vi.fn();
    const { getByRole } = render(
      <TimeInput defaultValue={at(13, 45)} onChange={handler} />
    );
    const input = getByRole('combobox') as HTMLInputElement;
    act(() => {
      input.focus();
    });
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    const arg: Date = handler.mock.calls[0][0];
    expect(arg.getHours()).toBe(14);
    expect(input.value).toBe('14:45');
  });

  it('ArrowDown on the focused input decrements the hours segment', () => {
    const handler = vi.fn();
    const { getByRole } = render(
      <TimeInput defaultValue={at(13, 45)} onChange={handler} />
    );
    const input = getByRole('combobox') as HTMLInputElement;
    act(() => {
      input.focus();
    });
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    const arg: Date = handler.mock.calls[0][0];
    expect(arg.getHours()).toBe(12);
  });

  it('ArrowRight moves selection to the minutes segment', () => {
    const { getByRole } = render(<TimeInput defaultValue={at(13, 45)} />);
    const input = getByRole('combobox') as HTMLInputElement;
    act(() => {
      input.focus();
    });
    fireEvent.keyDown(input, { key: 'ArrowRight' });
    expect(input.selectionStart).toBe(3);
    expect(input.selectionEnd).toBe(5);
  });

  it('ArrowLeft from minutes moves back to hours', () => {
    const { getByRole } = render(<TimeInput defaultValue={at(13, 45)} />);
    const input = getByRole('combobox') as HTMLInputElement;
    act(() => {
      input.focus();
    });
    fireEvent.keyDown(input, { key: 'ArrowRight' }); // → minutes
    fireEvent.keyDown(input, { key: 'ArrowLeft' }); // → hours
    expect(input.selectionStart).toBe(0);
    expect(input.selectionEnd).toBe(2);
  });

  it('digit entry overwrites the active segment and waits for a second digit when more are valid', () => {
    const handler = vi.fn();
    const { getByRole } = render(
      <TimeInput defaultValue={at(13, 45)} onChange={handler} />
    );
    const input = getByRole('combobox') as HTMLInputElement;
    act(() => {
      input.focus();
    });
    fireEvent.keyDown(input, { key: '2' }); // 24h first digit 2 is incomplete (20-23 still valid)
    const arg: Date = handler.mock.calls[0][0];
    expect(arg.getHours()).toBe(2);
    // Selection should still be on hours (no advance yet).
    expect(input.selectionStart).toBe(0);
    expect(input.selectionEnd).toBe(2);
  });

  it('auto-advances to minutes after a digit that completes the hours segment', () => {
    const { getByRole } = render(<TimeInput defaultValue={at(13, 45)} />);
    const input = getByRole('combobox') as HTMLInputElement;
    act(() => {
      input.focus();
    });
    fireEvent.keyDown(input, { key: '5' }); // 24h: 5 alone has no 2-digit continuation
    // Should have moved to minutes
    expect(input.selectionStart).toBe(3);
    expect(input.selectionEnd).toBe(5);
  });

  it('typing two digits fills hours and advances to minutes', () => {
    const handler = vi.fn();
    const { getByRole } = render(
      <TimeInput defaultValue={at(13, 45)} onChange={handler} />
    );
    const input = getByRole('combobox') as HTMLInputElement;
    act(() => {
      input.focus();
    });
    fireEvent.keyDown(input, { key: '2' });
    fireEvent.keyDown(input, { key: '3' });
    const arg: Date = handler.mock.calls[handler.mock.calls.length - 1][0];
    expect(arg.getHours()).toBe(23);
    expect(input.selectionStart).toBe(3);
    expect(input.selectionEnd).toBe(5);
  });

  it('p / a toggle AM/PM on the meridiem segment in 12h mode', () => {
    const handler = vi.fn();
    const { getByRole } = render(
      <TimeInput defaultValue={at(9, 0)} hourFormat="12" onChange={handler} />
    );
    const input = getByRole('combobox') as HTMLInputElement;
    act(() => {
      input.focus();
    });
    // Move to AM/PM segment (hours → minutes → ampm)
    fireEvent.keyDown(input, { key: 'ArrowRight' });
    fireEvent.keyDown(input, { key: 'ArrowRight' });
    fireEvent.keyDown(input, { key: 'p' });
    const arg: Date = handler.mock.calls[0][0];
    expect(arg.getHours()).toBe(21); // 9 AM → 9 PM
    fireEvent.keyDown(input, { key: 'a' });
    const arg2: Date = handler.mock.calls[handler.mock.calls.length - 1][0];
    expect(arg2.getHours()).toBe(9); // back to AM
  });

  it('Enter does not commit in segment mode (already live) but respects closeOnSelect', () => {
    const { getByRole, getByLabelText, queryByRole } = render(
      <TimeInput defaultValue={at(13, 45)} closeOnSelect openOnFocus={false} />
    );
    const input = getByRole('combobox') as HTMLInputElement;
    act(() => {
      input.focus();
    });
    fireEvent.click(getByLabelText('Choose time')); // launcher opens the popover
    expect(getByRole('dialog')).toBeInTheDocument();
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(queryByRole('dialog')).toBeNull();
  });

  it('Tab clears segment selection so focus can move out naturally', () => {
    const { getByRole } = render(<TimeInput defaultValue={at(13, 45)} />);
    const input = getByRole('combobox') as HTMLInputElement;
    act(() => {
      input.focus();
    });
    fireEvent.keyDown(input, { key: 'Tab' });
    // After Tab, ArrowDown should fall back to legacy "open popover" since
    // segment mode is no longer engaged.
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    // (The popover should be open from focus; verify nothing crashes.)
    expect(input).toBeInTheDocument();
  });

  it('falls back to free-form text entry when format uses Intl options', () => {
    const handler = vi.fn();
    const { getByRole } = render(
      <TimeInput
        defaultValue={at(13, 45)}
        format={{ hour: '2-digit', minute: '2-digit' }}
        onChange={handler}
      />
    );
    const input = getByRole('combobox') as HTMLInputElement;
    act(() => {
      input.focus();
    });
    // Should NOT have entered segment mode → selectionEnd shouldn't be the
    // segment range (since there's no segment map). Free-form behavior
    // means selection range isn't set by the picker.
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    // onChange should not fire from arrow keys in free-form mode.
    expect(handler).not.toHaveBeenCalled();
  });

  it('rejects an ArrowUp that lands on an unselectable hour', () => {
    const handler = vi.fn();
    const { getByRole } = render(
      <TimeInput
        defaultValue={at(11, 45)}
        unselectableTimes={d => d.getHours() === 12}
        onChange={handler}
      />
    );
    const input = getByRole('combobox') as HTMLInputElement;
    act(() => {
      input.focus();
    });
    // Hours segment is selected on focus; 11 → 12 is blocked.
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect(handler).not.toHaveBeenCalled();
    expect(input.value).toBe('11:45');
  });

  it('rejects digit entry that completes to a blocked hour', () => {
    const handler = vi.fn();
    const { getByRole } = render(
      <TimeInput
        defaultValue={at(11, 45)}
        unselectableTimes={d => d.getHours() === 12}
        onChange={handler}
      />
    );
    const input = getByRole('combobox') as HTMLInputElement;
    act(() => {
      input.focus();
    });
    fireEvent.keyDown(input, { key: '1' });
    fireEvent.keyDown(input, { key: '2' });
    // No commit may carry the blocked hour, and the text never shows it.
    for (const call of handler.mock.calls) {
      expect((call[0] as Date).getHours()).not.toBe(12);
    }
    expect(input.value).not.toBe('12:45');
  });

  it('still commits unblocked edits when an unselectableTimes predicate is set', () => {
    const handler = vi.fn();
    const { getByRole } = render(
      <TimeInput
        defaultValue={at(11, 45)}
        unselectableTimes={d => d.getHours() === 12}
        onChange={handler}
      />
    );
    const input = getByRole('combobox') as HTMLInputElement;
    act(() => {
      input.focus();
    });
    // 11 → 10 is not blocked, so the edit goes through.
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    const arg = handler.mock.calls[0][0] as Date;
    expect(arg.getHours()).toBe(10);
    expect(arg.getMinutes()).toBe(45);
    expect(input.value).toBe('10:45');
  });
});

describe('TimeInput editable / popover modes', () => {
  it('editable={false}: typing / arrows do not change the value', () => {
    const handler = vi.fn();
    const { getByRole } = render(
      <TimeInput
        defaultValue={at(13, 45)}
        editable={false}
        onChange={handler}
      />
    );
    const input = getByRole('combobox') as HTMLInputElement;
    expect(input.readOnly).toBe(true);
    act(() => {
      input.focus();
    });
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    fireEvent.keyDown(input, { key: '9' });
    expect(handler).not.toHaveBeenCalled();
    expect(input.value).toBe('13:45');
  });

  it('editable={false} with required stays in constraint validation and ignores typed input (#3349)', () => {
    const { getByRole, rerender } = render(
      <TimeInput required editable={false} />
    );
    const input = getByRole('combobox') as HTMLInputElement;
    expect(input).not.toHaveAttribute('readonly');
    expect(input).toHaveAttribute('aria-readonly', 'true');
    expect(input).toHaveAttribute('inputmode', 'none');
    expect(input.checkValidity()).toBe(false);
    fireEvent.change(input, { target: { value: '13:45' } });
    expect(input.value).toBe('');

    rerender(<TimeInput required editable={false} readOnly />);
    expect(input).toHaveAttribute('readonly');
    expect(input).not.toHaveAttribute('aria-readonly');
    expect(input).not.toHaveAttribute('inputmode');
    expect(input.checkValidity()).toBe(true);

    rerender(<TimeInput required editable={false} popover={false} />);
    expect(input).toHaveAttribute('readonly');
    expect(input).not.toHaveAttribute('aria-readonly');
    expect(input).not.toHaveAttribute('inputmode');
    expect(input.checkValidity()).toBe(true);
  });

  it('editable={false}: the popover still opens on click', () => {
    const { getByRole } = render(
      <TimeInput defaultValue={at(13, 45)} editable={false} />
    );
    const input = getByRole('combobox') as HTMLInputElement;
    fireEvent.click(input);
    expect(getByRole('dialog')).toBeInTheDocument();
  });

  it('popover={false}: focus / click / ArrowDown do not open a dialog', () => {
    const { getByRole, queryByRole } = render(
      <TimeInput defaultValue={at(13, 45)} popover={false} />
    );
    const input = getByRole('combobox') as HTMLInputElement;
    fireEvent.focus(input);
    fireEvent.click(input);
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(queryByRole('dialog')).toBeNull();
  });

  it('popover={false}: still supports segmented typing (input-only)', () => {
    const handler = vi.fn();
    const { getByRole, queryByRole } = render(
      <TimeInput defaultValue={at(13, 45)} popover={false} onChange={handler} />
    );
    const input = getByRole('combobox') as HTMLInputElement;
    act(() => {
      input.focus();
    });
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect((handler.mock.calls[0][0] as Date).getHours()).toBe(14);
    expect(queryByRole('dialog')).toBeNull();
  });
});

describe('TimeInput launcher icon', () => {
  it('opens the popover when the launcher is clicked, and toggles it closed', () => {
    const { getByLabelText, queryByRole } = render(
      <TimeInput openOnFocus={false} />
    );
    const trigger = getByLabelText('Choose time');
    expect(queryByRole('dialog')).toBeNull();
    fireEvent.click(trigger);
    expect(queryByRole('dialog')).toBeInTheDocument();
    fireEvent.click(trigger);
    expect(queryByRole('dialog')).toBeNull();
  });

  it('triggerIcon={false} renders no launcher', () => {
    const { queryByLabelText } = render(<TimeInput triggerIcon={false} />);
    expect(queryByLabelText('Choose time')).toBeNull();
  });

  it('renders no launcher when popover={false} or inline', () => {
    const { queryByLabelText, rerender } = render(
      <TimeInput popover={false} />
    );
    expect(queryByLabelText('Choose time')).toBeNull();
    rerender(<TimeInput inline />);
    expect(queryByLabelText('Choose time')).toBeNull();
  });

  it('disables the launcher when readOnly', () => {
    const { getByLabelText, queryByRole } = render(
      <TimeInput readOnly defaultValue={at(13, 45)} />
    );
    const trigger = getByLabelText('Choose time') as HTMLButtonElement;
    expect(trigger.disabled).toBe(true);
    fireEvent.click(trigger);
    expect(queryByRole('dialog')).toBeNull();
  });

  it('editable={false} keeps the launcher working (picker-only)', () => {
    const { getByLabelText, getByRole } = render(
      <TimeInput editable={false} openOnFocus={false} />
    );
    fireEvent.click(getByLabelText('Choose time'));
    expect(getByRole('dialog')).toBeInTheDocument();
  });

  it('gives way to whichever spinner is drawn', () => {
    // Its own Control draws the spinner where the launcher sits.
    const own = render(<TimeInput isLoading />);
    expect(own.container.querySelectorAll('.is-loading')).toHaveLength(1);
    expect(own.queryByLabelText('Choose time')).toBeNull();
    own.unmount();

    // Inside a Control it renders none, so nothing is drawn to give way to.
    const inner = render(
      <Field>
        <Control>
          <TimeInput isLoading />
        </Control>
      </Field>
    );
    expect(inner.container.querySelector('.is-loading')).toBeNull();
    expect(inner.getByLabelText('Choose time').tagName).toBe('BUTTON');
    inner.unmount();

    // A loading Control it sits in draws the spinner in the same place.
    const outer = render(
      <Field>
        <Control isLoading>
          <TimeInput />
        </Control>
      </Field>
    );
    expect(outer.container.querySelectorAll('.is-loading')).toHaveLength(1);
    expect(outer.queryByLabelText('Choose time')).toBeNull();
    outer.unmount();

    // An explicit `triggerIcon` still wins.
    const forced = render(
      <Field>
        <Control isLoading>
          <TimeInput triggerIcon />
        </Control>
      </Field>
    );
    expect(forced.getByLabelText('Choose time').tagName).toBe('BUTTON');
  });

  it('TimeInputBase gives way to a loading Control it sits in', () => {
    const loading = render(
      <Field>
        <Control isLoading>
          <TimeInputBase />
        </Control>
      </Field>
    );
    expect(loading.queryByLabelText('Choose time')).toBeNull();
    loading.unmount();

    const idle = render(
      <Field>
        <Control>
          <TimeInputBase />
        </Control>
      </Field>
    );
    expect(idle.getByLabelText('Choose time').tagName).toBe('BUTTON');
    idle.unmount();

    const forced = render(
      <Field>
        <Control isLoading>
          <TimeInputBase triggerIcon />
        </Control>
      </Field>
    );
    expect(forced.getByLabelText('Choose time').tagName).toBe('BUTTON');
  });
});

// -------------------------------------------------------------------------
// Small-viewport (mobile) footer: when the custom popover renders on a small
// viewport (mobileNative={false} forces it), the panel gains the iOS-style
// Reset / ✓ footer instead of the desktop OK / Now / Cancel buttons.
// -------------------------------------------------------------------------

describe('TimeInput mobile footer', () => {
  let originalMatchMedia: typeof window.matchMedia | undefined;

  beforeEach(() => {
    originalMatchMedia = window.matchMedia;
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      writable: true,
      value: (query: string) =>
        ({
          matches: query.includes('max-width'),
          media: query,
          addEventListener: () => {},
          removeEventListener: () => {},
          addListener: () => {},
          removeListener: () => {},
          dispatchEvent: () => true,
          onchange: null,
        }) as unknown as MediaQueryList,
    });
  });

  afterEach(() => {
    if (originalMatchMedia) {
      window.matchMedia = originalMatchMedia;
    }
  });

  it('Reset reverts to the value at open and closes', () => {
    const handler = vi.fn();
    const { getByRole, getByText, getAllByRole, queryByRole } = render(
      <TimeInput
        mobileNative={false}
        defaultValue={at(13, 45)}
        onChange={handler}
      />
    );
    fireEvent.click(getByRole('combobox'));
    fireEvent.keyDown(getAllByRole('spinbutton')[0], { key: 'ArrowUp' });
    expect((handler.mock.calls[0][0] as Date).getHours()).toBe(14);
    fireEvent.click(getByText('Reset'));
    const reverted = handler.mock.calls[
      handler.mock.calls.length - 1
    ][0] as Date;
    expect(reverted.getHours()).toBe(13);
    expect(reverted.getMinutes()).toBe(45);
    expect(queryByRole('dialog')).toBeNull();
  });

  it('the ✓ button closes the popover', () => {
    const { getByRole, getByLabelText, queryByRole } = render(
      <TimeInput mobileNative={false} defaultValue={at(13, 45)} />
    );
    fireEvent.click(getByRole('combobox'));
    fireEvent.click(getByLabelText('Done'));
    expect(queryByRole('dialog')).toBeNull();
  });
});

// -------------------------------------------------------------------------
// Remaining TimeInputBase branches: controlled values, min/max clamping of
// wheel changes, the noon base for segmented entry on an empty field,
// free-form blur parsing, inline hidden inputs, and the bare base component.
// -------------------------------------------------------------------------

describe('TimeInputBase remaining branches', () => {
  it('bare TimeInputBase renders the default launcher and opens/closes without callbacks', () => {
    const { getByRole, getByLabelText, queryByRole } = render(
      <TimeInputBase />
    );
    expect(getByLabelText('Choose time').tagName).toBe('BUTTON');
    fireEvent.click(getByRole('combobox'));
    expect(getByRole('dialog')).toBeInTheDocument();
    act(() => {
      fireEvent.keyDown(document, { key: 'Escape' });
    });
    expect(queryByRole('dialog')).toBeNull();
  });

  it('controlled value drives the text; value={null} renders empty', () => {
    const { getByRole, rerender } = render(
      <TimeInputBase value={at(13, 45)} />
    );
    expect((getByRole('combobox') as HTMLInputElement).value).toBe('13:45');
    rerender(<TimeInputBase value={null} />);
    expect((getByRole('combobox') as HTMLInputElement).value).toBe('');
  });

  it('controlled: a wheel change reports through onChange without internal state', () => {
    const handler = vi.fn();
    const { getByRole, getAllByRole } = render(
      <TimeInputBase value={at(10, 0)} onChange={handler} />
    );
    const input = getByRole('combobox') as HTMLInputElement;
    fireEvent.click(input);
    fireEvent.keyDown(getAllByRole('spinbutton')[0], { key: 'ArrowUp' });
    expect((handler.mock.calls[0][0] as Date).getHours()).toBe(11);
    // The parent did not update `value`, so the text stays at 10:00.
    expect(input.value).toBe('10:00');
  });

  it('follows value while it is given, and its own state, as it last held it, once it goes', () => {
    const handler = vi.fn();
    const { getByRole, getAllByRole, rerender } = render(
      <TimeInputBase defaultValue={at(10, 0)} onChange={handler} />
    );
    const input = getByRole('combobox') as HTMLInputElement;
    fireEvent.click(input);
    fireEvent.keyDown(getAllByRole('spinbutton')[0], { key: 'ArrowUp' });
    expect(input.value).toBe('11:00');

    rerender(<TimeInputBase value={at(15, 30)} onChange={handler} />);
    expect(input.value).toBe('15:30');
    // Held by the caller, so turning a wheel only reports.
    fireEvent.keyDown(getAllByRole('spinbutton')[0], { key: 'ArrowUp' });
    expect((handler.mock.lastCall![0] as Date).getHours()).toBe(16);
    expect(input.value).toBe('15:30');

    rerender(<TimeInputBase onChange={handler} />);
    expect(input.value).toBe('11:00');
  });

  it('derives the popover id from the id prop', () => {
    const { getByRole } = render(<TimeInputBase id="shift-start" />);
    fireEvent.click(getByRole('combobox'));
    expect(getByRole('combobox').getAttribute('aria-controls')).toBe(
      'shift-start-popover'
    );
  });

  it('gives the wheels inside the popover an id of their own', () => {
    for (const id of ['shift-start', undefined]) {
      const { getByRole, container, unmount } = render(
        <TimeInputBase id={id} />
      );
      fireEvent.click(getByRole('combobox'));
      const popoverId = getByRole('combobox').getAttribute('aria-controls')!;
      const ids = Array.from(
        document.querySelectorAll('[id]'),
        el => el.id
      ).filter(found => found.startsWith(popoverId));
      expect(ids).toEqual([popoverId, `${popoverId}-time`]);
      expect(getByRole('dialog').id).toBe(popoverId);
      expect(container.querySelector('.timeinput')?.getAttribute('id')).toBe(
        `${popoverId}-time`
      );
      unmount();
    }
  });

  it('keeps the inline wheels on the id they had, with no popover to share it', () => {
    const { container } = render(<TimeInputBase id="shift-start" inline />);
    expect(
      container.querySelectorAll('[id="shift-start-popover"]')
    ).toHaveLength(1);
    expect(container.querySelector('.timeinput')).toHaveAttribute(
      'id',
      'shift-start-popover'
    );
  });

  it('fires onOpen once even when an open request repeats, and onClose on close', () => {
    const onOpen = vi.fn();
    const onClose = vi.fn();
    const { getByRole } = render(
      <TimeInputBase onOpen={onOpen} onClose={onClose} />
    );
    const input = getByRole('combobox');
    fireEvent.click(input);
    fireEvent.click(input); // already open — no duplicate onOpen
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();
    act(() => {
      fireEvent.keyDown(document, { key: 'Escape' });
    });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('wheels start at 00:00 when there is no value and spin from today', () => {
    const handler = vi.fn();
    const { getByRole, getAllByRole } = render(
      <TimeInput onChange={handler} />
    );
    fireEvent.click(getByRole('combobox'));
    fireEvent.keyDown(getAllByRole('spinbutton')[0], { key: 'ArrowUp' });
    const arg = handler.mock.calls[0][0] as Date;
    expect(arg.getHours()).toBe(1);
    expect(arg.getMinutes()).toBe(0);
  });

  it('seconds wheel defaults to 00 when there is no value', () => {
    const handler = vi.fn();
    const { getByRole, getAllByRole } = render(
      <TimeInput enableSeconds onChange={handler} />
    );
    fireEvent.click(getByRole('combobox'));
    const wheels = getAllByRole('spinbutton');
    expect(wheels.length).toBe(3);
    fireEvent.keyDown(wheels[2], { key: 'ArrowUp' });
    const arg = handler.mock.calls[0][0] as Date;
    expect(arg.getSeconds()).toBe(1);
    expect(arg.getHours()).toBe(0);
  });

  it('a wheel on an empty field keeps none of the clock it starts from but the date', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 9, 7, 14, 23, 10, 507));
    try {
      for (const [enableSeconds, wheel, expected] of [
        [false, 0, new Date(2026, 9, 7, 1, 0, 0, 0)],
        [true, 2, new Date(2026, 9, 7, 0, 0, 1, 0)],
      ] as const) {
        const handler = vi.fn();
        const { getByRole, getAllByRole, unmount } = render(
          <TimeInput enableSeconds={enableSeconds} onChange={handler} />
        );
        fireEvent.click(getByRole('combobox'));
        fireEvent.keyDown(getAllByRole('spinbutton')[wheel], {
          key: 'ArrowUp',
        });
        expect(handler).toHaveBeenLastCalledWith(expected);
        unmount();
      }
    } finally {
      vi.useRealTimers();
    }
  });

  it('rejects a wheel change that falls outside min/max', () => {
    const handler = vi.fn();
    const { getByRole, getAllByRole } = render(
      <TimeInput
        defaultValue={at(10, 0)}
        min={at(10, 0)}
        max={at(10, 30)}
        onChange={handler}
      />
    );
    fireEvent.click(getByRole('combobox'));
    // ArrowDown steps back to 09:00, below min, so the change is dropped.
    fireEvent.keyDown(getAllByRole('spinbutton')[0], { key: 'ArrowDown' });
    expect(handler).not.toHaveBeenCalled();
    expect((getByRole('combobox') as HTMLInputElement).value).toBe('10:00');
  });

  it('segmented entry on an empty field seeds from a noon base', () => {
    const handler = vi.fn();
    const { getByRole } = render(
      <TimeInput openOnFocus={false} onChange={handler} />
    );
    const input = getByRole('combobox') as HTMLInputElement;
    act(() => {
      input.focus();
    });
    // The editable base is noon, so the hour calculation is unambiguous.
    expect(input.value).toBe('12:00');
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    const arg = handler.mock.calls[0][0] as Date;
    expect(arg.getHours()).toBe(13);
    expect(arg.getMinutes()).toBe(0);
    expect(input.value).toBe('13:00');
  });

  it('free-form text parses on blur with the default format', () => {
    const handler = vi.fn();
    const { getByRole } = render(
      <TimeInput openOnFocus={false} onChange={handler} />
    );
    const input = getByRole('combobox') as HTMLInputElement;
    fireEvent.change(input, { target: { value: '09:30' } });
    fireEvent.blur(input);
    const arg = handler.mock.calls[0][0] as Date;
    expect(arg.getHours()).toBe(9);
    expect(arg.getMinutes()).toBe(30);
  });

  it('free-form text parses on blur with an explicit format string', () => {
    const handler = vi.fn();
    const { getByRole } = render(
      <TimeInput openOnFocus={false} format="h:mm A" onChange={handler} />
    );
    const input = getByRole('combobox') as HTMLInputElement;
    fireEvent.change(input, { target: { value: '9:30 PM' } });
    fireEvent.blur(input);
    const arg = handler.mock.calls[0][0] as Date;
    expect(arg.getHours()).toBe(21);
    expect(arg.getMinutes()).toBe(30);
  });

  it('Intl-options formats fall back to the 24h default format for blur parsing', () => {
    const handler = vi.fn();
    const { getByRole } = render(
      <TimeInput
        openOnFocus={false}
        format={{ hour: '2-digit', minute: '2-digit' }}
        onChange={handler}
      />
    );
    const input = getByRole('combobox') as HTMLInputElement;
    fireEvent.change(input, { target: { value: '08:45' } });
    fireEvent.blur(input);
    const arg = handler.mock.calls[0][0] as Date;
    expect(arg.getHours()).toBe(8);
    expect(arg.getMinutes()).toBe(45);
  });

  it('free-form blur with a blocked time reverts without committing', () => {
    // 'H:mm' has a variable-width token → no segment map → free-form path.
    const handler = vi.fn();
    const { getByRole } = render(
      <TimeInput
        openOnFocus={false}
        format="H:mm"
        unselectableTimes={d => d.getHours() === 12}
        onChange={handler}
      />
    );
    const input = getByRole('combobox') as HTMLInputElement;
    fireEvent.change(input, { target: { value: '12:30' } });
    fireEvent.blur(input);
    expect(handler).not.toHaveBeenCalled();
    expect(input.value).toBe('');
  });

  it('whitespace-only text reverts on blur without committing', () => {
    const handler = vi.fn();
    const { getByRole } = render(
      <TimeInput
        defaultValue={at(13, 45)}
        openOnFocus={false}
        onChange={handler}
      />
    );
    const input = getByRole('combobox') as HTMLInputElement;
    fireEvent.change(input, { target: { value: '   ' } });
    fireEvent.blur(input);
    expect(handler).not.toHaveBeenCalled();
    expect(input.value).toBe('13:45');
  });

  it('a malformed native value commits null (invalid-format guard)', () => {
    // jsdom sanitizes bad values to '' before React sees them, so force the
    // value getter to surface a malformed string to the change handler.
    const handler = vi.fn();
    const { container } = render(
      <TimeInput mobileNative={true} onChange={handler} />
    );
    const native = container.querySelector(
      'input[type="time"]'
    ) as HTMLInputElement;
    Object.defineProperty(native, 'value', {
      configurable: true,
      get: () => 'not-a-time',
      set: () => {},
    });
    fireEvent.change(native);
    expect(handler).toHaveBeenCalledWith(null);
  });

  it('supports a callback ref', () => {
    const refFn = vi.fn();
    render(<TimeInput ref={refFn} />);
    expect(refFn).toHaveBeenCalledWith(expect.any(HTMLInputElement));
  });

  it('inline renders the wheels without a popover and emits a hidden input for name', () => {
    const { container, queryByRole, getAllByRole } = render(
      <TimeInput inline name="start" defaultValue={at(13, 45)} />
    );
    expect(queryByRole('dialog')).toBeNull();
    expect(getAllByRole('spinbutton').length).toBe(2);
    const hidden = container.querySelector(
      'input[type="hidden"]'
    ) as HTMLInputElement;
    expect(hidden.value).toBe('13:45');
  });

  it('inline with name but no value emits an empty hidden input', () => {
    const { container } = render(<TimeInput inline name="start" />);
    const hidden = container.querySelector(
      'input[type="hidden"]'
    ) as HTMLInputElement;
    expect(hidden).not.toBeNull();
    expect(hidden.value).toBe('');
  });

  it('inline without a name emits no hidden input', () => {
    const { container } = render(
      <TimeInput inline defaultValue={at(13, 45)} />
    );
    expect(container.querySelector('input[type="hidden"]')).toBeNull();
  });
});

describe('TimeInput label association (#368)', () => {
  it('associates the label with the input via htmlFor/id', () => {
    const { getByRole, container } = render(<TimeInput label="Departure" />);
    const input = getByRole('combobox');
    expect(input.id).toBeTruthy();
    expect(container.querySelector('label.label')).toHaveAttribute(
      'for',
      input.id
    );
  });

  it('injects no id without a label', () => {
    const { getByRole } = render(<TimeInput />);
    expect(getByRole('combobox')).not.toHaveAttribute('id');
  });

  it('names the inline group by its label, which points at no control', () => {
    const { container } = render(<TimeInput label="Departure" inline />);
    const label = container.querySelector('label.label');
    expect(label).toHaveTextContent('Departure');
    expect(label).not.toHaveAttribute('for');
    expect(container.querySelector('[role="group"]')).toHaveAttribute(
      'aria-labelledby',
      label!.id
    );
  });
});

describe('TimeInput color on the wheels (#701)', () => {
  // `_timeinput.scss` colours a wheel through `.timeinput-wheel.is-<colour>`,
  // so the modifier has to land on every wheel root, not only on the input.
  it('puts the colour modifier on every inline wheel', () => {
    const { getAllByRole } = render(
      <TimeInput inline color="danger" enableSeconds />
    );
    const wheels = getAllByRole('spinbutton');
    expect(wheels.length).toBe(3);
    for (const wheel of wheels) {
      expect(wheel).toHaveClass('timeinput-wheel', 'is-danger');
    }
  });

  it('puts the colour modifier on every popover wheel, AM/PM included', () => {
    const { getByRole, getAllByRole } = render(
      <TimeInput color="success" hourFormat="12" enableSeconds />
    );
    fireEvent.click(getByRole('combobox'));
    const wheels = getAllByRole('spinbutton');
    expect(wheels.length).toBe(4);
    for (const wheel of wheels) {
      expect(wheel).toHaveClass('timeinput-wheel', 'is-success');
    }
  });

  it('prefixes the colour modifier with the configured class prefix', () => {
    const { getAllByRole } = render(
      <ConfigProvider classPrefix="bestax-">
        <TimeInput inline color="warning" />
      </ConfigProvider>
    );
    for (const wheel of getAllByRole('spinbutton')) {
      expect(wheel).toHaveClass('bestax-timeinput-wheel', 'bestax-is-warning');
      expect(wheel).not.toHaveClass('is-warning');
    }
  });

  it('adds no colour modifier to the wheels without a color', () => {
    const { getAllByRole } = render(<TimeInput inline />);
    for (const wheel of getAllByRole('spinbutton')) {
      expect(wheel.className).not.toMatch(
        /\bis-(primary|link|info|success|warning|danger)\b/
      );
    }
  });
});

describe('TimeInput focus handed back on close', () => {
  // The popover's focus trap returns focus to the input as it closes. With
  // openOnFocus (the default) that focus must not open the popover again.
  const openByFocus = (input: HTMLElement) => {
    act(() => {
      input.focus();
    });
  };
  const pressEscape = () => {
    act(() => {
      fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    });
  };

  it('Escape closes it and leaves focus on the input', () => {
    const onOpen = vi.fn();
    const { getByRole, queryByRole } = render(
      <TimeInput defaultValue={at(9, 30)} onOpen={onOpen} />
    );
    const input = getByRole('combobox');
    openByFocus(input);
    expect(getByRole('dialog')).toBeInTheDocument();
    // The trap moved focus into the popover.
    expect(input).not.toHaveFocus();
    pressEscape();
    expect(queryByRole('dialog')).toBeNull();
    expect(input).toHaveFocus();
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it('a footer button closes it the same way', () => {
    const { getByRole, getByText, queryByRole } = render(
      <TimeInput defaultValue={at(9, 30)} />
    );
    const input = getByRole('combobox');
    openByFocus(input);
    act(() => {
      fireEvent.click(getByText('OK'));
    });
    expect(queryByRole('dialog')).toBeNull();
    expect(input).toHaveFocus();
  });

  it('a click outside closes it for good', () => {
    const { getByRole, queryByRole } = render(
      <>
        <TimeInput defaultValue={at(9, 30)} />
        <button>Elsewhere</button>
      </>
    );
    openByFocus(getByRole('combobox'));
    const elsewhere = getByRole('button', { name: 'Elsewhere' });
    // pointerDown closes the popover without moving focus, and the focus()
    // after it stands in for the browser moving focus to what was clicked.
    act(() => {
      fireEvent.pointerDown(elsewhere);
    });
    act(() => {
      elsewhere.focus();
    });
    expect(queryByRole('dialog')).toBeNull();
    expect(elsewhere).toHaveFocus();
  });

  it('hands focus to the input when the launcher opened it', () => {
    // Some browsers don't focus a button when it is clicked, so nothing in
    // the picker had focus when the popover opened.
    const onOpen = vi.fn();
    const { getByRole, queryByRole } = render(
      <TimeInput defaultValue={at(9, 30)} onOpen={onOpen} />
    );
    act(() => {
      fireEvent.click(getByRole('button', { name: 'Choose time' }));
    });
    expect(getByRole('dialog')).toBeInTheDocument();
    pressEscape();
    expect(queryByRole('dialog')).toBeNull();
    expect(getByRole('combobox')).toHaveFocus();
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it('opens again when the user comes back to the input', () => {
    const { getByRole, queryByRole } = render(
      <>
        <TimeInput defaultValue={at(9, 30)} />
        <button>Elsewhere</button>
      </>
    );
    const input = getByRole('combobox');
    openByFocus(input);
    pressEscape();
    expect(queryByRole('dialog')).toBeNull();

    // A click on the input focus is already on.
    fireEvent.click(input);
    expect(getByRole('dialog')).toBeInTheDocument();
    pressEscape();
    expect(queryByRole('dialog')).toBeNull();

    // Leaving and coming back.
    act(() => {
      getByRole('button', { name: 'Elsewhere' }).focus();
    });
    openByFocus(input);
    expect(getByRole('dialog')).toBeInTheDocument();
  });

  describe('commits nothing the user did not type or pick', () => {
    const renderWith = (defaultValue: Date | null) => {
      const onChange = vi.fn();
      const utils = render(
        <>
          <TimeInput defaultValue={defaultValue} onChange={onChange} />
          <button>Elsewhere</button>
        </>
      );
      const input = utils.getByRole('combobox') as HTMLInputElement;
      const elsewhere = utils.getByRole('button', { name: 'Elsewhere' });
      const leave = () =>
        act(() => {
          elsewhere.focus();
        });
      const clickOutside = () => {
        act(() => {
          fireEvent.pointerDown(elsewhere);
        });
        leave();
      };
      return { ...utils, input, onChange, leave, clickOutside };
    };

    it('when Escape dismisses a value and focus moves on', () => {
      // Seconds the HH:mm display leaves out would be lost to a re-parse.
      const { input, onChange, leave } = renderWith(at(9, 30, 45));
      openByFocus(input);
      pressEscape();
      leave();
      expect(onChange).not.toHaveBeenCalled();
      expect(input).toHaveValue('09:30');
    });

    it('when a click outside dismisses an empty field', () => {
      const { input, onChange, clickOutside } = renderWith(null);
      openByFocus(input);
      clickOutside();
      expect(onChange).not.toHaveBeenCalled();
      expect(input).toHaveValue('');
    });

    it('when Escape dismisses an empty field, which stays empty', () => {
      const { input, onChange, leave } = renderWith(null);
      openByFocus(input);
      pressEscape();
      expect(input).toHaveFocus();
      expect(input).toHaveValue('');
      leave();
      expect(onChange).not.toHaveBeenCalled();
      expect(input).toHaveValue('');
    });

    it('when the launcher dismisses an empty field, which stays empty', () => {
      const { input, onChange, getByRole, queryByRole } = renderWith(null);
      openByFocus(input);
      expect(input).toHaveValue('12:00');
      // Pressing the launcher focuses it before the click closes the
      // popover, so the trap has no focus to hand back.
      const launcher = getByRole('button', { name: 'Choose time' });
      act(() => {
        fireEvent.pointerDown(launcher);
        launcher.focus();
      });
      act(() => {
        fireEvent.click(launcher);
      });
      expect(queryByRole('dialog')).toBeNull();
      expect(launcher).toHaveFocus();
      expect(input).toHaveValue('');
      expect(onChange).not.toHaveBeenCalled();
    });

    it('but keeps a time typed after the dismiss', () => {
      const { input, onChange, leave } = renderWith(at(9, 30));
      openByFocus(input);
      pressEscape();
      fireEvent.keyDown(input, { key: '1' });
      fireEvent.keyDown(input, { key: '1' });
      leave();
      expect(input).toHaveValue('11:30');
      const last: Date = onChange.mock.lastCall![0];
      expect([last.getHours(), last.getMinutes()]).toEqual([11, 30]);
    });
  });
});

describe('TimeInput left without typing', () => {
  // Leaving commits nothing nobody typed: re-parsing the display would drop
  // the seconds and the day it leaves out, and an empty field's seed is not
  // the user's.
  const renderWith = (props: React.ComponentProps<typeof TimeInput>) => {
    const onChange = vi.fn();
    const utils = render(
      <>
        <TimeInput {...props} onChange={onChange} />
        <button>Elsewhere</button>
      </>
    );
    const input = utils.getByRole('combobox') as HTMLInputElement;
    const elsewhere = utils.getByRole('button', { name: 'Elsewhere' });
    // Under openOnFocus the wheels take the first focus, and the second is
    // the user clicking back into the field before clicking away.
    const visit = () => {
      act(() => {
        input.focus();
      });
      act(() => {
        input.focus();
      });
      expect(input).toHaveFocus();
      act(() => {
        fireEvent.pointerDown(elsewhere);
      });
      act(() => {
        elsewhere.focus();
      });
    };
    return { ...utils, input, onChange, visit };
  };

  describe.each([
    ['off', { openOnFocus: false }],
    ['on, the default', {}],
  ] as const)('with openOnFocus %s', (_, mode) => {
    it('keeps the day and seconds the display leaves out', () => {
      const { input, onChange, visit } = renderWith({
        ...mode,
        defaultValue: new Date(2024, 5, 20, 9, 30, 45),
      });
      visit();
      expect(onChange).not.toHaveBeenCalled();
      expect(input).toHaveValue('09:30');
    });

    it('leaves an empty field empty', () => {
      const { input, onChange, visit } = renderWith(mode);
      visit();
      expect(onChange).not.toHaveBeenCalled();
      expect(input).toHaveValue('');
    });
  });

  it('commits nothing on Enter over the text it showed', () => {
    const parse = vi.fn(() => new Date(2024, 5, 20, 9, 30));
    const { input, onChange } = renderWith({
      // No segments, so Enter parses the text.
      format: { hour: '2-digit', minute: '2-digit' },
      parse,
      defaultValue: new Date(2024, 5, 20, 9, 30, 45),
      openOnFocus: false,
    });
    act(() => {
      input.focus();
    });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(parse).not.toHaveBeenCalled();
    expect(onChange).not.toHaveBeenCalled();
  });

  it('commits nothing for a value when focus opens a portaled popover', () => {
    // The portal sits outside the field, so the focus the wheels take as
    // they open reads as leaving.
    const { input, onChange, getByRole } = renderWith({
      appendToBody: true,
      defaultValue: new Date(2024, 5, 20, 9, 30, 45),
    });
    act(() => {
      input.focus();
    });
    expect(getByRole('dialog')).toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
    expect(input).toHaveValue('09:30');
  });

  it.each([
    ['in place', false],
    ['portaled', true],
  ])(
    "shows an empty field's seed while a popover %s is open, then drops it",
    (_, appendToBody) => {
      const { input, onChange, getByRole, queryByRole } = renderWith({
        appendToBody,
      });
      act(() => {
        input.focus();
      });
      expect(getByRole('dialog')).toBeInTheDocument();
      expect(input).toHaveValue('12:00');
      const elsewhere = getByRole('button', { name: 'Elsewhere' });
      act(() => {
        fireEvent.pointerDown(elsewhere);
      });
      act(() => {
        elsewhere.focus();
      });
      expect(queryByRole('dialog')).toBeNull();
      expect(input).toHaveValue('');
      expect(onChange).not.toHaveBeenCalled();
    }
  );
});

describe('TimeInput onOpen and onClose', () => {
  const pressEscape = (on: Element) =>
    act(() => {
      fireEvent.keyDown(on, { key: 'Escape' });
    });

  it('fire once per open and close under StrictMode', () => {
    const onOpen = vi.fn();
    const onClose = vi.fn();
    const { getByRole, queryByRole } = render(
      <React.StrictMode>
        <TimeInput defaultValue={at(9, 30)} onOpen={onOpen} onClose={onClose} />
      </React.StrictMode>
    );
    act(() => {
      getByRole('combobox').focus();
    });
    expect(getByRole('dialog')).toBeInTheDocument();
    pressEscape(document.activeElement!);
    expect(queryByRole('dialog')).toBeNull();
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('still opens after an onClose that focuses the input', () => {
    // Under openOnFocus that focus asks to open from inside onClose, before
    // the close has rendered, and the later request wins.
    const Picker = () => {
      const inputRef = React.useRef<HTMLInputElement>(null);
      const refocusedRef = React.useRef(false);
      return (
        <TimeInput
          ref={inputRef}
          defaultValue={at(9, 30)}
          onClose={() => {
            if (refocusedRef.current) return;
            refocusedRef.current = true;
            inputRef.current?.focus();
          }}
        />
      );
    };
    const { getByRole, queryByRole } = render(<Picker />);
    const input = getByRole('combobox');
    act(() => {
      input.focus();
    });
    pressEscape(document.activeElement!);
    expect(getByRole('dialog')).toBeInTheDocument();
    pressEscape(document.activeElement!);
    expect(queryByRole('dialog')).toBeNull();
    fireEvent.click(input);
    expect(getByRole('dialog')).toBeInTheDocument();
  });

  it('fires onClose once when the input and the popover both take Escape', () => {
    const onClose = vi.fn();
    const { getByRole, queryByRole } = render(
      <TimeInput
        defaultValue={at(9, 30)}
        onClose={onClose}
        openOnFocus={false}
      />
    );
    const input = getByRole('combobox');
    act(() => {
      fireEvent.click(getByRole('button', { name: 'Choose time' }));
    });
    act(() => {
      input.focus();
    });
    expect(getByRole('dialog')).toBeInTheDocument();
    pressEscape(input);
    expect(queryByRole('dialog')).toBeNull();
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

// The date pickers hold no year below 1, and neither does the date a time
// value carries.
describe('TimeInput before year 1', () => {
  const inYear = (year: number, h: number) => {
    const d = makeDate(year, 5, 15);
    d.setHours(h);
    return d;
  };
  const cases = [
    [1, true],
    [0, false],
    [-1, false],
  ] as const;

  it('turns the wheels on a value in year 1 but not before', () => {
    for (const [year, allowed] of cases) {
      const handler = vi.fn();
      const { getByRole, getAllByRole, unmount } = render(
        <TimeInput value={inYear(year, 10)} onChange={handler} />
      );
      fireEvent.click(getByRole('combobox'));
      fireEvent.keyDown(getAllByRole('spinbutton')[0], { key: 'ArrowUp' });
      if (allowed) expect(handler).toHaveBeenCalledWith(inYear(year, 11));
      else expect(handler).not.toHaveBeenCalled();
      unmount();
    }
  });

  it('types into a value in year 1 but not before', () => {
    for (const [year, allowed] of cases) {
      const handler = vi.fn();
      const { getByRole, unmount } = render(
        <TimeInput
          value={inYear(year, 10)}
          onChange={handler}
          openOnFocus={false}
        />
      );
      const input = getByRole('combobox') as HTMLInputElement;
      act(() => {
        input.focus();
      });
      fireEvent.keyDown(input, { key: 'ArrowUp' });
      if (allowed) expect(handler).toHaveBeenCalledWith(inYear(year, 11));
      else expect(handler).not.toHaveBeenCalled();
      unmount();
    }
  });

  it('reads a min in year 0 or a negative year as the start of year 1', () => {
    for (const min of [makeDate(0, 6, 1), makeDate(-5, 0, 1)]) {
      const handler = vi.fn();
      const { getByRole, getAllByRole, unmount } = render(
        <TimeInput value={inYear(0, 10)} min={min} onChange={handler} />
      );
      fireEvent.click(getByRole('combobox'));
      fireEvent.keyDown(getAllByRole('spinbutton')[0], { key: 'ArrowDown' });
      expect(handler).not.toHaveBeenCalled();
      unmount();
    }
  });
});

describe('TimeInput wheels in a locale', () => {
  /** Each wheel's current value as it reads, by the wheel's name. */
  const wheelText = (getByRole: (role: string, o: object) => HTMLElement) =>
    ['hours', 'minutes', 'seconds'].map(name =>
      getByRole('spinbutton', { name }).getAttribute('aria-valuetext')
    );

  it.each([
    ['en-US', ['09', '05', '07']],
    // Arabic-Indic digits, and the extended ones Persian writes.
    ['ar-EG', ['٠٩', '٠٥', '٠٧']],
    ['fa-IR', ['۰۹', '۰۵', '۰۷']],
    ['ja-JP', ['09', '05', '07']],
    // A -u-nu- extension picks the digits.
    ['ar-EG-u-nu-latn', ['09', '05', '07']],
    ['en-US-u-nu-arab', ['٠٩', '٠٥', '٠٧']],
  ])('writes the hours, minutes and seconds as %s does', (locale, text) => {
    const { getByRole, container } = render(
      <TimeInput
        inline
        aria-label="Time"
        locale={locale}
        enableSeconds
        defaultValue={at(9, 5, 7)}
      />
    );
    expect(wheelText(getByRole)).toEqual(text);
    // The items read the same as the wheel's value.
    const items = Array.from(
      container.querySelectorAll('.timeinput-wheel-item')
    ).map(item => item.textContent);
    expect(items).toContain(text[0]);
  });

  it("takes a LocaleProvider's locale", () => {
    const { getByRole } = render(
      <LocaleProvider locale="ar-EG">
        <TimeInput inline aria-label="Time" defaultValue={at(9, 5)} />
      </LocaleProvider>
    );
    expect(
      getByRole('spinbutton', { name: 'hours' }).getAttribute('aria-valuetext')
    ).toBe('٠٩');
  });

  it('pads a 12-hour wheel and leaves the field in its own format', () => {
    const { getByRole, container } = render(
      <TimeInput
        inline
        aria-label="Time"
        locale="ar-EG"
        hourFormat="12"
        name="start"
        defaultValue={at(13, 5)}
      />
    );
    expect(
      getByRole('spinbutton', { name: 'hours' }).getAttribute('aria-valuetext')
    ).toBe('٠١');
    // The value it submits keeps Latin digits.
    expect(
      (container.querySelector('input[name="start"]') as HTMLInputElement).value
    ).toBe('13:05');
  });

  /** The AM/PM wheel's value as it reads, and the words its items show. */
  const ampm = (
    getByRole: (role: string, o: object) => HTMLElement,
    name = 'AM/PM'
  ) => {
    const wheel = getByRole('spinbutton', { name });
    return {
      value: wheel.getAttribute('aria-valuetext'),
      items: Array.from(wheel.querySelectorAll('button')).map(
        item => item.textContent
      ),
    };
  };

  /** Locales whose words for AM and PM are their own. */
  const OWN_WORDS = ['ar-EG', 'ja-JP', 'zh-CN', 'fa-IR'];

  it.each(OWN_WORDS)(
    'has words of its own for AM and PM in %s, on this runtime',
    locale => {
      // So each row below fails a wheel that falls back to AM and PM.
      const [am, pm] = dayPeriods(locale);
      expect(am).not.toMatch(/^(?:AM|PM)?$/);
      expect(pm).not.toMatch(/^(?:AM|PM)?$/);
      expect(am).not.toBe(pm);
    }
  );

  it.each<[string, [string, string]]>([
    ['en-US', ['AM', 'PM']],
    ...OWN_WORDS.map((locale): [string, [string, string]] => [
      locale,
      dayPeriods(locale),
    ]),
  ])('writes AM and PM as %s does', (locale, [am, pm]) => {
    const { getByRole } = render(
      <TimeInput
        inline
        aria-label="Time"
        locale={locale}
        hourFormat="12"
        defaultValue={at(13, 5)}
      />
    );
    const { value, items } = ampm(getByRole);
    expect(value).toBe(pm);
    expect(items).toEqual(expect.arrayContaining([am, pm]));
  });

  it('writes the words the runtime spells, whichever spelling that is', () => {
    // This stands in for a runtime whose locale data writes Persian's long
    // words, where another writes ق.ظ. and ب.ظ. The first holds a zero-width
    // non-joiner, as Persian writes it.
    const LONG = ['قبل\u200cازظهر', 'بعدازظهر'];
    const DateTimeFormat = Intl.DateTimeFormat;
    const dates = vi.spyOn(Intl, 'DateTimeFormat').mockImplementation(function (
      locales?: Intl.LocalesArgument,
      options?: Intl.DateTimeFormatOptions
    ) {
      const format = new DateTimeFormat(locales, options);
      const parts = format.formatToParts.bind(format);
      format.formatToParts = (date?: Date | number) =>
        parts(date).map(part =>
          part.type === 'dayPeriod'
            ? {
                ...part,
                value:
                  LONG[new Date(date ?? Date.now()).getHours() < 12 ? 0 : 1],
              }
            : part
        );
      return format;
    } as typeof Intl.DateTimeFormat);
    try {
      const { getByRole } = render(
        <TimeInput
          inline
          aria-label="Time"
          locale="fa-IR"
          hourFormat="12"
          defaultValue={at(13, 5)}
        />
      );
      const { value, items } = ampm(getByRole);
      expect(value).toBe(LONG[1]);
      expect(items).toEqual(expect.arrayContaining(LONG));
    } finally {
      dates.mockRestore();
    }
  });

  it('writes each AM/PM word once in the page’s text', () => {
    // The copies that size the wheel draw their words from an attribute, so
    // a query for the word finds the item alone.
    const { getAllByText } = render(
      <TimeInput
        inline
        aria-label="Time"
        locale="ja-JP"
        hourFormat="12"
        defaultValue={at(13, 5)}
      />
    );
    const [am, pm] = dayPeriods('ja-JP');
    expect(getAllByText(pm)).toHaveLength(1);
    expect(getAllByText(am)).toHaveLength(1);
  });

  it('lets a word written right to left take its own direction', () => {
    // The wheels sit in a left-to-right row, which would put the trailing
    // period of Persian's ق.ظ. on the wrong side.
    const { getByRole } = render(
      <TimeInput
        inline
        aria-label="Time"
        locale="fa-IR"
        hourFormat="12"
        defaultValue={at(9, 5)}
      />
    );
    const items = getByRole('spinbutton', { name: 'AM/PM' }).querySelectorAll(
      'button'
    );
    expect(items.length).toBeGreaterThan(0);
    items.forEach(item => expect(item).toHaveAttribute('dir', 'auto'));
  });

  it("names the AM/PM wheel by labels.ampm in a locale's words", () => {
    const { getByRole } = render(
      <TimeInput
        inline
        aria-label="Time"
        locale="ja-JP"
        hourFormat="12"
        labels={{ ampm: '午前/午後' }}
        defaultValue={at(9, 5)}
      />
    );
    expect(ampm(getByRole, '午前/午後').value).toBe('午前');
  });

  it("takes a LocaleProvider's locale for AM and PM", () => {
    const { getByRole } = render(
      <LocaleProvider locale="ar-EG">
        <TimeInput
          inline
          aria-label="Time"
          hourFormat="12"
          defaultValue={at(13, 5)}
        />
      </LocaleProvider>
    );
    expect(ampm(getByRole).value).toBe(dayPeriods('ar-EG')[1]);
  });

  it('keeps AM and PM with no locale, whatever the runtime writes', () => {
    // A server and a browser can write a time differently, so with no
    // locale to agree on the wheel keeps AM and PM. This stands in for a
    // runtime whose own locale is Egyptian Arabic.
    const DateTimeFormat = Intl.DateTimeFormat;
    const dates = vi.spyOn(Intl, 'DateTimeFormat').mockImplementation(function (
      locales?: Intl.LocalesArgument,
      options?: Intl.DateTimeFormatOptions
    ) {
      return new DateTimeFormat(locales ?? 'ar-EG', options);
    } as typeof Intl.DateTimeFormat);
    try {
      const { getByRole } = render(
        <TimeInput
          inline
          aria-label="Time"
          hourFormat="12"
          defaultValue={at(13, 5)}
        />
      );
      expect(ampm(getByRole).value).toBe('PM');
    } finally {
      dates.mockRestore();
    }
  });

  it('keeps AM and PM for a tag Intl refuses', () => {
    const { getByRole } = render(
      <TimeInput
        inline
        aria-label="Time"
        locale="en_US"
        hourFormat="12"
        defaultValue={at(13, 5)}
      />
    );
    expect(ampm(getByRole).value).toBe('PM');
  });

  it('pads plain digits for a tag Intl refuses', () => {
    const { getByRole } = render(
      <TimeInput
        inline
        aria-label="Time"
        locale="en_US"
        defaultValue={at(9, 5)}
      />
    );
    expect(
      getByRole('spinbutton', { name: 'hours' }).getAttribute('aria-valuetext')
    ).toBe('09');
  });

  it('keeps plain digits with no locale, whatever the runtime writes', () => {
    // A server and a browser can write numbers differently, so with no
    // locale to agree on the wheels write plain digits. Any number Intl
    // wrote here would come out as ٩. (`format` is a getter that hands back
    // a bound function.)
    const numbers = vi
      .spyOn(
        Intl.NumberFormat.prototype as { format: unknown },
        'format',
        'get'
      )
      .mockReturnValue(() => '٩');
    try {
      const { getByRole } = render(
        <TimeInput inline aria-label="Time" defaultValue={at(9, 5)} />
      );
      expect(
        getByRole('spinbutton', { name: 'hours' }).getAttribute(
          'aria-valuetext'
        )
      ).toBe('09');
      expect(numbers).not.toHaveBeenCalled();
    } finally {
      numbers.mockRestore();
    }
  });
});
