import { Radio, RadioCard } from '@allxsmith/bestax-bulma';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { z } from 'zod';
import { Form } from './Form';
import { FormRadios } from './FormRadios';
import { FormSubmit } from './FormSubmit';
import { useForm } from './useForm';

const meta: Meta<typeof FormRadios> = {
  title: 'Forms/FormRadios',
  component: FormRadios,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'A `Radios` group bound to a field of a form. The form holds the picked value, and the field’s error shows as the group’s `message`.',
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
    messageColor: {
      control: 'text',
      description: 'Bulma color for the help text',
    },
    children: {
      control: false,
      description: '`Radio`s or `RadioCard`s, each with a `value`',
    },
    as: {
      control: 'text',
      description: '`fieldset` renders a native `<fieldset>`',
    },
  },
};
export default meta;

type Story = StoryObj<typeof FormRadios>;

const schema = z.object({
  speed: z.string().min(1, 'Pick a shipping speed'),
});

function ShippingForm(props: { disabled?: boolean }) {
  const form = useForm({ schema, defaultValues: { speed: '' } });
  return (
    <Form form={form} aria-label="Shipping" onSubmit={() => {}}>
      <FormRadios
        name="speed"
        control={form.control}
        label="Shipping"
        message="Weekends don’t count"
        {...props}
      >
        <Radio value="standard">Standard</Radio>
        <Radio value="express">Express</Radio>
      </FormRadios>
      <FormSubmit>Continue</FormSubmit>
    </Form>
  );
}

/** Two radios that hold one value. Submit it with nothing picked to see the error. */
export const Default: Story = {
  render: () => <ShippingForm />,
};

/** A failed submit shows the error under the group, and moves focus to its first radio. */
export const ErrorAfterSubmit: Story = {
  render: () => <ShippingForm />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const control = canvas.getByRole('radiogroup', { name: 'Shipping' });
    await expect(control).toHaveAccessibleDescription('Weekends don’t count');
    await userEvent.click(canvas.getByRole('button', { name: 'Continue' }));
    await expect(control).toHaveAttribute('aria-invalid', 'true');
    await expect(control).toHaveAccessibleDescription('Pick a shipping speed');
    await expect(canvas.getByLabelText('Standard')).toHaveFocus();
  },
};

function PlansForm() {
  const form = useForm({ defaultValues: { plan: 'free' } });
  return (
    <Form form={form} aria-label="Plans" onSubmit={() => {}}>
      <FormRadios name="plan" control={form.control} label="Plan">
        <RadioCard value="free" title="Free" description="One project." />
        <RadioCard value="team" title="Team" description="Shared projects." />
      </FormRadios>
      <FormSubmit>Continue</FormSubmit>
    </Form>
  );
}

/** `RadioCard`s go in the group as `Radio`s do. */
export const Cards: Story = {
  render: () => <PlansForm />,
};

/** `disabled` disables the control and leaves the field out of the submitted values. */
export const Disabled: Story = {
  render: () => <ShippingForm disabled />,
};
