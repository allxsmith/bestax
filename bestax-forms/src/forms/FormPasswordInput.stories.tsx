import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { z } from 'zod';
import { Form } from './Form';
import { FormPasswordInput } from './FormPasswordInput';
import { FormSubmit } from './FormSubmit';
import { useForm } from './useForm';

const meta: Meta<typeof FormPasswordInput> = {
  title: 'Forms/FormPasswordInput',
  component: FormPasswordInput,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'A `PasswordInput` bound to a field of a form. It takes every prop `PasswordInput` takes, less `value` and `defaultValue`, which the form holds, and shows the field’s error as its own `color` and `message`.',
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
        'Disables the control and leaves the field out of the submitted values',
    },
    label: { control: 'text', description: 'The field’s label' },
    message: {
      control: 'text',
      description: 'Help text, shown while the field has no error',
    },
    variant: {
      control: 'inline-radio',
      options: ['icon', 'text'],
      description: 'Whether the toggle is an icon or the words Show and Hide',
    },
  },
};
export default meta;

type Story = StoryObj<typeof FormPasswordInput>;

const schema = z
  .object({
    password: z.string().min(8, 'Use at least 8 characters'),
    confirm: z.string().min(1, 'Type the password again'),
  })
  .refine(values => values.password === values.confirm, {
    message: 'The passwords don’t match',
    path: ['confirm'],
  });

function PasswordForm(props: { disabled?: boolean; password?: string }) {
  const { password = '' } = props;
  const form = useForm({
    schema,
    defaultValues: { password, confirm: password },
  });
  return (
    <Form form={form} aria-label="Change password" onSubmit={() => {}}>
      <FormPasswordInput
        name="password"
        control={form.control}
        label="New password"
        message="At least 8 characters"
        autoComplete="new-password"
        disabled={props.disabled}
      />
      <FormPasswordInput
        name="confirm"
        control={form.control}
        label="Confirm password"
        autoComplete="new-password"
        disabled={props.disabled}
      />
      <FormSubmit>Save</FormSubmit>
    </Form>
  );
}

/** A new password and its confirmation. The schema checks that the two match. */
export const Default: Story = {
  render: () => <PasswordForm />,
};

/** A failed submit shows each field’s error and moves focus to the first field with one. */
export const ErrorAfterSubmit: Story = {
  render: () => <PasswordForm />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const password = canvas.getByLabelText('New password');
    await userEvent.type(password, 'short');
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
    await expect(password).toHaveAttribute('aria-invalid', 'true');
    await expect(password).toHaveAccessibleDescription(
      'Use at least 8 characters'
    );
    await expect(password).toHaveFocus();
  },
};

/** The schema puts a mismatch on the confirmation, through `path`. */
export const Mismatch: Story = {
  render: () => <PasswordForm />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(
      canvas.getByLabelText('New password'),
      'correct horse'
    );
    const confirm = canvas.getByLabelText('Confirm password');
    await userEvent.type(confirm, 'correct house');
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
    await expect(confirm).toHaveAccessibleDescription(
      'The passwords don’t match'
    );
  },
};

/** `disabled` disables the inputs and leaves the fields out of the submitted values. A schema still checks the values they hold. */
export const Disabled: Story = {
  render: () => <PasswordForm disabled password="correct horse" />,
};
