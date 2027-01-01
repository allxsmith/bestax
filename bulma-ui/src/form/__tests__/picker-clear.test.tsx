// The clear button `clearable` puts in the date and time pickers (#2927).
import { useEffect, useRef, useState, type ComponentType } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { cascade, compilePartial } from '../../__tests__/css-cascade';
import { ConfigProvider } from '../../helpers/Config';
import { Control } from '../Control';
import { DateInput } from '../DateInput';
import { DateInputBase } from '../DateInputBase';
import { DateRangeInput } from '../DateRangeInput';
import { DateTimeInput } from '../DateTimeInput';
import { DateTimeRangeInput } from '../DateTimeRangeInput';
import { MultiDateInput } from '../MultiDateInput';
import { TimeInput } from '../TimeInput';
import { TimeRangeInput } from '../TimeRangeInput';
import type { FieldBinding } from '../fieldBinding';

beforeAll(() => {
  // jsdom has no layout, and the wheels scroll their value into view.
  HTMLElement.prototype.scrollIntoView = vi.fn();
});

const A = new Date(2024, 5, 7, 13, 45);
const B = new Date(2024, 5, 9, 15, 30);

type AnyProps = Record<string, unknown>;
type Any = ComponentType<AnyProps>;
const pickers: [string, Any, unknown, unknown][] = [
  ['DateInput', DateInput as Any, A, null],
  ['TimeInput', TimeInput as Any, A, null],
  ['DateTimeInput', DateTimeInput as Any, A, null],
  ['MultiDateInput', MultiDateInput as Any, [A, B], []],
  ['DateRangeInput', DateRangeInput as Any, [A, B], [null, null]],
  ['TimeRangeInput', TimeRangeInput as Any, [A, B], [null, null]],
  ['DateTimeRangeInput', DateTimeRangeInput as Any, [A, B], [null, null]],
];
const ranges = pickers.filter(([name]) => name.includes('Range'));

const clear = (name = 'Clear') => screen.queryByRole('button', { name });
const press = async () => {
  await userEvent.click(screen.getByRole('button', { name: 'Clear' }));
};
const fields = () => screen.getAllByRole<HTMLInputElement>('combobox');
const texts = () => fields().map(el => el.value);

describe.each(pickers)('%s, clearable', (_name, Picker, held, empty) => {
  it('has no clear button unless asked for one', () => {
    render(<Picker defaultValue={held} />);
    expect(clear()).toBeNull();
  });

  it.each([true, false])(
    'empties the field and keeps focus there, shut, with openOnFocus %s',
    async openOnFocus => {
      const onChange = vi.fn();
      const onOpen = vi.fn();
      render(
        <Picker
          clearable
          defaultValue={held}
          openOnFocus={openOnFocus}
          onChange={onChange}
          onOpen={onOpen}
        />
      );
      await press();
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenCalledWith(empty);
      expect(texts().join('')).toBe('');
      expect(clear()).toBeNull();
      expect(fields()[0]).toHaveFocus();
      expect(onOpen).not.toHaveBeenCalled();
      expect(screen.queryByRole('dialog')).toBeNull();
    }
  );

  it('closes an open popover, and leaves focus on the field', async () => {
    const onClose = vi.fn();
    render(<Picker clearable defaultValue={held} onClose={onClose} />);
    await userEvent.click(fields()[0]);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await press();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(fields()[0]).toHaveFocus();
    expect(texts().join('')).toBe('');
  });

  it('is reached with Tab after the field and works from the keyboard', async () => {
    const onChange = vi.fn();
    render(
      <Picker
        clearable
        defaultValue={held}
        openOnFocus={false}
        onChange={onChange}
      />
    );
    for (const field of fields()) {
      await userEvent.tab();
      expect(field).toHaveFocus();
    }
    await userEvent.tab();
    expect(clear()).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(onChange).toHaveBeenCalledWith(empty);
    expect(fields()[0]).toHaveFocus();
  });

  it('counts the whole press as one stay in the picker', async () => {
    const onFocus = vi.fn();
    const onBlur = vi.fn();
    render(
      <Picker
        clearable
        defaultValue={held}
        openOnFocus={false}
        onFocus={onFocus}
        onBlur={onBlur}
      />
    );
    await userEvent.click(fields()[0]);
    await press();
    expect(onFocus).toHaveBeenCalledTimes(1);
    expect(onBlur).not.toHaveBeenCalled();
  });

  it('shows its owner’s value still when the owner turns the clear down', async () => {
    const onChange = vi.fn();
    render(<Picker clearable value={held} onChange={onChange} />);
    const before = texts();
    await press();
    expect(onChange).toHaveBeenCalledWith(empty);
    expect(texts()).toEqual(before);
    expect(clear()).toBeInTheDocument();
  });

  it.each([
    ['disabled', { disabled: true }],
    ['read-only', { readOnly: true }],
    ['inline', { inline: true }],
    ['loading', { isLoading: true }],
    ['empty', { defaultValue: undefined }],
  ])('is not shown when %s', (_when, props) => {
    render(<Picker clearable defaultValue={held} {...props} />);
    expect(clear()).toBeNull();
  });

  it('stays empty past a min and a blocked day or time', async () => {
    const onChange = vi.fn();
    render(
      <Picker
        clearable
        defaultValue={held}
        openOnFocus={false}
        min={A}
        shouldDisableDate={(d: Date) => d.getDate() === 8}
        allowDisabledInRange
        unselectableTimes={(d: Date) => d.getHours() === 3}
        onChange={onChange}
      />
    );
    await press();
    act(() => fields()[0].blur());
    expect(texts().join('')).toBe('');
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('goes back to defaultValue when its form is reset after a clear', async () => {
    const onChange = vi.fn();
    const { container } = render(
      <form>
        <Picker clearable defaultValue={held} onChange={onChange} />
      </form>
    );
    const before = texts();
    await press();
    act(() => container.querySelector('form')!.reset());
    await vi.waitFor(() => expect(texts()).toEqual(before));
    expect(clear()).toBeInTheDocument();
  });

  it('still shows on a required field, which a clear leaves invalid', async () => {
    render(<Picker clearable required defaultValue={held} />);
    await press();
    expect(fields()[0]).toBeInvalid();
  });

  it('takes its name from labels.clear', () => {
    render(
      <Picker
        clearable
        label="Trip"
        defaultValue={held}
        labels={{ clear: 'Effacer' }}
      />
    );
    expect(clear('Effacer')).toBeInTheDocument();
  });

  it('takes the class prefix and the size', () => {
    render(
      <ConfigProvider classPrefix="bestax-">
        <Picker clearable size="large" defaultValue={held} />
      </ConfigProvider>
    );
    expect(clear()).toHaveClass('bestax-delete', 'bestax-is-large');
    expect(clear()!.parentElement).toHaveClass('bestax-picker-clear');
  });
});

describe.each(ranges)('%s, clearable', (_name, Picker) => {
  it.each([
    ['start', [A, null]],
    ['end', [null, B]],
  ])('shows for a range with only its %s', async (_end, value) => {
    const onChange = vi.fn();
    render(<Picker clearable defaultValue={value} onChange={onChange} />);
    await press();
    expect(onChange).toHaveBeenCalledWith([null, null]);
    expect(texts()).toEqual(['', '']);
  });

  it('empties both ends when pressed with focus still in the end', () => {
    const onChange = vi.fn();
    render(
      <Picker
        clearable
        defaultValue={[A, B]}
        openOnFocus={false}
        onChange={onChange}
      />
    );
    // A screen reader's click moves no focus first.
    act(() => fields()[1].focus());
    fireEvent.click(clear()!);
    expect(onChange).toHaveBeenLastCalledWith([null, null]);
    expect(texts()).toEqual(['', '']);
    expect(fields()[0]).toHaveFocus();
  });
});

it('does not bring back an end its start had cleared', async () => {
  const onChange = vi.fn();
  render(
    <TimeRangeInput
      clearable
      openOnFocus={false}
      defaultValue={[new Date(2024, 5, 7, 13), new Date(2024, 5, 7, 14)]}
      onChange={onChange}
    />
  );
  const [start] = fields();
  act(() => start.focus());
  // Past the end, which the picker holds in case the start comes back.
  fireEvent.keyDown(start, { key: 'ArrowUp' });
  fireEvent.keyDown(start, { key: 'ArrowUp' });
  expect(texts()[1]).toBe('');
  fireEvent.click(clear()!);
  await userEvent.keyboard('0900');
  expect(texts()[0]).not.toBe('');
  expect(texts()[1]).toBe('');
});

// What each picker types with, and a first part it refuses here, which it
// holds unseen for the parts after it.
const typing: [string, Any, AnyProps, string][] = [
  ['DateInput', DateInput as Any, { format: 'YYYY-MM-DD' }, '2023'],
  ['TimeInput', TimeInput as Any, { format: 'HH:mm' }, '03'],
  [
    'DateTimeInput',
    DateTimeInput as Any,
    { format: 'YYYY-MM-DD HH:mm' },
    '2023',
  ],
  ['DateRangeInput', DateRangeInput as Any, { format: 'YYYY-MM-DD' }, '2023'],
  ['TimeRangeInput', TimeRangeInput as Any, { format: 'HH:mm' }, '03'],
  [
    'DateTimeRangeInput',
    DateTimeRangeInput as Any,
    { format: 'YYYY-MM-DD HH:mm' },
    '2023',
  ],
];
const rules = {
  clearable: true,
  openOnFocus: false,
  min: new Date(2024, 0, 1),
  unselectableTimes: (d: Date) => d.getHours() === 3,
};

describe.each(typing)(
  '%s, cleared with a part still pending',
  (name, Picker, format, refused) => {
    const isRange = name.includes('Range');
    const held = isRange ? [A, B] : A;
    const empty = isRange ? [null, null] : null;
    const first = name.startsWith('Time') ? '14' : '2025';
    const part = refused.length === 2 ? '04' : '2026';

    beforeEach(() => {
      vi.useFakeTimers({
        toFake: ['Date'],
        now: new Date(2025, 11, 28, 12, 30),
      });
    });
    afterEach(() => {
      vi.useRealTimers();
    });

    it.each([
      ['a part not finished', '1', 0],
      ['a part it refused', refused, 0],
      ['parts it committed and refused', part + '{ArrowLeft}' + refused, 0],
      ...(isRange
        ? ([
            ['a part not finished in its end', '1', 1],
            ['a part refused in its end', refused, 1],
          ] as const)
        : []),
    ] as [string, string, number][])(
      'starts over as an empty picker does after %s',
      async (_what, keys, at) => {
        const blank = render(<Picker {...rules} {...format} />);
        act(() => fields()[0].focus());
        await userEvent.keyboard(first);
        const [fresh] = texts();
        blank.unmount();

        const onChange = vi.fn();
        render(
          <Picker
            {...rules}
            {...format}
            defaultValue={held}
            onChange={onChange}
          />
        );
        await userEvent.click(fields()[at]);
        await userEvent.keyboard('{ArrowLeft}{ArrowLeft}{ArrowLeft}' + keys);
        await userEvent.keyboard('{ArrowLeft}{ArrowLeft}');
        await userEvent.keyboard(keys);
        await press();
        expect(onChange).toHaveBeenLastCalledWith(empty);
        expect(texts().join('')).toBe('');
        onChange.mockClear();
        await userEvent.keyboard(first);
        expect(texts()[0]).toBe(fresh);
        await userEvent.tab();
        await userEvent.tab();
        // The other end stays empty in every commit after the clear.
        for (const [value] of onChange.mock.calls) {
          if (isRange) expect(value[1]).toBeNull();
        }
      }
    );
  }
);

describe.each(typing.filter(([name]) => name.includes('Range')))(
  '%s, cleared after a typed start cost it its end',
  (name, Picker, format) => {
    const isTime = name.startsWith('Time');
    const past = isTime ? '18' : '2025';
    const refusedStart = isTime
      ? '0345'
      : name === 'DateRangeInput'
        ? '20230101'
        : '202301010101';

    it('brings nothing back when the next start is refused', async () => {
      const onChange = vi.fn();
      render(
        <Picker
          {...rules}
          {...format}
          defaultValue={[A, B]}
          onChange={onChange}
        />
      );
      act(() => fields()[0].focus());
      await userEvent.keyboard(past);
      expect(texts()[1]).toBe('');
      await press();
      onChange.mockClear();
      await userEvent.keyboard(refusedStart);
      await userEvent.tab();
      await userEvent.tab();
      expect(texts()).toEqual(['', '']);
      // A digit on the way can be a time the picker takes, but no end is.
      for (const [value] of onChange.mock.calls) expect(value[1]).toBeNull();
    });

    it('brings no end back when its owner turns the clear down', async () => {
      const Owner = () => {
        const [value, setValue] = useState<unknown>([A, B]);
        return (
          <Picker
            {...rules}
            {...format}
            value={value}
            onChange={(next: (Date | null)[]) => {
              if (next[0]) setValue(next);
            }}
          />
        );
      };
      render(<Owner />);
      act(() => fields()[0].focus());
      const [before] = texts();
      // A step at a time past the end, which the time pickers hold.
      await userEvent.keyboard('{ArrowUp}'.repeat(3));
      expect(texts()[1]).toBe('');
      await press();
      expect(texts()[1]).toBe('');
      await userEvent.keyboard('{ArrowDown}'.repeat(3));
      expect(texts()).toEqual([before, '']);
    });
  }
);

it('turns the calendar to a date its owner sets after a clear', async () => {
  const props = { clearable: true, openOnFocus: false } as const;
  const { rerender } = render(<MultiDateInput {...props} value={[A]} />);
  await press();
  rerender(<MultiDateInput {...props} value={[]} />);
  rerender(<MultiDateInput {...props} value={[new Date(2025, 1, 3)]} />);
  await userEvent.click(
    screen.getByRole('button', { name: /choose/i, expanded: false })
  );
  expect(screen.getByRole('dialog')).toHaveTextContent('February 2025');
});

it.each([
  ['a part begun', '1'],
  ['a later part', '{ArrowRight}'],
])(
  'starts over at the first part after a clear from %s',
  async (_what, keys) => {
    const onChange = vi.fn();
    render(
      <DateInput
        clearable
        openOnFocus={false}
        format="YYYY-MM-DD"
        defaultValue={A}
        onChange={onChange}
      />
    );
    const [field] = fields();
    act(() => field.focus());
    // Focus stays in the field, as a screen reader's click leaves it.
    await userEvent.keyboard(keys);
    fireEvent.click(clear()!);
    expect(field.value).toBe('');
    await userEvent.keyboard('20250304');
    expect(field.value).toBe('2025-03-04');
  }
);

it('drops free text the picker cannot read', async () => {
  const onChange = vi.fn();
  render(
    <DateInput
      clearable
      openOnFocus={false}
      format="M/D/YYYY"
      defaultValue={A}
      onChange={onChange}
    />
  );
  const [field] = fields();
  await userEvent.clear(field);
  await userEvent.type(field, 'soon');
  await press();
  expect(field.value).toBe('');
  expect(onChange).toHaveBeenCalledTimes(1);
  expect(onChange).toHaveBeenCalledWith(null);
});

it('drops text being typed when its owner turns the clear down', async () => {
  render(
    <DateInput clearable openOnFocus={false} format="M/D/YYYY" value={A} />
  );
  const [field] = fields();
  await userEvent.clear(field);
  await userEvent.type(field, 'soon');
  fireEvent.click(clear()!);
  expect(field.value).toBe('6/7/2024');
});

it('opens on the start’s wheels after a clear from the end', async () => {
  render(<TimeRangeInput clearable defaultValue={[A, B]} />);
  await userEvent.click(fields()[1]);
  await press();
  await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}');
  expect(screen.getByRole('group', { name: 'Start time' })).toContainElement(
    document.activeElement as HTMLElement
  );
});

it('commits no typed text on its way to a press of the button', async () => {
  const onChange = vi.fn();
  render(
    <DateInput
      clearable
      openOnFocus={false}
      format="M/D/YYYY"
      defaultValue={A}
      onChange={onChange}
    />
  );
  const [field] = fields();
  await userEvent.clear(field);
  await userEvent.type(field, '1/2/2030');
  await press();
  expect(field.value).toBe('');
  expect(onChange.mock.calls).toEqual([[null]]);
});

it.each([
  ['a date', '1/2/2030', [A, B]],
  ['text it cannot read', 'soon', [A, null]],
])('drops %s typed in a range’s end', async (_what, typed, value) => {
  const onChange = vi.fn();
  render(
    <DateRangeInput
      clearable
      openOnFocus={false}
      format="M/D/YYYY"
      defaultValue={value as [Date, Date | null]}
      onChange={onChange}
    />
  );
  const [start, end] = fields();
  await userEvent.clear(end);
  await userEvent.type(end, typed);
  await press();
  expect(texts()).toEqual(['', '']);
  expect(start).toHaveFocus();
  expect(onChange.mock.calls).toEqual([[[null, null]]]);
  // Only the clear drops it: text typed there next commits as before.
  await userEvent.type(end, '1/2/2030');
  await userEvent.tab();
  expect(onChange).toHaveBeenLastCalledWith([null, new Date(2030, 0, 2)]);
});

it.each([
  ['DateInput', DateInput as Any, A, null],
  ['DateRangeInput', DateRangeInput as Any, [A, B], [null, null]],
])(
  'commits no typed text of a %s whose owner moves focus on',
  async (_name, Picker, held, empty) => {
    const onChange = vi.fn(() => screen.getByText('Next').focus());
    render(
      <>
        <Picker
          clearable
          openOnFocus={false}
          format="M/D/YYYY"
          defaultValue={held}
          onChange={onChange}
        />
        <button>Next</button>
      </>
    );
    await userEvent.clear(fields()[0]);
    await userEvent.type(fields()[0], '1/2/2030');
    await press();
    expect(onChange.mock.calls).toEqual([[empty]]);
    expect(texts().join('')).toBe('');
    expect(screen.getByText('Next')).toHaveFocus();
  }
);

// An effect runs after `onChange` has returned, in the commit that empties the
// value and before the one that empties the text.
it.each(pickers)(
  'keeps a %s empty when an effect of its owner moves focus on',
  async (_name, Picker, held, empty) => {
    const onChange = vi.fn();
    const Owner = () => {
      const [value, setValue] = useState(held);
      const next = useRef<HTMLButtonElement>(null);
      useEffect(() => {
        if (value !== held) next.current!.focus();
      }, [value]);
      return (
        <>
          <Picker
            clearable
            openOnFocus={false}
            value={value}
            onChange={(v: unknown) => {
              onChange(v);
              setValue(v);
            }}
          />
          <button ref={next}>Next</button>
        </>
      );
    };
    render(<Owner />);
    await press();
    expect(screen.getByText('Next')).toHaveFocus();
    expect(onChange.mock.calls).toEqual([[empty]]);
    expect(texts().join('')).toBe('');
  }
);

it.each(ranges)(
  'keeps the end of a %s empty when Clear was reached from it',
  async (_name, Picker, held, empty) => {
    const onChange = vi.fn();
    const Owner = () => {
      const [value, setValue] = useState(held);
      const next = useRef<HTMLButtonElement>(null);
      useEffect(() => {
        if (value !== held) next.current!.focus();
      }, [value]);
      return (
        <>
          <Picker
            clearable
            openOnFocus={false}
            value={value}
            onChange={(v: unknown) => {
              onChange(v);
              setValue(v);
            }}
          />
          <button ref={next}>Next</button>
        </>
      );
    };
    render(<Owner />);
    act(() => fields()[1].focus());
    act(() => clear()!.focus());
    await userEvent.keyboard('{Enter}');
    expect(screen.getByText('Next')).toHaveFocus();
    expect(onChange.mock.calls).toEqual([[empty]]);
    expect(texts().join('')).toBe('');
  }
);

it('commits what is typed after a clear', async () => {
  const onChange = vi.fn();
  render(
    <DateInput
      clearable
      openOnFocus={false}
      format="M/D/YYYY"
      defaultValue={A}
      onChange={onChange}
    />
  );
  await press();
  await userEvent.type(fields()[0], '1/2/2030');
  await userEvent.tab();
  expect(onChange.mock.calls).toEqual([[null], [new Date(2030, 0, 2)]]);
});

it.each(pickers)(
  'asks once when the owner of a %s answers a clear with a question',
  async (_name, Picker, held, empty) => {
    const onChange = vi.fn();
    const Owner = () => {
      const [asking, setAsking] = useState(false);
      const no = useRef<HTMLButtonElement>(null);
      useEffect(() => {
        if (asking) no.current!.focus();
      }, [asking]);
      return (
        <>
          <Picker
            clearable
            openOnFocus={false}
            value={held}
            onChange={(v: unknown) => {
              onChange(v);
              setAsking(true);
            }}
          />
          {asking && <button ref={no}>Keep it</button>}
        </>
      );
    };
    render(<Owner />);
    const before = texts();
    await press();
    expect(screen.getByText('Keep it')).toHaveFocus();
    expect(onChange.mock.calls).toEqual([[empty]]);
    expect(texts()).toEqual(before);
  }
);

it('is not left on a segment when its owner moves focus on', async () => {
  render(
    <>
      <DateInput
        clearable
        openOnFocus={false}
        defaultValue={A}
        onChange={() => screen.getByText('Next').focus()}
      />
      <button>Next</button>
    </>
  );
  await press();
  // With no segment, a fill of the field is taken as the browser's.
  fireEvent.change(fields()[0], { target: { value: 'soon' } });
  expect(texts()).toEqual(['soon']);
});

it('still commits text typed in the end after an owner that threw', async () => {
  const seen: unknown[] = [];
  const onError = (event: ErrorEvent) => event.preventDefault();
  window.addEventListener('error', onError);
  try {
    render(
      <DateRangeInput
        clearable
        openOnFocus={false}
        format="M/D/YYYY"
        defaultValue={[A, B]}
        onChange={next => {
          seen.push(next);
          if (!next[0] && !next[1]) throw new Error('no start');
        }}
      />
    );
    fireEvent.click(clear()!);
    const [, end] = fields();
    await userEvent.clear(end);
    await userEvent.type(end, '1/2/2030');
    await userEvent.tab();
    expect(seen[seen.length - 1]).toEqual([null, new Date(2030, 0, 2)]);
  } finally {
    window.removeEventListener('error', onError);
  }
});

describe.each([
  ['DateTimeInput', DateTimeInput as Any, A, null],
  ['DateTimeRangeInput', DateTimeRangeInput as Any, [A, B], [null, null]],
])('%s, opened after a clear', (_name, Picker, held, empty) => {
  const props = { clearable: true, openOnFocus: false };
  const turnHours = async () => {
    await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}');
    const time = document.querySelector<HTMLElement>(
      '.datetimeinput-footer-time'
    );
    if (time) await userEvent.click(time);
    fireEvent.keyDown(screen.getAllByRole('spinbutton')[0], {
      key: 'ArrowUp',
    });
  };

  it('puts a time from its wheels on today, as an empty one does', async () => {
    render(<Picker {...props} defaultValue={held} />);
    await press();
    await turnHours();
    const today = new Date();
    expect(texts()[0]).toContain(String(today.getFullYear()));
    expect(texts()[0]).not.toContain('2024');
  });

  it('stays on its value when its owner turns the clear down', async () => {
    const onChange = vi.fn();
    render(<Picker {...props} value={held} onChange={onChange} />);
    await press();
    await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}');
    expect(screen.getByRole('dialog')).toHaveTextContent('June 2024');
  });

  it('starts over when its owner answers the clear late', async () => {
    const { rerender } = render(<Picker {...props} value={held} />);
    await press();
    rerender(<Picker {...props} value={held} openOnFocus />);
    rerender(<Picker {...props} value={empty} />);
    await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}');
    expect(screen.getByRole('dialog')).not.toHaveTextContent('2024');
  });

  it.each([
    ['open', { clearable: true }],
    ['not clearable', { clearable: false }],
  ])('keeps its month as its owner empties it, %s', async (_when, more) => {
    const { rerender } = render(<Picker {...props} {...more} value={held} />);
    act(() => fields()[0].focus());
    if (more.clearable) await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}');
    rerender(<Picker {...props} {...more} value={empty} />);
    if (!more.clearable) await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}');
    expect(screen.getByRole('dialog')).toHaveTextContent('June 2024');
  });
});

it.each([2, 3])(
  'opens DateTimeRangeInput on today’s month first after a later range is cleared (%i months)',
  async monthsToShow => {
    const today = new Date();
    const laterStart = new Date(today.getFullYear(), today.getMonth() + 5, 10);
    const laterEnd = new Date(today.getFullYear(), today.getMonth() + 5, 12);
    const monthNames = (dialog: HTMLElement) =>
      Array.from(dialog.querySelectorAll('[role="grid"]')).map(
        g =>
          document.getElementById(g.getAttribute('aria-labelledby')!)
            ?.textContent
      );

    const blank = render(
      <DateTimeRangeInput
        clearable
        openOnFocus={false}
        monthsToShow={monthsToShow}
      />
    );
    act(() => fields()[0].focus());
    await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}');
    const expected = monthNames(screen.getByRole('dialog'));
    blank.unmount();

    render(
      <DateTimeRangeInput
        clearable
        openOnFocus={false}
        monthsToShow={monthsToShow}
        defaultValue={[laterStart, laterEnd]}
      />
    );
    act(() => fields()[0].focus());
    await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}');
    await userEvent.keyboard('{Escape}');
    await press();
    await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}');
    expect(monthNames(screen.getByRole('dialog'))).toEqual(expected);
  }
);

it('leaves DateRangeInput on the months it was showing after a later range is cleared', async () => {
  const today = new Date();
  const laterStart = new Date(today.getFullYear(), today.getMonth() + 5, 10);
  const laterEnd = new Date(today.getFullYear(), today.getMonth() + 5, 12);
  const monthNames = (dialog: HTMLElement) =>
    Array.from(dialog.querySelectorAll('[role="grid"]')).map(
      g =>
        document.getElementById(g.getAttribute('aria-labelledby')!)?.textContent
    );

  render(
    <DateRangeInput
      clearable
      openOnFocus={false}
      monthsToShow={2}
      defaultValue={[laterStart, laterEnd]}
    />
  );
  act(() => fields()[0].focus());
  await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}');
  const before = monthNames(screen.getByRole('dialog'));
  await userEvent.keyboard('{Escape}');
  await press();
  await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}');
  expect(monthNames(screen.getByRole('dialog'))).toEqual(before);
});

// Six of them drop the input's own `readOnly` for `aria-readonly` here, so the
// browser holds the emptied field to `required` (#3349).
it.each(pickers)(
  '%s, picker-only and required, stops its form once cleared',
  async (_name, Picker, held, empty) => {
    const onChange = vi.fn();
    const { container } = render(
      <form>
        <Picker
          clearable
          required
          {...(_name !== 'MultiDateInput' && { editable: false })}
          openOnFocus={false}
          defaultValue={held}
          onChange={onChange}
        />
      </form>
    );
    const form = container.querySelector('form')!;
    expect(form.checkValidity()).toBe(true);
    await press();
    expect(onChange.mock.calls).toEqual([[empty]]);
    expect(form.checkValidity()).toBe(false);
    for (const field of fields()) {
      expect(field).toHaveAttribute('aria-readonly', 'true');
      expect(field).toBeInvalid();
    }
    // The focus the clear leaves on the field takes no typing.
    expect(fields()[0]).toHaveFocus();
    await userEvent.keyboard('1');
    expect(texts().join('')).toBe('');
    expect(onChange).toHaveBeenCalledTimes(1);
  }
);

describe.each(pickers)(
  '%s, clearable and bound',
  (_name, Picker, held, empty) => {
    /** A form of one field, which `answer` may turn a value away from. */
    const Form = ({
      log,
      answer = () => true,
    }: {
      log: string[];
      answer?: () => boolean;
    }) => {
      const [value, setValue] = useState<unknown>(held);
      const bind: FieldBinding = {
        connect: draw =>
          draw({
            name: 'when',
            value,
            setValue: next => {
              log.push(JSON.stringify(next));
              if (answer()) setValue(next);
            },
            onBlur: () => log.push('blur'),
          }),
      };
      return (
        <>
          <Picker clearable openOnFocus={false} bind={bind} />
          <output>{JSON.stringify(value)}</output>
        </>
      );
    };

    it('empties the form’s field, once, without leaving it', async () => {
      const log: string[] = [];
      render(<Form log={log} />);
      await userEvent.click(fields()[0]);
      await press();
      expect(log).toEqual([JSON.stringify(empty)]);
      expect(screen.getByRole('status')).toHaveTextContent(
        JSON.stringify(empty)
      );
      expect(texts().join('')).toBe('');
      expect(clear()).toBeNull();
      expect(fields()[0]).toHaveFocus();
    });

    it('shows the field’s value still when the form keeps it', async () => {
      const log: string[] = [];
      render(<Form log={log} answer={() => false} />);
      const before = texts();
      await press();
      expect(log).toEqual([JSON.stringify(empty)]);
      expect(texts()).toEqual(before);
      expect(clear()).toBeInTheDocument();
    });
  }
);

it('leaves Escape and Backspace as they were', async () => {
  const onChange = vi.fn();
  render(<DateInput clearable defaultValue={A} onChange={onChange} />);
  const [field] = fields();
  await userEvent.click(field);
  await userEvent.keyboard('{Escape}');
  expect(screen.queryByRole('dialog')).toBeNull();
  await userEvent.keyboard('{Escape}{Backspace}');
  expect(onChange).not.toHaveBeenCalled();
});

it('empties a held value its owner lets go', async () => {
  const Owner = () => {
    const [value, setValue] = useState<Date | null>(A);
    return <DateInput clearable value={value} onChange={setValue} />;
  };
  render(<Owner />);
  await press();
  expect(texts()).toEqual(['']);
  expect(clear()).toBeNull();
});

it('shows on a field that takes no typing', () => {
  render(<DateInput clearable editable={false} defaultValue={A} />);
  expect(clear()).toBeInTheDocument();
});

it('has none on the native mobile input', () => {
  const { container } = render(
    <DateInput clearable mobileNative defaultValue={A} />
  );
  expect(container.querySelector('input[type="date"]')).toBeInTheDocument();
  expect(clear()).toBeNull();
});

it('gives way to the spinner of a Control around the base picker', () => {
  render(
    <Control isLoading>
      <DateInputBase clearable defaultValue={A} />
    </Control>
  );
  expect(clear()).toBeNull();
});

describe.each(['', 'bestax-'])(
  'the room for it, with the prefix "%s"',
  prefix => {
    const css = compilePartial('form/picker-popover', prefix);
    const inset = (props: AnyProps) => {
      const { container } = render(
        <ConfigProvider classPrefix={prefix}>
          <DateInput defaultValue={A} {...props} />
        </ConfigProvider>
      );
      const of = (el: Element | null, property: string) =>
        el &&
        cascade(el, css, [property], (style, name) =>
          style.getPropertyValue(name)
        );
      return {
        input: of(container.querySelector('input'), 'padding-inline-end'),
        button: of(
          container.querySelector(`.${prefix}picker-clear`),
          'inset-inline-end'
        ),
      };
    };

    it('is a slot beside the launcher, with a left icon too', () => {
      expect(inset({ clearable: true })).toEqual({
        input:
          'calc(var(--bulma-picker-trigger-width) + var(--bulma-picker-clear-width))',
        button: 'var(--bulma-picker-trigger-width)',
      });
    });

    it('is the launcher’s own slot when there is no launcher', () => {
      expect(inset({ clearable: true, triggerIcon: false })).toEqual({
        input: 'var(--bulma-picker-trigger-width)',
        button: '0px',
      });
    });

    it('is beside a right icon that has the launcher’s place', () => {
      expect(
        inset({ clearable: true, triggerIcon: false, iconRightName: 'check' })
      ).toEqual({
        input:
          'calc(var(--bulma-picker-trigger-width) + var(--bulma-picker-clear-width))',
        button: 'var(--bulma-picker-trigger-width)',
      });
    });

    it('is one line high beside a left icon, as the launcher’s icon is', () => {
      const height = (props: AnyProps) => {
        const { container } = render(
          <ConfigProvider classPrefix={prefix}>
            <DateTimeRangeInput clearable defaultValue={[A, B]} {...props} />
          </ConfigProvider>
        );
        return cascade(
          container.querySelector(`.${prefix}picker-clear`)!,
          css,
          ['height'],
          style => style.height
        );
      };
      expect(height({})).toBe('var(--bulma-input-height)');
      expect(height({ iconLeftName: '' })).toBe('100%');
    });

    it('is not taken without a clear button', () => {
      expect(inset({}).input).toBe('var(--bulma-picker-trigger-width)');
    });
  }
);
