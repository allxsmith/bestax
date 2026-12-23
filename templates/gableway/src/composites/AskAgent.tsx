import { useState, type FormEvent } from 'react';
import {
  Button,
  Checkbox,
  Icon,
  Input,
  Select,
  Strong,
  TextArea,
} from '@allxsmith/bestax-bulma';
import { isEmail, problemProps } from '../blocks/booking-form';
import {
  ErrorSummary,
  SentCard,
  type FormProblem,
} from '../blocks/inquiry-form';
import { firstName, type Agent } from '../data/agents';
import type { Home } from '../data/homes';

const EMPTY = { name: '', email: '', topic: 'Thinking of selling', text: '' };

/**
 * A message to an agent, about a home when it has one, and the card that
 * takes its place once sent. It sends nothing until `submit` posts to a
 * server of yours.
 */
export function AskAgent({ agent, home }: { agent: Agent; home?: Home }) {
  const [form, setForm] = useState(EMPTY);
  const [tour, setTour] = useState(false);
  const [problems, setProblems] = useState<FormProblem[]>([]);
  const [sent, setSent] = useState(false);
  // Send another puts focus back in the form that returns.
  const [again, setAgain] = useState(false);
  const first = firstName(agent.name);
  const set = (field: keyof typeof EMPTY) => (value: string) => {
    setForm({ ...form, [field]: value });
  };
  const problem = (field: keyof typeof EMPTY) =>
    problemProps(
      `ask-${field}`,
      problems.find(each => each.field === `ask-${field}`)?.message
    );
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const found: FormProblem[] = [];
    if (!form.name.trim()) {
      found.push({ field: 'ask-name', message: 'Enter your name' });
    }
    if (!isEmail(form.email.trim())) {
      found.push({
        field: 'ask-email',
        message: `Enter your email address, so ${first} can reply`,
      });
    }
    if (!form.text.trim()) {
      found.push({ field: 'ask-text', message: 'Write your message' });
    }
    setProblems(found);
    if (found.length === 0) setSent(true);
  };

  if (sent) {
    return (
      <SentCard
        titleAs="h2"
        title={`Thanks, ${firstName(form.name.trim())}`}
        actions={
          <Button
            onClick={() => {
              setForm(EMPTY);
              setTour(false);
              setSent(false);
              setAgain(true);
            }}
          >
            <Icon name="rotate-left" />
            <span>Send another</span>
          </Button>
        }
      >
        {first} would reply to <Strong>{form.email.trim()}</Strong> within a
        working day
        {tour && home ? ', with some times for a tour' : ''}. This is a demo, so
        nothing was sent.
      </SentCard>
    );
  }
  return (
    <form noValidate onSubmit={submit}>
      <ErrorSummary problems={problems} />
      <Input
        label="Name"
        autoFocus={again}
        autoComplete="name"
        value={form.name}
        onChange={event => set('name')(event.target.value)}
        {...problem('name')}
      />
      <Input
        label="Email"
        type="email"
        autoComplete="email"
        iconLeftName="envelope"
        placeholder="name@example.com"
        value={form.email}
        onChange={event => set('email')(event.target.value)}
        {...problem('email')}
      />
      {!home && (
        <Select
          label="I am"
          isFullwidth
          value={form.topic}
          onChange={event => set('topic')(event.target.value)}
        >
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
        value={form.text}
        onChange={event => set('text')(event.target.value)}
        {...problem('text')}
      />
      {home && (
        <Checkbox
          checked={tour}
          onChange={event => setTour(event.target.checked)}
        >
          I would also like to book a tour
        </Checkbox>
      )}
      <Button type="submit" color="primary" isFullwidth mt="4">
        <Icon name="paper-plane" />
        <span>Send</span>
      </Button>
    </form>
  );
}
