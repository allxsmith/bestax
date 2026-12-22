import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { z } from 'zod';
import { Form } from './Form';
import { FormSelect } from './FormSelect';
import { FormSubmit } from './FormSubmit';
import { useForm } from './useForm';

const meta: Meta<typeof FormSelect> = {
  title: 'Forms/FormSelect',
  component: FormSelect,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'A `Select` bound to a field of a form. The form holds the picked option’s value, or an array of them with `multiple`, and the field’s error shows as the select’s own `color` and `message`.',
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
    multiple: {
      control: false,
      description: 'Picks several options: the field holds an array',
    },
    children: { control: false, description: '`<option>` elements' },
  },
};
export default meta;

type Story = StoryObj<typeof FormSelect>;

const schema = z.object({ plan: z.string().min(1, 'Pick a plan') });

function PlanForm(props: { disabled?: boolean }) {
  const form = useForm({ schema, defaultValues: { plan: '' } });
  return (
    <Form form={form} aria-label="Plan" onSubmit={() => {}}>
      <FormSelect
        name="plan"
        control={form.control}
        label="Plan"
        message="You can change it later"
        {...props}
      >
        <option value="">Pick a plan</option>
        <option value="free">Free</option>
        <option value="team">Team</option>
      </FormSelect>
      <FormSubmit>Continue</FormSubmit>
    </Form>
  );
}

/** A select that starts on its empty option. Submit it to see the error. */
export const Default: Story = {
  render: () => <PlanForm />,
};

/** A failed submit shows the field’s error in place of its help text, and moves focus to it. */
export const ErrorAfterSubmit: Story = {
  render: () => <PlanForm />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const control = canvas.getByRole('combobox', { name: 'Plan' });
    await expect(control).toHaveAccessibleDescription(
      'You can change it later'
    );
    await userEvent.click(canvas.getByRole('button', { name: 'Continue' }));
    await expect(control).toHaveAttribute('aria-invalid', 'true');
    await expect(control).toHaveAccessibleDescription('Pick a plan');
    await expect(control).toHaveFocus();
  },
};

const week = z.object({ days: z.array(z.string()).min(1, 'Pick a day') });

function DaysForm() {
  const form = useForm({ schema: week, defaultValues: { days: ['sat'] } });
  return (
    <Form form={form} aria-label="Days" onSubmit={() => {}}>
      <FormSelect
        name="days"
        control={form.control}
        label="Open on"
        multiple
        multipleSize={3}
      >
        <option value="fri">Friday</option>
        <option value="sat">Saturday</option>
        <option value="sun">Sunday</option>
      </FormSelect>
      <FormSubmit>Save</FormSubmit>
    </Form>
  );
}

/** With `multiple` the field holds an array of every selected value. */
export const Multiple: Story = {
  render: () => <DaysForm />,
};

/** `disabled` disables the control and leaves the field out of the submitted values. */
export const Disabled: Story = {
  render: () => <PlanForm disabled />,
};
