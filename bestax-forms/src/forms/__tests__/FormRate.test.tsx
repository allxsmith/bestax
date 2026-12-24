import { act, render, screen } from '@testing-library/react';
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
  it('refuses no rating with min and a default of 0, in a form with no schema', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    function Probe() {
      const form = useForm({ defaultValues: { stars: 0 } });
      return (
        <Form form={form} onSubmit={onSubmit}>
          <FormRate
            name="stars"
            label="Rating"
            rules={{ min: { value: 1, message: 'Pick a rating' } }}
          />
          <button type="submit">Send</button>
        </Form>
      );
    }
    render(<Probe />);
    await user.click(screen.getByRole('button', { name: 'Send' }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByRole('radiogroup')).toHaveAccessibleDescription(
      'Pick a rating'
    );
  });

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

  it('checks on blur as focus leaves the stars, not as it moves between them', async () => {
    const schema = z.object({ stars: z.number().min(3, 'Three or more') });
    function Probe() {
      const form = useForm({
        schema,
        defaultValues: { stars: 0 },
        mode: 'onBlur',
      });
      return (
        <Form form={form} onSubmit={() => {}}>
          <FormRate name="stars" control={form.control} label="Rating" />
          <button type="submit">Send</button>
        </Form>
      );
    }
    render(<Probe />);
    act(() => screen.getByRole('radio', { name: '1 star' }).focus());
    act(() => screen.getByRole('radio', { name: '2 stars' }).focus());
    // Validation is async, so give an early one time to show its error.
    await act(() => new Promise(resolve => setTimeout(resolve, 20)));
    expect(screen.queryByText('Three or more')).not.toBeInTheDocument();
    act(() => screen.getByRole('button', { name: 'Send' }).focus());
    expect(await screen.findByText('Three or more')).toBeInTheDocument();
  });
});
