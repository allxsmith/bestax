import {
  Numberinput,
  type NumberinputBoundProps,
} from '@allxsmith/bestax-bulma';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { UseFormReturn } from 'react-hook-form';
import { z } from 'zod';
import { Form } from '../Form';
import { useForm } from '../useForm';
import { describeBoundControl } from './boundControl';

describeBoundControl({
  title: 'Numberinput',
  render: props => <Numberinput {...props} />,
  empty: null,
  sample: 1,
  changed: 13,
  change: (user, control) => user.type(control, '3'),
  display: value => (value === null ? '' : String(value)),
  onChange: 'value',
  className: 'input',
});

describe('Numberinput', () => {
  type Values = { seats?: number | null };
  let form!: UseFormReturn<Values>;

  function Probe({
    seats,
    onSubmit,
    ...props
  }: {
    seats?: number | null;
    onSubmit?: (values: unknown) => void;
  } & Partial<NumberinputBoundProps>) {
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
        <Numberinput label="Seats" {...props} bind={made.field('seats')} />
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

  it('stays empty when the user clears it, and the form holds null', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    const onChange = vi.fn();
    render(<Probe seats={2} onSubmit={onSubmit} onChange={onChange} />);
    const input = screen.getByLabelText('Seats');
    await user.clear(input);
    await user.tab();
    expect(input).toHaveValue(null);
    expect(form.getValues('seats')).toBeNull();
    expect(onChange).toHaveBeenLastCalledWith(null);
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(onSubmit).toHaveBeenCalledWith({ seats: null });
  });

  it('fails a required number the user cleared, with the message of the schema', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    function Required() {
      const schema = z.object({ seats: z.number('Say how many') });
      const made = useForm({ schema, defaultValues: { seats: 2 } });
      return (
        <Form form={made} onSubmit={onSubmit}>
          <Numberinput label="Seats" bind={made.field('seats')} />
          <button type="submit">Save</button>
        </Form>
      );
    }
    render(<Required />);
    const input = screen.getByLabelText('Seats');
    await user.clear(input);
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(input).toHaveAccessibleDescription('Say how many');
    expect(input).toHaveFocus();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('steps from empty to a 0 at min with the minus button', async () => {
    const user = userEvent.setup();
    render(<Probe min={0} />);
    await user.click(screen.getByRole('button', { name: 'Decrease value' }));
    expect(form.getValues('seats')).toBe(0);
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
