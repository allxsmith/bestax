import type React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Checkbox } from '@allxsmith/bestax-bulma';
import { z } from 'zod';
import { Form } from '../Form';
import { FormCheckbox } from '../FormCheckbox';
import { useForm } from '../useForm';
import { describeBoundControl } from './boundControl';

describeBoundControl({
  title: 'FormCheckbox',
  render: ({ label, ...props }) => (
    <FormCheckbox name="field" {...props}>
      {label as string}
    </FormCheckbox>
  ),
  empty: false,
  sample: true,
  changed: false,
  change: (user, control) => user.click(control),
  shown: control => (control as HTMLInputElement).checked,
  className: 'checkbox',
  styled: control => control.closest('label')!,
});

describe('FormCheckbox', () => {
  const schema = z.object({
    terms: z.boolean().refine(agreed => agreed, 'Accept the terms'),
  });

  function Probe({
    onSubmit,
    ...props
  }: {
    onSubmit?: (values: unknown) => void;
    onChange?: React.ChangeEventHandler<HTMLInputElement>;
    value?: string;
    'aria-describedby'?: string;
  }) {
    const form = useForm({ schema, defaultValues: { terms: false } });
    return (
      <Form form={form} onSubmit={values => onSubmit?.(values)}>
        <FormCheckbox name="terms" control={form.control} {...props}>
          I accept
        </FormCheckbox>
        <p id="note">Read them first</p>
        <button type="submit">Join</button>
      </Form>
    );
  }

  it('holds a boolean, whatever `value` a native post would send', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    const onChange = vi.fn();
    render(<Probe onSubmit={onSubmit} onChange={onChange} value="yes" />);
    const box = screen.getByLabelText('I accept');
    expect(box).toHaveAttribute('value', 'yes');
    await user.click(screen.getByRole('button', { name: 'Join' }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(box).toHaveFocus();

    await user.click(box);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0][0].target).toBe(box);
    expect(box).toBeChecked();
    await user.click(screen.getByRole('button', { name: 'Join' }));
    expect(onSubmit).toHaveBeenCalledWith({ terms: true });
  });

  it('leaves `value` as a plain Checkbox has it when it is given none', () => {
    render(
      <>
        <Probe />
        <Checkbox>Plain</Checkbox>
      </>
    );
    // React 18 writes `value=""` for a plain Checkbox (#3035), and React 19
    // nothing. Once that's fixed, this can ask for no attribute at all.
    expect(screen.getByLabelText('I accept').getAttribute('value')).toBe(
      screen.getByLabelText('Plain').getAttribute('value')
    );
  });

  it("reads the caller's own description before the error", async () => {
    const user = userEvent.setup();
    render(<Probe aria-describedby="note" />);
    const box = screen.getByLabelText('I accept');
    expect(box).toHaveAccessibleDescription('Read them first');
    await user.click(screen.getByRole('button', { name: 'Join' }));
    expect(box).toHaveAccessibleDescription('Read them first Accept the terms');
  });
});
