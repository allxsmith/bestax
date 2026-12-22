import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Fieldset } from '@allxsmith/bestax-bulma';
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

  it("keeps a `disabled={false}` of the control's own over the Fieldset", async () => {
    const user = userEvent.setup();
    render(<Probe fieldset disabled={false} />);
    await user.click(screen.getByRole('button', { name: 'Save' }));
    // The form still holds the field to its rules.
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
