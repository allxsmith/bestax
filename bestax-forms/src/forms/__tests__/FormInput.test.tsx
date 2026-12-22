import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { z } from 'zod';
import { Form } from '../Form';
import { FormInput } from '../FormInput';
import { useForm } from '../useForm';
import { describeBoundControl } from './boundControl';

describeBoundControl({
  title: 'FormInput',
  render: props => <FormInput name="field" {...props} />,
  empty: '',
  sample: 'Ada',
  changed: 'Ada Lovelace',
  change: (user, control) => user.type(control, ' Lovelace'),
  onChange: 'event',
  className: 'input',
});

describe('FormInput', () => {
  it("passes Input's own props through", () => {
    function Probe() {
      const form = useForm({ defaultValues: { email: '' } });
      return (
        <Form form={form} onSubmit={() => {}}>
          <FormInput
            name="email"
            label="Email"
            type="email"
            placeholder="you@example.com"
            color="info"
            isRounded
            iconLeftName="envelope"
          />
        </Form>
      );
    }
    render(<Probe />);
    const input = screen.getByLabelText('Email');
    expect(input).toHaveAttribute('type', 'email');
    expect(input).toHaveAttribute('placeholder', 'you@example.com');
    expect(input).toHaveClass('is-info', 'is-rounded');
    expect(input.closest('.control')).toHaveClass('has-icons-left');
  });

  it('holds a number input as the string typed, for the schema to coerce', async () => {
    const schema = z.object({
      age: z.coerce.number<string>().min(18, 'Adults only'),
    });
    const onSubmit = vi.fn();
    let held: unknown;
    function Probe() {
      const form = useForm({ schema, defaultValues: { age: '' } });
      held = form.watch('age');
      return (
        <Form form={form} onSubmit={values => onSubmit(values)}>
          <FormInput
            name="age"
            control={form.control}
            label="Age"
            type="number"
          />
          <button type="submit">Save</button>
        </Form>
      );
    }
    const user = userEvent.setup();
    render(<Probe />);
    const input = screen.getByLabelText('Age');
    await user.type(input, '12');
    expect(held).toBe('12');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(input).toHaveAccessibleDescription('Adults only');
    expect(onSubmit).not.toHaveBeenCalled();
    await user.clear(input);
    await user.type(input, '42');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(onSubmit).toHaveBeenCalledWith({ age: 42 });
  });
});
