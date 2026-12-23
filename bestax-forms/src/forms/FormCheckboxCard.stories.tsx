import { Field } from '@allxsmith/bestax-bulma';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { z } from 'zod';
import { Form } from './Form';
import { FormCheckboxCard } from './FormCheckboxCard';
import { FormSubmit } from './FormSubmit';
import { useForm } from './useForm';

const meta: Meta<typeof FormCheckboxCard> = {
  title: 'Forms/FormCheckboxCard',
  component: FormCheckboxCard,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'A `CheckboxCard` bound to a field of a form. The form holds a boolean, and the field’s error shows under the card and is read after the card’s description.',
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
    messageColor: {
      control: 'text',
      description: 'Bulma color for the help text',
    },
    title: {
      control: 'text',
      description: 'What the option is, which names the checkbox',
    },
    description: {
      control: 'text',
      description: 'A line or two about the option',
    },
    hasIndicator: {
      control: 'boolean',
      description: 'Shows the checkbox at the start of the card',
    },
    color: { control: 'text', description: 'The card’s color' },
  },
};
export default meta;

type Story = StoryObj<typeof FormCheckboxCard>;

const schema = z.object({
  backups: z.boolean().refine(on => on, 'This plan needs backups'),
});

function PlanForm(props: { disabled?: boolean }) {
  const form = useForm({ schema, defaultValues: { backups: false } });
  return (
    <Form form={form} aria-label="Plan" onSubmit={() => {}}>
      <Field>
        <FormCheckboxCard
          name="backups"
          control={form.control}
          title="Daily backups"
          description="Kept for 30 days."
          {...props}
        />
      </Field>
      <FormSubmit>Order</FormSubmit>
    </Form>
  );
}

/** A card this plan needs checked. Submit it unchecked to see the error. */
export const Default: Story = {
  render: () => <PlanForm />,
};

/** A failed submit shows the error under the card, reads it after the card’s own description, and moves focus to the card. */
export const ErrorAfterSubmit: Story = {
  render: () => <PlanForm />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const control = canvas.getByRole('checkbox', { name: 'Daily backups' });
    await expect(control).toHaveAccessibleDescription('Kept for 30 days.');
    await userEvent.click(canvas.getByRole('button', { name: 'Order' }));
    await expect(control).toHaveAttribute('aria-invalid', 'true');
    await expect(control).toHaveAccessibleDescription(
      'Kept for 30 days. This plan needs backups'
    );
    await expect(control).toHaveFocus();
  },
};

/** `disabled` disables the control and leaves the field out of the submitted values. */
export const Disabled: Story = {
  render: () => <PlanForm disabled />,
};
