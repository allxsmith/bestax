import { screen } from '@testing-library/react';
import { FormDateInput } from '../FormDateInput';
import { describeBoundControl } from './boundControl';

const text = (value: unknown) =>
  value instanceof Date
    ? `${value.getFullYear()}-${two(value.getMonth() + 1)}-${two(value.getDate())}`
    : '';
const two = (part: number) => String(part).padStart(2, '0');

describeBoundControl({
  title: 'FormDateInput',
  render: props => <FormDateInput name="field" {...props} />,
  empty: null,
  sample: new Date(2026, 5, 15),
  changed: new Date(2027, 2, 9),
  change: async (user, input) => {
    // Focus opens the popover, and Escape leaves the input to type in.
    await user.click(input);
    await user.keyboard('{Escape}{Home}20270309');
  },
  control: label => screen.getByRole('combobox', { name: label }),
  display: text,
  className: 'input',
  onChange: 'value',
});
