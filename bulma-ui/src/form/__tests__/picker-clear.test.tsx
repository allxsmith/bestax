// The clear button `clearable` puts in the date and time pickers (#2927).
import { useState, type ComponentType } from 'react';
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
