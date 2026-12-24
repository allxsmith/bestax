import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import {
  Checkbox,
  Field,
  Input,
  Notification,
  Numberinput,
  Paragraph,
  Select,
  TextArea,
} from '@allxsmith/bestax-bulma';
import { z } from 'zod';
import { Form } from './Form';
import { FormField } from './FormField';
import { FormSubmit } from './FormSubmit';
import { useForm } from './useForm';

const signup = z.object({
  name: z.string().min(1, 'Enter your name'),
  email: z.email('Enter an email address'),
});

const meta: Meta<typeof Form> = {
  title: 'Forms/Form',
  component: Form,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'A `<form>` wired to a form from `useForm`: it validates on submit, calls `onSubmit` with the valid values, and provides the form to every `FormField` and `FormSubmit` inside. From `@allxsmith/bestax-forms`, which binds React Hook Form to the bestax form controls and validates with zod or any Standard Schema validator.',
      },
    },
  },
  argTypes: {
    form: {
      control: false,
      description: 'The form, as `useForm` returns it',
    },
    onSubmit: {
      control: false,
      description:
        'Called with the valid values and the submit event; a promise it returns keeps the form submitting',
    },
    onInvalid: {
      control: false,
      description:
        'Called with the errors when a submit finds the values invalid',
    },
    noValidate: {
      control: 'boolean',
      description:
        'Turns the browser’s own validation bubbles off, which is the default',
    },
  },
};
export default meta;

type Story = StoryObj<typeof Form>;

function SignupForm() {
  const form = useForm({
    schema: signup,
    defaultValues: { name: '', email: '' },
  });
  const [saved, setSaved] = useState('');
  return (
    <Form
      form={form}
      aria-label="Sign up"
      onSubmit={values => setSaved(`Signed up ${values.email}`)}
    >
      <FormField
        name="name"
        control={form.control}
        render={({ field }) => (
          <Input label="Name" autoComplete="name" {...field} />
        )}
      />
      <FormField
        name="email"
        control={form.control}
        render={({ field }) => (
          <Input
            label="Email"
            type="email"
            autoComplete="email"
            message="We only use it to sign you in"
            {...field}
          />
        )}
      />
      <FormSubmit color="primary">Sign up</FormSubmit>
      {saved && (
        <Notification color="success" mt="4" role="status">
          {saved}
        </Notification>
      )}
    </Form>
  );
}

/** A signup form validated with a zod schema. Submit it empty to see the errors. */
export const Default: Story = {
  render: () => <SignupForm />,
};

/** After a failed submit each field shows its error and focus moves to the first one. */
export const Invalid: Story = {
  render: () => <SignupForm />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Sign up' }));
    const name = await canvas.findByRole('textbox', {
      name: 'Name',
      description: 'Enter your name',
    });
    await expect(name).toHaveAttribute('aria-invalid', 'true');
    await expect(name).toHaveFocus();
    await expect(canvas.getByLabelText('Email')).toHaveAccessibleDescription(
      'Enter an email address'
    );
  },
};

const order = z.object({
  product: z.string().min(1, 'Pick a product'),
  quantity: z.number().min(1, 'Order at least one').max(10, 'Ten at most'),
  notes: z.string().max(200, 'Keep it under 200 characters'),
  terms: z.boolean().refine(agreed => agreed, 'Accept the terms to order'),
});

function OrderForm() {
  const form = useForm({
    schema: order,
    defaultValues: { product: '', quantity: 1, notes: '', terms: false },
  });
  const [placed, setPlaced] = useState('');
  return (
    <Form
      form={form}
      aria-label="Order"
      onSubmit={values =>
        setPlaced(`Ordered ${values.quantity} of ${values.product}`)
      }
    >
      <FormField
        name="product"
        control={form.control}
        render={({ field }) => (
          <Select label="Product" {...field}>
            <option value="">Choose one</option>
            <option value="notebook">Notebook</option>
            <option value="pen">Pen</option>
          </Select>
        )}
      />
      <FormField
        name="quantity"
        control={form.control}
        render={({ field }) => <Numberinput label="Quantity" {...field} />}
      />
      <FormField
        name="notes"
        control={form.control}
        render={({ field }) => <TextArea label="Notes" rows={2} {...field} />}
      />
      <FormField
        name="terms"
        control={form.control}
        render={({ field: { value, message, messageColor, ...field } }) => (
          <Field>
            <Checkbox
              checked={value}
              aria-describedby={message ? 'order-terms-error' : undefined}
              {...field}
            >
              I accept the terms
            </Checkbox>
            {message && (
              <Paragraph id="order-terms-error" textColor={messageColor}>
                {message}
              </Paragraph>
            )}
          </Field>
        )}
      />
      <FormSubmit color="primary">Place order</FormSubmit>
      {placed && (
        <Notification color="success" mt="4" role="status">
          {placed}
        </Notification>
      )}
    </Form>
  );
}

/** Several kinds of control in one form: a select, a number input, a text area and a checkbox. */
export const SeveralControls: Story = {
  render: () => <OrderForm />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.selectOptions(canvas.getByLabelText('Product'), 'pen');
    await userEvent.click(canvas.getByLabelText('I accept the terms'));
    await userEvent.click(canvas.getByRole('button', { name: 'Place order' }));
    await expect(await canvas.findByRole('status')).toHaveTextContent(
      'Ordered 1 of pen'
    );
  },
};

const login = z.object({
  email: z.email('Enter an email address'),
  password: z.string().min(1, 'Enter your password'),
});

function ServerErrorForm() {
  const form = useForm({
    schema: login,
    defaultValues: { email: 'ada@example.com', password: 'wrong' },
  });
  const rootError = form.formState.errors.root?.server;
  return (
    <Form
      form={form}
      aria-label="Sign in"
      onSubmit={async () => {
        // Stands in for a request the server turns down.
        await new Promise(resolve => setTimeout(resolve, 300));
        form.setError('root.server', {
          message: 'That email and password don’t match',
        });
      }}
    >
      {rootError && (
        <Notification color="danger" role="alert">
          {rootError.message}
        </Notification>
      )}
      <FormField
        name="email"
        control={form.control}
        render={({ field }) => <Input label="Email" type="email" {...field} />}
      />
      <FormField
        name="password"
        control={form.control}
        render={({ field }) => (
          <Input label="Password" type="password" {...field} />
        )}
      />
      <FormSubmit color="primary">Sign in</FormSubmit>
    </Form>
  );
}

/** An error from the server, set with `form.setError` inside `onSubmit` and shown above the fields. */
export const ServerError: Story = {
  render: () => <ServerErrorForm />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Sign in' }));
    await expect(await canvas.findByRole('alert')).toHaveTextContent(
      'That email and password don’t match'
    );
  },
};
