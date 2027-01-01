import { DateTimeRangeInput } from '@allxsmith/bestax-bulma';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { UseFormReturn } from 'react-hook-form';
import { z } from 'zod';
import { Form } from '../Form';
import { useForm } from '../useForm';
import { describeBoundControl } from './boundControl';

const at = (day: number, hours: number, minutes = 0) =>
  new Date(2026, 5, day, hours, minutes);
const two = (part: number) => String(part).padStart(2, '0');
const stamp = (value: Date | null) =>
  value
    ? `2026-06-${two(value.getDate())} ${two(value.getHours())}:${two(value.getMinutes())}`
    : '';
const range = (label: string) => screen.getByRole('group', { name: label });
const inputs = (group: HTMLElement) =>
  within(group).getAllByRole<HTMLInputElement>('combobox');

describeBoundControl({
  title: 'DateTimeRangeInput',
  render: props => <DateTimeRangeInput startName="field" {...props} />,
  empty: [null, null],
  sample: [at(10, 9), at(12, 17)],
  changed: [at(11, 9), at(12, 17)],
  change: async (user, group) => {
    await user.click(inputs(group)[0]);
    await user.keyboard('{Escape}{Control>}a{/Control}2026-06-11 09:00{Enter}');
  },
  control: range,
  shown: group => inputs(group).map(input => input.value),
  display: value => (value as [Date | null, Date | null]).map(stamp),
  className: 'input',
  styled: group => group.querySelector('.input, .bx-input')!,
  named: group => group.querySelector('input[type="hidden"]')!,
  invalid: group => inputs(group)[0],
  isDisabled: group => {
    for (const input of inputs(group)) expect(input).toBeDisabled();
  },
  focus: group => inputs(group)[0].focus(),
  isFocused: group => expect(inputs(group)[0]).toHaveFocus(),
  refTarget: group => inputs(group)[0],
  onChange: 'value',
});

describe('DateTimeRangeInput', () => {
  it("shows a missing end's error on the control as a whole", async () => {
    const user = userEvent.setup();
    const schema = z.object({
      stay: z.tuple([z.date('Pick a start'), z.date('Pick an end')]),
    });
    let form!: UseFormReturn<z.input<typeof schema>, unknown, unknown>;
    function Probe() {
      const made = useForm({ schema });
      form = made;
      return (
        <Form form={made} onSubmit={() => {}}>
          <DateTimeRangeInput bind={made.field('stay')} label="Stay" />
          <button type="submit">Save</button>
        </Form>
      );
    }
    render(<Probe />);
    const stay = range('Stay');
    await user.click(inputs(stay)[0]);
    await user.keyboard('{Escape}2026-06-10 09:00{Enter}{Escape}');
    expect(form.getValues('stay')[0]).toEqual(at(10, 9));
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(stay).toHaveAccessibleDescription('Pick an end');
  });
});
