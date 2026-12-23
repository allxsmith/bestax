import { Field } from '@allxsmith/bestax-bulma';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { z } from 'zod';
import { Form } from './Form';
import { FormSwitch } from './FormSwitch';
import { FormSubmit } from './FormSubmit';
import { useForm } from './useForm';

const meta: Meta<typeof FormSwitch> = {
  title: 'Forms/FormSwitch',
  component: FormSwitch,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'A `Switch` bound to a field of a form. The form holds a boolean, and the field’s error shows under the switch, which it describes.',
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
    children: { control: 'text', description: 'The switch’s label' },
    color: { control: 'text', description: 'The switch’s color' },
    isRounded: { control: 'boolean', description: 'Rounds the switch' },
    value: {
      control: 'text',
      description:
        'What a native post sends for a switch that’s on. The form never reads it',
    },
  },
};
export default meta;

type Story = StoryObj<typeof FormSwitch>;

const schema = z.object({
  backups: z.boolean().refine(on => on, 'This plan needs backups on'),
});

function BackupsForm(props: { disabled?: boolean }) {
  const form = useForm({ schema, defaultValues: { backups: false } });
  return (
    <Form form={form} aria-label="Backups" onSubmit={() => {}}>
      <Field>
        <FormSwitch
          name="backups"
          control={form.control}
          message="Kept for 30 days"
          {...props}
        >
          Daily backups
        </FormSwitch>
      </Field>
      <FormSubmit>Save</FormSubmit>
    </Form>
  );
}

/** A switch this plan needs on, with help text under it. Submit it off to see the error. */
export const Default: Story = {
  render: () => <BackupsForm />,
};

/** A failed submit shows the field’s error in place of its help text, and moves focus to it. */
export const ErrorAfterSubmit: Story = {
  render: () => <BackupsForm />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const control = canvas.getByLabelText('Daily backups');
    await expect(control).toHaveAccessibleDescription('Kept for 30 days');
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
    await expect(control).toHaveAttribute('aria-invalid', 'true');
    await expect(control).toHaveAccessibleDescription(
      'This plan needs backups on'
    );
    await expect(control).toHaveFocus();
  },
};

/** `disabled` disables the control and leaves the field out of the submitted values. */
export const Disabled: Story = {
  render: () => <BackupsForm disabled />,
};
