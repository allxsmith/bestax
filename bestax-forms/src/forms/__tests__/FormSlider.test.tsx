import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { UseFormReturn } from 'react-hook-form';
import { z } from 'zod';
import { Form } from '../Form';
import { FormSlider } from '../FormSlider';
import { useForm } from '../useForm';
import { describeBoundControl } from './boundControl';

describeBoundControl({
  title: 'FormSlider',
  render: props => <FormSlider name="field" {...props} />,
  // A slider has no empty value: with none in the form it shows its `min`.
  empty: 0,
  sample: 40,
  changed: 100,
  change: async (user, control) => {
    act(() => control.focus());
    await user.keyboard('{End}');
  },
  display: String,
  onChange: 'value',
  className: 'slider',
  styled: control => control.parentElement!,
});

describe('FormSlider with range', () => {
  const schema = z.object({
    price: z
      .tuple([z.number(), z.number()])
      .refine(([low, high]) => high - low >= 10, 'Leave at least 10 between'),
  });
  type Values = z.input<typeof schema>;
  let form!: UseFormReturn<Values>;
  const low = () => screen.getByRole('slider', { name: 'Price Minimum value' });
  const high = () =>
    screen.getByRole('slider', { name: 'Price Maximum value' });

  function Probe(props: {
    price?: [number, number];
    mode?: 'onBlur';
    onChange?: (value: [number, number]) => void;
    onSubmit?: (values: unknown) => void;
  }) {
    const made = useForm({
      schema,
      defaultValues: { price: props.price },
      mode: props.mode,
    });
    form = made;
    return (
      <Form form={made} onSubmit={values => props.onSubmit?.(values)}>
        <FormSlider
          name="price"
          control={made.control}
          label="Price"
          range
          min={10}
          max={90}
          onChange={props.onChange}
        />
        <button type="submit">Save</button>
      </Form>
    );
  }

  it('holds the pair, whichever thumb moves', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const onSubmit = vi.fn();
    render(<Probe price={[20, 80]} onChange={onChange} onSubmit={onSubmit} />);
    fireEvent.change(low(), { target: { value: '30' } });
    expect(form.getValues('price')).toEqual([30, 80]);
    fireEvent.change(high(), { target: { value: '70' } });
    expect(form.getValues('price')).toEqual([30, 70]);
    expect(onChange).toHaveBeenLastCalledWith([30, 70]);
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(onSubmit).toHaveBeenCalledWith({ price: [30, 70] });
    act(() => form.reset());
    expect(low()).toHaveValue('20');
    expect(high()).toHaveValue('80');
  });

  it('checks on blur as focus leaves both thumbs, not between them', async () => {
    render(<Probe price={[20, 25]} mode="onBlur" />);
    act(() => low().focus());
    act(() => high().focus());
    // Validation is async, so give an early one time to show its error.
    await act(() => new Promise(resolve => setTimeout(resolve, 20)));
    expect(
      screen.queryByText('Leave at least 10 between')
    ).not.toBeInTheDocument();
    act(() => screen.getByRole('button', { name: 'Save' }).focus());
    expect(
      await screen.findByText('Leave at least 10 between')
    ).toBeInTheDocument();
  });

  it('shows its whole span while the form holds nothing', () => {
    render(<Probe />);
    expect(low()).toHaveValue('10');
    expect(high()).toHaveValue('90');
    expect(form.getValues('price')).toBeUndefined();
    act(() => form.setValue('price', [20, 30]));
    expect(high()).toHaveValue('30');
    act(() => form.setValue('price', null as unknown as [number, number]));
    expect(low()).toHaveValue('10');
    expect(high()).toHaveValue('90');
  });

  it('marks and describes both thumbs with the error, and focuses the low one', async () => {
    const user = userEvent.setup();
    render(<Probe price={[40, 45]} />);
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(low()).toHaveFocus();
    expect(low()).toHaveAttribute('aria-invalid', 'true');
    expect(high()).toHaveAttribute('aria-invalid', 'true');
    expect(low()).toHaveAccessibleDescription('Leave at least 10 between');
    expect(high()).toHaveAccessibleDescription('Leave at least 10 between');
  });
});

describe('FormSlider with bounds', () => {
  it('shows its min while the form holds nothing', () => {
    function Probe() {
      const form = useForm<{ heat?: number }>();
      return (
        <Form form={form} onSubmit={() => {}}>
          <FormSlider name="heat" label="Heat" min={5} max={30} />
        </Form>
      );
    }
    render(<Probe />);
    expect(screen.getByLabelText('Heat')).toHaveValue('5');
  });
});
