import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Radio, RadioCard } from '@allxsmith/bestax-bulma';
import { z } from 'zod';
import { Form } from '../Form';
import { FormRadios } from '../FormRadios';
import { useForm } from '../useForm';
import { describeBoundControl } from './boundControl';

const radios = (group: HTMLElement) =>
  within(group).getAllByRole<HTMLInputElement>('radio');

describeBoundControl({
  title: 'FormRadios',
  render: props => (
    <FormRadios name="field" {...props}>
      <Radio value="standard">Standard</Radio>
      <Radio value="express">Express</Radio>
    </FormRadios>
  ),
  empty: '',
  sample: 'standard',
  changed: 'express',
  change: (user, group) => user.click(radios(group)[1]),
  onChange: 'value',
  control: label => screen.getByRole('radiogroup', { name: label }),
  shown: group => radios(group).find(radio => radio.checked)?.value ?? '',
  named: group => radios(group)[0],
  isDisabled: group =>
    radios(group).forEach(radio => expect(radio).toBeDisabled()),
  focus: group => radios(group)[0].focus(),
  isFocused: group => expect(radios(group)[0]).toHaveFocus(),
  className: 'radios',
  // The group takes no color, so its message is what turns red.
  styled: group =>
    document.getElementById(group.getAttribute('aria-describedby') ?? '') ??
    group,
});

describe('FormRadios', () => {
  const speeds = ['standard', 'express'] as const;
  const schema = z.object({ speed: z.enum(speeds, 'Pick a speed') });

  it("holds the picked RadioCard's value, and focuses the group on an error", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    function Probe() {
      const form = useForm({
        schema,
        defaultValues: { speed: '' as (typeof speeds)[number] },
      });
      return (
        <Form form={form} onSubmit={values => onSubmit(values)}>
          <FormRadios name="speed" control={form.control} label="Shipping">
            <RadioCard value="standard" title="Standard" />
            <RadioCard value="express" title="Express" />
          </FormRadios>
          <button type="submit">Ship</button>
        </Form>
      );
    }
    render(<Probe />);
    const group = screen.getByRole('radiogroup', { name: 'Shipping' });
    await user.click(screen.getByRole('button', { name: 'Ship' }));
    expect(group).toHaveAttribute('aria-invalid', 'true');
    expect(group).toHaveAccessibleDescription('Pick a speed');
    expect(group).not.toHaveClass('has-text-danger');
    expect(screen.getByRole('radio', { name: 'Standard' })).toHaveFocus();

    await user.click(screen.getByRole('radio', { name: 'Express' }));
    expect(group).not.toHaveAttribute('aria-invalid');
    await user.click(screen.getByRole('button', { name: 'Ship' }));
    expect(onSubmit).toHaveBeenCalledWith({ speed: 'express' });
  });
});
