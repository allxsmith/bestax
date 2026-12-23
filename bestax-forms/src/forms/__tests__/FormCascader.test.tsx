import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { UseFormReturn } from 'react-hook-form';
import { z } from 'zod';
import { Form } from '../Form';
import { FormCascader } from '../FormCascader';
import { useForm } from '../useForm';
import { describeBoundControl } from './boundControl';

const data = [
  {
    value: 'germany',
    label: 'Germany',
    children: [{ value: 'berlin', label: 'Berlin' }],
  },
  { value: 'monaco', label: 'Monaco' },
  { value: 'malta', label: 'Malta' },
];
const labels: Record<string, string> = { monaco: 'Monaco', malta: 'Malta' };

/** The open panel is named by the label too, so the field is found by its role. */
const field = (label: string) => screen.getByRole('combobox', { name: label });

describeBoundControl({
  title: 'FormCascader',
  render: props => <FormCascader name="field" data={data} {...props} />,
  empty: null,
  sample: 'monaco',
  changed: 'malta',
  change: async (user, control) => {
    await user.click(control);
    await user.click(screen.getByRole('option', { name: 'Malta' }));
  },
  onChange: 'value',
  control: field,
  display: value => (value ? labels[value as string] : ''),
  named: control =>
    control
      .closest('form, body')!
      .querySelector('input[type="hidden"][name="field"]')!,
  className: 'input',
});

describe('FormCascader', () => {
  it('is touched once focus leaves it, not as the panel opens', async () => {
    const user = userEvent.setup();
    let form!: UseFormReturn<{ city: string | null }>;
    function Probe() {
      const made = useForm<{ city: string | null }>({
        defaultValues: { city: null },
      });
      form = made;
      return (
        <Form form={made} onSubmit={() => {}}>
          <FormCascader name="city" label="City" data={data} />
        </Form>
      );
    }
    render(<Probe />);
    await user.click(field('City'));
    expect(screen.getByRole('dialog')).toContainElement(
      document.activeElement as HTMLElement
    );
    expect(form.getFieldState('city').isTouched).toBe(false);
    await user.keyboard('{Escape}');
    await user.tab();
    expect(form.getFieldState('city').isTouched).toBe(true);
  });

  const schema = z.object({
    city: z
      .string()
      .nullable()
      .refine(city => city !== null, 'Pick a city'),
  });

  it("holds the picked item's own value, and null once it is cleared", async () => {
    const user = userEvent.setup();
    let form!: UseFormReturn<z.input<typeof schema>, unknown, unknown>;
    function Probe() {
      const made = useForm({ schema, defaultValues: { city: null } });
      form = made;
      return (
        <Form form={made} onSubmit={() => {}}>
          <FormCascader
            name="city"
            control={made.control}
            label="City"
            data={data}
            clearable
          />
          <button type="submit">Save</button>
        </Form>
      );
    }
    render(<Probe />);
    await user.click(field('City'));
    await user.click(screen.getByRole('option', { name: /Germany/ }));
    await user.click(screen.getByRole('option', { name: 'Berlin' }));
    expect(form.getValues('city')).toBe('berlin');
    expect(field('City')).toHaveValue('Germany / Berlin');

    await user.click(screen.getByRole('button', { name: /clear/i }));
    expect(form.getValues('city')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(field('City')).toHaveAccessibleDescription('Pick a city');
    expect(field('City')).toHaveFocus();
  });
});
