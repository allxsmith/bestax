import type React from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { UseFormReturn } from 'react-hook-form';
import { z } from 'zod';
import { Form } from '../Form';
import { FormDateInput } from '../FormDateInput';
import { FormDateRangeInput } from '../FormDateRangeInput';
import { FormDateTimeInput } from '../FormDateTimeInput';
import { FormMultiDateInput } from '../FormMultiDateInput';
import { useForm } from '../useForm';

type Props = {
  name: string;
  label: string;
  openOnFocus: boolean;
  presets: { label: string; value: unknown }[];
  onChange: (value: unknown) => void;
};

const june = (day: number, hours = 0) => new Date(2026, 5, day, hours);
const one = z.date('Pick one');

// A preset is a button beside the calendar, not a cell of it, so this holds
// a pick there to what a pick in the calendar does to the form.
describe.each([
  ['FormDateInput', FormDateInput, one, null, june(16)],
  ['FormDateTimeInput', FormDateTimeInput, one, null, june(16, 9)],
  [
    'FormDateRangeInput',
    FormDateRangeInput,
    z.tuple([one, one]),
    [null, null],
    [june(16), june(19)],
  ],
  [
    'FormMultiDateInput',
    FormMultiDateInput,
    z.array(z.date()).min(1, 'Pick one'),
    [],
    [june(16), june(19)],
  ],
] as unknown as [
  string,
  React.ComponentType<Props>,
  z.ZodType<unknown, unknown>,
  unknown,
  unknown,
][])('a preset of %s', (_title, Control, when, empty, picked) => {
  it('reaches the form, clears its error, and marks it touched as focus leaves', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    const onChange = vi.fn();
    let form!: UseFormReturn<{ when: unknown }, unknown, { when: unknown }>;
    function Probe() {
      const made = useForm({
        schema: z.object({ when }),
        defaultValues: { when: empty },
      });
      form = made;
      return (
        <Form form={made} onSubmit={values => onSubmit(values)}>
          <Control
            name="when"
            label="When"
            openOnFocus={false}
            presets={[{ label: 'The trip', value: picked }]}
            onChange={onChange}
          />
          <button type="submit">Save</button>
        </Form>
      );
    }
    render(<Probe />);
    const save = screen.getByRole('button', { name: 'Save' });
    await user.click(save);
    expect(await screen.findByText('Pick one')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: /^Choose/ }));
    await user.click(screen.getByRole('button', { name: 'The trip' }));
    expect(form.getValues('when')).toEqual(picked);
    expect(onChange).toHaveBeenCalledExactlyOnceWith(picked);
    expect(form.getFieldState('when').isDirty).toBe(true);
    await waitFor(() =>
      expect(screen.queryByText('Pick one')).not.toBeInTheDocument()
    );

    await user.keyboard('{Escape}');
    act(() => save.focus());
    expect(form.getFieldState('when').isTouched).toBe(true);
    await user.click(save);
    expect(onSubmit).toHaveBeenCalledExactlyOnceWith({ when: picked });
  });
});
