import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { z } from 'zod';
import { Form } from '../Form';
import { FormPasswordInput } from '../FormPasswordInput';
import { useForm } from '../useForm';
import { describeBoundControl } from './boundControl';

describeBoundControl({
  title: 'FormPasswordInput',
  render: props => <FormPasswordInput name="field" {...props} />,
  empty: '',
  sample: 'hunter',
  changed: 'hunter2',
  change: (user, control) => user.type(control, '2'),
  onChange: 'event',
  className: 'input',
});

describe('FormPasswordInput', () => {
  const schema = z
    .object({
      password: z.string().min(8, 'Use at least 8 characters'),
      confirm: z.string(),
    })
    .refine(values => values.password === values.confirm, {
      message: "The passwords don't match",
      path: ['confirm'],
    });

  function Probe({ onSubmit }: { onSubmit: (values: unknown) => void }) {
    const form = useForm({
      schema,
      defaultValues: { password: '', confirm: '' },
    });
    return (
      <Form form={form} onSubmit={values => onSubmit(values)}>
        <FormPasswordInput
          name="password"
          control={form.control}
          label="Password"
          autoComplete="new-password"
        />
        <FormPasswordInput
          name="confirm"
          control={form.control}
          label="Confirm password"
          autoComplete="new-password"
        />
        <button type="submit">Save</button>
      </Form>
    );
  }

  it('keeps the show and hide toggle, and the value through it', async () => {
    const user = userEvent.setup();
    render(<Probe onSubmit={() => {}} />);
    const input = screen.getByLabelText('Password');
    expect(input).toHaveAttribute('type', 'password');
    expect(input).toHaveAttribute('autocomplete', 'new-password');
    await user.type(input, 'correct horse');
    await user.click(screen.getAllByRole('button', { pressed: false })[0]);
    expect(input).toHaveAttribute('type', 'text');
    expect(input).toHaveValue('correct horse');
  });

  it('shows an error the schema puts on the confirmation', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<Probe onSubmit={onSubmit} />);
    await user.type(screen.getByLabelText('Password'), 'correct horse');
    await user.type(screen.getByLabelText('Confirm password'), 'correct');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    const confirm = screen.getByLabelText('Confirm password');
    expect(confirm).toHaveAttribute('aria-invalid', 'true');
    expect(confirm).toHaveAccessibleDescription("The passwords don't match");
    expect(confirm).toHaveFocus();
    expect(screen.getByLabelText('Password')).not.toHaveAttribute(
      'aria-invalid'
    );
    await user.type(confirm, ' horse');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(onSubmit).toHaveBeenCalledWith({
      password: 'correct horse',
      confirm: 'correct horse',
    });
  });
});
