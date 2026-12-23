import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { z } from 'zod';
import { Form } from './Form';
import { FormInput } from './FormInput';
import { FormSubmit } from './FormSubmit';
import { useForm } from './useForm';

const meta: Meta<typeof FormInput> = {
  title: 'Forms/FormInput',
  component: FormInput,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'An `Input` bound to a field of a form. It takes every prop `Input` takes, less `value` and `defaultValue`, which the form holds, and shows the field’s error as its own `color` and `message`.',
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
    type: { control: 'text', description: 'The `<input>`’s type' },
    placeholder: { control: 'text', description: 'Placeholder text' },
  },
};
export default meta;

type Story = StoryObj<typeof FormInput>;

const schema = z.object({
  name: z.string().min(1, 'Enter your name'),
  email: z.email('Enter an email address'),
});

function SignupForm({
  defaultValues = { name: '', email: '' },
  ...props
}: {
  disabled?: boolean;
  defaultValues?: z.infer<typeof schema>;
}) {
  const form = useForm({ schema, defaultValues });
  return (
    <Form form={form} aria-label="Sign up" onSubmit={() => {}}>
      <FormInput name="name" control={form.control} label="Name" {...props} />
      <FormInput
        name="email"
        control={form.control}
        label="Email"
        type="email"
        message="We only write about your account"
        {...props}
      />
      <FormSubmit>Sign up</FormSubmit>
    </Form>
  );
}

/** Two text fields validated by a zod schema. Submit it empty to see the errors. */
export const Default: Story = {
  render: () => <SignupForm />,
};

/** A failed submit shows each field’s error in place of its help text, and moves focus to the first field with one. */
export const ErrorAfterSubmit: Story = {
  render: () => <SignupForm />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const email = canvas.getByLabelText('Email');
    await expect(email).toHaveAccessibleDescription(
      'We only write about your account'
    );
    await userEvent.click(canvas.getByRole('button', { name: 'Sign up' }));
    const name = canvas.getByLabelText('Name');
    await expect(name).toHaveAttribute('aria-invalid', 'true');
    await expect(name).toHaveAccessibleDescription('Enter your name');
    await expect(email).toHaveAccessibleDescription('Enter an email address');
    await expect(name).toHaveFocus();
  },
};

/** Fixing a field clears its error, and the help text comes back. */
export const Fixed: Story = {
  render: () => <SignupForm />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Sign up' }));
    const email = canvas.getByLabelText('Email');
    await userEvent.type(email, 'ada@example.com');
    await expect(email).not.toHaveAttribute('aria-invalid');
    await expect(email).toHaveAccessibleDescription(
      'We only write about your account'
    );
  },
};

const order = z.object({
  quantity: z.coerce.number<string>().min(1, 'Order at least one'),
});

function NumberForm() {
  const form = useForm({ schema: order, defaultValues: { quantity: '' } });
  return (
    <Form form={form} aria-label="Order" onSubmit={() => {}}>
      <FormInput
        name="quantity"
        control={form.control}
        label="Quantity"
        type="number"
        message="The form holds what’s typed, and the schema makes it a number"
      />
      <FormSubmit>Order</FormSubmit>
    </Form>
  );
}

/** With `type="number"` the form still holds a string, and `z.coerce.number()` turns it into a number for `onSubmit`. */
export const NumberType: Story = {
  render: () => <NumberForm />,
};

/** `disabled` disables the input and leaves the field out of the submitted values. A schema still checks the value it holds. */
export const Disabled: Story = {
  render: () => (
    <SignupForm
      disabled
      defaultValues={{ name: 'Ada Lovelace', email: 'ada@example.com' }}
    />
  ),
};
