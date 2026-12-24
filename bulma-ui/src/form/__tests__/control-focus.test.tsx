import React from 'react';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Autocomplete } from '../Autocomplete';
import { Calendar } from '../Calendar';
import { Cascader } from '../Cascader';
import { ColorInput } from '../ColorInput';
import { ColorPicker } from '../ColorPicker';
import { Combobox } from '../Combobox';
import { DateInput } from '../DateInput';
import { DateRangeInput } from '../DateRangeInput';
import { DateTimeInput } from '../DateTimeInput';
import { DateTimeRangeInput } from '../DateTimeRangeInput';
import { MultiDateInput } from '../MultiDateInput';
import { PasswordInput } from '../PasswordInput';
import { Rate } from '../Rate';
import { Slider } from '../Slider';
import { Taginput } from '../Taginput';
import { TimeGrid } from '../TimeGrid';
import { TimeInput } from '../TimeInput';
import { TimeRangeInput } from '../TimeRangeInput';
import { TreeSelect } from '../TreeSelect';

// `onFocus` and `onBlur` are a control's, not its parts': each is called
// once, as focus enters the control and as it leaves, wherever inside it
// focus is at the time (#2918, #2919).

type Handlers = {
  onFocus: React.FocusEventHandler<HTMLElement>;
  onBlur: React.FocusEventHandler<HTMLElement>;
};
type User = ReturnType<typeof userEvent.setup>;

const tree = [
  { value: 'a', label: 'A', children: [{ value: 'a1', label: 'A1' }] },
  { value: 'b', label: 'B' },
];
const DAY = new Date(2026, 0, 15, 9, 30);

interface Case {
  name: string;
  render: (handlers: Handlers) => React.ReactElement;
  /** A move between the control's own parts that Tab doesn't make. */
  moveInside?: (user: User) => Promise<unknown>;
}

const cases: Case[] = [
  {
    name: 'PasswordInput',
    render: h => <PasswordInput label="Password" {...h} />,
  },
  {
    name: 'Autocomplete',
    render: h => (
      <Autocomplete
        label="Fruit"
        data={['Apple', 'Pear']}
        value="Apple"
        onChange={() => {}}
        clearable
        {...h}
      />
    ),
  },
  {
    name: 'Taginput',
    render: h => <Taginput label="Tags" defaultValue={['a', 'b']} {...h} />,
  },
  {
    name: 'Combobox with multiple',
    render: h => (
      <Combobox
        label="Fruit"
        data={['Apple', 'Pear']}
        multiple
        defaultValue={['Apple', 'Pear']}
        {...h}
      />
    ),
  },
  {
    name: 'TreeSelect',
    render: h => <TreeSelect label="Node" data={tree} {...h} />,
    moveInside: user => user.keyboard('{ArrowDown}'),
  },
  {
    name: 'TreeSelect with checkboxes and tags',
    render: h => (
      <TreeSelect
        label="Nodes"
        data={tree}
        selectionMode="checkbox"
        defaultValue={['a1', 'b']}
        {...h}
      />
    ),
  },
  {
    name: 'Cascader',
    render: h => <Cascader label="Node" data={tree} {...h} />,
    moveInside: user => user.keyboard('{ArrowDown}'),
  },
  {
    name: 'a range Slider',
    render: h => <Slider range defaultValue={[10, 90]} {...h} />,
  },
  {
    name: 'Rate',
    render: h => <Rate defaultValue={3} {...h} />,
    moveInside: user => user.click(screen.getAllByRole('radio')[1]!),
  },
  {
    name: 'TimeGrid',
    render: h => (
      <TimeGrid label="Time" data={['09:00', '09:30', '10:00']} {...h} />
    ),
    moveInside: user => user.keyboard('{ArrowRight}'),
  },
  {
    name: 'ColorInput',
    render: h => <ColorInput label="Color" defaultValue="#ff0000" {...h} />,
    moveInside: user =>
      user.click(screen.getByRole('button', { name: 'Choose color' })),
  },
  {
    name: 'ColorPicker',
    render: h => <ColorPicker defaultValue="#ff0000" {...h} />,
  },
  {
    name: 'Calendar',
    render: h => <Calendar aria-label="Day" defaultValue={DAY} {...h} />,
  },
  {
    name: 'Calendar, a range of months',
    render: h => (
      <Calendar
        aria-label="Quarter"
        selectionMode="range"
        granularity="month"
        defaultValue={[DAY, DAY]}
        {...h}
      />
    ),
  },
  {
    name: 'Calendar, several dates',
    render: h => (
      <Calendar
        aria-label="Days"
        selectionMode="multiple"
        defaultValue={[DAY]}
        {...h}
      />
    ),
  },
  ...(
    [
      ['as a field, its popover in place', {}],
      ['as a field, its popover in the body', { appendToBody: true }],
      ['inline', { inline: true }],
    ] as const
  ).map(([mode, props]): Case => ({
    name: `MultiDateInput ${mode}`,
    render: h => (
      <MultiDateInput label="Days off" defaultValue={[DAY]} {...props} {...h} />
    ),
  })),
  ...(
    [
      ['DateInput', DateInput],
      ['TimeInput', TimeInput],
      ['DateTimeInput', DateTimeInput],
    ] as const
  ).flatMap(([name, Picker]): Case[] => {
    const Control = Picker as React.ComponentType<Record<string, unknown>>;
    return [
      {
        name: `${name} as text, its popover in place`,
        render: h => (
          <Control
            label="When"
            mobileNative={false}
            defaultValue={DAY}
            {...h}
          />
        ),
      },
      {
        name: `${name} as text, its popover in the body`,
        render: h => (
          <Control
            label="When"
            mobileNative={false}
            appendToBody
            defaultValue={DAY}
            {...h}
          />
        ),
      },
      {
        name: `${name} as the native input`,
        render: h => (
          <Control label="When" mobileNative defaultValue={DAY} {...h} />
        ),
      },
      {
        name: `${name} inline`,
        render: h => <Control label="When" inline defaultValue={DAY} {...h} />,
      },
    ];
  }),
  ...(
    [
      ['as text, its popover in place', { mobileNative: false }],
      [
        'as text, its popover in the body',
        { mobileNative: false, appendToBody: true },
      ],
      ['as the native inputs', { mobileNative: true }],
      ['inline', { inline: true }],
    ] as const
  ).flatMap(([mode, props]): Case[] => [
    {
      name: `DateRangeInput ${mode}`,
      render: h => <DateRangeInput label="Stay" {...props} {...h} />,
    },
    // A range of months, which picks from a grid of months.
    {
      name: `DateRangeInput of months ${mode}`,
      render: h => (
        <DateRangeInput label="Quarter" granularity="month" {...props} {...h} />
      ),
    },
    {
      name: `DateTimeRangeInput ${mode}`,
      render: h => <DateTimeRangeInput label="Booking" {...props} {...h} />,
    },
    {
      name: `TimeRangeInput ${mode}`,
      render: h => <TimeRangeInput label="Hours" {...props} {...h} />,
    },
  ]),
];

const root = () => document.querySelector('[data-root]') as HTMLElement;
const after = () => screen.getByRole('button', { name: 'After' });

/** Whether focus is in the control: under its element, or in a popover. */
const inside = () => {
  const active = document.activeElement;
  return (
    !!active &&
    (root().contains(active) || active.closest('[role="dialog"]') !== null)
  );
};

const settle = () =>
  act(async () => {
    await new Promise(resolve => setTimeout(resolve, 0));
  });

function mount(item: Case) {
  const onFocus = vi.fn();
  const onBlur = vi.fn();
  render(
    <>
      <button type="button">Before</button>
      <div data-root="">{item.render({ onFocus, onBlur })}</div>
      <button type="button">After</button>
    </>
  );
  act(() => screen.getByRole('button', { name: 'Before' }).focus());
  return { onFocus, onBlur };
}

describe.each(cases)('$name', item => {
  it('calls onFocus once on the way in and onBlur once on the way out', async () => {
    const user = userEvent.setup();
    const { onFocus, onBlur } = mount(item);

    await user.tab();
    await settle();
    expect(inside()).toBe(true);
    expect(onFocus).toHaveBeenCalledTimes(1);

    if (item.moveInside) {
      await item.moveInside(user);
      await settle();
      expect(inside()).toBe(true);
    }
    // Every tab stop it has. A popover that traps Tab is left by a press.
    for (let stop = 0; stop < 12 && inside(); stop += 1) {
      if (onBlur.mock.calls.length > 0) break;
      await user.tab();
      await settle();
    }
    if (inside()) {
      expect(onBlur).not.toHaveBeenCalled();
      await user.click(after());
      await settle();
    }

    expect(inside()).toBe(false);
    expect(onFocus).toHaveBeenCalledTimes(1);
    expect(onBlur).toHaveBeenCalledTimes(1);
  });
});

describe('the event a field with parts beside it hands over', () => {
  it("reads as the PasswordInput's field when focus leaves from its toggle", async () => {
    const user = userEvent.setup();
    const seen: unknown[] = [];
    render(
      <>
        <PasswordInput
          label="Password"
          defaultValue="hunter2"
          onBlur={event =>
            seen.push(event.target.value, event.currentTarget.value)
          }
        />
        <button type="button">After</button>
      </>
    );
    act(() => screen.getByLabelText('Password').focus());
    await user.tab();
    expect(screen.getByRole('button', { name: /password/i })).toHaveFocus();
    expect(seen).toEqual([]);
    await user.tab();
    expect(seen).toEqual(['hunter2', 'hunter2']);
  });

  it("names a multiple Combobox's field and root when focus leaves from a tag", async () => {
    const user = userEvent.setup();
    const seen: unknown[] = [];
    render(
      <>
        <Combobox
          label="Fruit"
          name="fruit"
          data-field="fruit"
          data={['Apple', 'Pear']}
          multiple
          defaultValue={['Apple']}
          onBlur={event =>
            seen.push(
              (event.target as HTMLInputElement).getAttribute('role'),
              event.currentTarget.dataset.field
            )
          }
        />
        <button type="button">After</button>
      </>
    );
    act(() => screen.getByRole('combobox').focus());
    await user.tab();
    expect(screen.getByRole('button', { name: /Apple/ })).toHaveFocus();
    expect(seen).toEqual([]);
    await user.tab();
    expect(seen).toEqual(['combobox', 'fruit']);
  });

  it("names an Autocomplete's field when focus leaves from its clear button", async () => {
    const user = userEvent.setup();
    const seen: unknown[] = [];
    render(
      <>
        <Autocomplete
          label="Fruit"
          name="fruit"
          data={['Apple', 'Pear']}
          value="Apple"
          onChange={() => {}}
          clearable
          onBlur={event => seen.push((event.target as HTMLInputElement).name)}
        />
        <button type="button">After</button>
      </>
    );
    act(() => screen.getByRole('combobox').focus());
    await user.tab();
    expect(screen.getByRole('button', { name: 'Clear' })).toHaveFocus();
    await user.tab();
    expect(seen).toEqual(['fruit']);
  });

  it("reads as a range Slider's low thumb when focus leaves from the high one", async () => {
    const user = userEvent.setup();
    const seen: unknown[] = [];
    render(
      <>
        <Slider
          range
          defaultValue={[10, 90]}
          onBlur={event => seen.push(event.currentTarget.value)}
        />
        <button type="button">After</button>
      </>
    );
    const [low, high] = screen.getAllByRole('slider');
    act(() => low!.focus());
    await user.tab();
    expect(high).toHaveFocus();
    expect(seen).toEqual([]);
    await user.tab();
    expect(seen).toEqual(['10']);
  });

  it.each([
    [
      'DateInput',
      (onBlur: React.FocusEventHandler<HTMLInputElement>) => (
        <DateInput
          label="When"
          mobileNative={false}
          appendToBody
          defaultValue={DAY}
          onBlur={onBlur}
        />
      ),
    ],
    [
      'MultiDateInput',
      (onBlur: React.FocusEventHandler<HTMLInputElement>) => (
        <MultiDateInput
          label="When"
          appendToBody
          defaultValue={[DAY]}
          onBlur={onBlur}
        />
      ),
    ],
  ])(
    "reads as a %s's field when focus leaves from its popover",
    async (_name, picker) => {
      const user = userEvent.setup();
      const targets: EventTarget[] = [];
      render(
        <>
          {picker(event => targets.push(event.target, event.currentTarget))}
          <button type="button">After</button>
        </>
      );
      const field = screen.getByLabelText('When');
      await user.click(field);
      await settle();
      expect(screen.getByRole('dialog')).toContainElement(
        document.activeElement as HTMLElement
      );
      expect(targets).toEqual([]);
      await user.click(after());
      await settle();
      expect(targets).toEqual([field, field]);
    }
  );
});
