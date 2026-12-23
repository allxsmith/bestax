import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { UseFormReturn } from 'react-hook-form';
import { z } from 'zod';
import { Form } from '../Form';
import { FormCombobox } from '../FormCombobox';
import { useForm } from '../useForm';
import { describeBoundControl } from './boundControl';

const data = [
  { value: 'ca', label: 'Canada' },
  { value: 'fr', label: 'France' },
  { value: 'jp', label: 'Japan' },
];
const labels: Record<string, string> = { ca: 'Canada', fr: 'France' };

/** The open list is named by the label too, so the field is found by its role. */
const field = (label: string) => screen.getByRole('combobox', { name: label });
const root = (control: HTMLElement) => control.closest('.combobox')!;

describeBoundControl({
  title: 'FormCombobox',
  render: props => <FormCombobox name="field" data={data} {...props} />,
  empty: null,
  sample: 'ca',
  changed: 'fr',
  change: async (user, control) => {
    await user.click(control);
    await user.click(screen.getByRole('option', { name: 'France' }));
  },
  onChange: 'value',
  control: field,
  display: value => (value ? labels[value as string] : ''),
  named: control => root(control).querySelector('input[type="hidden"]')!,
  refTarget: root,
  className: 'combobox',
  // Combobox takes no color, so its message is what turns red.
  styled: control =>
    document.getElementById(control.getAttribute('aria-describedby') ?? '') ??
    control.closest('[class*="combobox"]:not(input)')!,
});

describe('FormCombobox', () => {
  it('holds null once the text is emptied, and never what was only typed', async () => {
    const schema = z.object({
      country: z
        .string()
        .nullable()
        .refine(country => country !== null, 'Pick a country'),
    });
    let form!: UseFormReturn<z.input<typeof schema>, unknown, unknown>;
    function Probe() {
      const made = useForm({ schema, defaultValues: { country: 'jp' } });
      form = made;
      return (
        <Form form={made} onSubmit={() => {}}>
          <FormCombobox
            name="country"
            control={made.control}
            label="Country"
            data={data}
          />
          <button type="submit">Save</button>
        </Form>
      );
    }
    const user = userEvent.setup();
    render(<Probe />);
    const input = field('Country');
    await user.type(input, 'x');
    await user.tab();
    expect(form.getValues('country')).toBe('jp');
    expect(input).toHaveValue('Japan');

    await user.clear(input);
    await user.tab();
    expect(form.getValues('country')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('Pick a country');
    expect(root(input)).not.toHaveClass('has-text-danger');
    expect(input).toHaveFocus();
  });

  it('holds an array with `multiple`', async () => {
    const schema = z.object({
      countries: z.array(z.string()).min(1, 'Pick at least one'),
    });
    const onSubmit = vi.fn();
    function Probe({ held }: { held: string[] | null }) {
      const made = useForm({
        schema,
        defaultValues: { countries: held as string[] },
      });
      return (
        <Form form={made} onSubmit={values => onSubmit(values)}>
          <FormCombobox
            name="countries"
            control={made.control}
            label="Countries"
            data={data}
            multiple
          />
          <button type="submit">Save</button>
        </Form>
      );
    }
    const user = userEvent.setup();
    // `null` shows as nothing picked, as `[]` does.
    const { unmount } = render(<Probe held={null} />);
    expect(screen.queryByRole('button', { name: /remove/i })).toBeNull();
    unmount();

    render(<Probe held={[]} />);
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(field('Countries')).toHaveAccessibleDescription('Pick at least one');
    expect(field('Countries')).toHaveFocus();
    await user.click(field('Countries'));
    await user.click(screen.getByRole('option', { name: 'Japan' }));
    await user.click(screen.getByRole('option', { name: 'Canada' }));
    await user.click(screen.getByRole('button', { name: 'Remove Japan' }));
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(onSubmit).toHaveBeenCalledWith({ countries: ['ca'] });
  });

  it("is touched once focus leaves it, not on a tag's remove button", async () => {
    const user = userEvent.setup();
    let form!: UseFormReturn<{ countries: string[] }>;
    function Probe() {
      const made = useForm<{ countries: string[] }>({
        defaultValues: { countries: ['jp'] },
      });
      form = made;
      return (
        <Form form={made} onSubmit={() => {}}>
          <FormCombobox
            name="countries"
            label="Countries"
            data={data}
            multiple
          />
          <button type="submit">Save</button>
        </Form>
      );
    }
    render(<Probe />);
    await user.click(field('Countries'));
    act(() => screen.getByRole('button', { name: 'Remove Japan' }).focus());
    expect(form.getFieldState('countries').isTouched).toBe(false);
    act(() => screen.getByRole('button', { name: 'Save' }).focus());
    expect(form.getFieldState('countries').isTouched).toBe(true);
  });

  it('reads `""` as nothing picked, through text typed and deleted', async () => {
    const user = userEvent.setup();
    const schema = z.object({ country: z.string().min(1, 'Pick a country') });
    function Probe() {
      const made = useForm({ schema, defaultValues: { country: '' } });
      return (
        <Form form={made} onSubmit={() => {}}>
          <FormCombobox
            name="country"
            control={made.control}
            label="Country"
            data={data}
            required
          />
          <button type="submit">Save</button>
        </Form>
      );
    }
    render(<Probe />);
    expect(field('Country')).toBeRequired();
    await user.type(field('Country'), 'x{Backspace}');
    await user.tab();
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(field('Country')).toHaveAccessibleDescription('Pick a country');
  });
});
