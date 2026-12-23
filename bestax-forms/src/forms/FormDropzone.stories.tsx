import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { z } from 'zod';
import { Button, Buttons } from '@allxsmith/bestax-bulma';
import { Form } from './Form';
import { FormDropzone } from './FormDropzone';
import { FormSubmit } from './FormSubmit';
import { useForm } from './useForm';

const meta: Meta<typeof FormDropzone> = {
  title: 'Forms/FormDropzone',
  component: FormDropzone,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'A `Dropzone` bound to a field of a form, which holds the chosen files as an array. It takes every prop `Dropzone` takes, less `files`, which the form holds, and shows the field’s error as its own `color` and `message`.',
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
    accept: { control: 'text', description: 'The file types it takes' },
    multiple: { control: 'boolean', description: 'Takes several files' },
    maxSize: { control: 'number', description: 'The largest file, in bytes' },
    maxFiles: { control: 'number', description: 'How many files it takes' },
    hint: { control: 'text', description: 'A line under the zone' },
  },
};
export default meta;

type Story = StoryObj<typeof FormDropzone>;

const schema = z.object({
  photos: z.array(z.file()).min(2, 'Add at least two photos'),
});

const photo = (name: string) =>
  new File(['photo'], name, { type: 'image/png' });

function ListingForm(props: { disabled?: boolean; photos?: File[] }) {
  const form = useForm({
    schema,
    defaultValues: { photos: props.photos ?? [] },
  });
  return (
    <Form form={form} aria-label="Listing" onSubmit={() => {}}>
      <FormDropzone
        name="photos"
        control={form.control}
        label="Photos"
        accept="image/*"
        multiple
        maxFiles={8}
        hint="Up to eight images"
        disabled={props.disabled}
      />
      <Buttons mt="4">
        <FormSubmit>Publish</FormSubmit>
        <Button type="button" onClick={() => form.reset()}>
          Start over
        </Button>
      </Buttons>
    </Form>
  );
}

/** The form holds a `File[]`, and the list shows it. */
export const Default: Story = {
  render: () => <ListingForm />,
};

/** A failed submit turns the zone red, shows the error, and moves focus to the input. The file already chosen stays. */
export const ErrorAfterSubmit: Story = {
  render: () => <ListingForm photos={[photo('front.png')]} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const photos = canvas.getByLabelText('Photos');
    await userEvent.click(canvas.getByRole('button', { name: 'Publish' }));
    await expect(photos).toHaveAttribute('aria-invalid', 'true');
    await expect(photos).toHaveAccessibleDescription(
      'Up to eight images Add at least two photos'
    );
    await expect(photos).toHaveFocus();
    await expect(canvas.getByText('front.png')).toBeInTheDocument();
  },
};

/** `form.reset()` goes back to the form’s default, here one file. */
export const Reset: Story = {
  render: () => <ListingForm photos={[photo('front.png')]} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: /front.png/ }));
    await expect(canvas.queryByText('front.png')).not.toBeInTheDocument();
    await userEvent.click(canvas.getByRole('button', { name: 'Start over' }));
    await expect(canvas.getByText('front.png')).toBeInTheDocument();
  },
};

/** `disabled` disables the zone and leaves the field out of the submitted values. */
export const Disabled: Story = {
  render: () => (
    <ListingForm disabled photos={[photo('front.png'), photo('garden.png')]} />
  ),
};
