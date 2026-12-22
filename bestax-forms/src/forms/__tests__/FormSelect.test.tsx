import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { UseFormReturn } from 'react-hook-form';
import { z } from 'zod';
import { Form } from '../Form';
import { FormSelect } from '../FormSelect';
import { useForm } from '../useForm';
import { describeBoundControl } from './boundControl';

const options = (
  <>
    <option value="">Pick one</option>
    <option value="free">Free</option>
    <option value="team">Team</option>
  </>
);

describeBoundControl({
  title: 'FormSelect',
  render: props => (
    <FormSelect name="field" {...props}>
      {options}
    </FormSelect>
  ),
  empty: '',
  sample: 'free',
  changed: 'team',
  change: (user, control) => user.selectOptions(control, 'team'),
  onChange: 'event',
  className: 'select',
  styled: control => control.parentElement!,
});

const selected = (control: HTMLElement) =>
  Array.from((control as HTMLSelectElement).selectedOptions, o => o.value);

describeBoundControl({
  title: 'FormSelect with `multiple`',
  render: props => (
    <FormSelect name="field" multiple {...props}>
      <option value="mon">Monday</option>
      <option value="tue">Tuesday</option>
      <option value="wed">Wednesday</option>
    </FormSelect>
  ),
  empty: [],
  sample: ['mon'],
  changed: ['mon', 'wed'],
  change: (user, control) => user.selectOptions(control, 'wed'),
  shown: selected,
  // Its `onChange` gets the event, which has no one value to compare: tested below.
  className: 'select',
  styled: control => control.parentElement!,
});

describe('FormSelect with `multiple`', () => {
  it("hands the caller the event and the form every selected option's value", async () => {
    const schema = z.object({
      days: z.array(z.enum(['mon', 'tue', 'wed'])).max(2, 'Two at most'),
    });
    let form!: UseFormReturn<z.input<typeof schema>, unknown, unknown>;
    const onChange = vi.fn();
    const onSubmit = vi.fn();
    function Probe() {
      const made = useForm({ schema, defaultValues: { days: [] } });
      form = made;
      return (
        <Form form={made} onSubmit={values => onSubmit(values)}>
          <FormSelect
            name="days"
            control={made.control}
            label="Days"
            multiple
            multipleSize={3}
            onChange={onChange}
          >
            <option value="mon">Monday</option>
            <option value="tue">Tuesday</option>
            <option value="wed">Wednesday</option>
          </FormSelect>
          <button type="submit">Save</button>
        </Form>
      );
    }
    const user = userEvent.setup();
    render(<Probe />);
    const select = screen.getByLabelText('Days');
    expect(select).toHaveAttribute('size', '3');
    await user.selectOptions(select, ['mon', 'tue', 'wed']);
    expect(onChange).toHaveBeenCalledTimes(3);
    expect(onChange.mock.calls[0][0].target).toBe(select);
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(select).toHaveAccessibleDescription('Two at most');
    expect(onSubmit).not.toHaveBeenCalled();
    await user.deselectOptions(select, 'mon');
    expect(form.getValues('days')).toEqual(['tue', 'wed']);
    await user.deselectOptions(select, ['tue', 'wed']);
    expect(form.getValues('days')).toEqual([]);
  });
});
