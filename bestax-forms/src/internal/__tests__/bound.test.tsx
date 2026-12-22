import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Fieldset } from '@allxsmith/bestax-bulma';
import { z } from 'zod';
import { Form } from '../../forms/Form';
import { FormInput } from '../../forms/FormInput';
import { useForm } from '../../forms/useForm';

// What `useBoundControl` does that the shared suite in
// `forms/__tests__/boundControl.tsx` doesn't run for every control.
describe('useBoundControl, in a disabled Fieldset', () => {
  const onSubmit = vi.fn();
  const required = { required: 'Enter it' };

  function Probe({
    fieldset,
    disabled,
  }: {
    fieldset: boolean;
    disabled?: boolean;
  }) {
    const form = useForm({ defaultValues: { vat: '', note: 'kept' } });
    return (
      <Form form={form} onSubmit={values => onSubmit(values)}>
        <Fieldset legend="Company" disabled={fieldset}>
          <FormInput
            name="vat"
            label="VAT number"
            rules={required}
            disabled={disabled}
          />
        </Fieldset>
        <FormInput name="note" label="Note" />
        <button type="submit">Save</button>
      </Form>
    );
  }

  beforeEach(() => onSubmit.mockClear());

  it("doesn't validate or submit a field its Fieldset disables", async () => {
    const user = userEvent.setup();
    render(<Probe fieldset />);
    expect(screen.getByLabelText('VAT number')).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(onSubmit).toHaveBeenCalledWith({ vat: undefined, note: 'kept' });
  });

  it('validates it once the Fieldset is enabled', async () => {
    const user = userEvent.setup();
    render(<Probe fieldset={false} />);
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByLabelText('VAT number')).toHaveAccessibleDescription(
      'Enter it'
    );
  });

  it("lets a disabled Fieldset win over the control's own `disabled={false}`", async () => {
    const user = userEvent.setup();
    render(<Probe fieldset disabled={false} />);
    await user.click(screen.getByRole('button', { name: 'Save' }));
    // The browser disables the control whatever the prop says, so the form
    // skips its rules too.
    expect(onSubmit).toHaveBeenCalledWith({ vat: undefined, note: 'kept' });
  });

  // React Hook Form skips a disabled field's `rules`. A schema still checks
  // the whole form, the disabled field included, and the submitted values
  // leave the field out.
  it('leaves a schema to accept a disabled field as it stands', async () => {
    const user = userEvent.setup();
    const strict = z.object({ vat: z.string().min(1, 'Enter it') });
    const loose = z.object({ vat: z.string().optional() });
    function WithSchema({ optional }: { optional: boolean }) {
      const form = useForm({
        schema: optional ? loose : strict,
        defaultValues: { vat: '' },
      });
      return (
        <Form form={form} onSubmit={values => onSubmit(values)}>
          <Fieldset legend="Company" disabled>
            <FormInput name="vat" label="VAT number" />
          </Fieldset>
          <button type="submit">Save</button>
        </Form>
      );
    }
    const { unmount } = render(<WithSchema optional={false} />);
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(onSubmit).not.toHaveBeenCalled();
    unmount();

    render(<WithSchema optional />);
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit.mock.calls[0][0]).toEqual({});
  });
});
