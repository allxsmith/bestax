import React, { useState } from 'react';
import { render, fireEvent, act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DateInput } from '../DateInput';
import { TimeInput } from '../TimeInput';
import { DateTimeInput } from '../DateTimeInput';
import { DateRangeInput } from '../DateRangeInput';
import type { DateRangeValue } from '../DateRangeInputBase';
import { DateTimeRangeInput } from '../DateTimeRangeInput';
import type { DateTimeRangeValue } from '../DateTimeRangeInputBase';
import { TimeRangeInput } from '../TimeRangeInput';
import type { TimeRangeValue } from '../TimeRangeInputBase';

// A controlled picker shows the value its owner holds. Typing calls
// `onChange`, and an owner may turn the change down by leaving `value` as it
// was. While the user is in the field their text stays, and once they leave
// it the field shows the owner's value again (#3054).

const HELD = new Date(2024, 5, 7, 13, 45);

const fields = () => screen.getAllByRole<HTMLInputElement>('combobox');

/** Steps the field's first segment up, the way a typed change arrives. */
const edit = (input: HTMLInputElement) => {
  act(() => input.focus());
  fireEvent.keyDown(input, { key: 'ArrowUp' });
};

const leave = (input: HTMLInputElement) => {
  fireEvent.blur(input);
};

type Single = React.ComponentType<{
  value?: Date | null;
  defaultValue?: Date | null;
  onChange?: (value: Date | null) => void;
  mobileNative?: boolean;
  openOnFocus?: boolean;
  format?: string;
  appendToBody?: boolean;
  onOpen?: () => void;
  onBlur?: React.FocusEventHandler<HTMLInputElement>;
  'aria-label'?: string;
}>;

// Each with a format that has a part of no fixed width, which turns segment
// entry off, so the field takes text as written.
const singles: [string, Single, string][] = [
  ['DateInput', DateInput as Single, 'M/D/YYYY'],
  ['TimeInput', TimeInput as Single, 'H:mm'],
  ['DateTimeInput', DateTimeInput as Single, 'M/D/YYYY H:mm'],
];
const FREE_TEXT: Record<string, string> = {
  'M/D/YYYY': '1/2/2030',
  'H:mm': '8:30',
  'M/D/YYYY H:mm': '1/2/2030 8:30',
};

describe.each(singles)('%s, controlled', (_name, Picker) => {
  it('shows its owner’s value again once the user leaves a refused change', () => {
    const onChange = vi.fn();
    render(
      <Picker
        aria-label="When"
        mobileNative={false}
        value={HELD}
        onChange={onChange}
      />
    );
    const [input] = fields();
    const held = input.value;

    edit(input);
    expect(onChange).toHaveBeenCalled();
    // Still in the field, the text is the user's.
    expect(input.value).not.toBe(held);

    leave(input);
    expect(input.value).toBe(held);
  });

  it('keeps a change its owner takes', () => {
    const Owner = () => {
      const [value, setValue] = useState<Date | null>(HELD);
      return (
        <Picker
          aria-label="When"
          mobileNative={false}
          value={value}
          onChange={setValue}
        />
      );
    };
    render(<Owner />);
    const [input] = fields();
    const held = input.value;

    edit(input);
    const typed = input.value;
    expect(typed).not.toBe(held);
    leave(input);
    expect(input.value).toBe(typed);
  });

  it('shows the value an owner changes the typed one to', () => {
    const other = new Date(2030, 0, 2, 3, 4);
    const Owner = () => {
      const [value, setValue] = useState<Date | null>(HELD);
      return (
        <>
          <Picker
            aria-label="When"
            mobileNative={false}
            value={value}
            onChange={() => setValue(other)}
          />
          <Picker aria-label="Other" mobileNative={false} value={other} />
        </>
      );
    };
    render(<Owner />);
    const [input, shown] = fields();

    edit(input);
    leave(input);
    expect(input.value).toBe(shown.value);
  });

  it('keeps what was typed when nothing holds the value', () => {
    render(
      <Picker aria-label="When" mobileNative={false} defaultValue={HELD} />
    );
    const [input] = fields();
    const held = input.value;

    edit(input);
    const typed = input.value;
    expect(typed).not.toBe(held);
    leave(input);
    expect(input.value).toBe(typed);
  });
});

describe.each(singles)(
  '%s, controlled, left by its button',
  (_name, Picker, freeFormat) => {
    // Tab goes from the field to the picker's button, which is inside the
    // picker, and from there out. The input gets no blur for the second move.
    it('shows its owner’s value again after a refused change', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      const onBlur = vi.fn();
      render(
        <Picker
          aria-label="When"
          mobileNative={false}
          openOnFocus={false}
          value={HELD}
          onChange={onChange}
          onBlur={onBlur}
        />
      );
      const [input] = fields();
      const held = input.value;

      edit(input);
      await user.tab();
      expect(document.activeElement).not.toBe(input);
      expect(input.parentElement?.contains(document.activeElement)).toBe(true);
      expect(onBlur).not.toHaveBeenCalled();
      expect(input.value).not.toBe(held);

      await user.tab();
      expect(onBlur).toHaveBeenCalledTimes(1);
      expect(input.value).toBe(held);
      // The edit was handed over when it was made, and isn't again.
      expect(onChange).toHaveBeenCalledTimes(1);
    });

    it('doesn’t hand over again free text Enter already did', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      render(
        <Picker
          aria-label="When"
          mobileNative={false}
          openOnFocus={false}
          format={freeFormat}
          value={HELD}
          onChange={onChange}
        />
      );
      const [input] = fields();
      const held = input.value;

      act(() => input.focus());
      fireEvent.change(input, { target: { value: FREE_TEXT[freeFormat] } });
      fireEvent.keyDown(input, { key: 'Enter' });
      expect(onChange).toHaveBeenCalledTimes(1);
      await user.tab();
      await user.tab();
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(input.value).toBe(held);
    });

    it('commits free text typed again after the value moved on', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      let hold: (value: Date | null) => void = () => {};
      const Owner = () => {
        const [value, setValue] = useState<Date | null>(HELD);
        hold = setValue;
        return (
          <Picker
            aria-label="When"
            mobileNative={false}
            openOnFocus={false}
            format={freeFormat}
            value={value}
            onChange={next => {
              onChange(next);
              setValue(next);
            }}
          />
        );
      };
      render(<Owner />);
      const [input] = fields();
      const held = input.value;

      // Enter hands the text over, and the owner takes it.
      act(() => input.focus());
      fireEvent.change(input, { target: { value: FREE_TEXT[freeFormat] } });
      fireEvent.keyDown(input, { key: 'Enter' });
      expect(onChange).toHaveBeenCalledTimes(1);
      const taken = input.value;
      await user.tab();
      await user.tab();
      expect(onChange).toHaveBeenCalledTimes(1);

      // The owner then holds another value, and the user types the same text.
      act(() => hold(HELD));
      expect(input.value).toBe(held);
      act(() => input.focus());
      fireEvent.change(input, { target: { value: FREE_TEXT[freeFormat] } });
      await user.tab();
      await user.tab();
      expect(onChange).toHaveBeenCalledTimes(2);
      expect(input.value).toBe(taken);
    });

    it('commits free text once, as leaving the field directly does', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      render(
        <Picker
          aria-label="When"
          mobileNative={false}
          openOnFocus={false}
          format={freeFormat}
          value={HELD}
          onChange={onChange}
        />
      );
      const [input] = fields();
      const held = input.value;

      act(() => input.focus());
      fireEvent.change(input, { target: { value: FREE_TEXT[freeFormat] } });
      expect(onChange).not.toHaveBeenCalled();
      // The button is out of the field, so the text is read there.
      await user.tab();
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(input.value).toBe(held);
      await user.tab();
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(input.value).toBe(held);

      // Coming back and leaving again commits nothing more.
      await user.tab({ shift: true });
      await user.tab({ shift: true });
      await user.tab({ shift: true });
      expect(onChange).toHaveBeenCalledTimes(1);
    });
  }
);

describe.each(singles)(
  '%s, typed into as free text, then its button',
  (_name, Picker, freeFormat) => {
    const Owner = ({ onChange }: { onChange: (v: Date | null) => void }) => {
      const [value, setValue] = useState<Date | null>(HELD);
      return (
        <Picker
          aria-label="When"
          mobileNative={false}
          openOnFocus={false}
          format={freeFormat}
          value={value}
          onChange={next => {
            onChange(next);
            setValue(next);
          }}
        />
      );
    };
    const type = (input: HTMLInputElement, text: string) => {
      act(() => input.focus());
      fireEvent.change(input, { target: { value: text } });
    };

    // The popover drew the value from before the typing (#3095).
    it.each([
      ['the button', '{Tab}{Enter}'],
      ['Alt+ArrowDown', '{Alt>}{ArrowDown}{/Alt}'],
    ])('opens the popover on what was typed, from %s', async (_way, keys) => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      render(<Owner onChange={onChange} />);
      const [input] = fields();
      type(input, FREE_TEXT[freeFormat]);
      await user.keyboard(keys);

      const panel = screen.getByRole('dialog');
      if (freeFormat === 'H:mm') {
        expect(
          panel
            .querySelector('[role="spinbutton"]')
            ?.getAttribute('aria-valuenow')
        ).toBe('8');
      } else {
        expect(panel.querySelector('[aria-live]')?.textContent).toBe(
          'January 2030'
        );
      }
      expect(onChange).toHaveBeenCalledTimes(1);
    });

    it('has committed the text by the time onOpen runs', async () => {
      const user = userEvent.setup();
      const opened = vi.fn();
      const Watcher = () => {
        const [value, setValue] = useState<Date | null>(HELD);
        return (
          <Picker
            aria-label="When"
            mobileNative={false}
            openOnFocus={false}
            format={freeFormat}
            value={value}
            onChange={setValue}
            onOpen={() => opened(value)}
          />
        );
      };
      render(<Watcher />);
      type(fields()[0], FREE_TEXT[freeFormat]);
      await user.keyboard('{ArrowDown}');
      expect(opened).toHaveBeenCalledTimes(1);
      expect((opened.mock.lastCall![0] as Date).getHours()).not.toBe(13);
    });

    it('hands a refused text over once, with the popover in the body', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      render(
        <Picker
          aria-label="When"
          mobileNative={false}
          openOnFocus={false}
          appendToBody
          format={freeFormat}
          value={HELD}
          onChange={onChange}
        />
      );
      type(fields()[0], FREE_TEXT[freeFormat]);
      await user.keyboard('{ArrowDown}');
      expect(screen.getByRole('dialog')).toBeInTheDocument();
      expect(onChange).toHaveBeenCalledTimes(1);
    });

    it('keeps text it can’t read until the user leaves the picker', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      render(<Owner onChange={onChange} />);
      const [input] = fields();
      const held = input.value;

      type(input, 'not yet');
      await user.tab();
      expect(input.value).toBe('not yet');
      await user.tab();
      expect(input.value).toBe(held);
      expect(onChange).not.toHaveBeenCalled();
    });
  }
);

describe.each([
  ['TimeInput', TimeInput as Single, 'H:mm', 'Cancel'],
  ['DateTimeInput', DateTimeInput as Single, 'M/D/YYYY H:mm', 'Reset'],
])('%s, typed into and then opened', (_name, Picker, freeFormat, undo) => {
  // Typing comes before the popover opens, so undoing what was done in the
  // popover goes back to what was typed.
  it.each([
    ['the button', '{Tab}{Enter}'],
    ['Alt+ArrowDown', '{Alt>}{ArrowDown}{/Alt}'],
  ])(`${undo} keeps what was typed, from %s`, async (_way, keys) => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <Picker
        aria-label="When"
        mobileNative={false}
        openOnFocus={false}
        format={freeFormat}
        defaultValue={HELD}
        onChange={onChange}
      />
    );
    const [input] = fields();
    act(() => input.focus());
    fireEvent.change(input, { target: { value: FREE_TEXT[freeFormat] } });
    await user.keyboard(keys);
    const typed = onChange.mock.lastCall![0] as Date;
    expect(typed.getHours()).toBe(8);

    await user.click(screen.getByRole('button', { name: undo }));
    expect(onChange.mock.lastCall![0]).toEqual(typed);
    expect(input.value).toBe(FREE_TEXT[freeFormat]);
  });
});

describe.each(singles.filter(([name]) => name !== 'TimeInput'))(
  '%s, typed into as free text beside its open calendar',
  (_name, Picker, freeFormat) => {
    // Committing the text as the press takes focus would turn the calendar to
    // the typed month, and the day pressed would be gone before the click.
    it('picks the day that is clicked', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      render(
        <Picker
          aria-label="When"
          mobileNative={false}
          format={freeFormat}
          defaultValue={HELD}
          onChange={onChange}
        />
      );
      const [input] = fields();
      await user.click(input);
      act(() => input.focus());
      fireEvent.change(input, { target: { value: FREE_TEXT[freeFormat] } });
      const day = [
        ...screen
          .getByRole('dialog')
          .querySelectorAll<HTMLElement>('[role="gridcell"]'),
      ].find(cell => cell.textContent === '20');
      await user.click(day!);
      expect(onChange).toHaveBeenCalledTimes(1);
      const picked = onChange.mock.lastCall![0] as Date;
      expect([
        picked.getFullYear(),
        picked.getMonth(),
        picked.getDate(),
      ]).toEqual([2024, 5, 20]);
    });
  }
);

describe('a picker typed into as free text, controlled', () => {
  // A format with a variable-width part has no segments, so the field takes
  // text as written and reads it on leaving.
  it('shows its owner’s value again once the user leaves a refused change', () => {
    const onChange = vi.fn();
    render(
      <TimeInput
        aria-label="When"
        mobileNative={false}
        openOnFocus={false}
        format="H:mm"
        value={HELD}
        onChange={onChange}
      />
    );
    const [input] = fields();
    expect(input.value).toBe('13:45');

    act(() => input.focus());
    fireEvent.change(input, { target: { value: '8:30' } });
    expect(input.value).toBe('8:30');
    expect(onChange).not.toHaveBeenCalled();

    leave(input);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(input.value).toBe('13:45');
  });

  // Text that arrives in a field without focus is the browser filling it. It
  // commits there and then, and no blur follows to put a refusal right.
  it('shows its owner’s value again after a refused fill', () => {
    const onChange = vi.fn();
    render(
      <TimeInput
        aria-label="When"
        mobileNative={false}
        format="H:mm"
        value={HELD}
        onChange={onChange}
      />
    );
    const [input] = fields();
    fireEvent.change(input, { target: { value: '8:30' } });
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(input.value).toBe('13:45');
  });

  // A segment stays active while focus is in the picker's own popover, and a
  // fill that lands then is taken whole, with no blur to follow.
  it('shows its owner’s value again after a refused fill with the popover open', () => {
    const onChange = vi.fn();
    render(
      <DateInput
        aria-label="When"
        mobileNative={false}
        value={HELD}
        onChange={onChange}
      />
    );
    const [input] = fields();
    const held = input.value;
    act(() => input.focus());
    const cell = document.querySelector<HTMLElement>('[role="gridcell"]');
    act(() => cell?.focus());
    expect(document.activeElement).not.toBe(input);

    fireEvent.change(input, { target: { value: '2030-01-02' } });
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(input.value).toBe(held);
  });

  it('writes a typed value the way the format does once the user leaves', () => {
    render(
      <TimeInput
        aria-label="When"
        mobileNative={false}
        openOnFocus={false}
        format="H:mm"
        defaultValue={HELD}
      />
    );
    const [input] = fields();
    act(() => input.focus());
    fireEvent.change(input, { target: { value: '08:30' } });
    leave(input);
    expect(input.value).toBe('8:30');
  });
});

describe('DateRangeInput, controlled', () => {
  const start = new Date(2024, 5, 7);
  const end = new Date(2024, 5, 20);

  it.each([
    ['start', 0],
    ['end', 1],
  ])(
    'shows its owner’s %s again once the user leaves a refused change',
    (_end, index) => {
      const onChange = vi.fn();
      render(
        <DateRangeInput
          aria-label="Stay"
          mobileNative={false}
          openOnFocus={false}
          value={[start, end]}
          onChange={onChange}
        />
      );
      const input = fields()[index];
      const held = fields().map(field => field.value);

      edit(input);
      expect(onChange).toHaveBeenCalled();
      expect(input.value).not.toBe(held[index]);

      leave(input);
      expect(fields().map(field => field.value)).toEqual(held);
    }
  );

  it('keeps a change its owner takes', () => {
    const Owner = () => {
      const [value, setValue] = useState<DateRangeValue>([start, end]);
      return (
        <DateRangeInput
          aria-label="Stay"
          mobileNative={false}
          openOnFocus={false}
          value={value}
          onChange={setValue}
        />
      );
    };
    render(<Owner />);
    const input = fields()[1];
    edit(input);
    const typed = input.value;
    leave(input);
    expect(input.value).toBe(typed);
  });
});

describe('TimeRangeInput, controlled', () => {
  const start = new Date(2024, 5, 7, 9, 0);
  const end = new Date(2024, 5, 7, 17, 0);

  it.each([
    ['start', 0],
    ['end', 1],
  ])(
    'shows its owner’s %s again once the user leaves a refused change',
    (_end, index) => {
      const onChange = vi.fn();
      render(
        <TimeRangeInput
          aria-label="Hours"
          mobileNative={false}
          openOnFocus={false}
          value={[start, end]}
          onChange={onChange}
        />
      );
      const input = fields()[index];
      const held = fields().map(field => field.value);

      edit(input);
      expect(onChange).toHaveBeenCalled();
      expect(input.value).not.toBe(held[index]);

      leave(input);
      expect(fields().map(field => field.value)).toEqual(held);
    }
  );

  it('keeps a change its owner takes', () => {
    const Owner = () => {
      const [value, setValue] = useState<TimeRangeValue>([start, end]);
      return (
        <TimeRangeInput
          aria-label="Hours"
          mobileNative={false}
          openOnFocus={false}
          value={value}
          onChange={setValue}
        />
      );
    };
    render(<Owner />);
    const input = fields()[1];
    edit(input);
    const typed = input.value;
    leave(input);
    expect(input.value).toBe(typed);
  });
});

describe('DateTimeRangeInput, controlled', () => {
  const start = new Date(2024, 5, 7, 9, 0);
  const end = new Date(2024, 5, 7, 17, 0);

  it.each([
    ['start', 0],
    ['end', 1],
  ])(
    'shows its owner’s %s again once the user leaves a refused change',
    (_end, index) => {
      const onChange = vi.fn();
      render(
        <DateTimeRangeInput
          aria-label="Booking"
          mobileNative={false}
          openOnFocus={false}
          value={[start, end]}
          onChange={onChange}
        />
      );
      const input = fields()[index];
      const held = fields().map(field => field.value);

      edit(input);
      expect(onChange).toHaveBeenCalled();
      expect(input.value).not.toBe(held[index]);

      leave(input);
      expect(fields().map(field => field.value)).toEqual(held);
    }
  );

  it('keeps a change its owner takes', () => {
    const Owner = () => {
      const [value, setValue] = useState<DateTimeRangeValue>([start, end]);
      return (
        <DateTimeRangeInput
          aria-label="Booking"
          mobileNative={false}
          openOnFocus={false}
          value={value}
          onChange={setValue}
        />
      );
    };
    render(<Owner />);
    const input = fields()[1];
    edit(input);
    const typed = input.value;
    leave(input);
    expect(input.value).toBe(typed);
  });
});
