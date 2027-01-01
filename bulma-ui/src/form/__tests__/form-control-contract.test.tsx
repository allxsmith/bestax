import { readdirSync } from 'fs';
import { join } from 'path';
import { isDeepStrictEqual } from 'util';
import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as library from '../../index';
import { Autocomplete } from '../Autocomplete';
import { Calendar } from '../Calendar';
import { Cascader } from '../Cascader';
import { Checkbox } from '../Checkbox';
import { CheckboxCard } from '../CheckboxCard';
import { Checkboxes } from '../Checkboxes';
import { ColorInput } from '../ColorInput';
import { ColorInputBase } from '../ColorInputBase';
import { ColorPicker } from '../ColorPicker';
import { Combobox } from '../Combobox';
import { DateInput } from '../DateInput';
import { DateInputBase } from '../DateInputBase';
import { DateRangeInput } from '../DateRangeInput';
import { DateRangeInputBase } from '../DateRangeInputBase';
import { DateTimeInput } from '../DateTimeInput';
import { DateTimeInputBase } from '../DateTimeInputBase';
import { DateTimeRangeInput } from '../DateTimeRangeInput';
import { DateTimeRangeInputBase } from '../DateTimeRangeInputBase';
import { Dropzone } from '../Dropzone';
import { File as FileInput } from '../File';
import { Input } from '../Input';
import { InputBase } from '../InputBase';
import { MultiDateInput } from '../MultiDateInput';
import { MultiDateInputBase } from '../MultiDateInputBase';
import { Numberinput } from '../Numberinput';
import { PasswordInput } from '../PasswordInput';
import { PasswordInputBase } from '../PasswordInputBase';
import { PinInput } from '../PinInput';
import { Radio } from '../Radio';
import { RadioCard } from '../RadioCard';
import { Radios } from '../Radios';
import { Rate } from '../Rate';
import { Select } from '../Select';
import { SelectBase } from '../SelectBase';
import { Slider } from '../Slider';
import { Switch } from '../Switch';
import { Taginput } from '../Taginput';
import { TextArea } from '../TextArea';
import { TextAreaBase } from '../TextAreaBase';
import { TimeGrid } from '../TimeGrid';
import { TimeInput } from '../TimeInput';
import { TimeInputBase } from '../TimeInputBase';
import { TimeRangeInput } from '../TimeRangeInput';
import { TimeRangeInputBase } from '../TimeRangeInputBase';
import { TreeSelect } from '../TreeSelect';
import { focusControl } from '../../helpers/focusControl';

// #2912: what a form library needs from a form control, checked for every
// control in this folder, each wrapper and each exported base, from one
// table. A form library focuses the first field with an error through its
// ref, marks a field touched on `onBlur`, reads `onChange`, drives `value`,
// and leaves `name`, reset and `disabled` to the browser's form.
//
// A row is one control in one mode. Each row runs every line of the contract
// below. Where a control doesn't meet a line today, the row says so under
// `known` with the issue that fixes it, and the test then expects the line
// to FAIL: the fix turns it red until its entry is removed. Where a line
// doesn't apply, the row gives one of the reasons in `NA`.
//
// A new control joins `rows`, and the last test here fails until it does.

/** The lines of the contract. */
const LINES = {
  ref: 'its ref takes focus: after focusControl(ref), focus is inside the control',
  blur: 'onBlur fires once, when focus leaves the control as a whole',
  change: 'onChange reports a change in its one known shape',
  empty: 'the user can empty it, and onChange reports the empty value',
  controlled:
    'value and defaultValue show the same, and the empty value clears it',
  name: 'name posts with a native form, and nothing posts without one',
  reset: 'a native reset puts an uncontrolled control back to its default',
  disabled: 'disabled stops changes and posts nothing',
  readOnly: 'readOnly stops changes and still posts',
  error:
    'an aria-invalid it is given lands inside it, and its message is tied to the control',
  red: "red with a message marks it invalid where an aria-invalid it is given does, and it isn't marked otherwise",
} as const;
type Line = keyof typeof LINES;

/**
 * The open issues a row may name under `known`, each with the problem it
 * leaves on a line. A known line has to show that problem and no other, so
 * an entry can't hide a different defect or a drive that stopped working.
 */
const ISSUES = {
  1531: {
    title: 'a disabled DateRangeInput still posts, as documented (next major)',
    shows: /^disabled, it posts/,
  },
  2922: {
    title: 'a disabled inline picker still posts, as documented (next major)',
    shows: /^disabled, it posts/,
  },
  2927: {
    title: "a picked date or time can't be cleared in the text field",
    shows: /onChange wasn't called/,
  },
  2929: {
    title: "Autocomplete's onChange is a DOM event on its wrapper (next major)",
    shows: /got an event, not the value$/,
  },
  2949: {
    title: "an inline picker's ref is empty (next major)",
    shows: /^the ref is empty$/,
  },
} as const;
type Issue = keyof typeof ISSUES;

/**
 * Why a line doesn't apply to a control. A row can only give one of these,
 * so a new reason is a change to this list, where a reviewer sees it.
 */
const NA = {
  nativeReadOnly: 'HTML has no readOnly for this kind of input',
  noReadOnly: 'it has no readOnly prop',
  ownReadonly: 'it has a `readonly` prop of its own, with its own tests',
  noEmptyValue: 'it always holds a value',
  neverUnpicked: "a radio can't be unpicked by the user",
  inlineNoField: 'inline there is no field to empty: the owner sets the value',
  uncontrolledOnly: 'it takes no value: the browser holds the files',
  noName: 'it takes no name and posts nothing',
  jsdomFiles:
    "jsdom keeps a file input's files through a reset: File.test and Dropzone.test cover it",
} as const;
type Reason = keyof typeof NA;

type Known = { issue: Issue } | { na: Reason };
type Props = Record<string, unknown>;
type User = ReturnType<typeof userEvent.setup>;
type Drive = (user: User) => Promise<unknown> | void;

interface Row {
  /** The control's export name, which is also its module's. */
  control: string;
  /** The mode this row runs it in, when it has more than one. */
  mode?: string;
  render: (props: Props) => React.ReactElement;
  /** The value props, a sample value and the value that means "none". */
  value: {
    prop?: string;
    defaultProp?: string;
    sample: unknown;
    /** Left out by a control that always holds a value. */
    empty?: unknown;
    /** What the uncontrolled runs start from, when not the sample. */
    initial?: unknown;
  };
  /** One change a user makes, and what `onChange` must then have got last. */
  change: {
    shape: 'event' | 'value';
    drive: Drive;
    /** Reads the value out of an event. `target.value` by default. */
    read?: (event: React.ChangeEvent<HTMLInputElement>) => unknown;
    /** The value, or a test of it. */
    to: unknown;
  };
  /** How a user empties it, and what `onChange` must then have got last. */
  clear?: { drive: Drive; to: unknown };
  /** Moves focus to another part of the control, for the `blur` line. */
  moveInside?: Drive;
  /** The props that name it. `{ name: 'f' }` by default. */
  names?: Props;
  /** What the sample posts under those names. */
  posts?: [string, string][];
  /**
   * Set where it posts with no name too, and says so. `Radios` does: with no
   * `name` it generates one, so the browser treats its radios as one group,
   * and the picked one posts under it, as the `name` TSDoc says (#2931).
   */
  postsUnnamed?: true;
  /** Extra props for the `blur` line, to bring every tab stop out. */
  blurProps?: Props;
  /** Whether it takes `message` and `label`. */
  field: boolean;
  /**
   * Set where it has no `color` for the control: it takes none, or takes it as
   * the text color helper, or for its icons (`Rate`). Only `messageColor` marks it invalid then.
   */
  noColor?: true;
  /** The elements that must all be marked invalid. Any one, by default. */
  invalid?: () => HTMLElement[];
  known?: Partial<Record<Line, Known>>;
}

// ---------------------------------------------------------------------------
// Reading the page

const one = <T extends HTMLElement = HTMLElement>(selector: string): T => {
  const found = document.querySelector<T>(selector);
  if (!found) throw new Error(`nothing matches ${selector}`);
  return found;
};
const all = <T extends HTMLElement = HTMLElement>(selector: string): T[] =>
  Array.from(document.querySelectorAll<T>(selector));

const FIELD = 'input:not([type="hidden"]), textarea, select';
const root = () => one('[data-contract-root]');
const form = () => one<HTMLFormElement>('[data-contract-form]');
const field = (index = 0) => {
  const found = all<HTMLInputElement>(`[data-contract-root] :is(${FIELD})`)[
    index
  ];
  if (!found) throw new Error(`the control has no field ${index}`);
  return found;
};
const inside = () => root().contains(document.activeElement);

/** What the form would post: each entry's name and value. */
const posted = (): [string, string][] =>
  Array.from(new FormData(form()).entries(), ([key, value]) => [
    key,
    typeof value === 'string' ? value : 'a file',
  ]);

/** What the control shows and holds, in a form two renders can be compared by. */
const display = () => ({
  fields: all<HTMLInputElement | HTMLSelectElement>(
    `[data-contract-root] :is(${FIELD})`
  ).map(element => {
    if (element instanceof HTMLSelectElement) {
      return Array.from(element.selectedOptions, option => option.value);
    }
    if (element.type === 'file') return element.files?.length;
    if (element.type === 'checkbox' || element.type === 'radio') {
      return element.checked;
    }
    return element.value;
  }),
  marked: all(
    '[data-contract-root] :is([aria-checked="true"], .is-selected, .is-in-range)'
  ).map(element => element.textContent),
  posted: posted(),
});

const same = (a: unknown, b: unknown) =>
  JSON.stringify(a) === JSON.stringify(b);

/**
 * Whether a value is what a row expects: the value itself, or its test. Not
 * by its JSON, where NaN and an invalid Date both read as null.
 */
const matches = (expected: unknown, actual: unknown) =>
  typeof expected === 'function'
    ? (expected as (value: unknown) => boolean)(actual)
    : isDeepStrictEqual(expected, actual);

const show = (value: unknown) =>
  value instanceof Date || typeof value === 'number'
    ? String(value)
    : JSON.stringify(value);

/** Lets a popover that opens or a reset that lands a task later settle. */
const settle = () =>
  act(async () => {
    await new Promise(resolve => setTimeout(resolve, 0));
  });

// ---------------------------------------------------------------------------
// What a user does

const day = (date: number | string) => {
  const cell = all('button[role="gridcell"]').find(
    button =>
      button.textContent?.trim() === String(date) &&
      !/nearby|outside/.test(button.className)
  );
  if (!cell) throw new Error(`no day ${date} to pick`);
  return cell;
};

const typeIn =
  (text: string, index = 0): Drive =>
  user =>
    user.type(field(index), text);

const emptyField =
  (index = 0): Drive =>
  user =>
    user.clear(field(index));

const press =
  (target: () => HTMLElement): Drive =>
  user =>
    user.click(target());

/** Replaces a text field's content and leaves it, which commits it. */
const retype =
  (text: string, target: () => HTMLElement = field): Drive =>
  async user => {
    await user.click(target());
    await user.clear(target());
    if (text) await user.type(target(), text);
    await user.tab();
  };

/**
 * Sets a native picker's or a range input's value the way the browser's own
 * UI does, which user-event can't drive. The browser refuses a disabled or
 * read-only input, so this does too.
 */
const pickNative = (index: number, value: string) => {
  const input = field(index);
  if (input.disabled || (input.readOnly && input.type !== 'range')) return;
  fireEvent.change(input, { target: { value } });
};

/** Opens a picker's popover from its field, then picks these days. */
const pickDays =
  (...dates: (number | string)[]): Drive =>
  async user => {
    await user.click(field());
    await settle();
    for (const date of dates) await user.click(day(date));
  };

const pickInlineDays =
  (...dates: (number | string)[]): Drive =>
  async user => {
    for (const date of dates) await user.click(day(date));
  };

/** Steps the hours wheel up by one, from the field's popover or inline. */
const stepHour =
  (open: boolean): Drive =>
  async user => {
    if (open) {
      await user.click(field());
      await settle();
    }
    const wheel = screen.getAllByRole('spinbutton')[0];
    if (!wheel) throw new Error('no hours wheel');
    act(() => wheel.focus());
    await user.keyboard('{ArrowUp}');
  };

const selectAllAndDelete: Drive = async user => {
  await user.click(field());
  await settle();
  // The press opens the popover, which takes focus. Escape hands it back.
  if (document.activeElement !== field()) {
    await user.keyboard('{Escape}');
    await settle();
  }
  if (document.activeElement !== field()) {
    throw new Error("focus isn't in the field to type in");
  }
  await user.keyboard('{Control>}a{/Control}{Backspace}{Delete}');
  await user.tab();
};

// ---------------------------------------------------------------------------
// Sample values

const FIRST = new Date(2026, 0, 15, 9, 30);
const SECOND = new Date(2026, 0, 20, 9, 30);
const isDate = (value: unknown): value is Date => value instanceof Date;
const onDay = (date: number) => (value: unknown) =>
  isDate(value) && value.getDate() === date;
const atHour = (hour: number) => (value: unknown) =>
  isDate(value) && value.getHours() === hour;
const span = (start: number, end: number) => (value: unknown) =>
  Array.isArray(value) &&
  value.length === 2 &&
  onDay(start)(value[0]) &&
  onDay(end)(value[1]);
/** A list of these days of the month, in this order. */
const days =
  (...dates: number[]) =>
  (value: unknown) =>
    Array.isArray(value) &&
    value.length === dates.length &&
    dates.every((date, at) => onDay(date)(value[at]));
/** A range of whole months, each end the first day of its month. */
const monthSpan = (start: number, end: number) => (value: unknown) =>
  Array.isArray(value) &&
  value.length === 2 &&
  [start, end].every((month, at) => {
    const date: unknown = value[at];
    return isDate(date) && date.getMonth() === month && date.getDate() === 1;
  });
const JANUARY = new Date(2026, 0, 1);
const MARCH = new Date(2026, 2, 1);

const tree = [
  {
    value: 'a',
    label: 'Alpha',
    children: [{ value: 'a1', label: 'Alpha one' }],
  },
  { value: 'b', label: 'Beta' },
];

const options = (
  <>
    <option value="">None</option>
    <option value="a">A</option>
    <option value="b">B</option>
  </>
);

// ---------------------------------------------------------------------------
// The table

const gap = (issue: Issue): Known => ({ issue });
const na = (reason: Reason): Known => ({ na: reason });

/** A text field whose `onChange` is the native event. */
const text = (
  control: string,
  renderControl: Row['render'],
  field: boolean,
  known?: Row['known']
): Row => ({
  control,
  render: renderControl,
  field,
  value: { sample: 'abc', empty: '' },
  change: { shape: 'event', drive: typeIn('x'), to: 'abcx' },
  clear: { drive: emptyField(), to: '' },
  posts: [['f', 'abc']],
  ...(known && { known }),
});

const isChecked = (event: React.ChangeEvent<HTMLInputElement>) =>
  event.target.checked;

/** A lone checkbox, or a switch. */
const toggle = (
  control: string,
  renderControl: Row['render'],
  posts: string
): Row => ({
  control,
  render: renderControl,
  field: false,
  value: {
    prop: 'checked',
    defaultProp: 'defaultChecked',
    sample: true,
    empty: false,
  },
  change: {
    shape: 'event',
    drive: press(field),
    read: isChecked,
    to: false,
  },
  clear: { drive: press(field), to: false },
  posts: [['f', posts]],
  known: { readOnly: na('nativeReadOnly') },
});

/** A lone radio, which a click can pick and nothing unpicks. */
const lone = (control: string, renderControl: Row['render']): Row => ({
  control,
  render: renderControl,
  field: false,
  value: {
    prop: 'checked',
    defaultProp: 'defaultChecked',
    sample: true,
    empty: false,
    initial: false,
  },
  change: { shape: 'event', drive: press(field), read: isChecked, to: true },
  posts: [['f', 'a']],
  known: { empty: na('neverUnpicked'), readOnly: na('nativeReadOnly') },
});

type PickerMode = 'text' | 'native' | 'inline';
const pickerProps: Record<PickerMode, Props> = {
  text: { mobileNative: false },
  native: { mobileNative: true },
  inline: { inline: true },
};

/** A date, time or date-time picker, wrapper or base, in each of its modes. */
const pickers = (
  control: string,
  Picker: React.ElementType,
  field: boolean,
  kind: 'date' | 'time' | 'dateTime'
): Row[] => {
  const iso = {
    date: '2026-01-15',
    time: '09:30',
    dateTime: '2026-01-15T09:30',
  };
  const shown = { ...iso, dateTime: '2026-01-15 09:30' };
  const typed = {
    date: '2026-02-20',
    time: '10:30',
    dateTime: '2026-02-20T10:30',
  };
  const picked = kind === 'time' ? atHour(10) : onDay(20);
  const base = (mode: PickerMode) => ({
    control,
    mode,
    render: (props: Props) => <Picker {...pickerProps[mode]} {...props} />,
    field,
    value: { sample: FIRST, empty: null },
  });
  return [
    {
      ...base('text'),
      change: {
        shape: 'value',
        drive: kind === 'time' ? stepHour(true) : pickDays(20),
        to: picked,
      },
      clear: { drive: selectAllAndDelete, to: null },
      posts: [['f', shown[kind]]],
      known: { empty: gap(2927) },
    },
    {
      ...base('native'),
      change: {
        shape: 'value',
        drive: () => pickNative(0, typed[kind]),
        to: picked,
      },
      clear: { drive: () => pickNative(0, ''), to: null },
      posts: [['f', iso[kind]]],
    },
    {
      ...base('inline'),
      change: {
        shape: 'value',
        drive: kind === 'time' ? stepHour(false) : pickInlineDays(20),
        to: picked,
      },
      posts: [['f', iso[kind]]],
      known: {
        ref: gap(2949),
        empty: na('inlineNoField'),
        disabled: gap(2922),
      },
    },
  ];
};

/** A date range, wrapper or base, in each of its modes. */
const ranges = (
  control: string,
  Range: React.ElementType,
  field: boolean
): Row[] => {
  const base = (mode: PickerMode) => ({
    control,
    mode,
    render: (props: Props) => <Range {...pickerProps[mode]} {...props} />,
    field,
    value: { sample: [FIRST, SECOND], empty: [null, null] },
    posts: [
      ['f[start]', '2026-01-15'],
      ['f[end]', '2026-01-20'],
    ] as [string, string][],
  });
  const months = (mode: PickerMode) => ({
    ...base(mode),
    mode: `${mode}, months`,
    render: (props: Props) => (
      <Range {...pickerProps[mode]} granularity="month" {...props} />
    ),
    value: { sample: [JANUARY, MARCH], empty: [null, null] },
    posts: [
      ['f[start]', '2026-01'],
      ['f[end]', '2026-03'],
    ] as [string, string][],
  });
  const shared = {
    disabled: gap(1531),
  };
  return [
    {
      ...base('text'),
      change: { shape: 'value', drive: pickDays(22, 25), to: span(22, 25) },
      clear: { drive: selectAllAndDelete, to: [null, null] },
      known: { ...shared, empty: gap(2927) },
    },
    {
      ...base('native'),
      change: {
        shape: 'value',
        drive: () => pickNative(0, '2026-01-10'),
        to: span(10, 20),
      },
      clear: {
        drive: () => {
          pickNative(0, '');
          pickNative(1, '');
        },
        to: [null, null],
      },
      known: shared,
    },
    {
      ...base('inline'),
      change: {
        shape: 'value',
        drive: pickInlineDays(22, 25),
        to: span(22, 25),
      },
      known: { ...shared, ref: gap(2949), empty: na('inlineNoField') },
    },
    // A range of months, which `granularity` picks from a grid of months.
    // The native inputs are `type="month"`, which jsdom doesn't implement.
    {
      ...months('text'),
      change: {
        shape: 'value',
        drive: pickDays('May', 'Jul'),
        to: monthSpan(4, 6),
      },
      clear: { drive: selectAllAndDelete, to: [null, null] },
      known: { ...shared, empty: gap(2927) },
    },
    {
      ...months('inline'),
      change: {
        shape: 'value',
        drive: pickInlineDays('May', 'Jul'),
        to: monthSpan(4, 6),
      },
      known: { ...shared, ref: gap(2949), empty: na('inlineNoField') },
    },
  ];
};

/**
 * A list of dates, wrapper or base, in each of its modes. A pick of a picked
 * day takes it out, so the user can empty it in both.
 */
const lists = (
  control: string,
  List: React.ElementType,
  field: boolean
): Row[] => {
  const shared = {
    control,
    field,
    value: { sample: [FIRST, SECOND], empty: [] },
    posts: [
      ['f', '2026-01-15'],
      ['f', '2026-01-20'],
    ] as [string, string][],
  };
  return [
    {
      ...shared,
      mode: 'field',
      render: props => <List {...props} />,
      change: { shape: 'value', drive: pickDays(22), to: days(15, 20, 22) },
      clear: { drive: pickDays(15, 20), to: [] },
    },
    {
      ...shared,
      mode: 'inline',
      render: props => <List inline {...props} />,
      change: {
        shape: 'value',
        drive: pickInlineDays(22),
        to: days(15, 20, 22),
      },
      clear: { drive: pickInlineDays(15, 20), to: [] },
      known: { ref: gap(2949) },
    },
  ];
};

/** A time range, wrapper or base, in each of its modes. */
const timeRanges = (
  control: string,
  Range: React.ElementType,
  field: boolean
): Row[] => {
  const hours = (start: number, end: number) => (value: unknown) =>
    Array.isArray(value) &&
    value.length === 2 &&
    atHour(start)(value[0]) &&
    atHour(end)(value[1]);
  const base = (mode: PickerMode) => ({
    control,
    mode,
    render: (props: Props) => <Range {...pickerProps[mode]} {...props} />,
    field,
    value: {
      sample: [FIRST, new Date(2026, 0, 15, 17, 0)],
      empty: [null, null],
    },
    posts: [
      ['f[start]', '09:30'],
      ['f[end]', '17:00'],
    ] as [string, string][],
  });
  return [
    {
      ...base('text'),
      change: { shape: 'value', drive: stepHour(true), to: hours(10, 17) },
      clear: { drive: selectAllAndDelete, to: [null, null] },
      known: { empty: gap(2927) },
    },
    {
      ...base('native'),
      change: {
        shape: 'value',
        drive: () => pickNative(0, '10:30'),
        to: hours(10, 17),
      },
      clear: {
        drive: () => {
          pickNative(0, '');
          pickNative(1, '');
        },
        to: [null, null],
      },
    },
    {
      ...base('inline'),
      change: { shape: 'value', drive: stepHour(false), to: hours(10, 17) },
      known: {
        ref: gap(2949),
        empty: na('inlineNoField'),
      },
    },
  ];
};

/** A range of dates and times, wrapper or base, in each of its modes. */
const dateTimeRanges = (
  control: string,
  Range: React.ElementType,
  field: boolean
): Row[] => {
  const base = (mode: PickerMode) => ({
    control,
    mode,
    render: (props: Props) => <Range {...pickerProps[mode]} {...props} />,
    field,
    value: { sample: [FIRST, SECOND], empty: [null, null] },
  });
  const local: [string, string][] = [
    ['f[start]', '2026-01-15T09:30'],
    ['f[end]', '2026-01-20T09:30'],
  ];
  return [
    {
      ...base('text'),
      change: { shape: 'value', drive: pickDays(22, 25), to: span(22, 25) },
      clear: { drive: selectAllAndDelete, to: [null, null] },
      posts: local,
      known: { empty: gap(2927) },
    },
    {
      ...base('native'),
      change: {
        shape: 'value',
        drive: () => pickNative(0, '2026-01-10T09:30'),
        to: span(10, 20),
      },
      clear: {
        drive: () => {
          pickNative(0, '');
          pickNative(1, '');
        },
        to: [null, null],
      },
      posts: local,
    },
    {
      ...base('inline'),
      change: {
        shape: 'value',
        drive: pickInlineDays(22, 25),
        to: span(22, 25),
      },
      posts: local,
      known: {
        ref: gap(2949),
        empty: na('inlineNoField'),
      },
    },
  ];
};

const openList: Drive = async user => {
  await user.click(field());
  await settle();
};

const rows: Row[] = [
  text('Input', p => <Input {...p} />, true),
  text('InputBase', p => <InputBase {...p} />, false),
  text('TextArea', p => <TextArea {...p} />, true),
  text('TextAreaBase', p => <TextAreaBase {...p} />, false),
  text('PasswordInput', p => <PasswordInput {...p} />, true),
  text('PasswordInputBase', p => <PasswordInputBase {...p} />, false),
  {
    control: 'PinInput',
    render: p => <PinInput {...p} />,
    field: true,
    value: { sample: '12', empty: '' },
    change: { shape: 'value', drive: typeIn('3'), to: '123' },
    clear: { drive: emptyField(), to: '' },
    posts: [['f', '12']],
  },
  {
    control: 'Autocomplete',
    render: p => <Autocomplete data={['Apple', 'Pear']} clearable {...p} />,
    field: true,
    // The change and reset runs start empty, since their drive types into it.
    value: { sample: 'Apple', empty: '', initial: undefined },
    change: {
      shape: 'value',
      drive: async user => {
        await user.type(field(), 'P');
        await user.click(screen.getByRole('option', { name: 'Pear' }));
      },
      to: 'Pear',
    },
    clear: {
      drive: async user => {
        await user.type(field(), 'P');
        await user.click(screen.getByRole('button', { name: 'Clear' }));
      },
      to: '',
    },
    posts: [['f', 'Apple']],
    // Controlled, so the Clear button is there to Tab to.
    blurProps: { value: 'Apple', defaultValue: undefined },
    known: {
      change: gap(2929),
      empty: gap(2929),
      readOnly: na('noReadOnly'),
    },
  },
  toggle('Checkbox', p => <Checkbox {...p}>Agree</Checkbox>, 'on'),
  toggle('CheckboxCard', p => <CheckboxCard title="Agree" {...p} />, 'on'),
  toggle('Switch', p => <Switch {...p}>Agree</Switch>, 'on'),
  lone('Radio', p => (
    <Radio value="a" {...p}>
      One
    </Radio>
  )),
  lone('RadioCard', p => <RadioCard value="a" title="One" {...p} />),
  ...(
    [
      ['boxes', Checkbox],
      ['cards', CheckboxCard],
    ] as const
  ).map(([mode, Choice]): Row => ({
    control: 'Checkboxes',
    noColor: true,
    mode,
    render: p => (
      <Checkboxes {...p}>
        <Choice value="a" title="A">
          A
        </Choice>
        <Choice value="b" title="B">
          B
        </Choice>
      </Checkboxes>
    ),
    field: true,
    value: { sample: ['a'], empty: [] },
    change: {
      shape: 'value',
      drive: press(() => field(1)),
      to: ['a', 'b'],
    },
    clear: { drive: press(field), to: [] },
    posts: [['f', 'a']],
    known: {
      readOnly: na('noReadOnly'),
    },
  })),
  ...(
    [
      ['radios', Radio],
      ['cards', RadioCard],
    ] as const
  ).map(([mode, Choice]): Row => ({
    control: 'Radios',
    noColor: true,
    mode,
    render: p => (
      <Radios {...p}>
        <Choice value="a" title="A">
          A
        </Choice>
        <Choice value="b" title="B">
          B
        </Choice>
      </Radios>
    ),
    field: true,
    value: { sample: 'a', empty: '' },
    change: { shape: 'value', drive: press(() => field(1)), to: 'b' },
    moveInside: user => user.keyboard('{ArrowDown}'),
    posts: [['f', 'a']],
    postsUnnamed: true,
    known: {
      empty: na('neverUnpicked'),
      readOnly: na('noReadOnly'),
    },
  })),
  ...(
    [
      ['Select', Select, true],
      ['SelectBase', SelectBase, false],
    ] as const
  ).map(([control, Choice, field]): Row => ({
    control,
    render: p => <Choice {...p}>{options}</Choice>,
    field,
    value: { sample: 'a', empty: '' },
    change: {
      shape: 'event',
      drive: user => user.selectOptions(one('select'), 'b'),
      to: 'b',
    },
    clear: {
      drive: user => user.selectOptions(one('select'), ''),
      to: '',
    },
    posts: [['f', 'a']],
    known: { readOnly: na('nativeReadOnly') },
  })),
  {
    control: 'Select',
    mode: 'multiple',
    render: p => (
      <Select multiple {...p}>
        <option value="a">A</option>
        <option value="b">B</option>
      </Select>
    ),
    field: true,
    value: { sample: ['a'], empty: [] },
    change: {
      shape: 'event',
      drive: user => user.selectOptions(one('select'), 'b'),
      read: event =>
        Array.from(
          (event.target as unknown as HTMLSelectElement).selectedOptions,
          option => option.value
        ),
      to: ['a', 'b'],
    },
    clear: {
      drive: user => user.deselectOptions(one('select'), 'a'),
      to: [],
    },
    posts: [['f', 'a']],
    known: { readOnly: na('nativeReadOnly') },
  },
  // A Combobox built from parts keeps no value, takes no `name` and reports
  // a pick through `onSelect`, so there is nothing here to hold it to.
  {
    control: 'Combobox',
    noColor: true,
    mode: 'data',
    render: p => <Combobox data={['Apple', 'Pear']} {...p} />,
    field: true,
    value: { sample: 'Apple', empty: null },
    change: {
      shape: 'value',
      drive: async user => {
        await user.click(field());
        await user.click(screen.getByRole('option', { name: 'Pear' }));
      },
      to: 'Pear',
    },
    clear: { drive: retype(''), to: null },
    posts: [['f', 'Apple']],
    known: {
      readOnly: na('noReadOnly'),
    },
  },
  {
    control: 'Combobox',
    noColor: true,
    mode: 'data, multiple',
    render: p => <Combobox data={['Apple', 'Pear']} multiple {...p} />,
    field: true,
    value: { sample: ['Apple'], empty: [] },
    change: {
      shape: 'value',
      drive: async user => {
        await user.click(field());
        await user.click(screen.getByRole('option', { name: 'Pear' }));
      },
      to: ['Apple', 'Pear'],
    },
    clear: {
      drive: press(() => screen.getByRole('button', { name: /Remove/ })),
      to: [],
    },
    posts: [['f', 'Apple']],
    known: {
      readOnly: na('noReadOnly'),
    },
  },
  {
    control: 'TreeSelect',
    mode: 'single',
    render: p => <TreeSelect data={tree} clearable {...p} />,
    field: true,
    value: { sample: 'b', empty: null },
    change: {
      shape: 'value',
      drive: async user => {
        await openList(user);
        await user.click(screen.getByText('Alpha'));
      },
      to: 'a',
    },
    clear: {
      drive: press(() => screen.getByRole('button', { name: 'Clear' })),
      to: null,
    },
    posts: [['f', 'b']],
    moveInside: user => user.keyboard('{ArrowDown}'),
    known: { readOnly: na('noReadOnly') },
  },
  {
    control: 'TreeSelect',
    mode: 'checkbox',
    render: p => (
      <TreeSelect data={tree} selectionMode="checkbox" clearable {...p} />
    ),
    field: true,
    value: { sample: ['b'], empty: [] },
    change: {
      shape: 'value',
      drive: async user => {
        await openList(user);
        await user.click(screen.getByText('Alpha'));
      },
      to: ['a1', 'b'],
    },
    clear: {
      drive: press(() => screen.getByRole('button', { name: 'Clear' })),
      to: [],
    },
    posts: [['f', 'b']],
    moveInside: user => user.keyboard('{ArrowDown}'),
    known: { readOnly: na('noReadOnly') },
  },
  {
    control: 'Cascader',
    render: p => <Cascader data={tree} clearable {...p} />,
    field: true,
    value: { sample: 'b', empty: null },
    change: {
      shape: 'value',
      drive: async user => {
        await openList(user);
        await user.click(screen.getByText('Alpha'));
        await user.click(screen.getByText('Alpha one'));
      },
      to: 'a1',
    },
    clear: {
      drive: press(() => screen.getByRole('button', { name: 'Clear' })),
      to: null,
    },
    posts: [['f', 'b']],
    moveInside: user => user.keyboard('{ArrowDown}'),
    known: { readOnly: na('noReadOnly') },
  },
  {
    control: 'Numberinput',
    mode: 'default',
    render: p => <Numberinput {...p} />,
    field: true,
    value: { sample: 5 },
    change: {
      shape: 'value',
      drive: press(() =>
        screen.getByRole('button', { name: 'Increase value' })
      ),
      to: 6,
    },
    posts: [['f', '5']],
    known: { empty: na('noEmptyValue') },
  },
  {
    control: 'Numberinput',
    mode: 'allowEmpty',
    // `allowEmpty` is what lets a form hold it empty. Without it the field
    // always holds a number.
    render: p => <Numberinput allowEmpty {...p} />,
    field: true,
    value: { sample: 5, empty: null },
    change: {
      shape: 'value',
      drive: press(() =>
        screen.getByRole('button', { name: 'Increase value' })
      ),
      to: 6,
    },
    clear: { drive: retype(''), to: null },
    posts: [['f', '5']],
    known: {},
  },
  {
    control: 'Slider',
    mode: 'single',
    render: p => <Slider aria-label="Volume" {...p} />,
    field: true,
    value: { sample: 30 },
    change: { shape: 'value', drive: () => pickNative(0, '40'), to: 40 },
    posts: [['f', '30']],
    known: {
      empty: na('noEmptyValue'),
      readOnly: na('nativeReadOnly'),
    },
  },
  {
    control: 'Slider',
    mode: 'range',
    render: p => <Slider range {...p} />,
    field: true,
    value: { sample: [10, 90] },
    change: {
      shape: 'value',
      drive: () => pickNative(0, '40'),
      to: [40, 90],
    },
    names: { nameLow: 'low', nameHigh: 'high' },
    posts: [
      ['low', '10'],
      ['high', '90'],
    ],
    invalid: () => screen.getAllByRole('slider'),
    known: {
      empty: na('noEmptyValue'),
      readOnly: na('nativeReadOnly'),
    },
  },
  {
    control: 'TimeGrid',
    render: p => (
      <TimeGrid data={['09:00', '09:30', '10:00']} allowDeselect {...p} />
    ),
    field: true,
    value: { sample: FIRST, empty: null },
    change: {
      shape: 'value',
      drive: press(() => screen.getAllByRole('radio')[2]!),
      to: atHour(10),
    },
    clear: { drive: press(() => screen.getAllByRole('radio')[1]!), to: null },
    posts: [['f', '09:30']],
    moveInside: user => user.keyboard('{ArrowRight}'),
    known: {
      readOnly: na('noReadOnly'),
    },
  },
  {
    control: 'Rate',
    noColor: true,
    render: p => <Rate {...p} />,
    field: true,
    value: { sample: 3, empty: 0 },
    change: {
      shape: 'value',
      drive: press(() => screen.getAllByRole('radio')[3]!),
      to: 4,
    },
    clear: { drive: press(() => screen.getAllByRole('radio')[2]!), to: 0 },
    posts: [['f', '3']],
    // A pressed star takes focus from the group, the one tab stop.
    moveInside: press(() => screen.getAllByRole('radio')[1]!),
    known: {
      readOnly: na('noReadOnly'),
    },
  },
  ...pickers('DateInput', DateInput, true, 'date'),
  ...pickers('DateInputBase', DateInputBase, false, 'date'),
  ...pickers('TimeInput', TimeInput, true, 'time'),
  ...pickers('TimeInputBase', TimeInputBase, false, 'time'),
  ...pickers('DateTimeInput', DateTimeInput, true, 'dateTime'),
  ...pickers('DateTimeInputBase', DateTimeInputBase, false, 'dateTime'),
  ...ranges('DateRangeInput', DateRangeInput, true),
  ...ranges('DateRangeInputBase', DateRangeInputBase, false),
  ...dateTimeRanges('DateTimeRangeInput', DateTimeRangeInput, true),
  ...dateTimeRanges('DateTimeRangeInputBase', DateTimeRangeInputBase, false),
  ...timeRanges('TimeRangeInput', TimeRangeInput, true),
  ...timeRanges('TimeRangeInputBase', TimeRangeInputBase, false),
  {
    control: 'Calendar',
    mode: 'single',
    render: p => <Calendar aria-label="Day" {...p} />,
    field: false,
    value: { sample: FIRST, empty: null },
    change: { shape: 'value', drive: pickInlineDays(20), to: onDay(20) },
    known: {
      empty: na('inlineNoField'),
      name: na('noName'),
      reset: na('noName'),
    },
  },
  ...lists('MultiDateInput', MultiDateInput, true),
  ...lists('MultiDateInputBase', MultiDateInputBase, false),
  {
    control: 'Calendar',
    mode: 'multiple',
    render: p => <Calendar aria-label="Days" selectionMode="multiple" {...p} />,
    field: false,
    value: { sample: [FIRST, SECOND], empty: [] },
    change: { shape: 'value', drive: pickInlineDays(22), to: days(15, 20, 22) },
    clear: { drive: pickInlineDays(15, 20), to: [] },
    known: {
      name: na('noName'),
      reset: na('noName'),
    },
  },
  {
    control: 'Calendar',
    mode: 'range',
    render: p => <Calendar aria-label="Stay" selectionMode="range" {...p} />,
    field: false,
    value: { sample: [FIRST, SECOND], empty: [null, null] },
    change: {
      shape: 'value',
      drive: pickInlineDays(22, 25),
      to: span(22, 25),
    },
    known: {
      empty: na('inlineNoField'),
      name: na('noName'),
      reset: na('noName'),
    },
  },
  {
    control: 'Calendar',
    mode: 'range, months',
    render: p => (
      <Calendar
        aria-label="Quarter"
        selectionMode="range"
        granularity="month"
        {...p}
      />
    ),
    field: false,
    value: { sample: [JANUARY, MARCH], empty: [null, null] },
    change: {
      shape: 'value',
      drive: pickInlineDays('May', 'Jul'),
      to: monthSpan(4, 6),
    },
    known: {
      empty: na('inlineNoField'),
      name: na('noName'),
      reset: na('noName'),
    },
  },
  ...(
    [
      ['ColorInput', ColorInput, true],
      ['ColorInputBase', ColorInputBase, false],
    ] as const
  ).map(([control, Color, field]): Row => ({
    control,
    render: p => <Color format="hex" {...p} />,
    field,
    value: { sample: '#ff0000', empty: '' },
    change: { shape: 'value', drive: retype('#00ff00'), to: '#00ff00' },
    clear: { drive: retype(''), to: '' },
    posts: [['f', '#ff0000']],
    moveInside: press(() =>
      screen.getByRole('button', { name: 'Choose color' })
    ),
  })),
  {
    control: 'ColorPicker',
    noColor: true,
    render: p => <ColorPicker aria-label="Accent" format="hex" {...p} />,
    field: true,
    value: { sample: '#ff0000' },
    change: {
      shape: 'value',
      drive: retype('#00ff00', () =>
        screen.getByRole('textbox', { name: 'Color value' })
      ),
      to: '#00ff00',
    },
    posts: [['f', '#ff0000']],
    known: {
      empty: na('noEmptyValue'),
      readOnly: na('noReadOnly'),
    },
  },
  {
    control: 'Taginput',
    render: p => <Taginput {...p} />,
    field: true,
    value: { sample: ['a'], empty: [] },
    change: { shape: 'value', drive: typeIn('x{Enter}'), to: ['a', 'x'] },
    clear: {
      drive: press(() => screen.getByRole('button', { name: /Remove/ })),
      to: [],
    },
    posts: [['f', 'a']],
    known: {
      readOnly: na('ownReadonly'),
    },
  },
  ...(
    [
      ['File', FileInput],
      ['Dropzone', Dropzone],
    ] as const
  ).map(([control, Files]): Row => ({
    control,
    render: p => <Files {...p} />,
    field: true,
    value: { sample: undefined },
    change: {
      shape: 'event',
      drive: user =>
        user.upload(field(), new File(['x'], 'a.txt', { type: 'text/plain' })),
      read: event => event.target.files?.length,
      to: 1,
    },
    // A file input posts an empty file while none is picked.
    posts: [['f', 'a file']],
    known: {
      empty: na('uncontrolledOnly'),
      controlled: na('uncontrolledOnly'),
      reset: na('jsdomFiles'),
      readOnly: na('nativeReadOnly'),
    },
  })),
];

// ---------------------------------------------------------------------------
// The lines. Each returns what the control gets wrong, and nothing when it
// meets the line, so a row with a known gap can be held to still having one.

const names = (row: Row): Props => row.names ?? { name: 'f' };
const valueProp = (row: Row) => row.value.prop ?? 'value';
const defaultProp = (row: Row) => row.value.defaultProp ?? 'defaultValue';

/** The props of an uncontrolled control that starts from `from`. */
const startingFrom = (row: Row, from: unknown): Props => ({
  ...names(row),
  ...(from !== undefined && { [defaultProp(row)]: from }),
});

/** The props of an uncontrolled control that starts from its sample. */
const uncontrolled = (row: Row): Props => startingFrom(row, row.value.sample);

/** Where the uncontrolled runs that make a change start from. */
const initial = (row: Row) =>
  'initial' in row.value ? row.value.initial : row.value.sample;

const frame = (row: Row, props: Props) => (
  <form data-contract-form="" onSubmit={event => event.preventDefault()}>
    <button type="button" data-contract-before="">
      Before
    </button>
    <div data-contract-root="">{row.render(props)}</div>
    <button type="button" data-contract-after="">
      After
    </button>
  </form>
);

const mount = (row: Row, props: Props) => render(frame(row, props));

type Change = { problem: string } | { value: unknown };

/** What one `onChange` call got, read out of the event when that's its shape. */
const readChange = (row: Row, argument: unknown): Change => {
  const isEvent =
    typeof argument === 'object' &&
    argument !== null &&
    'nativeEvent' in argument &&
    'target' in argument;
  if (row.change.shape === 'value') {
    return isEvent
      ? { problem: 'onChange got an event, not the value' }
      : { value: argument };
  }
  if (!isEvent) return { problem: 'onChange got a value, not an event' };
  const event = argument as React.ChangeEvent<HTMLInputElement>;
  return { value: (row.change.read ?? (e => e.target.value))(event) };
};

/**
 * An `onChange` that keeps what its last call got. It reads an event as it
 * arrives: React puts a controlled field back once the handler returns.
 */
const watch = (row: Row) => {
  let last: Change = { problem: "onChange wasn't called" };
  return {
    onChange: (argument: unknown) => {
      last = readChange(row, argument);
    },
    last: () => last,
  };
};

const REPORTS_STATE = 'input, select, textarea, button, [role]';

const checks: Record<Line, (row: Row, user: User) => Promise<string[]>> = {
  async ref(row) {
    const ref = React.createRef<HTMLElement>();
    mount(row, { ...uncontrolled(row), ref });
    if (!(ref.current instanceof HTMLElement)) return ['the ref is empty'];
    // `focusControl` focuses the element itself, or the part inside it that
    // takes focus where the ref is the element around the parts.
    act(() => void focusControl(ref.current));
    await settle();
    return inside()
      ? []
      : ["focusControl() on the ref doesn't put focus inside"];
  },

  async blur(row, user) {
    const onBlur = vi.fn();
    mount(row, { ...uncontrolled(row), ...row.blurProps, onBlur });
    const problems: string[] = [];
    const whileInside = (step: string) => {
      if (inside() && onBlur.mock.calls.length > 0) {
        problems.push(`onBlur fired with focus still inside, after ${step}`);
      }
    };
    act(() => one('[data-contract-before]').focus());
    await user.tab();
    await settle();
    if (!inside()) return ['Tab from before it never reaches the control'];
    whileInside('Tab into it');
    if (row.moveInside) {
      await row.moveInside(user);
      await settle();
      whileInside('moving within it');
    }
    // Every tab stop it has, then out. A popover that traps Tab is left by
    // a press outside instead.
    for (let stop = 0; stop < 12 && inside(); stop += 1) {
      await user.tab();
      whileInside('Tab within it');
    }
    if (inside()) await user.click(one('[data-contract-after]'));
    await settle();
    if (inside()) return [...problems, 'focus never leaves the control'];
    if (onBlur.mock.calls.length !== 1) {
      problems.push(
        `onBlur fired ${onBlur.mock.calls.length} times by the time focus had left`
      );
    }
    return Array.from(new Set(problems));
  },

  async change(row, user) {
    const change = watch(row);
    mount(row, {
      ...startingFrom(row, initial(row)),
      onChange: change.onChange,
    });
    await row.change.drive(user);
    const last = change.last();
    if ('problem' in last) return [last.problem];
    return matches(row.change.to, last.value)
      ? []
      : [`onChange's last value was ${show(last.value)}`];
  },

  async empty(row, user) {
    if (!row.clear) throw new Error('the row has no way to empty it');
    const change = watch(row);
    mount(row, { ...uncontrolled(row), onChange: change.onChange });
    await row.clear.drive(user);
    const last = change.last();
    if ('problem' in last) return [last.problem];
    return matches(row.clear.to, last.value)
      ? []
      : [`onChange's last value was ${show(last.value)}`];
  },

  async controlled(row, user) {
    const onChange = () => {};
    const held = (value: unknown) => ({
      ...names(row),
      [valueProp(row)]: value,
      onChange,
    });
    const problems: string[] = [];

    const blank = mount(row, names(row));
    const whenBlank = display();
    blank.unmount();

    const fromDefault = mount(row, uncontrolled(row));
    const whenDefault = display();
    fromDefault.unmount();

    const view = mount(row, held(row.value.sample));
    const whenValue = display();
    if (same(whenValue, whenBlank)) problems.push("value doesn't show");
    if (!same(whenValue, whenDefault)) {
      problems.push("defaultValue doesn't show what value does");
    }
    if (!('empty' in row.value)) return problems;
    view.rerender(frame(row, held(row.value.empty)));
    if (!same(display(), whenBlank)) {
      problems.push("setting value to its empty value doesn't clear it");
    }
    view.unmount();

    // The way a form library holds it: no value yet, the user's change comes
    // back as `value`, then a reset sets the empty value.
    const change = watch(row);
    const fed = (value: unknown) => ({
      ...held(value),
      onChange: change.onChange,
    });
    const flow = mount(row, fed(row.value.empty));
    await row.change.drive(user);
    const last = change.last();
    if ('problem' in last) {
      // A row whose `change` line is a known gap has that recorded there.
      return row.known?.change
        ? problems
        : [...problems, `held by its owner, ${last.problem}`];
    }
    flow.rerender(frame(row, fed(last.value)));
    await user.click(one('[data-contract-after]'));
    await settle();
    if (same(display(), whenBlank)) {
      problems.push("after a change, the value fed back doesn't show");
    }
    flow.rerender(frame(row, fed(row.value.empty)));
    await settle();
    if (!same(display(), whenBlank)) {
      problems.push(
        "after a change, setting value to its empty value doesn't clear it"
      );
    }
    return problems;
  },

  async name(row) {
    const problems: string[] = [];
    const named = mount(row, uncontrolled(row));
    if (!same(posted(), row.posts)) {
      problems.push(`it posts ${show(posted())}`);
    }
    named.unmount();
    if (row.postsUnnamed) return problems;
    const { sample } = row.value;
    mount(row, sample === undefined ? {} : { [defaultProp(row)]: sample });
    if (posted().length > 0) {
      problems.push(`without a name it posts ${show(posted())}`);
    }
    return problems;
  },

  async reset(row, user) {
    const props = startingFrom(row, initial(row));
    const view = mount(row, props);
    const before = display();
    await row.change.drive(user);
    // Out of it first, so a list a pick leaves open doesn't count as changed.
    await user.click(one('[data-contract-after]'));
    await settle();
    if (same(display(), before)) throw new Error("the change didn't show");
    act(() => form().reset());
    await settle();
    if (!same(display(), before)) return ["a reset doesn't put it back"];
    // A control that keeps the value in its own state can look reset until
    // its next render.
    view.rerender(frame(row, props));
    await settle();
    return same(display(), before)
      ? []
      : ['its next render after a reset brings the change back'];
  },

  async disabled(row, user) {
    const onChange = vi.fn();
    mount(row, { ...uncontrolled(row), disabled: true, onChange });
    const problems: string[] = [];
    if (posted().length > 0)
      problems.push(`disabled, it posts ${show(posted())}`);
    // A disabled control may leave the user nothing to press at all.
    await Promise.resolve(row.change.drive(user)).catch(() => {});
    if (onChange.mock.calls.length > 0) problems.push('disabled, it changes');
    return problems;
  },

  async readOnly(row, user) {
    const onChange = vi.fn();
    mount(row, { ...uncontrolled(row), readOnly: true, onChange });
    const problems: string[] = [];
    if (row.posts && !same(posted(), row.posts)) {
      problems.push(`read-only, it posts ${show(posted())}`);
    }
    await Promise.resolve(row.change.drive(user)).catch(() => {});
    if (onChange.mock.calls.length > 0) problems.push('read-only, it changes');
    return problems;
  },

  async error(row) {
    mount(row, {
      'aria-invalid': true,
      // A base has no label of its own, so it's named the way a caller names
      // one. An inline picker is a group only once something names it.
      ...(row.field
        ? { label: 'Field', message: 'Bad value' }
        : { 'aria-label': 'Field' }),
    });
    const problems: string[] = [];
    const marked = all('[data-contract-root] [aria-invalid="true"]');
    if (marked.length === 0) problems.push('nothing is marked invalid');
    // A plain wrapper around the field can't be the only thing marked. A
    // field or an element with a role can, a group's own element included.
    // This holds where the mark lands, not that it's announced: ARIA 1.2
    // doesn't list `group` or `button` among the roles `aria-invalid` is
    // supported on, so a screen reader may not report it there.
    else if (!marked.some(mark => mark.matches(REPORTS_STATE))) {
      problems.push('only a wrapper with no role is marked invalid');
    }
    for (const target of row.invalid?.() ?? []) {
      if (!marked.includes(target)) {
        problems.push('a part of the control is not marked invalid');
      }
    }
    if (row.field) {
      const message = screen.getByText('Bad value');
      const described = all('[data-contract-root] [aria-describedby]').filter(
        element =>
          element
            .getAttribute('aria-describedby')!
            .split(' ')
            .includes(message.id)
      );
      // The message describes the invalid element, or the group around it.
      const tied = described.some(element =>
        marked.some(mark => element === mark || element.contains(mark))
      );
      if (!message.id || !tied) {
        problems.push('the message is not tied to the invalid control');
      }
    }
    return Array.from(new Set(problems));
  },

  // #2917: `color="danger"` with a message is an error, and so is a danger
  // `messageColor` where there's no `color`.
  async red(row) {
    /** Which of the control's elements are marked invalid, given these. */
    const marked = (props: Props) => {
      const view = mount(row, { label: 'Field', ...props });
      const places = all('[data-contract-root] *').flatMap((element, at) =>
        element.getAttribute('aria-invalid') === 'true' &&
        // A caller's own still lands on a group. ARIA doesn't support it
        // there, so the control never puts it there itself.
        !element.matches('[role="group"], fieldset:not([role])')
          ? [at]
          : []
      );
      view.unmount();
      return places;
    };
    const message = 'Bad value';
    const color = 'danger';
    const messageColor = 'danger';
    const everywhere = marked({ message, 'aria-invalid': true });
    const problems: string[] = [];
    const expectAt = (what: string, props: Props, places: number[]) => {
      if (!same(marked(props), places)) problems.push(what);
    };
    expectAt('a danger message', { message, messageColor }, everywhere);
    expectAt('a message alone', { message }, []);
    expectAt('danger with no message', { messageColor }, []);
    expectAt(
      'a message in another color',
      { message, messageColor: 'info' },
      []
    );
    expectAt(
      'aria-invalid={false}',
      { message, messageColor, 'aria-invalid': false },
      []
    );
    if (row.noColor) return problems;
    expectAt('a danger color', { message, color }, everywhere);
    expectAt('a danger color with no message', { color }, []);
    expectAt(
      "a danger color, whatever the message's",
      { message, color, messageColor: 'info' },
      everywhere
    );
    expectAt(
      'another color, with a danger message',
      { message, messageColor, color: 'success' },
      []
    );
    expectAt(
      'a danger color, with aria-invalid={false}',
      { message, color, 'aria-invalid': false },
      []
    );
    return problems;
  },
};

describe.each(rows.map(row => ({ row, title: title(row) })))(
  '$title',
  ({ row }) => {
    beforeEach(() => {
      // A known gap can log as it fails: React 18 warns of a ref given to a
      // function component, and React of a prop a control doesn't take.
      vi.spyOn(console, 'error').mockImplementation(() => {});
      vi.spyOn(console, 'warn').mockImplementation(() => {});
    });
    afterEach(() => {
      vi.restoreAllMocks();
    });

    for (const line of Object.keys(LINES) as Line[]) {
      const known = row.known?.[line];
      if (known && 'na' in known) continue;
      // A control with no `message` of its own has nothing to mark it by.
      if (line === 'red' && !row.field) continue;

      if (known) {
        it(`${LINES[line]}: not yet, #${known.issue}`, async () => {
          const problems = await checks[line](row, userEvent.setup());
          expect(
            problems,
            `${title(row)} now meets "${LINES[line]}". If #${known.issue} ` +
              `(${ISSUES[known.issue].title}) is fixed, remove \`${line}\` from ` +
              "this row's `known`."
          ).not.toEqual([]);
          const { shows } = ISSUES[known.issue];
          expect(
            problems.filter(problem => !shows.test(problem)),
            `${title(row)} fails "${LINES[line]}" in a way #${known.issue} ` +
              "doesn't cover. That's a new defect, or a drive that no " +
              'longer reaches the control.'
          ).toEqual([]);
        });
        continue;
      }

      it(LINES[line], async () => {
        expect(await checks[line](row, userEvent.setup())).toEqual([]);
      });
    }
  }
);

function title(row: Row) {
  return row.mode ? `${row.control} (${row.mode})` : row.control;
}

describe('the table', () => {
  // The modules in this folder that aren't form controls: the layout around
  // them, and the modules the controls share.
  const NOT_CONTROLS = [
    'Control',
    'Field',
    'Fieldset',
    'FormContext',
    'bindable',
    'groupFieldset',
    'useFieldMessage',
  ];

  it('has a row for every form control in this folder', () => {
    const modules = readdirSync(join(__dirname, '..'))
      .filter(file => file.endsWith('.tsx') && !file.includes('.stories.'))
      .map(file => file.replace(/\.tsx$/, ''))
      .filter(module => !NOT_CONTROLS.includes(module));
    const covered = new Set(rows.map(row => row.control));

    expect(
      modules.filter(module => !covered.has(module)),
      'A form control has no row in form-control-contract.test.tsx. Add ' +
        'one for each of its modes to `rows`, so it is held to what a form ' +
        'library needs, or add a module that is not a control to ' +
        'NOT_CONTROLS.'
    ).toEqual([]);
    expect(
      Array.from(covered).filter(control => !modules.includes(control)),
      'A row names a control with no module in this folder.'
    ).toEqual([]);
  });

  it('only holds controls the package exports', () => {
    const exported = library as Record<string, unknown>;
    expect(rows.filter(row => !exported[row.control]).map(title)).toEqual([]);
  });

  it('names every open issue and reason it lists, and no row twice', () => {
    const used = rows.flatMap(row => Object.values(row.known ?? {}));
    const issues = new Set(
      used.flatMap(known => ('issue' in known ? [String(known.issue)] : []))
    );
    const reasons = new Set(
      used.flatMap(known => ('na' in known ? [known.na] : []))
    );
    // An issue or a reason no row uses has been fixed or dropped: delete it.
    expect(Object.keys(ISSUES).filter(issue => !issues.has(issue))).toEqual([]);
    expect(
      Object.keys(NA).filter(reason => !reasons.has(reason as Reason))
    ).toEqual([]);
    const titles = rows.map(title);
    expect(titles.filter((name, at) => titles.indexOf(name) !== at)).toEqual(
      []
    );
  });

  it('gives every row that can be emptied a way to empty it', () => {
    expect(
      rows
        .filter(row => {
          const known = row.known?.empty;
          return !(known && 'na' in known) && !row.clear;
        })
        .map(title)
    ).toEqual([]);
  });
});
