import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { z } from 'zod';
import { Form } from './Form';
import { FormColorInput } from './FormColorInput';
import { FormSubmit } from './FormSubmit';
import { useForm } from './useForm';

const meta: Meta<typeof FormColorInput> = {
  title: 'Forms/FormColorInput',
  component: FormColorInput,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'A `ColorInput` bound to a field of a form, which holds the color as a string. It takes every prop `ColorInput` takes, less `value` and `defaultValue`, which the form holds, and shows the field’s error as its own `color` and `message`.',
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
    format: {
      control: 'select',
      options: ['hsl', 'hex', 'rgb'],
      description: 'How the string in the form is written',
    },
    alpha: { control: 'boolean', description: 'Adds an alpha slider' },
  },
};
export default meta;

type Story = StoryObj<typeof FormColorInput>;

const schema = z.object({
  accent: z.string().min(1, 'Pick an accent color'),
});

function ThemeForm(props: { disabled?: boolean; accent?: string }) {
  const form = useForm({
    schema,
    defaultValues: { accent: props.accent ?? '' },
  });
  return (
    <Form form={form} aria-label="Theme" onSubmit={() => {}}>
      <FormColorInput
        name="accent"
        control={form.control}
        label="Accent color"
        format="hex"
        message="For buttons and links"
        disabled={props.disabled}
      />
      <FormSubmit>Save</FormSubmit>
    </Form>
  );
}

/** The form holds the color as a string, in the `format` asked for. */
export const Default: Story = {
  render: () => <ThemeForm accent="#00d1b2" />,
};

/** A field starts empty, and a failed submit shows the error in place of the help text and moves focus to the input. */
export const ErrorAfterSubmit: Story = {
  render: () => <ThemeForm />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const accent = canvas.getByRole('combobox', { name: 'Accent color' });
    await expect(accent).toHaveAccessibleDescription('For buttons and links');
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
    await expect(accent).toHaveAttribute('aria-invalid', 'true');
    await expect(accent).toHaveAccessibleDescription('Pick an accent color');
    await expect(accent).toHaveFocus();
  },
};

/** `disabled` disables the input and leaves the field out of the submitted values. */
export const Disabled: Story = {
  render: () => <ThemeForm disabled accent="#00d1b2" />,
};
