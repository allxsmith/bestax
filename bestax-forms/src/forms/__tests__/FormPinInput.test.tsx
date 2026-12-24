import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { z } from 'zod';
import { Form } from '../Form';
import { FormPinInput } from '../FormPinInput';
import { useForm } from '../useForm';
import { describeBoundControl } from './boundControl';

describeBoundControl({
  title: 'FormPinInput',
  render: props => <FormPinInput name="field" {...props} />,
  empty: '',
  sample: '12',
  changed: '123',
  change: (user, control) => user.type(control, '3'),
  onChange: 'value',
  className: 'pin-input-box',
  styled: control =>
    control.closest('[class*="pin-input"]:not(input)')!.querySelector('div')!,
});

describe('FormPinInput', () => {
  it("passes PinInput's own props through, and validates the code's length", async () => {
    const schema = z.object({
      code: z.string().length(4, 'Enter all four characters'),
    });
    const onSubmit = vi.fn();
    const onComplete = vi.fn();
    function Probe() {
      const form = useForm({ schema, defaultValues: { code: '' } });
      return (
        <Form form={form} onSubmit={values => onSubmit(values)}>
          <FormPinInput
            name="code"
            control={form.control}
            label="Code"
            length={4}
            type="alphanumeric"
            onComplete={onComplete}
          />
          <button type="submit">Verify</button>
        </Form>
      );
    }
    const user = userEvent.setup();
    render(<Probe />);
    const input = screen.getByLabelText('Code');
    expect(input).toHaveAttribute('maxlength', '4');
    await user.type(input, '0a');
    await user.click(screen.getByRole('button', { name: 'Verify' }));
    expect(input).toHaveAccessibleDescription('Enter all four characters');
    expect(input).toHaveFocus();
    await user.type(input, '7b');
    expect(onComplete).toHaveBeenCalledWith('0a7b');
    await user.click(screen.getByRole('button', { name: 'Verify' }));
    // A string, so the leading zero is kept.
    expect(onSubmit).toHaveBeenCalledWith({ code: '0a7b' });
  });
});
