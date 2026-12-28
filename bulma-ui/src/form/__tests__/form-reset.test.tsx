import React from 'react';
import { render, fireEvent, act, screen } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { Autocomplete } from '../Autocomplete';
import { Checkbox } from '../Checkbox';
import { Checkboxes } from '../Checkboxes';
import { ColorInput } from '../ColorInput';
import { ColorPicker } from '../ColorPicker';
import { Combobox } from '../Combobox';
import { DateInput } from '../DateInput';
import { DateRangeInput } from '../DateRangeInput';
import { DateTimeInput } from '../DateTimeInput';
import { DateTimeRangeInput } from '../DateTimeRangeInput';
import { MultiDateInput } from '../MultiDateInput';
import { Numberinput } from '../Numberinput';
import { PinInput } from '../PinInput';
import { Radio } from '../Radio';
import { Radios } from '../Radios';
import { Rate } from '../Rate';
import { Slider } from '../Slider';
import { Taginput } from '../Taginput';
import { TimeGrid } from '../TimeGrid';
import { TimeInput } from '../TimeInput';
import { TimeRangeInput } from '../TimeRangeInput';

// #2920: a reset of its form puts a control that keeps its own value back to
// `defaultValue` and calls `onChange` with it, as the browser puts a native
// field back. A control whose value is held by its owner is left alone, and
// hears nothing.

type Props = Record<string, unknown>;

interface Case {
  name: string;
  render: (props: Props) => React.ReactElement;
  /** The prop the control starts from, and what it's given. */
  start?: unknown;
  /** The handler a change is reported to. */
  handler?: string;
  /** Changes the control as a user would. */
  change: (user: UserEvent) => Promise<void> | void;
  /** What the handler gets on a reset, or `SILENT` when a reset has nothing to report. */
  back: unknown;
  /** A value for its owner to hold. */
  held: unknown;
}

const SILENT = Symbol('silent');
const HELD = new Date(2024, 5, 7, 13, 45);
const OTHER = new Date(2030, 0, 2, 3, 4);
const at = (hours: number, minutes = 0) => {
  const time = new Date(HELD);
  time.setHours(hours, minutes, 0, 0);
  return time;
};

const field = () =>
  document.querySelector<HTMLInputElement>(
    'form input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"])'
  )!;
const retype =
  (text: string, target: () => HTMLElement = field) =>
  async (user: UserEvent) => {
    await user.clear(target());
    await user.type(target(), text);
    await user.tab();
  };
const hex = () =>
  screen.getByRole<HTMLInputElement>('textbox', { name: 'Color value' });
const stepUp = () => {
  act(() => field().focus());
  fireEvent.keyDown(field(), { key: 'ArrowUp' });
  fireEvent.blur(field());
};
const day = (n: string) =>
  Array.from(document.querySelectorAll('button[role="gridcell"]')).find(
    cell => cell.textContent?.trim() === n
  )!;
/** Picks a day in a field's popover, and closes it. */
const pickDay = async (user: UserEvent) => {
  await user.click(field());
  await user.click(day('20'));
  await user.keyboard('{Escape}');
};
const press = (index: number) => (user: UserEvent) =>
  user.click(screen.getAllByRole('radio')[index]!);

const cases: Case[] = [
  {
    name: 'PinInput',
    render: p => <PinInput aria-label="Code" length={4} {...p} />,
    start: '1234',
    change: () => {
      fireEvent.change(field(), { target: { value: '9999' } });
    },
    back: '1234',
    held: '5678',
  },
  {
    name: 'PinInput with no default',
    render: p => <PinInput aria-label="Code" length={4} {...p} />,
    change: () => {
      fireEvent.change(field(), { target: { value: '9999' } });
    },
    back: '',
    held: '5678',
  },
  {
    name: 'Rate',
    render: p => <Rate {...p} />,
    start: 2,
    change: press(3),
    back: 2,
    held: 5,
  },
  {
    name: 'Slider',
    render: p => <Slider ariaLabel="Volume" {...p} />,
    start: 30,
    change: () => {
      fireEvent.change(screen.getByRole('slider'), { target: { value: '70' } });
    },
    back: 30,
    held: 55,
  },
  {
    name: 'Slider with no default',
    render: p => <Slider ariaLabel="Volume" {...p} />,
    change: () => {
      fireEvent.change(screen.getByRole('slider'), { target: { value: '70' } });
    },
    back: 0,
    held: 55,
  },
  {
    name: 'Slider, range',
    render: p => <Slider range ariaLabel={['From', 'To']} {...p} />,
    start: [20, 80],
    change: () => {
      fireEvent.change(screen.getAllByRole('slider')[0]!, {
        target: { value: '40' },
      });
    },
    back: [20, 80],
    held: [10, 30],
  },
  {
    name: 'Slider, range with no default',
    render: p => <Slider range ariaLabel={['From', 'To']} {...p} />,
    change: () => {
      fireEvent.change(screen.getAllByRole('slider')[1]!, {
        target: { value: '40' },
      });
    },
    back: [0, 100],
    held: [10, 30],
  },
  {
    name: 'Numberinput',
    render: p => <Numberinput aria-label="Guests" {...p} />,
    start: 5,
    change: () => {
      fireEvent.change(field(), { target: { value: '7' } });
    },
    back: 5,
    held: 3,
  },
  {
    name: 'Numberinput with no default',
    render: p => <Numberinput aria-label="Guests" {...p} />,
    change: () => {
      fireEvent.change(field(), { target: { value: '7' } });
    },
    back: SILENT,
    held: 3,
  },
  {
    name: 'Numberinput, allowEmpty',
    render: p => <Numberinput aria-label="Guests" allowEmpty {...p} />,
    change: () => {
      fireEvent.change(field(), { target: { value: '7' } });
    },
    back: null,
    held: 3,
  },
  {
    name: 'Taginput',
    render: p => <Taginput aria-label="Tags" {...p} />,
    start: ['a'],
    change: async user => {
      await user.type(field(), 'x{Enter}');
    },
    back: ['a'],
    held: ['z'],
  },
  {
    name: 'Autocomplete',
    render: p => (
      <Autocomplete aria-label="Fruit" data={['Apple', 'Pear']} {...p} />
    ),
    start: 'Apple',
    handler: 'onInput',
    change: async user => {
      await user.type(field(), 's');
      await user.tab();
    },
    back: 'Apple',
    held: 'Pear',
  },
  {
    name: 'Autocomplete with no default',
    render: p => (
      <Autocomplete aria-label="Fruit" data={['Apple', 'Pear']} {...p} />
    ),
    handler: 'onInput',
    change: async user => {
      await user.type(field(), 's');
      await user.tab();
    },
    back: '',
    held: 'Pear',
  },
  {
    name: 'Combobox with data',
    render: p => (
      <Combobox aria-label="Fruit" data={['Apple', 'Pear']} {...p} />
    ),
    start: 'Apple',
    change: async user => {
      await user.click(field());
      await user.click(screen.getByRole('option', { name: 'Pear' }));
      await user.tab();
    },
    back: 'Apple',
    held: 'Pear',
  },
  {
    name: 'Combobox with data, multiple',
    render: p => (
      <Combobox aria-label="Fruit" data={['Apple', 'Pear']} multiple {...p} />
    ),
    start: ['Apple'],
    change: async user => {
      await user.click(field());
      await user.click(screen.getByRole('option', { name: 'Pear' }));
      await user.tab();
    },
    back: ['Apple'],
    held: ['Pear'],
  },
  {
    name: 'ColorInput',
    render: p => <ColorInput aria-label="Accent" format="hex" {...p} />,
    start: '#ff0000',
    change: retype('#00ff00'),
    back: '#ff0000',
    held: '#0000ff',
  },
  {
    name: 'ColorInput with no default',
    render: p => <ColorInput aria-label="Accent" format="hex" {...p} />,
    change: retype('#00ff00'),
    back: '',
    held: '#0000ff',
  },
  {
    name: 'ColorPicker',
    render: p => <ColorPicker aria-label="Accent" format="hex" {...p} />,
    start: '#ff0000',
    change: retype('#00ff00', hex),
    back: '#ff0000',
    held: '#0000ff',
  },
  {
    name: 'ColorPicker with no default',
    render: p => <ColorPicker aria-label="Accent" format="hex" {...p} />,
    change: retype('#00ff00', hex),
    back: '#000000',
    held: '#0000ff',
  },
  {
    name: 'DateInput',
    render: p => (
      <DateInput
        aria-label="When"
        mobileNative={false}
        openOnFocus={false}
        {...p}
      />
    ),
    start: HELD,
    change: stepUp,
    back: HELD,
    held: OTHER,
  },
  {
    name: 'DateInput with no default',
    render: p => (
      <DateInput
        aria-label="When"
        mobileNative={false}
        openOnFocus={false}
        {...p}
      />
    ),
    change: stepUp,
    back: null,
    held: OTHER,
  },
  {
    name: 'DateInput, inline',
    render: p => <DateInput aria-label="When" inline {...p} />,
    start: HELD,
    change: async user => {
      await user.click(
        Array.from(document.querySelectorAll('button[role="gridcell"]')).find(
          cell => cell.textContent?.trim() === '20'
        )!
      );
    },
    back: HELD,
    held: OTHER,
  },
  {
    name: 'MultiDateInput',
    render: p => <MultiDateInput label="Days" {...p} />,
    start: [OTHER, HELD],
    change: pickDay,
    // The list as a pick reports it: earliest first, at local midnight.
    back: [new Date(2024, 5, 7), new Date(2030, 0, 2)],
    held: [OTHER],
  },
  {
    name: 'MultiDateInput with no default',
    render: p => <MultiDateInput label="Days" {...p} />,
    change: pickDay,
    back: [],
    held: [OTHER],
  },
  {
    name: 'MultiDateInput, inline',
    render: p => <MultiDateInput aria-label="Days" inline {...p} />,
    start: [HELD],
    change: user => user.click(day('20')),
    back: [new Date(2024, 5, 7)],
    held: [OTHER],
  },
  {
    name: 'TimeInput',
    render: p => (
      <TimeInput
        aria-label="When"
        mobileNative={false}
        openOnFocus={false}
        {...p}
      />
    ),
    start: HELD,
    change: stepUp,
    back: HELD,
    held: OTHER,
  },
  {
    name: 'DateTimeInput',
    render: p => (
      <DateTimeInput
        aria-label="When"
        mobileNative={false}
        openOnFocus={false}
        {...p}
      />
    ),
    start: HELD,
    change: stepUp,
    back: HELD,
    held: OTHER,
  },
  {
    name: 'DateRangeInput',
    render: p => (
      <DateRangeInput
        aria-label="Stay"
        mobileNative={false}
        openOnFocus={false}
        {...p}
      />
    ),
    start: [HELD, OTHER],
    change: stepUp,
    back: [HELD, OTHER],
    held: [OTHER, OTHER],
  },
  {
    name: 'DateRangeInput with no default',
    render: p => (
      <DateRangeInput
        aria-label="Stay"
        mobileNative={false}
        openOnFocus={false}
        {...p}
      />
    ),
    change: stepUp,
    back: [null, null],
    held: [OTHER, OTHER],
  },
  {
    name: 'TimeRangeInput',
    render: p => (
      <TimeRangeInput
        aria-label="Hours"
        mobileNative={false}
        openOnFocus={false}
        {...p}
      />
    ),
    start: [at(9), at(17)],
    change: stepUp,
    back: [at(9), at(17)],
    held: [at(10), at(11)],
  },
  {
    name: 'TimeRangeInput with no default',
    render: p => (
      <TimeRangeInput
        aria-label="Hours"
        mobileNative={false}
        openOnFocus={false}
        {...p}
      />
    ),
    change: stepUp,
    back: [null, null],
    held: [at(10), at(11)],
  },
  {
    name: 'DateTimeRangeInput',
    render: p => (
      <DateTimeRangeInput
        aria-label="Stay"
        mobileNative={false}
        openOnFocus={false}
        {...p}
      />
    ),
    start: [at(9), at(17)],
    change: stepUp,
    back: [at(9), at(17)],
    held: [at(10), at(11)],
  },
  {
    name: 'DateTimeRangeInput with no default',
    render: p => (
      <DateTimeRangeInput
        aria-label="Stay"
        mobileNative={false}
        openOnFocus={false}
        {...p}
      />
    ),
    change: stepUp,
    back: [null, null],
    held: [at(10), at(11)],
  },
  {
    name: 'TimeGrid',
    render: p => (
      <TimeGrid aria-label="Slot" data={['09:00', '09:30', '10:00']} {...p} />
    ),
    start: at(9, 30),
    change: press(2),
    back: at(9, 30),
    held: at(9),
  },
  {
    name: 'TimeGrid with no default',
    render: p => (
      <TimeGrid aria-label="Slot" data={['09:00', '09:30', '10:00']} {...p} />
    ),
    change: press(2),
    back: null,
    held: at(9),
  },
  {
    name: 'Checkboxes',
    render: p => (
      <Checkboxes aria-label="Toppings" {...p}>
        <Checkbox value="a">A</Checkbox>
        <Checkbox value="b">B</Checkbox>
      </Checkboxes>
    ),
    start: ['a'],
    change: user => user.click(screen.getByRole('checkbox', { name: 'B' })),
    back: ['a'],
    held: ['b'],
  },
  {
    name: 'Checkboxes with only onChange',
    render: p => (
      <Checkboxes aria-label="Toppings" {...p}>
        <Checkbox value="a" defaultChecked>
          A
        </Checkbox>
        <Checkbox value="b">B</Checkbox>
      </Checkboxes>
    ),
    change: user => user.click(screen.getByRole('checkbox', { name: 'B' })),
    back: ['a'],
    held: ['b'],
  },
  {
    name: 'Radios',
    render: p => (
      <Radios aria-label="Size" {...p}>
        <Radio value="a">A</Radio>
        <Radio value="b">B</Radio>
      </Radios>
    ),
    start: 'a',
    change: user => user.click(screen.getByRole('radio', { name: 'B' })),
    back: 'a',
    held: 'b',
  },
  {
    name: 'Radios with no default',
    render: p => (
      <Radios aria-label="Size" {...p}>
        <Radio value="a">A</Radio>
        <Radio value="b">B</Radio>
      </Radios>
    ),
    change: user => user.click(screen.getByRole('radio', { name: 'B' })),
    back: SILENT,
    held: 'b',
  },
];

/** A reset, and the task after it in which a control answers. */
const reset = async (prevent = false) => {
  const form = document.querySelector('form')!;
  const stop = (event: Event) => event.preventDefault();
  if (prevent) form.addEventListener('reset', stop);
  act(() => form.reset());
  await act(async () => {
    await new Promise(resolve => setTimeout(resolve, 0));
  });
  form.removeEventListener('reset', stop);
};

/** What the control shows and would send, to compare two moments by. */
const shown = () => {
  const form = document.querySelector('form')!;
  return JSON.stringify([
    Array.from(new FormData(form).entries()),
    Array.from(form.querySelectorAll('input'), input => [
      input.value,
      input.checked,
    ]),
    Array.from(
      form.querySelectorAll('[aria-checked], [aria-pressed], [aria-selected]'),
      el =>
        ['aria-checked', 'aria-pressed', 'aria-selected'].map(name =>
          el.getAttribute(name)
        )
    ),
    form.querySelectorAll('.tag').length,
  ]);
};

/** A Date as its time, so two that name one moment compare equal. */
const plain = (value: unknown): unknown =>
  value instanceof Date
    ? value.getTime()
    : Array.isArray(value)
      ? value.map(plain)
      : value;

describe.each(cases)('$name and a reset of its form', c => {
  const handler = c.handler ?? 'onChange';
  const mount = (props: Props = {}) => {
    const heard = vi.fn();
    const all: Props = {
      name: 'f',
      ...(c.start !== undefined && { defaultValue: c.start }),
      [handler]: heard,
      ...props,
    };
    const view = render(<form>{c.render(all)}</form>);
    return { heard, view, all };
  };

  it('goes back to its default, and reports it once', async () => {
    const user = userEvent.setup();
    const { heard, view, all } = mount();
    const before = shown();
    await c.change(user);
    expect(shown()).not.toBe(before);
    heard.mockClear();

    await reset();
    expect(shown()).toBe(before);
    if (c.back === SILENT) expect(heard).not.toHaveBeenCalled();
    else {
      expect(heard).toHaveBeenCalledTimes(1);
      expect(plain(heard.mock.calls[0]![0])).toEqual(plain(c.back));
    }
    // Its next render doesn't bring the change back.
    view.rerender(<form>{c.render({ ...all })}</form>);
    expect(shown()).toBe(before);
  });

  it('reports nothing when the reset changes nothing', async () => {
    const { heard } = mount();
    const before = shown();
    await reset();
    expect(shown()).toBe(before);
    expect(heard).not.toHaveBeenCalled();
  });

  it('stays as it is when the reset is cancelled', async () => {
    const user = userEvent.setup();
    const { heard } = mount();
    await c.change(user);
    const changed = shown();
    heard.mockClear();
    await reset(true);
    expect(shown()).toBe(changed);
    expect(heard).not.toHaveBeenCalled();
  });

  it('leaves a held value to its owner, and says nothing', async () => {
    const { heard } = mount({ defaultValue: undefined, value: c.held });
    const before = shown();
    await reset();
    expect(heard).not.toHaveBeenCalled();
    expect(shown()).toBe(before);
  });
});

describe('what a reset leaves out', () => {
  it("doesn't call a PinInput's onComplete for a default that fills it", async () => {
    const onComplete = vi.fn();
    render(
      <form>
        <PinInput
          aria-label="Code"
          length={4}
          defaultValue="1234"
          onComplete={onComplete}
        />
      </form>
    );
    fireEvent.change(field(), { target: { value: '12' } });
    await reset();
    expect(field().value).toBe('1234');
    expect(onComplete).not.toHaveBeenCalled();
  });

  it("doesn't call an Autocomplete's onSelect", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(
      <form>
        <Autocomplete
          aria-label="Fruit"
          data={['Apple', 'Pear']}
          defaultValue="Apple"
          onSelect={onSelect}
        />
      </form>
    );
    await user.type(field(), 's');
    await reset();
    expect(field().value).toBe('Apple');
    expect(onSelect).not.toHaveBeenCalled();
  });

  it.each([
    ['ColorInput', ColorInput],
    ['ColorPicker', ColorPicker],
  ] as const)("doesn't call a %s's onChangeEnd", async (_name, Color) => {
    const user = userEvent.setup();
    const onChangeEnd = vi.fn();
    render(
      <form>
        <Color
          aria-label="Accent"
          format="hex"
          defaultValue="#ff0000"
          onChangeEnd={onChangeEnd}
        />
      </form>
    );
    const text = Color === ColorPicker ? hex : field;
    await retype('#00ff00', text)(user);
    onChangeEnd.mockClear();
    await reset();
    expect(text().value).toBe('#ff0000');
    expect(onChangeEnd).not.toHaveBeenCalled();
  });

  it('leaves a group that only names its choices to the browser', async () => {
    const user = userEvent.setup();
    render(
      <form>
        <Checkboxes aria-label="Toppings" name="f">
          <Checkbox value="a" defaultChecked>
            A
          </Checkbox>
          <Checkbox value="b">B</Checkbox>
        </Checkboxes>
        <Radios aria-label="Size" name="g">
          <Radio value="a" defaultChecked>
            A
          </Radio>
          <Radio value="b">B</Radio>
        </Radios>
      </form>
    );
    await user.click(screen.getByRole('checkbox', { name: 'B' }));
    await user.click(screen.getByRole('radio', { name: 'B' }));
    await reset();
    expect(screen.getByRole('checkbox', { name: 'B' })).not.toBeChecked();
    expect(screen.getByRole('radio', { name: 'A' })).toBeChecked();
  });
});

describe('a held group whose value has changed', () => {
  it('shows its value again after the browser puts the boxes back', async () => {
    const user = userEvent.setup();
    const Owner = () => {
      const [boxes, setBoxes] = React.useState(['a']);
      const [size, setSize] = React.useState('a');
      return (
        <form>
          <Checkboxes aria-label="Toppings" value={boxes} onChange={setBoxes}>
            <Checkbox value="a">Box A</Checkbox>
            <Checkbox value="b">Box B</Checkbox>
          </Checkboxes>
          <Radios aria-label="Size" value={size} onChange={setSize}>
            <Radio value="a">Radio A</Radio>
            <Radio value="b">Radio B</Radio>
          </Radios>
        </form>
      );
    };
    render(<Owner />);
    await user.click(screen.getByRole('checkbox', { name: 'Box B' }));
    await user.click(screen.getByRole('radio', { name: 'Radio B' }));
    await reset();
    expect(screen.getByRole('checkbox', { name: 'Box B' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Radio B' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Radio A' })).not.toBeChecked();
  });
});

describe('a reset that changes nothing', () => {
  it("isn't reported by a picker of periods whose default is mid-period", async () => {
    const onChange = vi.fn();
    const range = vi.fn();
    const list = vi.fn();
    render(
      <form>
        <DateInput
          aria-label="Month"
          mobileNative={false}
          granularity="month"
          defaultValue={HELD}
          onChange={onChange}
        />
        <DateRangeInput
          aria-label="Months"
          mobileNative={false}
          granularity="month"
          defaultValue={[HELD, OTHER]}
          onChange={range}
        />
        <MultiDateInput
          label="Several months"
          granularity="month"
          defaultValue={[OTHER, HELD]}
          onChange={list}
        />
      </form>
    );
    await reset();
    await reset();
    expect(onChange).not.toHaveBeenCalled();
    expect(range).not.toHaveBeenCalled();
    expect(list).not.toHaveBeenCalled();
  });

  it("isn't reported for tags given as new objects on each render", async () => {
    const onChange = vi.fn();
    const tags = () => (
      <form>
        <Taginput
          aria-label="Tags"
          defaultValue={[{ value: 'a', label: 'A' }]}
          onChange={onChange}
        />
      </form>
    );
    const view = render(tags());
    view.rerender(tags());
    await reset();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("isn't reported for a ColorInput default written another way", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <form>
        <ColorInput
          aria-label="Accent"
          format="hex"
          defaultValue="red"
          onChange={onChange}
        />
      </form>
    );
    await retype('#ff0000')(user);
    onChange.mockClear();
    await reset();
    expect(onChange).not.toHaveBeenCalled();

    await retype('#00ff00')(user);
    onChange.mockClear();
    await reset();
    // In the format asked for, as every other call gives it.
    expect(onChange).toHaveBeenCalledWith('#ff0000');
  });

  it("isn't reported by a ColorPicker whose owner lets go of its value", async () => {
    const onChange = vi.fn();
    const picker = (value: string | undefined) => (
      <form>
        <ColorPicker
          aria-label="Accent"
          format="hex"
          value={value}
          onChange={onChange}
        />
      </form>
    );
    const view = render(picker('#ff0000'));
    view.rerender(picker(undefined));
    await reset();
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe('text typed and not committed', () => {
  it("is dropped from a ColorPicker's value field", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <form>
        <ColorPicker
          aria-label="Accent"
          format="hex"
          defaultValue="#ff0000"
          onChange={onChange}
        />
      </form>
    );
    await user.clear(hex());
    await user.type(hex(), '#00ff00');
    await reset();
    expect(hex().value).toBe('#ff0000');
    await user.tab();
    expect(onChange).not.toHaveBeenCalled();
  });

  it('is dropped from a picker, held or not', async () => {
    const onChange = vi.fn();
    render(
      <form>
        <DateInput
          aria-label="When"
          mobileNative={false}
          openOnFocus={false}
          format="M/D/YYYY"
          value={HELD}
          onChange={onChange}
        />
      </form>
    );
    const held = field().value;
    act(() => field().focus());
    fireEvent.change(field(), { target: { value: '1/2/20' } });
    expect(field().value).toBe('1/2/20');
    await reset();
    expect(field().value).toBe(held);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('is dropped from a Taginput and a Combobox', async () => {
    const user = userEvent.setup();
    render(
      <form>
        <Taginput aria-label="Tags" value={['a']} />
        <Combobox aria-label="Fruit" data={['Apple', 'Pear']} value="Apple" />
      </form>
    );
    const [tags, fruit] = Array.from(
      document.querySelectorAll<HTMLInputElement>(
        'form input:not([type="hidden"])'
      )
    );
    await user.type(tags!, 'x');
    await user.type(fruit!, 'x');
    await reset();
    expect(tags!.value).toBe('');
    expect(fruit!.value).toBe('Apple');
  });
});

describe('the form a control answers to', () => {
  it('is the one its form attribute names, not the one around it', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <>
        <form aria-label="Around">
          <Rate
            name="stars"
            form="other"
            defaultValue={2}
            onChange={onChange}
          />
        </form>
        <form id="other" aria-label="Other" />
      </>
    );
    await press(3)(user);
    onChange.mockClear();
    const [around, other] = Array.from(document.querySelectorAll('form'));

    act(() => around!.reset());
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
    });
    expect(onChange).not.toHaveBeenCalled();

    act(() => other!.reset());
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
    });
    expect(onChange).toHaveBeenCalledWith(2);
  });

  it.each([
    [
      'a TimeGrid',
      (onChange: () => void) => (
        <TimeGrid
          aria-label="Slot"
          name="slot"
          form="other"
          data={['09:00', '09:30', '10:00']}
          defaultValue={at(9, 30)}
          onChange={onChange}
        />
      ),
      () => press(2),
    ],
    [
      'a Taginput left with no tags',
      (onChange: () => void) => (
        <Taginput
          aria-label="Tags"
          name="tags"
          form="other"
          defaultValue={['a']}
          onChange={onChange}
        />
      ),
      () => (user: UserEvent) =>
        user.click(screen.getByRole('button', { name: /Remove/ })),
    ],
  ] as const)(
    'is the one %s names with form, whatever it has rendered',
    async (_name, control, change) => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      render(
        <>
          <form aria-label="Around">{control(onChange)}</form>
          <form id="other" aria-label="Other" />
        </>
      );
      await change()(user);
      onChange.mockClear();
      const [around, other] = Array.from(document.querySelectorAll('form'));
      const settle = () =>
        act(async () => {
          await new Promise(resolve => setTimeout(resolve, 0));
        });

      act(() => around!.reset());
      await settle();
      expect(onChange).not.toHaveBeenCalled();

      act(() => other!.reset());
      await settle();
      expect(onChange).toHaveBeenCalledTimes(1);
    }
  );

  it("is the one a fieldset group's boxes name, not the one around it", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <>
        <form aria-label="Around">
          <Checkboxes
            as="fieldset"
            label="Toppings"
            defaultValue={['a']}
            onChange={onChange}
          >
            <Checkbox value="a" form="other">
              Box A
            </Checkbox>
            <Checkbox value="b" form="other">
              Box B
            </Checkbox>
          </Checkboxes>
        </form>
        <form id="other" aria-label="Other" />
      </>
    );
    await user.click(screen.getByRole('checkbox', { name: 'Box B' }));
    onChange.mockClear();
    const [around, other] = Array.from(document.querySelectorAll('form'));
    act(() => around!.reset());
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
    });
    expect(onChange).not.toHaveBeenCalled();
    act(() => other!.reset());
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
    });
    expect(onChange).toHaveBeenCalledWith(['a']);
    expect(screen.getByRole('checkbox', { name: 'Box B' })).not.toBeChecked();
  });

  it('is none when the form its form prop names is missing', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <form>
        <TimeGrid
          aria-label="Slot"
          name="slot"
          form="missing"
          data={['09:00', '09:30', '10:00']}
          defaultValue={at(9, 30)}
          onChange={onChange}
        />
      </form>
    );
    await press(2)(user);
    onChange.mockClear();
    await reset();
    expect(onChange).not.toHaveBeenCalled();
  });

  it('is the one around a control that has no field of its own', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <form>
        <Rate defaultValue={2} onChange={onChange} />
      </form>
    );
    await press(3)(user);
    onChange.mockClear();
    await reset();
    expect(onChange).toHaveBeenCalledWith(2);
  });

  it('takes a picker the browser draws', async () => {
    const onChange = vi.fn();
    render(
      <form>
        <DateInput
          aria-label="When"
          mobileNative
          defaultValue={HELD}
          onChange={onChange}
        />
      </form>
    );
    fireEvent.change(field(), { target: { value: '2030-01-02' } });
    onChange.mockClear();
    await reset();
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(plain(onChange.mock.calls[0]![0])).toBe(HELD.getTime());
  });

  it('hears nothing more once the control is gone', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const view = render(
      <form>
        <Rate defaultValue={2} onChange={onChange} />
      </form>
    );
    await press(3)(user);
    onChange.mockClear();
    act(() => document.querySelector('form')!.reset());
    view.rerender(<form />);
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
    });
    expect(onChange).not.toHaveBeenCalled();
  });
});

const resetForm = async (form: HTMLFormElement) => {
  act(() => form.reset());
  await act(async () => {
    await new Promise(resolve => setTimeout(resolve, 0));
  });
};

describe('a form prop on a control with no field to carry it', () => {
  it.each([
    [
      'a Rate with no name',
      (onChange: () => void) => (
        <Rate form="other" defaultValue={2} onChange={onChange} />
      ),
      () => press(3),
    ],
    [
      'an inline TimeInput with no name',
      (onChange: () => void) => (
        <TimeInput
          aria-label="At"
          inline
          form="other"
          defaultValue={at(9, 30)}
          onChange={onChange}
        />
      ),
      () => () => {
        fireEvent.keyDown(screen.getAllByRole('spinbutton')[0]!, {
          key: 'ArrowUp',
        });
      },
    ],
    [
      'an inline MultiDateInput with no name',
      (onChange: () => void) => (
        <MultiDateInput
          aria-label="Days"
          inline
          form="other"
          defaultValue={[HELD]}
          onChange={onChange}
        />
      ),
      () => (user: UserEvent) => user.click(day('20')),
    ],
  ])('names the form for %s', async (_name, control, change) => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <>
        <form aria-label="Around">{control(onChange)}</form>
        <form id="other" aria-label="Other" />
      </>
    );
    await change()(user);
    expect(onChange).toHaveBeenCalled();
    onChange.mockClear();
    const [around, other] = Array.from(document.querySelectorAll('form'));
    await resetForm(around!);
    expect(onChange).not.toHaveBeenCalled();
    await resetForm(other!);
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("drops a ColorPicker's typed value with the form it names", async () => {
    const user = userEvent.setup();
    render(
      <>
        <form aria-label="Around">
          <ColorPicker
            aria-label="Accent"
            format="hex"
            name="accent"
            form="other"
            defaultValue="#ff0000"
          />
        </form>
        <form id="other" aria-label="Other" />
      </>
    );
    await user.clear(hex());
    await user.type(hex(), '#00ff00');
    const [around, other] = Array.from(document.querySelectorAll('form'));
    await resetForm(around!);
    expect(hex().value).toBe('#00ff00');
    await resetForm(other!);
    expect(hex().value).toBe('#ff0000');
  });
});

describe('what a reset reports and forgets', () => {
  it('puts back a Numberinput whose owner let go of its value', async () => {
    const onChange = vi.fn();
    const number = (value: number | undefined) => (
      <form>
        <Numberinput
          aria-label="Count"
          value={value}
          defaultValue={3}
          onChange={onChange}
        />
      </form>
    );
    const view = render(number(5));
    view.rerender(number(undefined));
    stepUp();
    onChange.mockClear();
    await reset();
    expect(onChange).toHaveBeenCalledWith(3);
    expect(field().value).toBe('3');
  });

  it("doesn't trip on a tag that holds what JSON can't write", async () => {
    const onChange = vi.fn();
    const tags = () => (
      <form>
        <Taginput
          aria-label="Tags"
          defaultValue={[{ value: 'a', id: BigInt(1) }]}
          onChange={onChange}
        />
      </form>
    );
    const view = render(tags());
    view.rerender(tags());
    await reset();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("isn't reported for tags that hold objects of their own", async () => {
    const onChange = vi.fn();
    const tags = () => {
      const loop: Record<string, unknown> = { id: 1, list: [{ n: 1 }] };
      loop['self'] = loop;
      return (
        <form>
          <Taginput
            aria-label="Tags"
            defaultValue={[{ value: 'a', meta: loop, at: HELD }]}
            onChange={onChange}
          />
        </form>
      );
    };
    const view = render(tags());
    view.rerender(tags());
    await reset();
    expect(onChange).not.toHaveBeenCalled();
  });

  it('reports tags that differ inside a field, or in its kind', async () => {
    const onChange = vi.fn();
    const tags = (meta: unknown) => (
      <form>
        <Taginput
          aria-label="Tags"
          defaultValue={[{ value: 'a', meta }]}
          onChange={onChange}
        />
      </form>
    );
    const view = render(tags({ list: [1] }));
    view.rerender(tags({ list: [2] }));
    await reset();
    expect(onChange).toHaveBeenCalledTimes(1);
    view.rerender(tags([]));
    await reset();
    view.rerender(tags({}));
    await reset();
    view.rerender(tags(new Date(1)));
    await reset();
    expect(onChange).toHaveBeenCalledTimes(4);
    // The same moment in a new Date isn't a change.
    view.rerender(tags(new Date(1)));
    await reset();
    expect(onChange).toHaveBeenCalledTimes(4);
    view.rerender(tags(new Date(2)));
    await reset();
    view.rerender(tags(new Map()));
    await reset();
    view.rerender(tags(new Map()));
    await reset();
    view.rerender(tags(null));
    await reset();
    expect(onChange).toHaveBeenCalledTimes(8);
  });

  it('reports tags that differ in a field', async () => {
    const onChange = vi.fn();
    const tags = (label: string) => (
      <form>
        <Taginput
          aria-label="Tags"
          defaultValue={[{ value: 'a', label }, 'b']}
          onChange={onChange}
        />
      </form>
    );
    const view = render(tags('A'));
    view.rerender(tags('B'));
    await reset();
    expect(onChange).toHaveBeenCalledWith([{ value: 'a', label: 'B' }, 'b']);
  });

  it("doesn't report a default that isn't a date at each reset", async () => {
    const onChange = vi.fn();
    render(
      <form>
        <TimeGrid
          aria-label="Slot"
          data={['09:00', '09:30']}
          defaultValue={new Date(NaN)}
          onChange={onChange}
        />
      </form>
    );
    await reset();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("reports a range of periods by each period's first day", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <form>
        <DateRangeInput
          aria-label="Months"
          mobileNative={false}
          openOnFocus={false}
          granularity="month"
          format="M/YYYY"
          defaultValue={[HELD, OTHER]}
          onChange={onChange}
        />
      </form>
    );
    await retype('1/2020')(user);
    expect(onChange).toHaveBeenCalled();
    onChange.mockClear();
    await reset();
    expect(onChange).toHaveBeenCalledTimes(1);
    const [from, to] = onChange.mock.calls[0]![0] as [Date, Date];
    expect(from.getTime()).toBe(new Date(2024, 5, 1).getTime());
    expect(to.getTime()).toBe(new Date(2030, 0, 1).getTime());
  });

  it.each([
    ['DateRangeInput', DateRangeInput],
    ['DateTimeRangeInput', DateTimeRangeInput],
  ])('forgets a start picked in an inline %s', async (_name, Range) => {
    const onChange = vi.fn();
    render(
      <form>
        <Range
          aria-label="Stay"
          inline
          defaultValue={[new Date(2024, 5, 3), new Date(2024, 5, 5)]}
          onChange={onChange}
        />
      </form>
    );
    const day = (text: string) =>
      Array.from(document.querySelectorAll('[role="gridcell"]')).find(
        cell =>
          !cell.className.includes('is-other-month') &&
          cell.textContent === text
      )!;
    fireEvent.click(day('10'));
    await reset();
    // A first pick again, so there's no range from the 10th to report.
    fireEvent.click(day('20'));
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(day('22'));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect((onChange.mock.calls[0]![0] as [Date, Date])[0].getDate()).toBe(20);
  });

  it('forgets the digits typed toward a segment', async () => {
    render(
      <form>
        <DateInput
          aria-label="When"
          mobileNative={false}
          openOnFocus={false}
          defaultValue={HELD}
        />
      </form>
    );
    act(() => field().focus());
    fireEvent.keyDown(field(), { key: 'ArrowRight' });
    // The month, which waits after a 1 for what could be 10 to 12.
    fireEvent.keyDown(field(), { key: '1' });
    expect(field().value).toBe('2024-01-07');
    await reset();
    expect(field().value).toBe('2024-06-07');
    fireEvent.keyDown(field(), { key: '2' });
    expect(field().value).toBe('2024-02-07');
  });
});
