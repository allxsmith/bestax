import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { z } from 'zod';
import { Form } from './Form';
import { FormTreeSelect } from './FormTreeSelect';
import { FormSubmit } from './FormSubmit';
import { useForm } from './useForm';

const meta: Meta<typeof FormTreeSelect> = {
  title: 'Forms/FormTreeSelect',
  component: FormTreeSelect,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'A `TreeSelect` bound to a field of a form. The form holds the picked item’s value, or an array of them in the checkbox modes, and the field’s error shows as its own `color` and `message`.',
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
    selectionMode: {
      control: false,
      description: 'One item, or boxes that fill an array',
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

type Story = StoryObj<typeof FormTreeSelect>;

const folders = [
  {
    value: 'docs',
    label: 'Documents',
    children: [
      { value: 'invoices', label: 'Invoices' },
      { value: 'taxes', label: 'Taxes' },
    ],
  },
  { value: 'photos', label: 'Photos' },
];
const schema = z.object({
  folder: z
    .string()
    .nullable()
    .refine(folder => folder !== null, 'Pick a folder'),
});

function MoveForm(props: { disabled?: boolean }) {
  const form = useForm({ schema, defaultValues: { folder: null } });
  return (
    <Form form={form} aria-label="Move" onSubmit={() => {}}>
      <FormTreeSelect
        name="folder"
        control={form.control}
        label="Save to"
        data={folders}
        clearable
        message="You can move it later"
        {...props}
      />
      <FormSubmit>Move</FormSubmit>
    </Form>
  );
}

/** One item from a tree. Submit it empty to see the error. */
export const Default: Story = {
  render: () => <MoveForm />,
};

/** A failed submit shows the field’s error in place of its help text, and moves focus to it. */
export const ErrorAfterSubmit: Story = {
  render: () => <MoveForm />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const control = canvas.getByRole('combobox', { name: 'Save to' });
    await expect(control).toHaveAccessibleDescription('You can move it later');
    await userEvent.click(canvas.getByRole('button', { name: 'Move' }));
    await expect(control).toHaveAttribute('aria-invalid', 'true');
    await expect(control).toHaveAccessibleDescription('Pick a folder');
    await expect(control).toHaveFocus();
  },
};

function BackupForm() {
  const form = useForm({ defaultValues: { folders: ['docs'] } });
  return (
    <Form form={form} aria-label="Backup" onSubmit={() => {}}>
      <FormTreeSelect
        name="folders"
        control={form.control}
        label="Back up"
        data={folders}
        selectionMode="checkbox"
        checkedStrategy="parent"
      />
      <FormSubmit>Save</FormSubmit>
    </Form>
  );
}

/** In the checkbox modes the field holds an array, shaped by `checkedStrategy`. */
export const Checkboxes: Story = {
  render: () => <BackupForm />,
};

/** `disabled` disables the control and leaves the field out of the submitted values. */
export const Disabled: Story = {
  render: () => <MoveForm disabled />,
};
