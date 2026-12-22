import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { z } from 'zod';
import { Form } from './Form';
import { FormCombobox } from './FormCombobox';
import { FormSubmit } from './FormSubmit';
import { useForm } from './useForm';

const meta: Meta<typeof FormCombobox> = {
  title: 'Forms/FormCombobox',
  component: FormCombobox,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'A `Combobox` given `data` and bound to a field of a form. The form holds the picked value, or an array of them with `multiple`, and the field’s error shows as its `message`.',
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
      description:
        'The items: strings, or `{ value, label?, disabled?, group? }`',
    },
    multiple: {
      control: false,
      description: 'Picks several items: the field holds an array',
    },
    placeholder: {
      control: 'text',
      description: 'The text field’s placeholder',
    },
    empty: {
      control: 'text',
      description: 'What the menu says when nothing matches',
    },
  },
};
export default meta;

type Story = StoryObj<typeof FormCombobox>;

const countries = [
  { value: 'ca', label: 'Canada' },
  { value: 'fr', label: 'France' },
  { value: 'jp', label: 'Japan' },
];
const schema = z.object({
  country: z
    .string()
    .nullable()
    .refine(country => country !== null, 'Pick a country'),
});

function AddressForm(props: { disabled?: boolean }) {
  const form = useForm({ schema, defaultValues: { country: null } });
  return (
    <Form form={form} aria-label="Address" onSubmit={() => {}}>
      <FormCombobox
        name="country"
        control={form.control}
        label="Country"
        data={countries}
        message="Where it ships to"
        {...props}
      />
      <FormSubmit>Save</FormSubmit>
    </Form>
  );
}

/** A list you can type in to narrow. Submit it empty to see the error. */
export const Default: Story = {
  render: () => <AddressForm />,
};

/** A failed submit shows the field’s error in place of its help text, and moves focus to it. */
export const ErrorAfterSubmit: Story = {
  render: () => <AddressForm />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const control = canvas.getByRole('combobox', { name: 'Country' });
    await expect(control).toHaveAccessibleDescription('Where it ships to');
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
    await expect(control).toHaveAttribute('aria-invalid', 'true');
    await expect(control).toHaveAccessibleDescription('Pick a country');
    await expect(control).toHaveFocus();
  },
};

function ReviewersForm() {
  const form = useForm({ defaultValues: { reviewers: ['Ada', 'Grace'] } });
  return (
    <Form form={form} aria-label="Reviewers" onSubmit={() => {}}>
      <FormCombobox
        name="reviewers"
        control={form.control}
        label="Reviewers"
        data={['Ada', 'Grace', 'Linus', 'Margaret']}
        multiple
      />
      <FormSubmit>Request review</FormSubmit>
    </Form>
  );
}

/** With `multiple` the field holds an array, and the picks show as tags. */
export const Multiple: Story = {
  render: () => <ReviewersForm />,
};

/** `disabled` disables the control and leaves the field out of the submitted values. */
export const Disabled: Story = {
  render: () => <AddressForm disabled />,
};
