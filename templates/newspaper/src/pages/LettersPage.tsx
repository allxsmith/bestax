import { useState } from 'react';
import { useWatch } from 'react-hook-form';
import { Link } from 'react-router';
import { z } from 'zod';
import {
  Button,
  Checkbox,
  Icon,
  Input,
  Paragraph,
  Span,
  TextArea,
  Title,
} from '@allxsmith/bestax-bulma';
import { Form, FormSubmit, useForm } from '@allxsmith/bestax-forms';
import { useTitle } from '../composites/hooks';
import { Problems } from '../composites/Problems';
import { useListed } from '../composites/useListed';
import { useSent } from '../composites/useSent';

const MOST = 200;
const wordsIn = (text: string) => text.split(/\s+/).filter(Boolean).length;

const schema = z.object({
  name: z.string().trim().min(1, 'Add your name'),
  street: z.string().trim().min(1, 'Add your street, which we print'),
  // Trimmed first, since a phone can fill in an address with a space after it.
  email: z
    .string()
    .trim()
    .pipe(z.email('Add your email, such as ida@wrenmouth.example')),
  letter: z
    .string()
    .trim()
    .min(1, 'Write your letter')
    .refine(text => wordsIn(text) <= MOST, `Keep your letter to ${MOST} words`),
  print: z.boolean().refine(yes => yes, 'Say we can print it with your name'),
});
type Letter = z.output<typeof schema>;
const FIELDS = ['name', 'street', 'email', 'letter', 'print'] as const;

/** A letter to the paper. */
export function LettersPage() {
  useTitle('Write to us');
  const form = useForm({
    schema,
    defaultValues: {
      name: '',
      street: '',
      email: '',
      letter: '',
      print: false,
    },
    // The list of what to fix takes the focus, not the first field.
    shouldFocusError: false,
  });
  const { errors, submitCount } = form.formState;
  const words = wordsIn(useWatch({ control: form.control, name: 'letter' }));
  const [sent, setSent] = useState<Letter | null>(null);
  const { problemsRef, thanksRef } = useSent(submitCount, Boolean(sent));
  const listed = useListed(
    FIELDS.filter(field => errors[field]),
    submitCount
  );
  const problems = FIELDS.filter(field => listed.includes(field)).flatMap(
    field => {
      const text = errors[field]?.message;
      return text ? [{ field: `letter-${field}`, text }] : [];
    }
  );
  return (
    <div className="page-width page-body form-page">
      {sent ? (
        <div ref={thanksRef} tabIndex={-1}>
          <Title as="h1" className="hd is-story" mb="0">
            Thank you, {sent.name}
          </Title>
          <Paragraph className="read is-story-dek">
            Your letter is with the letters editor, who reads every one and
            prints most of them. This is a demo, so it didn’t leave your
            browser.
          </Paragraph>
          <blockquote className="read sent-letter">{sent.letter}</blockquote>
          <Button as={Link} to="/opinion">
            Back to Opinion
          </Button>
        </div>
      ) : (
        <>
          <Title as="h1" className="hd is-story" mb="0">
            Write to us
          </Title>
          <Paragraph className="read is-story-dek">
            Short is good, and funny is better. We print your name and street
            beside your letter, and never your email.
          </Paragraph>
          <Form
            form={form}
            onSubmit={letter => setSent(letter)}
            className="paper-form"
          >
            <Problems
              ref={problemsRef}
              problems={problems}
              title="Your letter isn’t sent yet"
            />
            <Input
              id="letter-name"
              bind={form.field('name')}
              label="Name"
              autoComplete="name"
              required
            />
            <Input
              id="letter-street"
              bind={form.field('street')}
              label="Street"
              autoComplete="address-line1"
              required
            />
            <Input
              id="letter-email"
              bind={form.field('email')}
              type="email"
              label="Email"
              autoComplete="email"
              required
            />
            <TextArea
              id="letter-letter"
              bind={form.field('letter')}
              label="Your letter"
              rows={7}
              required
            />
            <Paragraph className="is-quiet is-small word-count">
              {words} of {MOST} words
            </Paragraph>
            <div>
              <Checkbox id="letter-print" bind={form.field('print')}>
                You can print this with my name and street
              </Checkbox>
            </div>
            <div>
              <FormSubmit color="primary">
                <Icon name="paper-plane" />
                <Span>Send the letter</Span>
              </FormSubmit>
            </div>
          </Form>
        </>
      )}
    </div>
  );
}
