import { TimeRangeInput } from '@allxsmith/bestax-bulma';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { UseFormReturn } from 'react-hook-form';
import { z } from 'zod';
import { Form } from '../Form';
import { useForm } from '../useForm';
import { describeBoundControl } from './boundControl';

const at = (hours: number, minutes = 0) =>
  new Date(2026, 5, 15, hours, minutes);
const two = (part: number) => String(part).padStart(2, '0');
const time = (value: Date | null) =>
  value ? `${two(value.getHours())}:${two(value.getMinutes())}` : '';
const range = (label: string) => screen.getByRole('group', { name: label });
const inputs = (group: HTMLElement) =>
  within(group).getAllByRole<HTMLInputElement>('combobox');

describeBoundControl({
  title: 'TimeRangeInput',
  // `startName` puts the bare name on one of the two hidden inputs, which
  // are `field[start]` and `field[end]` otherwise.
  render: props => <TimeRangeInput startName="field" {...props} />,
  empty: [null, null],
  sample: [at(9), at(17)],
  changed: [at(10, 30), at(17)],
  change: async (user, group) => {
    // Focus opens the popover, and Escape leaves the input to type in.
    await user.click(inputs(group)[0]);
    await user.keyboard('{Escape}{Home}1030');
  },
  control: range,
  shown: group => inputs(group).map(input => input.value),
  display: value => (value as [Date | null, Date | null]).map(time),
  className: 'input',
  styled: group => group.querySelector('.input, .bx-input')!,
  named: group => group.querySelector('input[type="hidden"]')!,
  // The message is on the group, and `aria-invalid` on its inputs.
  invalid: group => inputs(group)[0],
  isDisabled: group => {
    for (const input of inputs(group)) expect(input).toBeDisabled();
  },
  focus: group => inputs(group)[0].focus(),
  isFocused: group => expect(inputs(group)[0]).toHaveFocus(),
  refTarget: group => inputs(group)[0],
  onChange: 'value',
});

describe('TimeRangeInput', () => {
  it("holds one time as it's typed, and shows the missing one's error on the control as a whole", async () => {
    const user = userEvent.setup();
    const schema = z.object({
      hours: z.tuple([z.date('Pick a start'), z.date('Pick an end')]),
    });
    let form!: UseFormReturn<z.input<typeof schema>, unknown, unknown>;
    function Probe() {
      const made = useForm({ schema });
      form = made;
      return (
        <Form form={made} onSubmit={() => {}}>
          <TimeRangeInput
            bind={made.field('hours')}
            label="Hours"
            openOnFocus={false}
          />
          <button type="submit">Save</button>
        </Form>
      );
    }
    render(<Probe />);
    const hours = range('Hours');
    await user.click(inputs(hours)[0]);
    await user.keyboard('{Home}0900');
    const [start, end] = form.getValues('hours');
    expect(time(start)).toBe('09:00');
    expect(end).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(hours).toHaveAccessibleDescription('Pick an end');
    for (const input of inputs(hours)) {
      expect(input).toHaveAttribute('aria-invalid', 'true');
    }
  });

  it('is required with no schema through validate, as documented', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    function Probe() {
      const form = useForm<{ hours: [Date | null, Date | null] }>({
        defaultValues: { hours: [null, null] },
      });
      return (
        <Form form={form} onSubmit={onSubmit}>
          <TimeRangeInput
            bind={form.field('hours', {
              rules: {
                validate: ([start, end]) =>
                  start && end ? true : 'Pick both times',
              },
            })}
            label="Hours"
          />
          <button type="submit">Save</button>
        </Form>
      );
    }
    render(<Probe />);
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(range('Hours')).toHaveAccessibleDescription('Pick both times');
  });

  it('submits a range over midnight with `allowOvernight`', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    function Probe() {
      const form = useForm<{ shift: [Date | null, Date | null] }>({
        defaultValues: { shift: [at(22), null] },
      });
      return (
        <Form form={form} onSubmit={values => onSubmit(values)}>
          <TimeRangeInput
            bind={form.field('shift')}
            label="Shift"
            openOnFocus={false}
            allowOvernight
          />
          <button type="submit">Save</button>
        </Form>
      );
    }
    render(<Probe />);
    await user.click(inputs(range('Shift'))[1]);
    await user.keyboard('{Home}0600');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(onSubmit).toHaveBeenCalledWith({ shift: [at(22), at(6)] });
  });
});
