import { useMemo, useState } from 'react';
import { z } from 'zod';
import {
  Box,
  Button,
  Column,
  Columns,
  Icon,
  Input,
  Paragraph,
  Select,
  TextArea,
} from '@allxsmith/bestax-bulma';
import { Form, FormSubmit, useForm } from '@allxsmith/bestax-forms';
import { api } from '../api';
import { useSession } from '../blocks/auth-kit';
import {
  ErrorSummary,
  SentCard,
  type FormProblem,
} from '../blocks/inquiry-form';
import { TOPICS, type Topic } from '../data/help';
import { emailField } from '../forms';
import { DisplayTitle } from './DisplayTitle';
import { problemsIn } from './problemsIn';

const OPENERS: Partial<Record<Topic, string>> = {
  Repairs: 'I’d like to send a piece back for a repair. What needs mending: ',
  Returns: 'I’d like to return a piece. Which one, and why: ',
};

/** What a question has to have, with what to say when it doesn't. */
const schemaFor = (opener: string) =>
  z.object({
    email: emailField,
    topic: z.string(),
    order: z
      .string()
      .trim()
      .refine(
        order => !order || /^HL-\d{5}$/i.test(order),
        'An order number looks like HL-24817.'
      ),
    text: z
      .string()
      .trim()
      .refine(text => {
        // The opener isn't an answer, so only what comes after it counts.
        const begun = opener.trim();
        const added = text.startsWith(begun) ? text.slice(begun.length) : text;
        return added.trim().length >= 10;
      }, 'Tell us a little more, in a sentence or two.'),
  });

type Question = z.output<ReturnType<typeof schemaFor>>;

/** The shop's contact form, which opens filled in from an order's repair or return button. */
export function WriteToUs({ topic, order }: { topic?: Topic; order: string }) {
  const user = useSession()?.user;
  // Kept from the start, since the topic in the address can change later on.
  const [opener] = useState(order && topic ? (OPENERS[topic] ?? '') : '');
  const schema = useMemo(() => schemaFor(opener), [opener]);
  const form = useForm({
    schema,
    defaultValues: {
      email: user?.email ?? '',
      topic: topic ?? 'Something else',
      order,
      text: opener,
    },
    // The summary takes the focus, not the first field.
    shouldFocusError: false,
  });
  const [problems, setProblems] = useState<FormProblem[]>([]);
  const [sent, setSent] = useState<Question | null>(null);

  const send = async (question: Question) => {
    const { email, topic: about, order: number, text } = question;
    setProblems([]);
    try {
      await api.question({
        to: email,
        subject: `We have your question${number ? ` about ${number.toUpperCase()}` : ''}`,
        text: `You wrote about ${about.toLowerCase()}: “${text}” A real shop would answer within a business day. This is a demo, so nobody will.`,
        link: '/help',
      });
      setSent(question);
    } catch {
      const message = 'That didn’t send. Try again in a moment.';
      form.setError('text', { message });
      setProblems([{ field: 'write-text', message }]);
    }
  };

  if (sent)
    return (
      <SentCard
        title="We have your question"
        titleAs="h2"
        takesFocus
        actions={
          <Button
            onClick={() => {
              form.reset({ ...form.getValues(), text: '' });
              setSent(null);
            }}
          >
            Write again
          </Button>
        }
      >
        A copy is in the page viewer’s inbox, sent to {sent.email}. In a real
        shop, a person would answer within a business day.
      </SentCard>
    );
  return (
    <Box>
      <DisplayTitle as="h2" textSize="2" mb="2">
        Write to us
      </DisplayTitle>
      <Paragraph mb="5">
        For a repair or a return, give the order number and say what it needs.
      </Paragraph>
      <ErrorSummary problems={problems} />
      <Form
        form={form}
        onSubmit={send}
        onInvalid={errors =>
          setProblems(problemsIn(errors, ['email', 'order', 'text'], 'write-'))
        }
      >
        <Input
          id="write-email"
          type="email"
          label="Email"
          autoComplete="email"
          iconLeftName="envelope"
          bind={form.field('email')}
        />
        <Columns mt="3" mb="0">
          <Column>
            <Select
              id="write-topic"
              label="About"
              isFullwidth
              bind={form.field('topic')}
            >
              {TOPICS.map(each => (
                <option key={each.topic}>{each.topic}</option>
              ))}
              <option>Something else</option>
            </Select>
          </Column>
          <Column>
            <Input
              id="write-order"
              label="Order number, if you have one"
              placeholder="HL-24817"
              bind={form.field('order')}
            />
          </Column>
        </Columns>
        <TextArea
          id="write-text"
          label="What can we do?"
          rows={5}
          bind={form.field('text')}
        />
        <FormSubmit color="primary" mt="4">
          <Icon name="paper-plane" />
          <span>Send</span>
        </FormSubmit>
      </Form>
    </Box>
  );
}
