import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { z } from 'zod';
import { Form } from './Form';
import { FormAutocomplete } from './FormAutocomplete';
import { FormSubmit } from './FormSubmit';
import { useForm } from './useForm';

const meta: Meta<typeof FormAutocomplete> = {
  title: 'Forms/FormAutocomplete',
  component: FormAutocomplete,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'An `Autocomplete` bound to a field of a form. It takes every prop `Autocomplete` takes, less `value` and `defaultValue`, which the form holds, and shows the field’s error as its own `color` and `message`.',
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
    data: { control: false, description: 'The suggestions' },
    onInput: {
      control: false,
      description:
        'Called with the text on typing, a pick and Clear, before the form is told',
    },
  },
};
export default meta;

type Story = StoryObj<typeof FormAutocomplete>;

const cities = ['Bergen', 'Oslo', 'Stavanger', 'Tromsø', 'Trondheim'];

const schema = z.object({
  city: z.string().refine(city => cities.includes(city), {
    message: 'Pick a city from the list',
  }),
});

function CityForm(props: { disabled?: boolean; city?: string }) {
  const form = useForm({
    schema,
    defaultValues: { city: props.city ?? '' },
  });
  return (
    <Form form={form} aria-label="Delivery" onSubmit={() => {}}>
      <FormAutocomplete
        name="city"
        control={form.control}
        label="City"
        message="Where we deliver"
        data={cities}
        openOnFocus
        clearable
        disabled={props.disabled}
      />
      <FormSubmit>Save</FormSubmit>
    </Form>
  );
}

/** The form holds the text in the field, typed or picked. The schema holds it to the list. */
export const Default: Story = {
  render: () => <CityForm />,
};

/** Text that isn’t one of the suggestions fails the schema: the error shows in place of the help text, and focus moves to the field. */
export const ErrorAfterSubmit: Story = {
  render: () => <CityForm />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const city = canvas.getByRole('combobox', { name: 'City' });
    await userEvent.type(city, 'Paris');
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
    await expect(city).toHaveAttribute('aria-invalid', 'true');
    await expect(city).toHaveAccessibleDescription('Pick a city from the list');
    await expect(city).toHaveFocus();
  },
};

/** The form’s default value shows as the field’s text. */
export const WithDefaultValue: Story = {
  render: () => <CityForm city="Oslo" />,
};

/** `disabled` disables the input and leaves the field out of the submitted values. */
export const Disabled: Story = {
  render: () => <CityForm disabled city="Bergen" />,
};
