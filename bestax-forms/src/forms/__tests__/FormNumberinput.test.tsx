import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { UseFormReturn } from 'react-hook-form';
import { z } from 'zod';
import { Form } from '../Form';
import { FormNumberinput, type FormNumberinputProps } from '../FormNumberinput';
import { useForm } from '../useForm';
import { describeBoundControl } from './boundControl';

describeBoundControl({
  title: 'FormNumberinput',
  render: props => <FormNumberinput name="field" {...props} />,
  empty: null,
  sample: 1,
  changed: 13,
  change: (user, control) => user.type(control, '3'),
  display: value => (value === null ? '' : String(value)),
  onChange: 'value',
  className: 'input',
});

describe('FormNumberinput', () => {
  type Values = { seats?: number | null };
  let form!: UseFormReturn<Values>;

  function Probe({
    seats,
    onSubmit,
    ...props
  }: {
    seats?: number | null;
    onSubmit?: (values: unknown) => void;
  } & Partial<FormNumberinputProps>) {
    const schema = z.object({
      seats: z
        .number('Say how many')
        .max(4, 'Four at most')
        .nullable()
        .optional(),
    });
    const made = useForm({ schema, defaultValues: { seats } });
    form = made as unknown as UseFormReturn<Values>;
    return (
      <Form form={made} onSubmit={values => onSubmit?.(values)}>
        <FormNumberinput label="Seats" {...props} name="seats" />
        <button type="submit">Save</button>
      </Form>
    );
  }

  it('holds a number, from the buttons and the arrow keys too', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<Probe seats={1} onSubmit={onSubmit} />);
    await user.click(screen.getByRole('button', { name: 'Increase value' }));
    expect(form.getValues('seats')).toBe(2);
    await user.type(screen.getByLabelText('Seats'), '{ArrowUp}');
    expect(form.getValues('seats')).toBe(3);
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(onSubmit).toHaveBeenCalledWith({ seats: 3 });
  });

  it('empties from code after the user stepped it from empty', async () => {
    const user = userEvent.setup();
    render(<Probe />);
    const input = screen.getByLabelText('Seats');
    await user.click(screen.getByRole('button', { name: 'Increase value' }));
    expect(input).toHaveValue(1);
    act(() => form.setValue('seats', null));
    expect(input).toHaveValue(null);
    // The next step starts over, not from the number it showed.
    await user.click(screen.getByRole('button', { name: 'Increase value' }));
    expect(input).toHaveValue(1);
    act(() => form.reset());
    expect(input).toHaveValue(null);
  });

  it('shows the last number again when the user clears it and leaves', async () => {
    const user = userEvent.setup();
    render(<Probe seats={2} />);
    const input = screen.getByLabelText('Seats');
    await user.clear(input);
    await user.tab();
    expect(input).toHaveValue(2);
    expect(form.getValues('seats')).toBe(2);
  });

  it("leaves inputColor alone for an aria-invalid of the caller's that says no", () => {
    render(<Probe seats={1} aria-invalid="false" inputColor="info" />);
    expect(screen.getByLabelText('Seats')).toHaveClass('is-info');
  });

  it.each(['plusminus', 'stepper'] as const)(
    'turns the input of a %s red while it has an error, over inputColor',
    async variant => {
      const user = userEvent.setup();
      render(<Probe seats={5} variant={variant} inputColor="info" />);
      const input = screen.getByLabelText('Seats');
      expect(input).toHaveClass('is-info');
      await user.click(screen.getByRole('button', { name: 'Save' }));
      expect(input).toHaveAccessibleDescription('Four at most');
      expect(input).toHaveClass('is-danger');
      expect(input).not.toHaveClass('is-info');
      await user.type(input, '{ArrowDown}');
      expect(input).toHaveClass('is-info');
    }
  );
});
