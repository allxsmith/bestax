import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { z } from 'zod';
import { Form } from './Form';
import { FormColorPicker } from './FormColorPicker';
import { FormSubmit } from './FormSubmit';
import { useForm } from './useForm';

const meta: Meta<typeof FormColorPicker> = {
  title: 'Forms/FormColorPicker',
  component: FormColorPicker,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'A `ColorPicker` bound to a field of a form, which holds the color as a string. It takes every prop `ColorPicker` takes, less `value` and `defaultValue`, which the form holds, and shows the field’s error as its own `message`.',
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

type Story = StoryObj<typeof FormColorPicker>;

const schema = z.object({
  accent: z.string().refine(color => color !== '#ffffff', {
    error: 'White text needs a darker color than white',
  }),
});

function ThemeForm(props: { disabled?: boolean; accent: string }) {
  const form = useForm({ schema, defaultValues: { accent: props.accent } });
  return (
    <Form form={form} aria-label="Theme" onSubmit={() => {}}>
      <FormColorPicker
        name="accent"
        control={form.control}
        label="Accent color"
        format="hex"
        message="Behind white text"
        disabled={props.disabled}
      />
      <FormSubmit>Save</FormSubmit>
    </Form>
  );
}

/** A picker always shows a color, so the form gives the field one to start with. */
export const Default: Story = {
  render: () => <ThemeForm accent="#00d1b2" />,
};

/** A failed submit shows the error in place of the help text, and moves focus into the picker. */
export const ErrorAfterSubmit: Story = {
  render: () => <ThemeForm accent="#ffffff" />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const picker = canvas.getByRole('group', { name: 'Accent color' });
    await expect(picker).toHaveAccessibleDescription('Behind white text');
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
    await expect(picker).toHaveAttribute('aria-invalid', 'true');
    await expect(picker).toHaveAccessibleDescription(
      'White text needs a darker color than white'
    );
    await expect(picker).toContainElement(
      document.activeElement as HTMLElement
    );
  },
};

/** `disabled` disables every part of the picker and leaves the field out of the submitted values. */
export const Disabled: Story = {
  render: () => <ThemeForm disabled accent="#00d1b2" />,
};
