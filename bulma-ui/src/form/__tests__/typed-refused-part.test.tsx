// A typed part the picker refuses (#3310). It's checked with the old value's
// parts for the ones not typed yet, so an entry on its way to an allowed date
// can pass through one that isn't. The picker holds the part, unseen, for the
// rest of the entry, and a refused entry leaves the value from before it.
import React, { useEffect, useState } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { DateInput } from '../DateInput';
import { DateRangeInput } from '../DateRangeInput';
import { DateTimeInput } from '../DateTimeInput';
import { DateTimeRangeInput } from '../DateTimeRangeInput';
import { TimeInput } from '../TimeInput';
import { TimeRangeInput } from '../TimeRangeInput';

type Value = Date | null | [Date | null, Date | null];
interface Props {
  value?: Value;
  defaultValue?: Value;
  onChange?: (value: Value) => void;
  openOnFocus?: boolean;
  closeOnSelect?: boolean;
  name?: string;
  format?: string;
  min?: Date;
  max?: Date;
  shouldDisableDate?: (d: Date) => boolean;
  unselectableDates?: Date[];
  unselectableTimes?: (d: Date) => boolean;
}
type Picker = React.ComponentType<Props>;

/** A time on 10 June 2024, the day the clock is on. */
const at = (hours: number, minutes = 0) =>
  new Date(2024, 5, 10, hours, minutes);
const day = (month: number, date: number) => new Date(2024, month - 1, date);

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(at(12));
});
afterEach(() => {
  vi.useRealTimers();
});

const fields = () => screen.getAllByRole<HTMLInputElement>('combobox');
const press = (field: HTMLElement, ...keys: string[]) => {
  for (const key of keys) fireEvent.keyDown(field, { key });
};
const typeInto = (field: HTMLElement, keys: string) => {
  act(() => field.focus());
  press(field, ...keys);
};
const setUp = (Control: unknown, props: Props) => {
  const Component = Control as Picker;
  const onChange = vi.fn<(value: Value) => void>();
  const ui = (more: Props = {}) => (
    <form data-testid="form">
      <Component openOnFocus={false} onChange={onChange} {...props} {...more} />
    </form>
  );
  const { rerender } = render(ui());
  return { onChange, rerender: (more: Props) => rerender(ui(more)) };
};
const time = { defaultValue: at(11, 15), min: at(9, 30) };

describe.each<[string, unknown, Props, number, string, Value]>([
  [
    'DateInput under min',
    DateInput,
    { defaultValue: day(7, 5), min: day(6, 10) },
    0,
    '20240620',
    day(6, 20),
  ],
  [
    'DateInput under max',
    DateInput,
    { defaultValue: day(7, 25), max: day(8, 10) },
    0,
    '20240805',
    day(8, 5),
  ],
  [
    'DateInput with shouldDisableDate',
    DateInput,
    {
      defaultValue: day(7, 5),
      shouldDisableDate: d => d.getTime() === day(8, 5).getTime(),
    },
    0,
    '20240820',
    day(8, 20),
  ],
  [
    'DateInput with unselectableDates',
    DateInput,
    { defaultValue: day(7, 5), unselectableDates: [day(8, 5)] },
    0,
    '20240820',
    day(8, 20),
  ],
  ['TimeInput under min', TimeInput, time, 0, '0945', at(9, 45)],
  [
    'TimeInput under max',
    TimeInput,
    { defaultValue: at(11, 45), max: at(14, 30) },
    0,
    '1415',
    at(14, 15),
  ],
  [
    'TimeInput with unselectableTimes',
    TimeInput,
    {
      defaultValue: at(11, 15),
      unselectableTimes: d => d.getHours() === 9 && d.getMinutes() < 30,
    },
    0,
    '0945',
    at(9, 45),
  ],
  [
    'DateTimeInput under min',
    DateTimeInput,
    time,
    0,
    '202406100945',
    at(9, 45),
  ],
  [
    'DateTimeInput under max',
    DateTimeInput,
    { defaultValue: at(11, 45), max: at(14, 30) },
    0,
    '202406101415',
    at(14, 15),
  ],
  [
    "TimeRangeInput's start under min",
    TimeRangeInput,
    { defaultValue: [at(11, 15), at(20)], min: at(9, 30) },
    0,
    '0945',
    [at(9, 45), at(20)],
  ],
  [
    "TimeRangeInput's end after its start",
    TimeRangeInput,
    { defaultValue: [at(9, 30), at(11, 15)] },
    1,
    '0945',
    [at(9, 30), at(9, 45)],
  ],
  [
    "DateRangeInput's end after its start",
    DateRangeInput,
    { defaultValue: [day(6, 10), day(7, 5)] },
    1,
    '20240620',
    [day(6, 10), day(6, 20)],
  ],
  [
    "DateRangeInput's end over a disabled day it passes",
    DateRangeInput,
    {
      defaultValue: [day(6, 10), day(6, 28)],
      unselectableDates: [day(7, 20)],
    },
    1,
    '20240712',
    [day(6, 10), day(7, 12)],
  ],
  [
    "DateTimeRangeInput's end after its start",
    DateTimeRangeInput,
    { defaultValue: [at(9, 30), at(11, 15)] },
    1,
    '202406100945',
    [at(9, 30), at(9, 45)],
  ],
])('%s', (_name, Control, props, index, typed, expected) => {
  it('takes the whole entry past a part refused on the way', () => {
    const { onChange } = setUp(Control, props);
    typeInto(fields()[index]!, typed);
    expect(onChange).toHaveBeenLastCalledWith(expected);
    const shown = fields()[index]!.value;
    expect(shown.replace(/\D/g, '')).toBe(typed);
    act(() => fields()[index]!.blur());
    expect(onChange).toHaveBeenLastCalledWith(expected);
    expect(fields()[index]).toHaveValue(shown);
  });
});

describe('an entry the picker refuses as a whole', () => {
  it.each<[string, unknown, Props, number, string, string]>([
    [
      'TimeInput',
      TimeInput,
      { defaultValue: at(14, 30), min: at(10, 20) },
      0,
      '1015',
      '14:30',
    ],
    [
      'DateInput',
      DateInput,
      { defaultValue: day(7, 25), min: day(6, 10) },
      0,
      '20240605',
      '2024-07-25',
    ],
    [
      "TimeRangeInput's end",
      TimeRangeInput,
      { defaultValue: [at(10, 20), at(14, 30)] },
      1,
      '1015',
      '14:30',
    ],
    [
      "DateRangeInput's end",
      DateRangeInput,
      { defaultValue: [day(6, 10), day(7, 25)] },
      1,
      '20240605',
      '2024-07-25',
    ],
  ])(
    'puts back what %s had before it, reported once',
    (_name, Control, props, index, typed, shown) => {
      const { onChange } = setUp(Control, props);
      typeInto(fields()[index]!, typed.slice(0, -1));
      const before = onChange.mock.calls.length;
      press(fields()[index]!, typed.slice(-1));
      expect(onChange).toHaveBeenCalledTimes(before + 1);
      expect(onChange).toHaveBeenLastCalledWith(props.defaultValue);
      expect(fields()[index]).toHaveValue(shown);
      act(() => fields()[index]!.blur());
      expect(onChange).toHaveBeenCalledTimes(before + 1);
      expect(fields()[index]).toHaveValue(shown);
    }
  );

  it.each<[string, unknown, Props, number, string, Value]>([
    // An empty field starts from today, 10 June, so 2024 and 06 commit.
    ['DateInput', DateInput, { min: day(6, 8) }, 0, '20240605', null],
    [
      "DateRangeInput's end",
      DateRangeInput,
      { defaultValue: [day(6, 8), null], format: 'MM/DD/YYYY' },
      1,
      '07012023',
      [day(6, 8), null],
    ],
  ])(
    'puts back no value where %s had none',
    (_name, Control, props, index, typed, before) => {
      const { onChange } = setUp(Control, props);
      typeInto(fields()[index]!, typed);
      expect(onChange).toHaveBeenLastCalledWith(before);
      act(() => fields()[index]!.blur());
      expect(fields()[index]).toHaveValue('');
      expect(onChange).toHaveBeenLastCalledWith(before);
    }
  );

  it.each<[string, unknown, Props, string, string[]]>([
    [
      'DateRangeInput',
      DateRangeInput,
      {
        defaultValue: [day(6, 10), day(6, 20)],
        unselectableDates: [day(7, 5)],
      },
      '20240705',
      ['2024-06-10', '2024-06-20'],
    ],
    [
      'TimeRangeInput',
      TimeRangeInput,
      {
        defaultValue: [at(9), at(11)],
        unselectableTimes: d => d.getHours() === 12 && d.getMinutes() === 15,
      },
      '1215',
      ['09:00', '11:00'],
    ],
    [
      'TimeRangeInput with no start',
      TimeRangeInput,
      {
        defaultValue: [null, at(11)],
        unselectableTimes: d => d.getHours() === 14 && d.getMinutes() === 15,
      },
      '1415',
      ['', '11:00'],
    ],
    [
      'DateTimeRangeInput',
      DateTimeRangeInput,
      {
        defaultValue: [at(9), at(11)],
        unselectableTimes: d => d.getHours() === 12 && d.getMinutes() === 15,
      },
      '202406101215',
      ['2024-06-10 09:00', '2024-06-10 11:00'],
    ],
    [
      'DateTimeRangeInput with no start',
      DateTimeRangeInput,
      {
        defaultValue: [null, at(11)],
        unselectableTimes: d => d.getHours() === 14 && d.getMinutes() === 15,
      },
      '202406101415',
      ['', '2024-06-10 11:00'],
    ],
  ])(
    'brings back the end a start of %s passed on the way',
    (_name, Control, props, typed, shown) => {
      const { onChange } = setUp(Control, props);
      typeInto(fields()[0]!, typed);
      // The start did pass the end, which clears it.
      expect(onChange).toHaveBeenCalledWith([expect.any(Date), null]);
      expect(onChange).toHaveBeenLastCalledWith(props.defaultValue);
      act(() => fields()[0]!.blur());
      expect(fields().map(field => field.value)).toEqual(shown);
    }
  );

  it('brings back no end the owner cleared meanwhile', () => {
    const onChange = vi.fn();
    let clearEnd = () => {};
    const Owner = () => {
      const [range, setRange] = useState<[Date | null, Date | null]>([
        day(8, 10),
        day(8, 20),
      ]);
      clearEnd = () => setRange(([start]) => [start, null]);
      return (
        <DateRangeInput
          openOnFocus={false}
          value={range}
          unselectableDates={[day(7, 5)]}
          onChange={next => {
            onChange(next);
            setRange(next);
          }}
        />
      );
    };
    render(<Owner />);
    typeInto(fields()[0]!, '202407');
    expect(onChange).toHaveBeenLastCalledWith([day(7, 10), day(8, 20)]);
    act(() => clearEnd());
    press(fields()[0]!, '0', '5');
    expect(onChange).toHaveBeenLastCalledWith([day(8, 10), null]);
    expect(fields().map(field => field.value)).toEqual(['2024-08-10', '']);
  });

  it.each([
    ['a year', '20240605', day(6, 5)],
    ['a year and a month', '20240705', day(7, 5)],
  ])(
    'brings back an end %s cleared without moving the start',
    (_name, typed, refused) => {
      const range: Value = [day(6, 10), day(6, 20)];
      const { onChange } = setUp(DateRangeInput, {
        defaultValue: range,
        unselectableDates: [day(6, 15), refused],
      });
      typeInto(fields()[0]!, typed);
      expect(onChange).toHaveBeenCalledWith([day(6, 10), null]);
      expect(onChange).toHaveBeenLastCalledWith(range);
    }
  );

  it('puts back a range the picker would not close itself', () => {
    const { onChange } = setUp(DateRangeInput, {
      defaultValue: [day(6, 10), day(6, 20)],
      unselectableDates: [day(6, 15)],
      min: day(1, 1),
      format: 'DD/MM/YYYY',
    });
    typeInto(fields()[0]!, '18062023');
    // The end was still there when the year was refused.
    expect(onChange).toHaveBeenCalledWith([day(6, 18), day(6, 20)]);
    expect(onChange).toHaveBeenLastCalledWith([day(6, 10), day(6, 20)]);
  });

  it('brings back the end the owner set while typing, once cleared', () => {
    const onChange = vi.fn();
    const Owner = () => {
      const [range, setRange] = useState<[Date | null, Date | null]>([
        day(6, 10),
        day(6, 20),
      ]);
      return (
        <DateRangeInput
          openOnFocus={false}
          value={range}
          format="DD/MM/YYYY"
          unselectableDates={[new Date(2025, 6, 15)]}
          onChange={next => {
            onChange(next);
            const [start, end] = next;
            setRange([start, start && end && day(6, start.getDate() + 10)]);
          }}
        />
      );
    };
    render(<Owner />);
    typeInto(fields()[0]!, '15072025');
    expect(onChange).toHaveBeenCalledWith([day(7, 15), null]);
    // The 1 of 15 made it 1 June, which the owner answered with 11 June.
    expect(onChange).toHaveBeenLastCalledWith([day(6, 10), day(6, 11)]);
  });

  it('brings back no end the owner set and then cleared while typing', () => {
    const onChange = vi.fn();
    let setEnd: (end: Date | null) => void = () => {};
    const Owner = () => {
      const [range, setRange] = useState<[Date | null, Date | null]>([
        day(6, 10),
        day(6, 20),
      ]);
      setEnd = end => setRange(([start]) => [start, end]);
      return (
        <DateRangeInput
          openOnFocus={false}
          value={range}
          unselectableDates={[day(7, 1), day(7, 15)]}
          allowDisabledInRange
          onChange={next => {
            onChange(next);
            setRange(next);
          }}
        />
      );
    };
    render(<Owner />);
    typeInto(fields()[0]!, '202407');
    act(() => setEnd(day(8, 1)));
    // Held, so nothing is committed between the owner's two changes.
    press(fields()[0]!, '1');
    act(() => setEnd(null));
    press(fields()[0]!, '5');
    expect(onChange).toHaveBeenLastCalledWith([day(6, 10), null]);
  });

  it.each<[string, unknown, Props, string, (start: Date) => Date]>([
    [
      'DateRangeInput',
      DateRangeInput,
      {
        defaultValue: [day(6, 10), day(6, 20)],
        max: day(12, 31),
        format: 'DD/MM/YYYY',
      },
      '05072025',
      start => day(6, start.getDate() + 1),
    ],
    [
      'TimeRangeInput',
      TimeRangeInput,
      {
        defaultValue: [at(9), at(11)],
        unselectableTimes: d => d.getHours() === 7 && d.getMinutes() === 15,
      },
      '0715',
      start => at(start.getHours() + 1),
    ],
    [
      'DateTimeRangeInput',
      DateTimeRangeInput,
      {
        defaultValue: [at(9), at(11)],
        unselectableTimes: d => d.getHours() === 7 && d.getMinutes() === 15,
      },
      '202406100715',
      start => at(start.getHours() + 1),
    ],
  ])(
    'brings back no end the owner of %s set before the start',
    (_name, Control, { defaultValue, ...props }, typed, endFor) => {
      const Component = Control as Picker;
      const onChange = vi.fn();
      const Owner = () => {
        const [range, setRange] = useState(defaultValue);
        return (
          <Component
            openOnFocus={false}
            {...props}
            value={range}
            onChange={next => {
              onChange(next);
              const [start, end] = next as [Date | null, Date | null];
              setRange([start, start && end && endFor(start)]);
            }}
          />
        );
      };
      render(<Owner />);
      typeInto(fields()[0]!, typed);
      const [start] = defaultValue as [Date, Date];
      expect(onChange).toHaveBeenLastCalledWith([start, null]);
    }
  );

  it('drops a held part for an outside value that an older entry wrote', () => {
    const onChange = vi.fn();
    let setTime: (time: Date) => void = () => {};
    const Owner = () => {
      const [time, setValue] = useState<Date | null>(at(9, 45));
      setTime = setValue;
      return (
        <TimeInput
          openOnFocus={false}
          value={time}
          min={at(9, 30)}
          onChange={next => {
            onChange(next);
            setValue(next);
          }}
        />
      );
    };
    render(<Owner />);
    typeInto(fields()[0]!, '1430');
    act(() => setTime(at(11, 15)));
    press(fields()[0]!, 'ArrowLeft', '0', '9');
    act(() => setTime(at(14, 30)));
    press(fields()[0]!, '4', '5');
    expect(onChange).toHaveBeenLastCalledWith(at(14, 45));
  });

  it('keeps a value set from outside after the owner refused a part', () => {
    const onChange = vi.fn();
    const ui = (value: Date) => (
      <TimeInput
        openOnFocus={false}
        value={value}
        unselectableTimes={d => d.getMinutes() === 45}
        onChange={onChange}
      />
    );
    const { rerender } = render(ui(at(9)));
    // The owner keeps 09:00 both times, and the second 0 writes no new text.
    typeInto(fields()[0]!, '00');
    rerender(ui(at(16)));
    press(fields()[0]!, '4', '5');
    expect(onChange).not.toHaveBeenCalledWith(at(9));
  });

  it('reports nothing for a refused start that changed neither end', () => {
    const { onChange } = setUp(DateRangeInput, {
      defaultValue: [day(6, 10), day(6, 20)],
      unselectableDates: [day(6, 5)],
    });
    typeInto(fields()[0]!, '2024060');
    onChange.mockClear();
    press(fields()[0]!, '5');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('keeps an end the owner answers a cleared one with', () => {
    const onChange = vi.fn();
    const Owner = () => {
      const [range, setRange] = useState<[Date | null, Date | null]>([
        at(9),
        at(11),
      ]);
      const [start, end] = range;
      useEffect(() => {
        if (start && !end) setRange([start, at(start.getHours() + 1)]);
      }, [start, end]);
      return (
        <TimeRangeInput
          openOnFocus={false}
          value={range}
          unselectableTimes={d => d.getHours() === 12 && d.getMinutes() === 15}
          onChange={next => {
            onChange(next);
            setRange(next);
          }}
        />
      );
    };
    render(<Owner />);
    typeInto(fields()[0]!, '1215');
    expect(onChange).toHaveBeenLastCalledWith([at(9), at(13)]);
  });

  it.each<[string, unknown, Props, Props, string, string]>([
    [
      'DateRangeInput',
      DateRangeInput,
      {
        defaultValue: [day(6, 10), day(6, 20)],
        unselectableDates: [day(7, 5)],
      },
      { unselectableDates: [day(7, 5), day(6, 20)] },
      '202407',
      '05',
    ],
    [
      'DateRangeInput, by its max,',
      DateRangeInput,
      {
        defaultValue: [day(6, 10), day(6, 20)],
        unselectableDates: [day(7, 5)],
      },
      { max: day(6, 15) },
      '202407',
      '05',
    ],
    [
      'TimeRangeInput',
      TimeRangeInput,
      {
        defaultValue: [at(9), at(11)],
        unselectableTimes: d => d.getHours() === 12 && d.getMinutes() === 15,
      },
      {
        unselectableTimes: d =>
          d.getHours() === 11 || (d.getHours() === 12 && d.getMinutes() === 15),
      },
      '12',
      '15',
    ],
    [
      'DateTimeRangeInput',
      DateTimeRangeInput,
      {
        defaultValue: [at(9), at(11)],
        unselectableTimes: d => d.getHours() === 12 && d.getMinutes() === 15,
      },
      {
        unselectableTimes: d =>
          d.getHours() === 11 || (d.getHours() === 12 && d.getMinutes() === 15),
      },
      '2024061012',
      '15',
    ],
  ])(
    'brings back no end %s has blocked since',
    (_name, Control, props, since, first, rest) => {
      const { onChange, rerender } = setUp(Control, props);
      typeInto(fields()[0]!, first);
      rerender(since);
      press(fields()[0]!, ...rest);
      const [start] = props.defaultValue as [Date, Date];
      expect(onChange).toHaveBeenLastCalledWith([start, null]);
    }
  );

  it('leaves no typed day for the entry after it', () => {
    vi.setSystemTime(new Date(2026, 5, 10, 12));
    const { onChange } = setUp(DateInput, {
      defaultValue: new Date(2026, 1, 28),
      min: new Date(2026, 1, 1),
      format: 'DD/MM/YYYY',
    });
    typeInto(fields()[0]!, '31032025');
    expect(onChange).toHaveBeenLastCalledWith(new Date(2026, 1, 28));
    press(fields()[0]!, '2', '0', '2', '8');
    expect(onChange).toHaveBeenLastCalledWith(new Date(2028, 1, 28));
  });

  it('keeps an entry finished before it', () => {
    const { onChange } = setUp(TimeInput, {
      defaultValue: at(14, 30),
      min: at(10, 20),
    });
    typeInto(fields()[0]!, '1045');
    onChange.mockClear();
    // The caret is still on the minutes: 10:10, which min refuses.
    press(fields()[0]!, '1', '0');
    expect(fields()[0]).toHaveValue('10:45');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('reports nothing where no part was reported', () => {
    const { onChange } = setUp(TimeInput, time);
    typeInto(fields()[0]!, '0915');
    expect(onChange).not.toHaveBeenCalled();
    expect(fields()[0]).toHaveValue('11:15');
  });

  it('empties a field that was empty', () => {
    setUp(TimeInput, { min: at(10, 20) });
    typeInto(fields()[0]!, '1015');
    act(() => fields()[0]!.blur());
    expect(fields()[0]).toHaveValue('');
  });
});

describe('a part held for the rest of the entry', () => {
  it('is not shown, reported or submitted', () => {
    const { onChange } = setUp(TimeInput, { ...time, name: 'when' });
    typeInto(fields()[0]!, '094');
    expect(fields()[0]).toHaveValue('11:15');
    expect(onChange).not.toHaveBeenCalled();
    expect(
      new FormData(screen.getByTestId<HTMLFormElement>('form')).get('when')
    ).toBe('11:15');
  });

  it('goes on past a separator', () => {
    const { onChange } = setUp(TimeInput, {
      defaultValue: at(11, 15),
      min: at(1, 30),
    });
    typeInto(fields()[0]!, '1:45');
    expect(onChange).toHaveBeenLastCalledWith(at(1, 45));
  });

  it('leaves out a refused year short of its four digits', () => {
    const { onChange } = setUp(DateInput, {
      defaultValue: day(8, 5),
      min: day(6, 10),
    });
    typeInto(fields()[0]!, '24-07-15');
    expect(onChange).toHaveBeenLastCalledWith(day(7, 15));
  });

  it('holds a refused year of four digits', () => {
    const { onChange } = setUp(DateInput, {
      defaultValue: day(3, 5),
      min: new Date(2023, 5, 10),
    });
    typeInto(fields()[0]!, '2023-07-15');
    expect(onChange).toHaveBeenLastCalledWith(new Date(2023, 6, 15));
  });

  it('holds a half of the day typed before the time', () => {
    const { onChange } = setUp(TimeInput, {
      defaultValue: at(14, 15),
      min: at(10),
      format: 'a hh:mm',
    });
    typeInto(fields()[0]!, 'a1130');
    expect(onChange).toHaveBeenLastCalledWith(at(11, 30));
  });

  // Typing on after any of these starts from the value on show, 11:15, with
  // no part of the 09 typed before. A separator moves to the minutes, where
  // an arrow would end the entry itself.
  const on = (...keys: string[]) => {
    act(() => fields()[0]!.focus());
    press(fields()[0]!, ...keys);
  };
  it.each<[string, () => unknown, string, Date]>([
    ['ArrowRight', () => on('ArrowRight', 'ArrowLeft'), ':45', at(11, 45)],
    ['ArrowLeft', () => on('ArrowLeft'), ':45', at(11, 45)],
    ['ArrowUp', () => on('ArrowUp'), '45', at(11, 45)],
    ['Backspace', () => on('Backspace'), ':45', at(11, 45)],
    ['Backspace over a digit', () => on('4', 'Backspace'), '45', at(11, 45)],
    ['Escape', () => on('Escape'), '45', at(11, 45)],
    ['Enter', () => on('Enter'), '45', at(11, 45)],
    [
      'leaving the field',
      () => act(() => fields()[0]!.blur()),
      ':45',
      at(11, 45),
    ],
    [
      'a click on another part',
      () => {
        fields()[0]!.setSelectionRange(1, 1);
        fireEvent.click(fields()[0]!);
      },
      ':45',
      at(11, 45),
    ],
    [
      'a paste',
      () =>
        fireEvent.paste(fields()[0]!, {
          clipboardData: { getData: () => '11:15' },
        }),
      '45',
      at(11, 45),
    ],
    [
      'a form reset',
      () =>
        // The picker answers a reset a task later, once it has gone ahead.
        act(async () => {
          screen.getByTestId<HTMLFormElement>('form').reset();
          await new Promise(resolve => setTimeout(resolve, 0));
        }),
      '45',
      at(11, 45),
    ],
  ])('is forgotten on %s', async (_name, end, keys, expected) => {
    const { onChange } = setUp(TimeInput, time);
    typeInto(fields()[0]!, '09');
    await end();
    on(...keys);
    expect(onChange).toHaveBeenLastCalledWith(expected);
    for (const [value] of onChange.mock.calls) {
      expect((value as Date).getHours()).not.toBe(9);
    }
  });

  it('is forgotten on a pick from the wheels', () => {
    const { onChange } = setUp(TimeInput, time);
    typeInto(fields()[0]!, '09');
    fireEvent.keyDown(fields()[0]!, { key: 'ArrowDown', altKey: true });
    const hours = screen.getAllByRole('spinbutton')[0]!;
    act(() => hours.focus());
    press(hours, 'ArrowDown');
    const picked = (onChange.mock.lastCall![0] as Date).getHours();
    expect(picked).not.toBe(11);
    press(hours, 'Escape');
    act(() => fields()[0]!.focus());
    press(fields()[0]!, ':', '4', '5');
    expect(onChange).toHaveBeenLastCalledWith(at(picked, 45));
  });

  it('is forgotten on a pick from the calendar', () => {
    const { onChange } = setUp(DateInput, {
      defaultValue: day(7, 5),
      min: day(6, 10),
      closeOnSelect: true,
    });
    typeInto(fields()[0]!, '202406');
    fireEvent.keyDown(fields()[0]!, { key: 'ArrowDown', altKey: true });
    fireEvent.click(
      screen
        .getAllByRole('gridcell')
        .map(cell => cell.querySelector('button') ?? cell)
        .find(cell => cell.textContent?.trim() === '18')!
    );
    expect(onChange).toHaveBeenLastCalledWith(day(7, 18));
    act(() => fields()[0]!.focus());
    press(fields()[0]!, 'ArrowRight', 'ArrowRight', '2', '0');
    expect(onChange).toHaveBeenLastCalledWith(day(7, 20));
  });

  it('is forgotten when the value is set from outside', () => {
    const { onChange, rerender } = setUp(TimeInput, {
      value: at(11, 15),
      min: at(9, 30),
    });
    typeInto(fields()[0]!, '09');
    rerender({ value: at(16) });
    rerender({ value: at(11, 15) });
    press(fields()[0]!, '4', '5');
    expect(onChange).toHaveBeenLastCalledWith(at(11, 45));
  });

  it('steps from the value on show', () => {
    const { onChange } = setUp(TimeInput, time);
    typeInto(fields()[0]!, '09');
    press(fields()[0]!, 'ArrowUp');
    expect(onChange).toHaveBeenLastCalledWith(at(11, 16));
  });
});

describe('a controlled picker', () => {
  const Owner: React.FC<{
    answer: (next: Date | null, held: Date) => Date;
    onChange: (d: Date | null) => void;
  }> = ({ answer, onChange }) => {
    const [value, setValue] = useState(at(14, 30));
    return (
      <TimeInput
        openOnFocus={false}
        min={at(10, 20)}
        value={value}
        onChange={next => {
          onChange(next);
          setValue(held => answer(next, held));
        }}
      />
    );
  };

  it('whose owner turns the parts down keeps its value', () => {
    const onChange = vi.fn();
    render(<Owner answer={(_next, held) => held} onChange={onChange} />);
    typeInto(fields()[0]!, '1015');
    // Hour 10 was turned down, so the minutes are 14:30's.
    expect(onChange).toHaveBeenLastCalledWith(at(14, 15));
    expect(onChange).not.toHaveBeenCalledWith(at(14, 30));
    act(() => fields()[0]!.blur());
    expect(fields()[0]).toHaveValue('14:30');
  });

  it('whose owner rewrites the parts keeps the last word', () => {
    const onChange = vi.fn();
    const noon = at(12);
    render(<Owner answer={() => noon} onChange={onChange} />);
    typeInto(fields()[0]!, '1015');
    act(() => fields()[0]!.blur());
    expect(fields()[0]).toHaveValue('12:00');
  });

  it('keeps a value set from outside over the one before the entry', () => {
    const { onChange, rerender } = setUp(TimeInput, {
      value: at(14, 30),
      min: at(10, 20),
    });
    typeInto(fields()[0]!, '10');
    rerender({ value: at(10, 30) });
    rerender({ value: at(16) });
    onChange.mockClear();
    press(fields()[0]!, 'ArrowRight', '4', '5');
    expect(onChange).toHaveBeenLastCalledWith(at(16, 45));
  });
});
