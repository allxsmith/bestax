import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { z } from 'zod';
import { Form } from '../Form';
import { FormRate } from '../FormRate';
import { useForm } from '../useForm';
import { describeBoundControl } from './boundControl';

const checked = (group: HTMLElement) =>
  Array.from(group.querySelectorAll('[role="radio"]')).findIndex(
    star => star.getAttribute('aria-checked') === 'true'
  ) + 1;

describeBoundControl({
  title: 'FormRate',
  render: props => <FormRate name="field" {...props} />,
  empty: 0,
  sample: 2,
  changed: 3,
  change: (user, control) =>
    user.click(control.querySelectorAll('[role="radio"]')[2]),
  shown: checked,
  // The label names the group, and `name` goes on the hidden input in it.
  named: group => group.querySelector('input')!,
  isDisabled: group => expect(group).toHaveAttribute('aria-disabled', 'true'),
  onChange: 'value',
  className: 'rate',
});

describe('FormRate', () => {
  it('holds 0 once the rating is taken back, which the schema can refuse', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    const schema = z.object({ stars: z.number().min(1, 'Pick a rating') });
    function Probe() {
      const form = useForm({ schema, defaultValues: { stars: 3 } });
      return (
        <Form form={form} onSubmit={values => onSubmit(values)}>
          <FormRate name="stars" control={form.control} label="Rating" />
          <button type="submit">Send</button>
        </Form>
      );
    }
    render(<Probe />);
    const group = screen.getByRole('radiogroup', { name: 'Rating' });
    await user.click(screen.getByRole('radio', { name: '3 stars' }));
    expect(checked(group)).toBe(0);
    await user.click(screen.getByRole('button', { name: 'Send' }));
    expect(group).toHaveFocus();
    expect(group).toHaveAccessibleDescription('Pick a rating');
    await user.keyboard('{End}');
    await user.click(screen.getByRole('button', { name: 'Send' }));
    expect(onSubmit).toHaveBeenCalledWith({ stars: 5 });
  });
});
