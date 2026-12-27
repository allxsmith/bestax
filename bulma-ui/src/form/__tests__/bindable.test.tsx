/**
 * The `bind` prop with no form library in sight: every field here is held in
 * `useState`. bestax-forms' own suites hold the same controls to React Hook
 * Form.
 */
import React, { createRef, useState } from 'react';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as library from '../../index';
import {
  Autocomplete,
  Cascader,
  Checkbox,
  CheckboxCard,
  Checkboxes,
  ColorInput,
  ColorPicker,
  Combobox,
  DateInput,
  DateRangeInput,
  DateTimeInput,
  DateTimeRangeInput,
  Dropzone,
  File as FileInput,
  Input,
  MultiDateInput,
  Numberinput,
  PasswordInput,
  PinInput,
  Radio,
  Radios,
  Rate,
  Select,
  Slider,
  Switch,
  Taginput,
  TextArea,
  TimeGrid,
  TimeInput,
  TimeRangeInput,
  TreeSelect,
} from '../../index';
import type { FieldBinding, FieldState } from '../fieldBinding';

/** A form of one field, kept in the component `bind` renders. */
function store<TValue>(
  initial: TValue | null | undefined,
  state: Partial<FieldState<TValue>> = {}
) {
  const seen: TValue[] = [];
  const options: unknown[] = [];
  function Connect({
    draw,
  }: {
    draw: (field: FieldState<TValue>) => React.ReactElement;
  }) {
    const [value, setValue] = useState(initial);
    return draw({
      name: 'field',
      value,
      setValue: next => {
        seen.push(next);
        setValue(next);
      },
      ...state,
    });
  }
  const bind: FieldBinding<TValue> = {
    connect: (draw, given) => {
      options.push(given);
      return <Connect draw={draw} />;
    },
  };
  return { bind, seen, options };
}

let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => warn.mockRestore());

const text = (initial: string, state?: Partial<FieldState<string>>) =>
  store<string>(initial, state);
const day = new Date(2026, 5, 15, 9);
type Days = [Date | null, Date | null];
const nodes = [{ value: 'a', label: 'Ada' }];

type State = Pick<FieldState<never>, 'error' | 'ref'> & { value?: undefined };

// Each control, bound, with a value of its kind in the field.
const controls: Record<string, (state?: State) => React.ReactElement> = {
  Autocomplete: s => <Autocomplete data={['a']} bind={text('a', s).bind} />,
  Cascader: s => <Cascader data={nodes} bind={text('a', s).bind} />,
  Checkbox: s => <Checkbox bind={store<boolean>(true, s).bind}>Terms</Checkbox>,
  CheckboxCard: s => (
    <CheckboxCard title="Terms" bind={store<boolean>(true, s).bind} />
  ),
  Checkboxes: s => (
    <Checkboxes bind={store(['a'], s).bind}>
      <Checkbox value="a">Ada</Checkbox>
    </Checkboxes>
  ),
  ColorInput: s => <ColorInput bind={text('#ff0000', s).bind} />,
  ColorPicker: s => <ColorPicker bind={text('#ff0000', s).bind} />,
  Combobox: s => <Combobox data={['a']} bind={store('a', s).bind} />,
  DateInput: s => <DateInput bind={store(day, s).bind} />,
  DateRangeInput: s => (
    <DateRangeInput
      bind={store<[Date | null, Date | null]>([day, day], s).bind}
    />
  ),
  DateTimeInput: s => <DateTimeInput bind={store(day, s).bind} />,
  DateTimeRangeInput: s => (
    <DateTimeRangeInput
      bind={store<[Date | null, Date | null]>([day, day], s).bind}
    />
  ),
  Dropzone: s => <Dropzone bind={store<File[]>([], s).bind} />,
  File: s => <FileInput bind={store<File[]>([], s).bind} />,
  Input: s => <Input bind={text('a', s).bind} />,
  MultiDateInput: s => <MultiDateInput bind={store([day], s).bind} />,
  Numberinput: s => (
    <Numberinput label="Seats" bind={store<number | null>(3, s).bind} />
  ),
  PasswordInput: s => <PasswordInput bind={text('a', s).bind} />,
  PinInput: s => <PinInput bind={text('12', s).bind} />,
  Radios: s => (
    <Radios bind={text('a', s).bind}>
      <Radio value="a">Ada</Radio>
    </Radios>
  ),
  Rate: s => <Rate bind={store<number>(3, s).bind} />,
  Select: s => (
    <Select bind={text('a', s).bind}>
      <option value="a">Ada</option>
    </Select>
  ),
  Slider: s => <Slider label="Price" bind={store<number>(3, s).bind} />,
  Switch: s => <Switch bind={store<boolean>(true, s).bind}>Terms</Switch>,
  Taginput: s => <Taginput bind={store(['a'], s).bind} />,
  TextArea: s => <TextArea bind={text('a', s).bind} />,
  TimeGrid: s => <TimeGrid bind={store(day, s).bind} />,
  TimeInput: s => <TimeInput bind={store(day, s).bind} />,
  TimeRangeInput: s => (
    <TimeRangeInput
      bind={store<[Date | null, Date | null]>([day, day], s).bind}
    />
  ),
  TreeSelect: s => <TreeSelect data={nodes} bind={text('a', s).bind} />,
};

describe.each(Object.entries(controls))('bind on %s', (name, control) => {
  it('keeps its display name', () => {
    const component = library[name as keyof typeof library] as {
      displayName?: string;
    };
    expect(component.displayName).toBe(name);
  });

  it('shows the error of a field, and gives it a ref', () => {
    const ref = vi.fn();
    const { container } = render(control({ error: 'Not that one', ref }));
    expect(screen.getByText('Not that one')).toHaveClass('help', 'is-danger');
    expect(ref).toHaveBeenCalledWith(expect.any(HTMLElement));
    expect(container.querySelector('[bind]')).toBeNull();
    // ARIA supports no `aria-invalid` on a group.
    expect(
      container.querySelector(':is([role="group"], fieldset)[aria-invalid]')
    ).toBeNull();
    expect(warn).not.toHaveBeenCalled();
  });

  it('renders with nothing in the field', () => {
    // Each control has an empty value of its own, so none turns uncontrolled.
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(control({ value: undefined }));
    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
    error.mockRestore();
  });
});

describe('bind', () => {
  it('holds the value, and passes the new one rather than an event', async () => {
    const user = userEvent.setup();
    const { bind, seen } = text('');
    render(<Input label="Email" bind={bind} />);
    const input = screen.getByRole('textbox', { name: 'Email' });
    await user.type(input, 'ab');
    expect(input).toHaveValue('ab');
    expect(input).toHaveAttribute('name', 'field');
    expect(seen).toEqual(['a', 'ab']);
  });

  it("runs the caller's handlers before the field's", async () => {
    const user = userEvent.setup();
    const calls: string[] = [];
    const { bind } = text('', {
      setValue: () => calls.push('field change'),
      onBlur: () => calls.push('field blur'),
    });
    render(
      <Input
        label="Email"
        bind={bind}
        onChange={() => calls.push('own change')}
        onBlur={() => calls.push('own blur')}
      />
    );
    await user.type(screen.getByRole('textbox'), 'a');
    await user.tab();
    expect(calls).toEqual([
      'own change',
      'field change',
      'own blur',
      'field blur',
    ]);
  });

  it("gives the control's element to the field and to the caller", () => {
    const own = createRef<HTMLInputElement>();
    const field = createRef<HTMLInputElement>();
    render(<Input bind={text('', { ref: field }).bind} ref={own} />);
    expect(own.current).toBe(screen.getByRole('textbox'));
    expect(field.current).toBe(own.current);
  });

  it("tells the field about the control's own disabled, which the field can answer", () => {
    const quiet = text('');
    const { rerender } = render(<Input bind={quiet.bind} disabled />);
    expect(quiet.options).toEqual([{ disabled: true }]);
    expect(screen.getByRole('textbox')).toBeDisabled();
    rerender(<Input bind={text('', { disabled: false }).bind} disabled />);
    expect(screen.getByRole('textbox')).toBeEnabled();
  });

  it('puts the error in place of the help, and the help back after', () => {
    const help = (state?: Partial<FieldState<string>>) => (
      <Input
        label="Email"
        message="We keep it private"
        messageColor="info"
        color="success"
        bind={text('', state).bind}
      />
    );
    const { rerender } = render(help({ error: 'Enter an email' }));
    const input = () => screen.getByRole('textbox');
    expect(input()).toHaveAccessibleDescription('Enter an email');
    expect(input()).toBeInvalid();
    expect(input()).toHaveClass('is-danger');
    rerender(help());
    expect(input()).toHaveAccessibleDescription('We keep it private');
    expect(input()).toBeValid();
    expect(input()).toHaveClass('is-success');
  });

  it.each([true, ''])(
    'marks the control for an error with nothing to say (%j)',
    error => {
      render(<Input message="Help" bind={text('', { error }).bind} />);
      const input = screen.getByRole('textbox');
      expect(input).toBeInvalid();
      expect(input).toHaveAccessibleDescription('Help');
    }
  );

  it.each([undefined, null, false])('has no error for %j', error => {
    render(<Input bind={text('', { error }).bind} />);
    expect(screen.getByRole('textbox')).toBeValid();
  });

  it('is valid with no error, though the caller made it red', () => {
    const red = { color: 'danger', message: 'Deletes the account' } as const;
    const { rerender } = render(<Input {...red} bind={text('').bind} />);
    expect(screen.getByRole('textbox')).toBeValid();
    rerender(<Input {...red} aria-invalid bind={text('').bind} />);
    expect(screen.getByRole('textbox')).toBeInvalid();
  });

  it('warns once about a prop the field holds', () => {
    const { bind } = text('kept');
    render(
      <>
        <Input bind={bind} value="mine" name="own" />
        <Input bind={bind} value="mine" name="own" />
      </>
    );
    expect(screen.getAllByRole('textbox')[0]).toHaveValue('kept');
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toContain('given name, value beside `bind`');
  });

  it('leaves the control as it is without one', async () => {
    const user = userEvent.setup();
    render(<Input name="plain" defaultValue="a" bind={undefined} />);
    const input = screen.getByRole('textbox');
    await user.type(input, 'b');
    expect(input).toHaveValue('ab');
    expect(input).toHaveAttribute('name', 'plain');
  });

  it('renders the control alone when its field changes', async () => {
    const user = userEvent.setup();
    const { bind } = text('');
    const host = vi.fn();
    function Host() {
      host();
      return <Input bind={bind} />;
    }
    render(<Host />);
    await user.type(screen.getByRole('textbox'), 'abc');
    expect(host).toHaveBeenCalledTimes(1);
  });
});

describe('what a control does with its field', () => {
  it('reads a multiple Select as a list', async () => {
    const user = userEvent.setup();
    const { bind, seen } = store<string[]>(undefined);
    render(
      <Select multiple label="Days" bind={bind}>
        <option value="mon">Monday</option>
        <option value="tue">Tuesday</option>
      </Select>
    );
    const list = screen.getByRole('listbox');
    expect(list).toHaveValue([]);
    await user.selectOptions(list, ['mon', 'tue']);
    expect(seen).toEqual([['mon'], ['mon', 'tue']]);
  });

  it('starts an empty Slider at its lowest value, or its whole range', () => {
    const { rerender } = render(
      <Slider label="Price" min={5} max={9} bind={store<number>(null).bind} />
    );
    expect(screen.getByRole('slider')).toHaveValue('5');
    rerender(
      <Slider
        key="range"
        range
        label="Price"
        bind={store<[number, number]>(null).bind}
      />
    );
    const [low, high] = screen.getAllByRole('slider');
    expect(low).toHaveAttribute('aria-valuenow', '0');
    expect(high).toHaveAttribute('aria-valuenow', '100');
  });

  it('lets a Numberinput be emptied to null', async () => {
    const user = userEvent.setup();
    const { bind, seen } = store<number | null>(3);
    render(<Numberinput label="Seats" bind={bind} />);
    await user.clear(screen.getByRole('spinbutton'));
    await user.tab();
    expect(seen[seen.length - 1]).toBeNull();
  });

  it('reads an empty string in a Combobox field as nothing picked', () => {
    render(<Combobox data={['a']} aria-label="Pick" bind={text('').bind} />);
    expect(screen.getByRole('combobox')).toHaveValue('');
  });

  it('starts an empty TreeSelect of several with none picked', async () => {
    const user = userEvent.setup();
    const { bind, seen } = store<string[]>(null);
    render(<TreeSelect selectionMode="checkbox" data={nodes} bind={bind} />);
    await user.click(screen.getByRole('combobox'));
    await user.click(screen.getByRole('treeitem', { name: 'Ada' }));
    expect(seen).toEqual([['a']]);
  });

  it('leaves the text of a group alone when it has an error', () => {
    render(controls.Radios({ error: 'Pick one' }));
    expect(document.querySelector('.has-text-danger')).toBeNull();
  });
});

describe.each(['Checkbox', 'CheckboxCard', 'Switch'] as const)(
  'a bound %s',
  name => {
    it('gives its field a boolean each time it is clicked', async () => {
      const user = userEvent.setup();
      const { bind, seen } = store<boolean>(true);
      const Control = { Checkbox, CheckboxCard, Switch }[name];
      render(<Control aria-label="Terms" value="yes" bind={bind} />);
      const input = screen.getByRole('checkbox', { name: 'Terms' });
      expect(input).toBeChecked();
      await user.click(input);
      expect(input).not.toBeChecked();
      await user.click(input);
      expect(input).toBeChecked();
      expect(seen).toEqual([false, true]);
    });
  }
);

describe('a bound ColorPicker', () => {
  const across = () =>
    document.querySelector<HTMLInputElement>('.color-area-input')!;

  it('gives an empty field the black it shows, once, when that is picked', () => {
    const { bind, seen } = text('');
    const onChangeEnd = vi.fn();
    render(<ColorPicker format="hex" bind={bind} onChangeEnd={onChangeEnd} />);
    // Already at the left edge, so the picker sees no change, only its end.
    fireEvent.keyDown(across(), { key: 'ArrowLeft' });
    expect(seen).toEqual(['#000000']);
    // The field holds it now, so ending there again is no change.
    fireEvent.keyDown(across(), { key: 'ArrowLeft' });
    expect(seen).toEqual(['#000000']);
    expect(onChangeEnd).toHaveBeenCalledTimes(2);
  });

  it('reports a change to its field once', () => {
    // A field that keeps nothing, so it's still empty when the pick ends.
    const setValue = vi.fn();
    const { bind } = text('', { setValue });
    render(<ColorPicker format="hex" bind={bind} />);
    const up = document.querySelectorAll('.color-area-input')[1];
    fireEvent.keyDown(up, { key: 'ArrowUp' });
    expect(setValue).toHaveBeenCalledTimes(1);
    expect(setValue).not.toHaveBeenCalledWith('#000000');
  });

  it('marks its value field for an error with nothing to say', () => {
    render(<ColorPicker bind={text('', { error: true }).bind} />);
    expect(screen.getByRole('textbox')).toBeInvalid();
  });
});

describe('a reset of the form around a bound control', () => {
  const file = new File(['a'], 'a.txt');
  // These three report an empty value on a reset when their owner holds the
  // value, which would overwrite the default the form had just put back.
  it.each([
    [
      'TreeSelect',
      (setValue: () => void) => (
        <TreeSelect data={nodes} bind={text('a', { setValue }).bind} />
      ),
    ],
    [
      'Cascader',
      (setValue: () => void) => (
        <Cascader data={nodes} bind={text('a', { setValue }).bind} />
      ),
    ],
    [
      'Dropzone',
      (setValue: () => void) => (
        <Dropzone bind={store<File[]>([file], { setValue }).bind} />
      ),
    ],
  ])('leaves the field of a %s alone', async (_name, control) => {
    const setValue = vi.fn();
    render(<form aria-label="Order">{control(setValue)}</form>);
    await act(async () => {
      screen.getByRole<HTMLFormElement>('form').reset();
      // The controls answer in a task of their own, after the form's.
      await new Promise(resolve => setTimeout(resolve, 0));
      await new Promise(resolve => setTimeout(resolve, 0));
    });
    expect(setValue).not.toHaveBeenCalled();
  });
});

// Inline, each has no input, and its element is a group or a plain `<div>`.
describe.each([
  ['DateInput', s => <DateInput inline bind={store(day, s).bind} />],
  ['TimeInput', s => <TimeInput inline bind={store(day, s).bind} />],
  ['DateTimeInput', s => <DateTimeInput inline bind={store(day, s).bind} />],
  [
    'MultiDateInput',
    s => <MultiDateInput inline bind={store([day], s).bind} />,
  ],
  [
    'DateRangeInput',
    s => <DateRangeInput inline bind={store<Days>([day, day], s).bind} />,
  ],
  [
    'DateTimeRangeInput',
    s => <DateTimeRangeInput inline bind={store<Days>([day, day], s).bind} />,
  ],
  [
    'TimeRangeInput',
    s => <TimeRangeInput inline bind={store<Days>([day, day], s).bind} />,
  ],
] satisfies [string, (state: State) => React.ReactElement][])(
  'an inline %s',
  (_name, control) => {
    it('says its error and marks nothing invalid', () => {
      const { container } = render(control({ error: 'Not that one' }));
      expect(screen.getByText('Not that one')).toHaveClass('is-danger');
      expect(container.querySelector('[aria-invalid]')).toBeNull();
    });
  }
);

describe('a File control', () => {
  const file = new File(['a'], 'a.txt');

  it('holds what was picked, and empties when its field does', async () => {
    const user = userEvent.setup();
    let field!: FieldState<File[]>;
    function Connect({
      draw,
    }: {
      draw: (field: FieldState<File[]>) => React.ReactElement;
    }) {
      const [value, setValue] = useState<File[]>([]);
      field = { name: 'field', value, setValue };
      return draw(field);
    }
    const { container } = render(
      <FileInput bind={{ connect: draw => <Connect draw={draw} /> }} />
    );
    const input = () => container.querySelector('input')!;
    await user.upload(input(), file);
    expect(field.value).toEqual([file]);
    const picked = input();
    expect(picked.files).toHaveLength(1);
    act(() => field.setValue([]));
    await waitFor(() => expect(input().files).toHaveLength(0));
    expect(input()).not.toBe(picked);
  });
});

describe.each([
  ['Checkbox', Checkbox],
  ['Switch', Switch],
] as const)('the message of a %s', (_name, Control) => {
  it('describes the input, and marks a red one invalid', () => {
    const { rerender } = render(
      <Control message="You can change it later">Emails</Control>
    );
    const input = () => screen.getByRole('checkbox', { name: 'Emails' });
    expect(input()).toHaveAccessibleDescription('You can change it later');
    expect(input()).toBeValid();
    rerender(
      <Control message="Turn it on" messageColor="danger">
        Emails
      </Control>
    );
    expect(input()).toBeInvalid();
    expect(screen.getByText('Turn it on')).toHaveClass('is-danger');
  });
});

describe('the message of a CheckboxCard', () => {
  it('describes the input beside a description of the caller’s', () => {
    render(
      <>
        <span id="own">Billed monthly.</span>
        <CheckboxCard
          title="Pro"
          aria-describedby="own"
          message="Pick a plan"
          messageColor="danger"
        />
      </>
    );
    const input = screen.getByRole('checkbox');
    expect(input).toHaveAccessibleDescription(/Billed monthly\. .*Pick a plan/);
    expect(input).toBeInvalid();
  });
});
