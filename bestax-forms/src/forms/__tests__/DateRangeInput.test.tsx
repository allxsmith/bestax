import { DateRangeInput } from '@allxsmith/bestax-bulma';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { z } from 'zod';
import { Form } from '../Form';
import { useForm } from '../useForm';
import { describeBoundControl } from './boundControl';

const two = (part: number) => String(part).padStart(2, '0');
const day = (value: Date | null) =>
  value
    ? `${value.getFullYear()}-${two(value.getMonth() + 1)}-${two(value.getDate())}`
    : '';
const inputs = (group: HTMLElement) =>
  within(group).getAllByRole<HTMLInputElement>('combobox');

describeBoundControl({
  title: 'DateRangeInput',
  // `startName` puts the bare name on one of the two hidden inputs, which
  // are `field[start]` and `field[end]` otherwise.
  render: props => <DateRangeInput startName="field" {...props} />,
  empty: [null, null],
  sample: [new Date(2026, 5, 15), new Date(2026, 5, 20)],
  changed: [new Date(2026, 4, 9), new Date(2026, 5, 20)],
  change: async (user, group) => {
    // Focus opens the popover, and Escape leaves the input to type in.
    await user.click(inputs(group)[0]);
    await user.keyboard('{Escape}{Home}20260509');
  },
  control: label => screen.getByRole('group', { name: label }),
  shown: group => inputs(group).map(input => input.value),
  display: value => (value as [Date | null, Date | null]).map(day),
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

describe('DateRangeInput', () => {
  it("shows one date's error on the control as a whole", async () => {
    const user = userEvent.setup();
    const schema = z.object({
      stay: z.tuple([z.date('Pick a start'), z.date('Pick an end')]),
    });
    function Probe() {
      const form = useForm({ schema });
      return (
        <Form form={form} onSubmit={() => {}}>
          <DateRangeInput
            bind={form.field('stay')}
            label="Stay"
            popover={false}
          />
          <button type="submit">Book</button>
        </Form>
      );
    }
    render(<Probe />);
    const stay = screen.getByRole('group', { name: 'Stay' });
    await user.click(inputs(stay)[0]);
    await user.keyboard('{Home}20260616');
    await user.click(screen.getByRole('button', { name: 'Book' }));
    expect(stay).toHaveAccessibleDescription('Pick an end');
    for (const input of inputs(stay)) {
      expect(input).toHaveAttribute('aria-invalid', 'true');
    }
  });

  it('is required with no schema through validate, as documented', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    function Probe() {
      const form = useForm<{ stay: [Date | null, Date | null] }>({
        defaultValues: { stay: [null, null] },
      });
      return (
        <Form form={form} onSubmit={onSubmit}>
          <DateRangeInput
            bind={form.field('stay', {
              rules: {
                validate: ([start, end]) =>
                  start && end ? true : 'Pick both dates',
              },
            })}
            label="Stay"
          />
          <button type="submit">Book</button>
        </Form>
      );
    }
    render(<Probe />);
    await user.click(screen.getByRole('button', { name: 'Book' }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(
      screen.getByRole('group', { name: 'Stay' })
    ).toHaveAccessibleDescription('Pick both dates');
  });
});
