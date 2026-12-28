// The browser's own inputs in the time range pickers, under a `min` that
// carries more than the inputs show (#3311).
import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { DateTimeRangeInput } from '../DateTimeRangeInput';
import { TimeRangeInput } from '../TimeRangeInput';

type Range = [Date | null, Date | null];
type Picker = React.ComponentType<{
  mobileNative?: boolean;
  enableSeconds?: boolean;
  min?: Date;
  max?: Date;
  unselectableTimes?: (d: Date) => boolean;
  defaultValue?: Range;
  onChange?: (range: Range) => void;
}>;

const at = (hours: number, minutes = 0, seconds = 0, ms = 0) =>
  new Date(2024, 5, 10, hours, minutes, seconds, ms);

const setUp = (Control: Picker, props: React.ComponentProps<Picker>) => {
  const onChange = vi.fn<(range: Range) => void>();
  const { container } = render(
    <Control
      mobileNative
      defaultValue={[at(16), at(17)]}
      onChange={onChange}
      {...props}
    />
  );
  const [start, end] = Array.from(
    screen
      .getByRole('group')
      .querySelectorAll<HTMLInputElement>('input:not([type="hidden"])')
  );
  expect(container).toContainElement(start!);
  return { onChange, start: start!, end: end! };
};
const pick = (input: HTMLInputElement, value: string) =>
  fireEvent.change(input, { target: { value } });

describe.each([
  ['TimeRangeInput', TimeRangeInput as Picker, ''],
  ['DateTimeRangeInput', DateTimeRangeInput as Picker, '2024-06-10T'],
])("%s's native inputs", (_name, Control, day) => {
  it('take the earliest time they offer as min', () => {
    const min = at(14, 5, 23);
    const { onChange, start } = setUp(Control, { min });
    expect(start).toHaveAttribute('min', `${day}14:05`);
    pick(start, `${day}14:05`);
    expect(onChange).toHaveBeenLastCalledWith([min, at(17)]);
    expect(start).toHaveValue(`${day}14:05`);
  });

  it('end a range with no start on min too', () => {
    const min = at(14, 5, 23);
    const { onChange, end } = setUp(Control, {
      min,
      defaultValue: [null, at(17)],
    });
    pick(end, `${day}14:05`);
    expect(onChange).toHaveBeenLastCalledWith([null, min]);
  });

  it('take the second min is in, with seconds shown', () => {
    const min = at(14, 5, 23, 400);
    const { onChange, start } = setUp(Control, { min, enableSeconds: true });
    pick(start, `${day}14:05:23`);
    expect(onChange).toHaveBeenLastCalledWith([min, at(17)]);
  });

  it('leave every other pick as it was made', () => {
    const { onChange, start } = setUp(Control, { min: at(14, 5, 23) });
    pick(start, `${day}14:06`);
    expect(onChange).toHaveBeenLastCalledWith([at(14, 6), at(17)]);
  });

  it('still refuse an earlier minute, and min where it is blocked', () => {
    const { onChange, start } = setUp(Control, {
      min: at(14, 5, 23),
      unselectableTimes: d => d.getMinutes() === 5,
    });
    pick(start, `${day}14:04`);
    pick(start, `${day}14:05`);
    expect(onChange).not.toHaveBeenCalled();
    expect(start).toHaveValue(`${day}16:00`);
  });
});
