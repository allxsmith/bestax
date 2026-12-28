// The time rules TimeInput and DateTimeInput share with the range pickers
// (#3115): what the wheels ask `unselectableTimes`, and what a drag does once
// the picker turns off.
import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { DateTimeInput } from '../DateTimeInput';
import { DateTimeRangeInput } from '../DateTimeRangeInput';
import { TimeInput } from '../TimeInput';
import { TimeRangeInput } from '../TimeRangeInput';

/** A time on 10 June 2024, the day the values here are on. */
const at = (hours: number, minutes = 0) =>
  new Date(2024, 5, 10, hours, minutes);
/** Two days later, which is today here. */
const today = (hours: number, minutes = 0) =>
  new Date(2024, 5, 12, hours, minutes);

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(today(12));
});

afterEach(() => {
  vi.useRealTimers();
});

type Picker = React.ComponentType<{
  inline?: boolean;
  defaultValue?: Date | null;
  unselectableTimes?: (d: Date) => boolean;
  onChange?: (value: Date | null) => void;
  disabled?: boolean;
  readOnly?: boolean;
  hourFormat?: '12' | '24';
  openOnFocus?: boolean;
}>;

/** DateTimeRangeInput's start as a picker of its own, with an end later on. */
const RangeStart: Picker = ({ defaultValue, onChange, ...props }) => (
  <DateTimeRangeInput
    {...props}
    defaultValue={[
      defaultValue ?? null,
      defaultValue ? new Date(2030, 0, 1) : null,
    ]}
    onChange={([start]) => onChange?.(start)}
  />
);

const pickers: [string, Picker][] = [
  ['DateTimeRangeInput', RangeStart],
  ['TimeInput', TimeInput as Picker],
  ['DateTimeInput', DateTimeInput as Picker],
];

/** TimeRangeInput's start as a picker of its own, with an end the same day. */
const TimeRangeStart: Picker = ({ defaultValue, onChange, ...props }) => (
  <TimeRangeInput
    {...props}
    defaultValue={[
      defaultValue ?? null,
      defaultValue
        ? new Date(
            defaultValue.getFullYear(),
            defaultValue.getMonth(),
            defaultValue.getDate(),
            9
          )
        : null,
    ]}
    onChange={([start]) => onChange?.(start)}
  />
);

const segmentedPickers: [string, Picker][] = [
  ...pickers,
  ['TimeRangeInput', TimeRangeStart],
];

describe.each(segmentedPickers)('%s segmented hours', (name, Control) => {
  it.each(['24', '12'] as const)(
    'steps past a spring-forward gap in %sh format',
    hourFormat => {
      const zone = process.env.TZ;
      try {
        process.env.TZ = 'America/New_York';
        vi.setSystemTime(new Date(2026, 2, 8, 12));
        const start = new Date(2026, 2, 8, 3, 30);
        const previous = new Date(2026, 2, 8, 1, 30);
        const onChange = vi.fn();
        render(
          <Control
            defaultValue={start}
            onChange={onChange}
            openOnFocus={false}
            hourFormat={hourFormat}
          />
        );
        const input = screen.getAllByRole('combobox')[0] as HTMLInputElement;
        act(() => {
          input.focus();
        });
        if (name.startsWith('DateTime')) {
          fireEvent.keyDown(input, { key: 'ArrowRight' });
          fireEvent.keyDown(input, { key: 'ArrowRight' });
          fireEvent.keyDown(input, { key: 'ArrowRight' });
        }
        fireEvent.keyDown(input, { key: 'ArrowDown' });
        expect(onChange).toHaveBeenLastCalledWith(previous);
        expect(input.value).toContain('01:30');
        fireEvent.keyDown(input, { key: 'ArrowUp' });
        expect(onChange).toHaveBeenLastCalledWith(start);
        expect(input.value).toContain('03:30');
      } finally {
        if (zone === undefined) delete process.env.TZ;
        else process.env.TZ = zone;
      }
    }
  );
});

/** The hours wheel, which DateTimeInput keeps behind its time button. */
const hoursWheel = () => {
  if (screen.queryAllByRole('spinbutton').length === 0) {
    fireEvent.click(
      document.querySelector<HTMLElement>('.datetimeinput-footer-time-pill')!
    );
  }
  return screen.getAllByRole('spinbutton')[0]!;
};
const item = (wheel: HTMLElement, text: string) =>
  Array.from(
    wheel.querySelectorAll<HTMLButtonElement>('.timeinput-wheel-item')
  ).find(el => el.textContent === text)!;
const turn = (wheel: HTMLElement, key: string) =>
  act(() => {
    fireEvent.keyDown(wheel, { key });
  });

describe.each(pickers)("%s's wheels", (_name, Control) => {
  it("step past a time blocked on the value's own date, and dim it", () => {
    const onChange = vi.fn();
    render(
      <Control
        inline
        defaultValue={at(9)}
        unselectableTimes={d => d.getDate() === 10 && d.getHours() === 10}
        onChange={onChange}
      />
    );
    const hours = hoursWheel();
    expect(item(hours, '10')).toBeDisabled();
    turn(hours, 'ArrowUp');
    expect(onChange).toHaveBeenLastCalledWith(at(11));
  });

  it('take a time blocked only on other dates, today included', () => {
    const onChange = vi.fn();
    render(
      <Control
        inline
        defaultValue={at(9)}
        unselectableTimes={d => d.getDate() !== 10 && d.getHours() === 10}
        onChange={onChange}
      />
    );
    const hours = hoursWheel();
    expect(item(hours, '10')).not.toBeDisabled();
    turn(hours, 'ArrowUp');
    expect(onChange).toHaveBeenLastCalledWith(at(10));
  });

  it('ask about today for an empty picker', () => {
    const onChange = vi.fn();
    render(
      <Control
        inline
        unselectableTimes={d => d.getDate() === 12 && d.getHours() === 1}
        onChange={onChange}
      />
    );
    turn(hoursWheel(), 'ArrowUp');
    const [value] = onChange.mock.calls[0] as [Date];
    expect([value.getDate(), value.getHours()]).toEqual([12, 2]);
  });

  it('commit nothing when every time they could turn to is blocked', () => {
    const onChange = vi.fn();
    render(
      <Control
        inline
        defaultValue={at(9)}
        unselectableTimes={() => true}
        onChange={onChange}
      />
    );
    turn(hoursWheel(), 'ArrowUp');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('dim every time of an old date under a rule of "not before now"', () => {
    const onChange = vi.fn();
    render(
      <Control
        inline
        defaultValue={at(13)}
        unselectableTimes={d => d < new Date()}
        onChange={onChange}
      />
    );
    const hours = hoursWheel();
    // Both are later today, but the turn would land on the value's date, days ago.
    expect(item(hours, '14')).toBeDisabled();
    expect(item(hours, '15')).toBeDisabled();
    turn(hours, 'ArrowUp');
    expect(onChange).not.toHaveBeenCalled();
    expect(hours).toHaveAttribute('aria-valuenow', '13');
  });

  // The wheel can't build its times on today's date and read the hour back:
  // on the day clocks go forward, that turns 2:00 into 3:00.
  it('ask about the hour they show on the day clocks go forward', () => {
    const zone = process.env.TZ;
    try {
      process.env.TZ = 'America/New_York';
      vi.setSystemTime(new Date(2026, 2, 8, 12));
      const onChange = vi.fn();
      render(
        <Control
          inline
          defaultValue={at(1)}
          unselectableTimes={d => d.getHours() === 2}
          onChange={onChange}
        />
      );
      const hours = hoursWheel();
      expect(item(hours, '02')).toBeDisabled();
      expect(item(hours, '03')).not.toBeDisabled();
      turn(hours, 'ArrowUp');
      expect(onChange).toHaveBeenLastCalledWith(at(3));
    } finally {
      if (zone === undefined) delete process.env.TZ;
      else process.env.TZ = zone;
    }
  });

  it.each(['disabled', 'readOnly'] as const)(
    'end a fling under way when %s turns on, and rest on the value',
    prop => {
      const frames = new Map<number, FrameRequestCallback>();
      let id = 0;
      let now = 1000;
      vi.spyOn(performance, 'now').mockImplementation(() => now);
      vi.spyOn(window, 'requestAnimationFrame').mockImplementation(callback => {
        frames.set(++id, callback);
        return id;
      });
      vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(frame => {
        frames.delete(frame);
      });
      const run = (count: number) => {
        for (let i = 0; i < count && frames.size > 0; i += 1) {
          now += 16;
          const due = Array.from(frames.values());
          frames.clear();
          act(() => due.forEach(callback => callback(now)));
        }
      };
      const onChange = vi.fn();
      const props = { inline: true, defaultValue: at(9), onChange };
      const { rerender } = render(<Control {...props} />);
      const hours = hoursWheel();
      hours.setPointerCapture = vi.fn();
      hours.releasePointerCapture = vi.fn();
      fireEvent.pointerDown(hours, { pointerId: 1, clientY: 300 });
      now += 16;
      fireEvent.pointerMove(hours, { pointerId: 1, clientY: 260 });
      now += 16;
      fireEvent.pointerMove(hours, { pointerId: 1, clientY: 220 });
      fireEvent.pointerUp(hours, { pointerId: 1, clientY: 220 });
      run(3);
      expect(frames.size).toBeGreaterThan(0);

      onChange.mockClear();
      const shown = hours.getAttribute('aria-valuenow');
      rerender(<Control {...props} {...{ [prop]: true }} />);
      run(500);
      expect(onChange).not.toHaveBeenCalled();
      expect(hours).toHaveAttribute('aria-valuenow', shown);
      vi.restoreAllMocks();
    }
  );

  it.each(['disabled', 'readOnly'] as const)(
    'commit nothing from a drag under way when %s turns on',
    prop => {
      const onChange = vi.fn();
      const props = { inline: true, defaultValue: at(9), onChange };
      const { rerender } = render(<Control {...props} />);
      const hours = hoursWheel();
      // jsdom has no pointer capture, which a drag takes as it starts.
      hours.setPointerCapture = vi.fn();
      hours.releasePointerCapture = vi.fn();
      fireEvent.pointerDown(hours, { pointerId: 1, clientY: 200 });
      rerender(<Control {...props} {...{ [prop]: true }} />);
      fireEvent.pointerMove(hours, { pointerId: 1, clientY: 168 });
      expect(onChange).not.toHaveBeenCalled();
    }
  );
});

describe("TimeRangeInput's wheels", () => {
  it('ask about the hour they show on the day clocks go forward', () => {
    const zone = process.env.TZ;
    try {
      process.env.TZ = 'America/New_York';
      vi.setSystemTime(new Date(2026, 2, 8, 12));
      const onChange = vi.fn();
      render(
        <TimeRangeInput
          inline
          defaultValue={[at(1), at(9)]}
          unselectableTimes={d => d.getHours() === 2}
          onChange={onChange}
        />
      );
      turn(screen.getAllByRole('spinbutton')[0]!, 'ArrowUp');
      expect(onChange).toHaveBeenLastCalledWith([at(3), at(9)]);
    } finally {
      if (zone === undefined) delete process.env.TZ;
      else process.env.TZ = zone;
    }
  });
});

describe("DateTimeRangeInput's end wheels", () => {
  it('ask about the hour they show on the day clocks go forward', () => {
    const zone = process.env.TZ;
    try {
      process.env.TZ = 'America/New_York';
      vi.setSystemTime(new Date(2026, 2, 8, 12));
      const onChange = vi.fn();
      render(
        <DateTimeRangeInput
          inline
          defaultValue={[at(0), at(1)]}
          unselectableTimes={d => d.getHours() === 2}
          onChange={onChange}
        />
      );
      fireEvent.click(screen.getByRole('button', { name: /^End time/ }));
      turn(screen.getAllByRole('spinbutton')[0]!, 'ArrowUp');
      expect(onChange).toHaveBeenLastCalledWith([at(0), at(3)]);
    } finally {
      if (zone === undefined) delete process.env.TZ;
      else process.env.TZ = zone;
    }
  });
});

describe("TimeInput's native input", () => {
  // What happens now, which #3115 leaves to a decision: the wheels keep the
  // value's date, and the native input reports the picked time on today's.
  it("reports a picked time on today's date", () => {
    const onChange = vi.fn();
    render(<TimeInput mobileNative defaultValue={at(9)} onChange={onChange} />);
    fireEvent.change(
      document.querySelector<HTMLInputElement>('input[type="time"]')!,
      { target: { value: '11:00' } }
    );
    expect(onChange).toHaveBeenLastCalledWith(today(11));
  });
});
