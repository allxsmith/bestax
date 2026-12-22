import { screen, within } from '@testing-library/react';
import { FormDateRangeInput } from '../FormDateRangeInput';
import { describeBoundControl } from './boundControl';

const two = (part: number) => String(part).padStart(2, '0');
const day = (value: Date | null) =>
  value
    ? `${value.getFullYear()}-${two(value.getMonth() + 1)}-${two(value.getDate())}`
    : '';
const inputs = (group: HTMLElement) =>
  within(group).getAllByRole<HTMLInputElement>('combobox');

describeBoundControl({
  title: 'FormDateRangeInput',
  // `startName` puts the bare name on one of the two hidden inputs, which
  // are `field[start]` and `field[end]` otherwise.
  render: props => (
    <FormDateRangeInput name="field" startName="field" {...props} />
  ),
  empty: [null, null],
  sample: [new Date(2026, 5, 15), new Date(2026, 5, 20)],
  changed: [new Date(2026, 4, 9), new Date(2026, 5, 20)],
  change: async (user, group) => {
    // Focus opens the popover, and Escape leaves the input to type in.
    await user.click(inputs(group)[0]);
    await user.keyboard('{Escape}{Home}20260509');
  },
  control: label => screen.getByRole('group', { name: label }),
  shown: group => inputs(group).map(input => input.value),
  display: value => (value as [Date | null, Date | null]).map(day),
  className: 'input',
  styled: group => group.querySelector('.input, .bx-input')!,
  named: group => group.querySelector('input[type="hidden"]')!,
  isDisabled: group => {
    for (const input of inputs(group)) expect(input).toBeDisabled();
  },
  focus: group => inputs(group)[0].focus(),
  isFocused: group => expect(inputs(group)[0]).toHaveFocus(),
  refTarget: group => inputs(group)[0],
  onChange: 'value',
});
