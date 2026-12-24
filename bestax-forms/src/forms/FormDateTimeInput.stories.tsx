import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { z } from 'zod';
import { Form } from './Form';
import { FormDateTimeInput } from './FormDateTimeInput';
import { FormSubmit } from './FormSubmit';
import { useForm } from './useForm';

const meta: Meta<typeof FormDateTimeInput> = {
  title: 'Forms/FormDateTimeInput',
  component: FormDateTimeInput,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'A `DateTimeInput` bound to a field of a form, which holds the date and time as one `Date`. It takes every prop `DateTimeInput` takes, less `value` and `defaultValue`, which the form holds, and shows the field’s error as its own `color` and `message`.',
      },
    },
  },
  argTypes: {
    openOnFocus: {
      control: 'boolean',
      description:
        'Opens the popover on focus, which a failed submit gives it, over the error',
    },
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
    min: { control: false, description: 'The earliest date and time it takes' },
    max: { control: false, description: 'The latest date and time it takes' },
    format: {
      control: 'text',
      description: 'How the date and time is written',
    },
  },
};
export default meta;

type Story = StoryObj<typeof FormDateTimeInput>;

const schema = z.object({ starts: z.date('Pick a date and time') });

function BookForm(props: { disabled?: boolean; starts?: Date }) {
  const form = useForm({ schema, defaultValues: { starts: props.starts } });
  return (
    <Form form={form} aria-label="Event" onSubmit={() => {}}>
      <FormDateTimeInput
        name="starts"
        control={form.control}
        label="Starts"
        message="In your own time zone"
        openOnFocus={false}
        disabled={props.disabled}
      />
      <FormSubmit>Save</FormSubmit>
    </Form>
  );
}

/** The form holds one `Date`, in the user’s own time zone. */
export const Default: Story = {
  render: () => <BookForm starts={new Date(2026, 5, 16, 19, 30)} />,
};

/** A field starts empty, and a failed submit shows the error in place of the help text and moves focus to the input. */
export const ErrorAfterSubmit: Story = {
  render: () => <BookForm />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole('combobox', { name: 'Starts' });
    await expect(input).toHaveAccessibleDescription('In your own time zone');
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
    await expect(input).toHaveAttribute('aria-invalid', 'true');
    await expect(input).toHaveAccessibleDescription('Pick a date and time');
    await expect(input).toHaveFocus();
  },
};

/** `disabled` disables the input and leaves the field out of the submitted values. */
export const Disabled: Story = {
  render: () => <BookForm disabled starts={new Date(2026, 5, 16, 19, 30)} />,
};
