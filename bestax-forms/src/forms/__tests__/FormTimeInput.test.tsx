import { screen } from '@testing-library/react';
import { FormTimeInput } from '../FormTimeInput';
import { describeBoundControl } from './boundControl';

const text = (value: unknown) =>
  value instanceof Date
    ? `${two(value.getHours())}:${two(value.getMinutes())}`
    : '';
const two = (part: number) => String(part).padStart(2, '0');

describeBoundControl({
  title: 'FormTimeInput',
  render: props => <FormTimeInput name="field" {...props} />,
  empty: null,
  sample: new Date(2026, 5, 15, 9, 30),
  changed: new Date(2026, 5, 15, 14, 45),
  change: async (user, input) => {
    // Focus opens the popover, and Escape leaves the input to type in.
    await user.click(input);
    await user.keyboard('{Escape}{Home}1445');
  },
  control: label => screen.getByRole('combobox', { name: label }),
  display: text,
  className: 'input',
  onChange: 'value',
});
