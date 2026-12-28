import type React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { z } from 'zod';
import { Form } from '../Form';
import { FormMultiDateInput } from '../FormMultiDateInput';
import { useForm } from '../useForm';
import { describeBoundControl } from './boundControl';

const june = (day: number) => new Date(2026, 5, day);
const two = (part: number) => String(part).padStart(2, '0');
const text = (value: unknown) =>
  (value as Date[])
    .map(
      date =>
        `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`
    )
    .join(', ');
const field = (label: string) =>
  screen.getByRole<HTMLInputElement>('combobox', { name: label });
type User = ReturnType<typeof userEvent.setup>;

/** Clicks a day in the calendar, one no month beside June shows too. */
const pick = (user: User, day: number) =>
  user.click(screen.getByRole('gridcell', { name: String(day) }));

describeBoundControl({
  title: 'FormMultiDateInput',
  render: props => <FormMultiDateInput name="field" {...props} />,
  empty: [],
  sample: [june(15)],
  changed: [june(12), june(15)],
  // The popover stays open for the next pick, so close it.
  change: async (user, input) => {
    await user.click(input);
    await pick(user, 12);
    await user.keyboard('{Escape}');
  },
  control: field,
  display: text,
  className: 'input',
  // Each date posts through a hidden input of its own.
  named: input =>
    input.parentElement!.querySelector('input[type="hidden"]') ?? input,
  onChange: 'value',
});

function Days({
  onSubmit,
  days = [],
  schema = z.object({ days: z.array(z.date()) }),
  inputRef,
  ...props
}: {
  onSubmit: (values: unknown) => void;
  days?: Date[];
  schema?: z.ZodType<{ days: Date[] }, { days: Date[] }>;
  maxSelected?: number;
  inline?: boolean;
  inputRef?: React.Ref<HTMLInputElement>;
}) {
  const form = useForm({ schema, defaultValues: { days } });
  return (
    <Form form={form} onSubmit={values => onSubmit(values)}>
      <FormMultiDateInput
        ref={inputRef}
        name="days"
        label="Days"
        openOnFocus={false}
        {...props}
      />
      <button type="submit">Save</button>
      <output>{form.watch('days').length}</output>
    </Form>
  );
}
const save = (user: User) =>
  user.click(screen.getByRole('button', { name: 'Save' }));
const open = (user: User) =>
  user.click(screen.getByRole('button', { name: 'Choose dates' }));

describe('FormMultiDateInput', () => {
  it('goes back to an empty list as each date is taken out, which a schema can refuse', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    const schema = z.object({
      days: z.array(z.date()).min(1, 'Pick a day'),
    });
    render(<Days schema={schema} days={[june(15)]} onSubmit={onSubmit} />);
    await open(user);
    await pick(user, 15);
    await user.keyboard('{Escape}');
    expect(screen.getByRole('status')).toHaveTextContent('0');
    await save(user);
    expect(field('Days')).toHaveAccessibleDescription('Pick a day');
    expect(field('Days')).toHaveFocus();
    expect(onSubmit).not.toHaveBeenCalled();

    // A pick clears the error, as the field is checked on each change now.
    await open(user);
    await pick(user, 18);
    await user.keyboard('{Escape}');
    expect(field('Days')).not.toHaveAttribute('aria-invalid');
    await save(user);
    expect(onSubmit).toHaveBeenCalledWith({ days: [june(18)] });
  });

  it('is required with no schema through `required`, as documented', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    function Probe() {
      const form = useForm<{ days: Date[] }>({ defaultValues: { days: [] } });
      return (
        <Form form={form} onSubmit={onSubmit}>
          <FormMultiDateInput
            name="days"
            label="Days"
            control={form.control}
            rules={{ required: 'Pick a day' }}
          />
          <button type="submit">Save</button>
        </Form>
      );
    }
    render(<Probe />);
    await save(user);
    expect(onSubmit).not.toHaveBeenCalled();
    expect(field('Days')).toHaveAccessibleDescription('Pick a day');
  });

  it("shows one date's error on the control as a whole", async () => {
    const user = userEvent.setup();
    const schema = z.object({
      days: z.array(z.date().max(june(20), 'Too late')),
    });
    render(
      <Days schema={schema} days={[june(15), june(25)]} onSubmit={() => {}} />
    );
    await save(user);
    expect(field('Days')).toHaveAccessibleDescription('Too late');
    expect(field('Days')).toHaveAttribute('aria-invalid', 'true');
  });

  it('holds the form to `maxSelected`', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(
      <Days days={[june(15), june(16)]} maxSelected={2} onSubmit={onSubmit} />
    );
    await open(user);
    await pick(user, 18);
    await user.keyboard('{Escape}');
    await save(user);
    expect(onSubmit).toHaveBeenCalledWith({ days: [june(15), june(16)] });
  });

  it('is bound inline, with a null ref', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    const ref = vi.fn();
    render(
      <Days inline days={[june(15)]} inputRef={ref} onSubmit={onSubmit} />
    );
    await pick(user, 12);
    await save(user);
    expect(onSubmit).toHaveBeenCalledWith({ days: [june(12), june(15)] });
    expect(ref).not.toHaveBeenCalled();
  });
});
