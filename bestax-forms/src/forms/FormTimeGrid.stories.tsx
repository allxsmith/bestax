import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { z } from 'zod';
import { Form } from './Form';
import { FormSubmit } from './FormSubmit';
import { FormTimeGrid } from './FormTimeGrid';
import { useForm } from './useForm';

const meta: Meta<typeof FormTimeGrid> = {
  title: 'Forms/FormTimeGrid',
  component: FormTimeGrid,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'A `TimeGrid` bound to a field of a form, which holds a `Date` whose time of day is the slot picked. It takes every prop `TimeGrid` takes, less `value` and `defaultValue`, which the form holds, and shows the field’s error as its own `color` and `message`.',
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
    min: { control: 'text', description: 'The first slot, as `HH:mm`' },
    max: { control: 'text', description: 'The latest time a slot can be' },
    step: { control: 'number', description: 'Minutes between the slots' },
    data: { control: false, description: 'The slots, in place of a range' },
    unselectableTimes: {
      control: false,
      description: 'Says which times can’t be picked',
    },
    allowDeselect: {
      control: 'boolean',
      description: 'Lets the picked slot be cleared, which gives `null`',
    },
  },
};
export default meta;

type Story = StoryObj<typeof FormTimeGrid>;

const schema = z.object({ at: z.date('Pick a time') });

function BookForm(props: { disabled?: boolean; at?: Date }) {
  const form = useForm({ schema, defaultValues: { at: props.at } });
  return (
    <Form form={form} aria-label="Table" onSubmit={() => {}}>
      <FormTimeGrid
        name="at"
        control={form.control}
        label="Time"
        message="The kitchen closes at ten"
        min="18:00"
        max="21:30"
        disabled={props.disabled}
      />
      <FormSubmit>Book</FormSubmit>
    </Form>
  );
}

/** The form holds a `Date`, of which only the time of day was picked. */
export const Default: Story = {
  render: () => <BookForm at={new Date(2026, 5, 16, 19, 30)} />,
};

/** A field starts empty, and a failed submit shows the error in place of the help text and moves focus to the first slot. */
export const ErrorAfterSubmit: Story = {
  render: () => <BookForm />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const grid = canvas.getByRole('radiogroup', { name: 'Time' });
    await expect(grid).toHaveAccessibleDescription('The kitchen closes at ten');
    await userEvent.click(canvas.getByRole('button', { name: 'Book' }));
    await expect(grid).toHaveAttribute('aria-invalid', 'true');
    await expect(grid).toHaveAccessibleDescription('Pick a time');
    await expect(canvas.getByRole('radio', { name: '18:00' })).toHaveFocus();
  },
};

/** `disabled` disables every slot and leaves the field out of the submitted values. */
export const Disabled: Story = {
  render: () => <BookForm disabled at={new Date(2026, 5, 16, 19, 30)} />,
};
