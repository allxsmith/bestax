import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { Input } from '@allxsmith/bestax-bulma';
import { Form } from './Form';
import { FormField } from './FormField';
import { FormSubmit, type FormSubmitProps } from './FormSubmit';
import { useForm } from './useForm';

const meta: Meta<typeof FormSubmit> = {
  title: 'Forms/FormSubmit',
  component: FormSubmit,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'A `Button` that submits its form and shows as loading while the form submits. It takes every `Button` prop except `as` and `type`.',
      },
    },
  },
  args: {
    children: 'Save',
    color: 'primary',
  },
  argTypes: {
    children: { control: 'text', description: 'The button’s text' },
    color: {
      control: 'select',
      options: ['primary', 'link', 'info', 'success', 'warning', 'danger'],
      description: 'Bulma color of the button',
    },
    isLoading: {
      control: 'boolean',
      description:
        'Shows the button as loading for a wait of your own; it loads while the form submits either way',
    },
    control: {
      control: false,
      description: 'The form’s `control`, for a button outside its `Form`',
    },
  },
};
export default meta;

type Story = StoryObj<typeof FormSubmit>;

/** The button's props in a story: the form's `control` is the story's own. */
type ButtonArgs = Omit<FormSubmitProps, 'control'>;

function SaveForm({ wait = 0, ...props }: ButtonArgs & { wait?: number }) {
  const form = useForm({ defaultValues: { title: 'Quarterly report' } });
  return (
    <Form
      form={form}
      aria-label="Rename"
      onSubmit={() => new Promise<void>(resolve => setTimeout(resolve, wait))}
    >
      <FormField
        name="title"
        control={form.control}
        render={({ field }) => <Input label="Title" {...field} />}
      />
      <FormSubmit {...props} />
    </Form>
  );
}

/** A submit button in Bulma’s primary color. */
export const Default: Story = {
  render: ({ control: _control, ...args }) => <SaveForm {...args} />,
};

/** While the promise `onSubmit` returned is pending, the button is loading and drops clicks. */
export const Submitting: Story = {
  render: ({ control: _control, ...args }) => <SaveForm {...args} wait={600} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const button = canvas.getByRole('button', { name: 'Save' });
    await userEvent.click(button);
    await waitFor(() => expect(button).toHaveAttribute('aria-busy', 'true'));
    await waitFor(() => expect(button).not.toHaveAttribute('aria-busy'));
  },
};

function OutsideForm(props: ButtonArgs) {
  const form = useForm({ defaultValues: { title: 'Quarterly report' } });
  return (
    <>
      <Form form={form} id="rename" aria-label="Rename" onSubmit={() => {}}>
        <FormField
          name="title"
          control={form.control}
          render={({ field }) => <Input label="Title" {...field} />}
        />
      </Form>
      <FormSubmit {...props} control={form.control} form="rename" />
    </>
  );
}

/** Outside its `Form`, such as in a modal’s footer, it takes the form’s `control` and the `<form>`’s id. */
export const OutsideTheForm: Story = {
  render: ({ control: _control, ...args }) => <OutsideForm {...args} />,
};
