import type React from 'react';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { UseFormReturn } from 'react-hook-form';
import { z } from 'zod';
import { Form } from '../Form';
import { FormAutocomplete } from '../FormAutocomplete';
import { useForm } from '../useForm';
import { describeBoundControl } from './boundControl';

const fruit = ['Apple', 'Apricot', 'Pear'] as const;
const data = [...fruit];

describeBoundControl({
  title: 'FormAutocomplete',
  render: props => <FormAutocomplete name="field" data={data} {...props} />,
  empty: '',
  sample: 'Ap',
  changed: 'Apr',
  change: (user, control) => user.type(control, 'r'),
  // Its change handler is `onInput`, tested below.
  // The label names the open list too, so the input is found by its role.
  control: label => screen.getByRole('combobox', { name: label }),
  className: 'input',
});

describe('FormAutocomplete', () => {
  const schema = z.object({
    fruit: z.enum(fruit, 'Pick a fruit from the list'),
  });
  type Values = z.input<typeof schema>;
  let form!: UseFormReturn<Values, unknown, z.output<typeof schema>>;

  function Probe(props: {
    onInput?: (text: string) => void;
    onChange?: React.FormEventHandler<HTMLDivElement>;
    onSelect?: (item: unknown) => void;
    onSubmit?: (values: unknown) => void;
  }) {
    // The field starts as text that isn't a fruit yet.
    const made = useForm({
      schema,
      defaultValues: { fruit: '' as Values['fruit'] },
    });
    form = made;
    const { onSubmit, ...rest } = props;
    return (
      <Form form={made} onSubmit={values => onSubmit?.(values)}>
        <FormAutocomplete
          name="fruit"
          control={made.control}
          label="Fruit"
          data={data}
          clearable
          {...rest}
        />
        <button type="submit">Save</button>
      </Form>
    );
  }

  it('holds what is typed, then the suggestion that is picked', async () => {
    const user = userEvent.setup();
    const onInput = vi.fn();
    const onSelect = vi.fn();
    render(<Probe onInput={onInput} onSelect={onSelect} />);
    const input = screen.getByRole('combobox', { name: 'Fruit' });
    await user.type(input, 'apr');
    expect(form.getValues('fruit')).toBe('apr');
    expect(onInput).toHaveBeenLastCalledWith('apr');

    await user.click(screen.getByRole('option', { name: 'Apricot' }));
    expect(form.getValues('fruit')).toBe('Apricot');
    expect(input).toHaveValue('Apricot');
    expect(onInput).toHaveBeenLastCalledWith('Apricot');
    expect(onSelect).toHaveBeenLastCalledWith('Apricot');
    // A pick with the mouse keeps focus in the input, so it isn't a blur.
    expect(input).toHaveFocus();
    expect(form.getFieldState('fruit').isTouched).toBe(false);
  });

  it('empties the field from the clear button', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<Probe onSelect={onSelect} />);
    const input = screen.getByRole('combobox', { name: 'Fruit' });
    await user.type(input, 'Pear');
    await user.click(screen.getByRole('button', { name: /clear/i }));
    expect(form.getValues('fruit')).toBe('');
    expect(input).toHaveValue('');
    expect(onSelect).toHaveBeenLastCalledWith(null);
    // Moving to the button isn't leaving the control, and leaving it is.
    expect(form.getFieldState('fruit').isTouched).toBe(false);
    act(() => screen.getByRole('button', { name: 'Save' }).focus());
    expect(form.getFieldState('fruit').isTouched).toBe(true);
  });

  it("leaves onChange the DOM event it is on Autocomplete, which the form doesn't read", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Probe onChange={onChange} />);
    await user.type(screen.getByRole('combobox', { name: 'Fruit' }), 'P');
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0][0].target).toBe(
      screen.getByRole('combobox', { name: 'Fruit' })
    );
    // The form holds the text, not the event `onChange` got.
    expect(form.getValues('fruit')).toBe('P');
  });

  it('validates the text against the schema', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<Probe onSubmit={onSubmit} />);
    const input = screen.getByRole('combobox', { name: 'Fruit' });
    await user.type(input, 'Plum');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('Pick a fruit from the list');
    expect(onSubmit).not.toHaveBeenCalled();
    await user.clear(input);
    await user.type(input, 'Pear');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(onSubmit).toHaveBeenCalledWith({ fruit: 'Pear' });
  });
});
