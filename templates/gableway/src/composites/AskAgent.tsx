import { useMemo, useState } from 'react';
import { z } from 'zod';
import {
  Button,
  Checkbox,
  Icon,
  Input,
  Select,
  Strong,
  TextArea,
} from '@allxsmith/bestax-bulma';
import { Form, FormSubmit, useForm } from '@allxsmith/bestax-forms';
import {
  ErrorSummary,
  SentCard,
  type FormProblem,
} from '../blocks/inquiry-form';
import { firstName, type Agent } from '../data/agents';
import type { Home } from '../data/homes';
import { problemsIn } from './problemsIn';

/** What a message has to have, with what to say when it doesn't. */
const schemaFor = (agent: string) =>
  z.object({
    name: z.string().trim().min(1, 'Enter your name'),
    // Trimmed first, since a phone can fill in an address with a space after it.
    email: z
      .string()
      .trim()
      .pipe(z.email(`Enter your email address, so ${agent} can reply`)),
    topic: z.string(),
    text: z.string().trim().min(1, 'Write your message'),
    tour: z.boolean(),
  });

type Message = z.output<ReturnType<typeof schemaFor>>;

/**
 * A message to an agent, about a home when it has one, and the card that
 * takes its place once sent. It sends nothing until `submit` posts to a
 * server of yours.
 */
export function AskAgent({ agent, home }: { agent: Agent; home?: Home }) {
  const first = firstName(agent.name);
  const schema = useMemo(() => schemaFor(first), [first]);
  const form = useForm({
    schema,
    defaultValues: {
      name: '',
      email: '',
      topic: 'Thinking of selling',
      text: '',
      tour: false,
    },
    // The summary takes the focus, not the first field.
    shouldFocusError: false,
  });
  const [problems, setProblems] = useState<FormProblem[]>([]);
  const [sent, setSent] = useState<Message | null>(null);
  // Send another puts focus back in the form that returns.
  const [again, setAgain] = useState(false);

  if (sent) {
    return (
      <SentCard
        titleAs="h2"
        title={`Thanks, ${firstName(sent.name)}`}
        actions={
          <Button
            onClick={() => {
              form.reset();
              setProblems([]);
              setSent(null);
              setAgain(true);
            }}
          >
            <Icon name="rotate-left" />
            <span>Send another</span>
          </Button>
        }
      >
        {first} would reply to <Strong>{sent.email}</Strong> within a working
        day
        {sent.tour && home ? ', with some times for a tour' : ''}. This is a
        demo, so nothing was sent.
      </SentCard>
    );
  }
  return (
    <Form
      form={form}
      onSubmit={setSent}
      onInvalid={errors =>
        setProblems(problemsIn(errors, ['name', 'email', 'text'], 'ask-'))
      }
    >
      <ErrorSummary problems={problems} />
      <Input
        label="Name"
        autoFocus={again}
        autoComplete="name"
        id="ask-name"
        bind={form.field('name')}
      />
      <Input
        label="Email"
        type="email"
        autoComplete="email"
        iconLeftName="envelope"
        placeholder="name@example.com"
        id="ask-email"
        bind={form.field('email')}
      />
      {!home && (
        <Select label="I am" isFullwidth bind={form.field('topic')}>
          <option>Thinking of selling</option>
          <option>Looking to buy</option>
          <option>Looking to rent</option>
          <option>Just curious</option>
        </Select>
      )}
      <TextArea
        label="Message"
        rows={4}
        placeholder={
          home ? `What would you like to know?` : `What can ${first} help with?`
        }
        id="ask-text"
        bind={form.field('text')}
      />
      {home && (
        <Checkbox bind={form.field('tour')}>
          I would also like to book a tour
        </Checkbox>
      )}
      <FormSubmit color="primary" isFullwidth mt="4">
        <Icon name="paper-plane" />
        <span>Send</span>
      </FormSubmit>
    </Form>
  );
}
