import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { UseFormReturn } from 'react-hook-form';
import { z } from 'zod';
import { Form } from '../Form';
import { FormTimeGrid, type FormTimeGridProps } from '../FormTimeGrid';
import { useForm } from '../useForm';
import { describeBoundControl } from './boundControl';

const at = (hours: number, minutes = 0) =>
  new Date(2026, 5, 15, hours, minutes);
const two = (part: number) => String(part).padStart(2, '0');
const grid = (label: string) => screen.getByRole('radiogroup', { name: label });
const slot = (name: string) => screen.getByRole('radio', { name });

describeBoundControl({
  title: 'FormTimeGrid',
  render: props => (
    <FormTimeGrid name="field" min="09:00" max="11:00" {...props} />
  ),
  empty: null,
  sample: at(9, 30),
  changed: at(10),
  change: async (user, control) => {
    await user.click(within(control).getByRole('radio', { name: '10:00' }));
  },
  onChange: 'value',
  control: grid,
  shown: control =>
    within(control).queryByRole('radio', { checked: true })?.textContent ?? '',
  display: value =>
    value instanceof Date
      ? `${two(value.getHours())}:${two(value.getMinutes())}`
      : '',
  className: 'time-grid',
  // The color is the checked slot's, so with none the message turns red.
  styled: control =>
    document.getElementById(control.getAttribute('aria-describedby') ?? '') ??
    control,
  named: control =>
    control.parentElement!.querySelector('input[type="hidden"]')!,
  isDisabled: control => {
    expect(control).toHaveAttribute('aria-disabled', 'true');
    for (const radio of within(control).getAllByRole('radio')) {
      expect(radio).toBeDisabled();
    }
  },
  focus: control => within(control).getAllByRole('radio')[0].focus(),
  isFocused: control =>
    expect(within(control).getAllByRole('radio')[0]).toHaveFocus(),
});

describe('FormTimeGrid', () => {
  type Values = { at: Date | null };
  let form!: UseFormReturn<Values>;
  function Probe({
    held = null,
    ...props
  }: Partial<FormTimeGridProps> & { held?: Date | null }) {
    const made = useForm<Values>({
      defaultValues: { at: held },
      mode: 'onBlur',
    });
    form = made;
    return (
      <Form form={made} onSubmit={() => {}}>
        <FormTimeGrid
          label="Time"
          min="09:00"
          max="11:00"
          rules={{ validate: time => time !== null || 'Pick a time' }}
          {...props}
          name="at"
        />
        <button type="submit">Save</button>
      </Form>
    );
  }

  it('checks once focus leaves the grid, not as it moves between slots', async () => {
    const user = userEvent.setup();
    render(<Probe held={at(9)} allowDeselect />);
    await user.click(slot('09:00'));
    expect(form.getValues('at')).toBeNull();
    act(() => slot('10:00').focus());
    // Validation is async, so give an early one time to show its error.
    await act(() => new Promise(resolve => setTimeout(resolve, 20)));
    expect(form.getFieldState('at').isTouched).toBe(false);
    expect(screen.queryByText('Pick a time')).not.toBeInTheDocument();
    act(() => screen.getByRole('button', { name: 'Save' }).focus());
    expect(await screen.findByText('Pick a time')).toBeInTheDocument();
    expect(form.getFieldState('at').isTouched).toBe(true);
  });

  it('gives the form the slot an arrow key moves to, on the date it held', async () => {
    const user = userEvent.setup();
    render(<Probe held={at(9)} unselectableTimes={d => +d === +at(9, 30)} />);
    act(() => slot('09:00').focus());
    await user.keyboard('{ArrowRight}');
    expect(form.getValues('at')).toEqual(at(10));
    expect(slot('10:00')).toHaveFocus();
  });

  it('colors the checked slot while the field has an error', async () => {
    const schema = z.object({
      at: z.date().refine(time => time.getHours() < 10, 'Mornings only'),
    });
    function Late() {
      const made = useForm({ schema, defaultValues: { at: at(10) } });
      return (
        <Form form={made} onSubmit={() => {}}>
          <FormTimeGrid
            name="at"
            control={made.control}
            label="Time"
            min="09:00"
            max="11:00"
          />
          <button type="submit">Save</button>
        </Form>
      );
    }
    const user = userEvent.setup();
    render(<Late />);
    expect(slot('10:00')).not.toHaveClass('is-danger');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(grid('Time')).toHaveAccessibleDescription('Mornings only');
    expect(slot('10:00')).toHaveClass('is-danger');
    // The checked slot is the grid's tab stop, so it's what takes focus.
    expect(slot('10:00')).toHaveFocus();
  });

  it('keeps a time the grid has no slot for', () => {
    render(<Probe held={at(15)} />);
    expect(screen.queryByRole('radio', { checked: true })).toBeNull();
    expect(form.getValues('at')).toEqual(at(15));
  });
});
