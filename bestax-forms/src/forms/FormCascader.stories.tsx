import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { z } from 'zod';
import { Form } from './Form';
import { FormCascader } from './FormCascader';
import { FormSubmit } from './FormSubmit';
import { useForm } from './useForm';

const meta: Meta<typeof FormCascader> = {
  title: 'Forms/FormCascader',
  component: FormCascader,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'A `Cascader` bound to a field of a form. The form holds the picked item’s value, and the field’s error shows as its own `color` and `message`.',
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
    message: {
      control: 'text',
      description: 'Help text, shown while the field has no error',
    },
    label: { control: 'text', description: 'The field’s label' },
    data: {
      control: false,
      description: 'The tree, as nodes nested through `children`',
    },
    clearable: {
      control: 'boolean',
      description: 'Shows a clear button, which sets the field to `null`',
    },
    placeholder: {
      control: 'text',
      description: 'What the field shows while nothing is picked',
    },
  },
};
export default meta;

type Story = StoryObj<typeof FormCascader>;

const places = [
  {
    value: 'germany',
    label: 'Germany',
    children: [
      { value: 'berlin', label: 'Berlin' },
      { value: 'hamburg', label: 'Hamburg' },
    ],
  },
  {
    value: 'japan',
    label: 'Japan',
    children: [{ value: 'kyoto', label: 'Kyoto' }],
  },
];
const schema = z.object({
  city: z
    .string()
    .nullable()
    .refine(city => city !== null, 'Pick a city'),
});

function OfficeForm(props: { disabled?: boolean }) {
  const form = useForm({ schema, defaultValues: { city: null } });
  return (
    <Form form={form} aria-label="Office" onSubmit={() => {}}>
      <FormCascader
        name="city"
        control={form.control}
        label="City"
        data={places}
        clearable
        message="The one nearest you"
        {...props}
      />
      <FormSubmit>Save</FormSubmit>
    </Form>
  );
}

/** One item from nested columns. Submit it empty to see the error. */
export const Default: Story = {
  render: () => <OfficeForm />,
};

/** A failed submit shows the field’s error in place of its help text, and moves focus to it. */
export const ErrorAfterSubmit: Story = {
  render: () => <OfficeForm />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const control = canvas.getByRole('combobox', { name: 'City' });
    await expect(control).toHaveAccessibleDescription('The one nearest you');
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
    await expect(control).toHaveAttribute('aria-invalid', 'true');
    await expect(control).toHaveAccessibleDescription('Pick a city');
    await expect(control).toHaveFocus();
  },
};

/** `disabled` disables the control and leaves the field out of the submitted values. */
export const Disabled: Story = {
  render: () => <OfficeForm disabled />,
};
