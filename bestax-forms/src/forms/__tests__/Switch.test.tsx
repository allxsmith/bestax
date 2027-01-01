import { Switch } from '@allxsmith/bestax-bulma';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { z } from 'zod';
import { Form } from '../Form';
import { useForm } from '../useForm';
import { describeBoundControl } from './boundControl';

describeBoundControl({
  title: 'Switch',
  render: ({ label, ...props }) => (
    <Switch {...props}>{label as string}</Switch>
  ),
  empty: false,
  sample: true,
  changed: false,
  change: (user, control) => user.click(control),
  shown: control => (control as HTMLInputElement).checked,
  className: 'switch',
  styled: control => control.closest('label')!,
});

describe('Switch', () => {
  it("passes Switch's own props through, and submits a boolean", async () => {
    const schema = z.object({ alerts: z.boolean() });
    const onSubmit = vi.fn();
    const onChange = vi.fn();
    function Probe() {
      const form = useForm({ schema, defaultValues: { alerts: false } });
      return (
        <Form form={form} onSubmit={values => onSubmit(values)}>
          <Switch
            bind={form.field('alerts')}
            role="switch"
            isRounded
            color="info"
            message="By email"
            messageColor="info"
            onChange={onChange}
          >
            Alerts
          </Switch>
          <button type="submit">Save</button>
        </Form>
      );
    }
    const user = userEvent.setup();
    render(<Probe />);
    const control = screen.getByRole('switch', { name: 'Alerts' });
    expect(control.closest('label')).toHaveClass('is-rounded', 'is-info');
    // An undefined one would post as an empty string in React 18.
    expect(control).not.toHaveAttribute('value');
    expect(screen.getByText('By email')).toHaveClass('help', 'is-info');
    await user.click(control);
    expect(onChange).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(onSubmit).toHaveBeenCalledWith({ alerts: true });
  });
});
