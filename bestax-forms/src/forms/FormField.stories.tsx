import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { Input, Numberinput, Rate, Slider } from '@allxsmith/bestax-bulma';
import { z } from 'zod';
import { Form } from './Form';
import { FormField } from './FormField';
import { FormSubmit } from './FormSubmit';
import { useForm } from './useForm';

const meta: Meta<typeof FormField> = {
  title: 'Forms/FormField',
  component: FormField,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Binds one field of a form to any form control. Its `render` gets `field`, props to spread on a bestax control: the value, the change and blur handlers, the ref, and the field’s error as `color="danger"`, `aria-invalid` and `message` while there is one.',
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
        'The form’s `control`: types `name` and the value, and is needed outside a `Form`',
    },
    render: {
      control: false,
      description:
        'Renders the control from `field`, `fieldState` and `formState`',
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
  },
};
export default meta;

type Story = StoryObj<typeof FormField>;

const schema = z.object({
  email: z.email('Enter an email address'),
});

function EmailForm() {
  const form = useForm({
    schema,
    defaultValues: { email: '' },
    mode: 'onTouched',
  });
  return (
    <Form form={form} aria-label="Newsletter" onSubmit={() => {}}>
      <FormField
        name="email"
        control={form.control}
        render={({ field }) => (
          <Input
            label="Email"
            type="email"
            message="One letter a month"
            {...field}
          />
        )}
      />
      <FormSubmit>Subscribe</FormSubmit>
    </Form>
  );
}

/** A text input with help text. Leave it with a bad address and the error takes the help text’s place. */
export const Default: Story = {
  render: () => <EmailForm />,
};

/** The error shows in place of the help text, and the help text comes back once the value is valid. */
export const ErrorThenFixed: Story = {
  render: () => <EmailForm />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const email = canvas.getByLabelText('Email');
    await expect(email).toHaveAccessibleDescription('One letter a month');
    await userEvent.type(email, 'nope');
    await userEvent.tab();
    await expect(email).toHaveAttribute('aria-invalid', 'true');
    await expect(email).toHaveAccessibleDescription('Enter an email address');
    await userEvent.clear(email);
    await userEvent.type(email, 'ada@example.com');
    await expect(email).not.toHaveAttribute('aria-invalid');
    await expect(email).toHaveAccessibleDescription('One letter a month');
  },
};

const review = z.object({
  guests: z.number().min(1, 'At least one guest').max(8, 'Eight at most'),
  stars: z.number().min(1, 'Give it at least one star'),
  volume: z.number().max(80, 'Keep it at 80 or lower'),
});

function ValueControlsForm() {
  const form = useForm({
    schema: review,
    defaultValues: { guests: 2, stars: 0, volume: 50 },
  });
  return (
    <Form form={form} aria-label="Booking" onSubmit={() => {}}>
      <FormField
        name="guests"
        control={form.control}
        render={({ field }) => <Numberinput label="Guests" {...field} />}
      />
      <FormField
        name="stars"
        control={form.control}
        render={({ field }) => <Rate label="Rating" {...field} />}
      />
      <FormField
        name="volume"
        control={form.control}
        render={({ field }) => <Slider label="Volume" {...field} />}
      />
      <FormSubmit>Save</FormSubmit>
    </Form>
  );
}

/** Controls whose `onChange` passes the new value rather than an event bind the same way. */
export const ValueControls: Story = {
  render: () => <ValueControlsForm />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
    await expect(
      await canvas.findByText('Give it at least one star')
    ).toBeInTheDocument();
  },
};

function RulesForm() {
  const form = useForm({ defaultValues: { code: '' } });
  return (
    <Form form={form} aria-label="Discount" onSubmit={() => {}}>
      <FormField
        name="code"
        control={form.control}
        rules={{
          required: 'Enter the code',
          pattern: { value: /^[A-Z]{4}\d{2}$/, message: 'Like SAVE10' },
        }}
        render={({ field }) => <Input label="Discount code" {...field} />}
      />
      <FormSubmit>Apply</FormSubmit>
    </Form>
  );
}

/** Without a schema, React Hook Form’s own `rules` validate the field. */
export const Rules: Story = {
  render: () => <RulesForm />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Apply' }));
    await expect(
      await canvas.findByLabelText('Discount code')
    ).toHaveAccessibleDescription('Enter the code');
  },
};
