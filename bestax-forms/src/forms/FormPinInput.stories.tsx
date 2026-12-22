import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { z } from 'zod';
import { Form } from './Form';
import { FormPinInput } from './FormPinInput';
import { FormSubmit } from './FormSubmit';
import { useForm } from './useForm';

const meta: Meta<typeof FormPinInput> = {
  title: 'Forms/FormPinInput',
  component: FormPinInput,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'A `PinInput` bound to a field of a form. It takes every prop `PinInput` takes, less `value` and `defaultValue`, which the form holds, and shows the field’s error as its own `color` and `message`.',
      },
    },
  },
  argTypes: {
    name: {
      control: false,
      description: 'The field’s name in the form’s values',
    },
    control: {
      control: false,
      description:
        'The form’s `control`: types `name`, and is needed outside a `Form`',
    },
    rules: {
      control: false,
      description:
        'React Hook Form’s validation rules, for a form with no schema',
    },
    defaultValue: {
      control: false,
      description:
        'The field’s default value, when the form’s `defaultValues` has none',
    },
    shouldUnregister: {
      control: 'boolean',
      description: 'Drops the field’s value when the control unmounts',
    },
    disabled: {
      control: 'boolean',
      description:
        'Disables the input and leaves the field out of the submitted values',
    },
    label: { control: 'text', description: 'The field’s label' },
    message: {
      control: 'text',
      description: 'Help text, shown while the field has no error',
    },
    length: {
      control: 'number',
      description: 'How many characters the code has',
    },
  },
};
export default meta;

type Story = StoryObj<typeof FormPinInput>;

const schema = z.object({
  code: z.string().length(6, 'Enter all six digits'),
});

function VerifyForm(props: { disabled?: boolean; defaultCode?: string }) {
  const form = useForm({
    schema,
    defaultValues: { code: props.defaultCode ?? '' },
  });
  return (
    <Form form={form} aria-label="Verify" onSubmit={() => {}}>
      <FormPinInput
        name="code"
        control={form.control}
        label="Verification code"
        message="We sent it to your phone"
        disabled={props.disabled}
      />
      <FormSubmit>Verify</FormSubmit>
    </Form>
  );
}

/** A six-digit code, checked for its length by a zod schema. */
export const Default: Story = {
  render: () => <VerifyForm />,
};

/** Submitting a partial code shows the error in place of the help text, and moves focus back to the code. */
export const ErrorAfterSubmit: Story = {
  render: () => <VerifyForm />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const code = canvas.getByLabelText('Verification code');
    await userEvent.type(code, '123');
    await userEvent.click(canvas.getByRole('button', { name: 'Verify' }));
    await expect(code).toHaveAttribute('aria-invalid', 'true');
    await expect(code).toHaveAccessibleDescription('Enter all six digits');
    await expect(code).toHaveFocus();
  },
};

/** The form’s default value fills the boxes. */
export const WithDefaultValue: Story = {
  render: () => <VerifyForm defaultCode="042817" />,
};

/** `disabled` disables the input and leaves the field out of the submitted values. */
export const Disabled: Story = {
  render: () => <VerifyForm disabled defaultCode="0428" />,
};
