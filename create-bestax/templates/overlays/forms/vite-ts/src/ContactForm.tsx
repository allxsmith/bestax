import { useState } from 'react';
import {
  Box,
  Field,
  Input,
  Notification,
  TextArea,
  Title,
} from '@allxsmith/bestax-bulma';
import { Form, FormSubmit, useForm } from '@allxsmith/bestax-forms';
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
  // Each send counts, so the message below is a new one every time, even
  // for the same address twice.
  const [sent, setSent] = useState({ to: '', count: 0 });

  return (
    <Box>
      <Title as="h2">Form Example</Title>

      <Form
        form={form}
        aria-label="Contact"
        onSubmit={values => {
          // Send the values to your server here.
          setSent(last => ({ to: values.email, count: last.count + 1 }));
          form.reset();
        }}
      >
        <Input bind={form.field('name')} label="Name" autoComplete="name" />
        <Input
          bind={form.field('email')}
          label="Email"
          type="email"
          autoComplete="email"
        />
        <TextArea bind={form.field('message')} label="Message" rows={3} />
        <Field>
          <FormSubmit color="primary">Send</FormSubmit>
        </Field>

        {/* The region stays mounted so a screen reader hears the message
            when it appears, as the status regions in App do. The key swaps
            in a new message for each send, so a second one is heard too. */}
        <div role="status" className="status-region">
          {sent.to && (
            <Notification key={sent.count} color="success" isLight>
              <strong>Thanks!</strong> We&apos;ll reply to {sent.to}.
            </Notification>
          )}
        </div>
      </Form>
    </Box>
  );
}

export default ContactForm;
