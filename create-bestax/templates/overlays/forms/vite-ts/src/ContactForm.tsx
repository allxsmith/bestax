import { useState } from 'react';
import { Box, Field, Notification, Title } from '@allxsmith/bestax-bulma';
import {
  Form,
  FormInput,
  FormSubmit,
  FormTextArea,
  useForm,
} from '@allxsmith/bestax-forms';
import { z } from 'zod';

// The schema holds the rules: it checks the form on submit, and the form's
// values take their types from it.
const schema = z.object({
  name: z.string().min(1, 'Enter your name'),
  email: z.email('Enter an email address'),
  message: z.string().min(10, 'Write at least 10 characters'),
});

function ContactForm() {
  const form = useForm({
    schema,
    defaultValues: { name: '', email: '', message: '' },
  });
  const [sentTo, setSentTo] = useState('');

  return (
    <Box>
      <Title as="h2">Form Example</Title>

      <Form
        form={form}
        aria-label="Contact"
        onSubmit={values => {
          // Send the values to your server here.
          setSentTo(values.email);
          form.reset();
        }}
      >
        <FormInput name="name" label="Name" autoComplete="name" />
        <FormInput
          name="email"
          label="Email"
          type="email"
          autoComplete="email"
        />
        <FormTextArea name="message" label="Message" rows={3} />
        <Field>
          <FormSubmit color="primary">Send</FormSubmit>
        </Field>

        {/* The region stays mounted so a screen reader hears the message
            when it appears, as the status regions in App do. */}
        <div role="status" className="status-region">
          {sentTo && (
            <Notification color="success" isLight>
              <strong>Thanks!</strong> We&apos;ll reply to {sentTo}.
            </Notification>
          )}
        </div>
      </Form>
    </Box>
  );
}

export default ContactForm;
