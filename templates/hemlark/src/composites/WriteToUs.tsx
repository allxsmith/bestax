import { useState, type FormEvent } from 'react';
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
import { api } from '../api';
import { useSession } from '../blocks/auth-kit';
import {
  ErrorSummary,
  SentCard,
  type FormProblem,
} from '../blocks/inquiry-form';
import { TOPICS, type Topic } from '../data/help';
import { isEmail } from '../forms';
import { DisplayTitle } from './DisplayTitle';

const OPENERS: Partial<Record<Topic, string>> = {
  Repairs: 'I’d like to send a piece back for a repair. What needs mending: ',
  Returns: 'I’d like to return a piece. Which one, and why: ',
};

/** The shop's contact form, which opens filled in from an order's repair or return button. */
export function WriteToUs({ topic, order }: { topic?: Topic; order: string }) {
  const user = useSession()?.user;
  const [email, setEmail] = useState(user?.email ?? '');
  const [about, setAbout] = useState<string>(topic ?? 'Something else');
  const [number, setNumber] = useState(order);
  // Kept from the start, since the topic in the address can change later on.
  const [opener] = useState(order && topic ? (OPENERS[topic] ?? '') : '');
  const [text, setText] = useState(opener);
  const [problems, setProblems] = useState<FormProblem[]>([]);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const problem = (field: string) =>
    problems.find(each => each.field === field)?.message;

  const send = async (event: FormEvent) => {
    event.preventDefault();
    const found: FormProblem[] = [];
    if (!isEmail(email))
      found.push({
        field: 'write-email',
        message: 'Enter an email like name@example.com.',
      });
    if (number.trim() && !/^HL-\d{5}$/i.test(number.trim()))
      found.push({
        field: 'write-order',
        message: 'An order number looks like HL-24817.',
      });
    // The opener isn't an answer, so only what comes after it counts.
    const begun = opener.trim();
    const added = text.startsWith(begun) ? text.slice(begun.length) : text;
    if (added.trim().length < 10)
      found.push({
        field: 'write-text',
        message: 'Tell us a little more, in a sentence or two.',
      });
    setProblems(found);
    if (found.length > 0) return;
    setSending(true);
    try {
      await api.question({
        to: email.trim(),
        subject: `We have your question${number.trim() ? ` about ${number.trim().toUpperCase()}` : ''}`,
        text: `You wrote about ${about.toLowerCase()}: “${text.trim()}” A real shop would answer within a business day. This is a demo, so nobody will.`,
        link: '/help',
      });
      setSent(true);
    } catch {
      setProblems([
        {
          field: 'write-text',
          message: 'That didn’t send. Try again in a moment.',
        },
      ]);
    } finally {
      setSending(false);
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
              setSent(false);
              setText('');
            }}
          >
            Write again
          </Button>
        }
      >
        A copy is in the page viewer’s inbox, sent to {email}. In a real shop, a
        person would answer within a business day.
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
      <form noValidate onSubmit={event => void send(event)}>
        <Input
          id="write-email"
          type="email"
          label="Email"
          autoComplete="email"
          iconLeftName="envelope"
          value={email}
          onChange={event => setEmail(event.target.value)}
          color={problem('write-email') ? 'danger' : undefined}
          message={problem('write-email')}
          messageColor="danger"
        />
        <Columns mt="3" mb="0">
          <Column>
            <Select
              id="write-topic"
              label="About"
              isFullwidth
              value={about}
              onChange={event => setAbout(event.target.value)}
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
              value={number}
              onChange={event => setNumber(event.target.value)}
              color={problem('write-order') ? 'danger' : undefined}
              message={problem('write-order')}
              messageColor="danger"
            />
          </Column>
        </Columns>
        <TextArea
          id="write-text"
          label="What can we do?"
          rows={5}
          value={text}
          onChange={event => setText(event.target.value)}
          color={problem('write-text') ? 'danger' : undefined}
          message={problem('write-text')}
          messageColor="danger"
        />
        <Button type="submit" color="primary" mt="4" isLoading={sending}>
          <Icon name="paper-plane" />
          <span>Send</span>
        </Button>
      </form>
    </Box>
  );
}
