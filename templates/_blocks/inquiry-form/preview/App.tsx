import { useState, type FormEvent } from 'react';
import {
  Button,
  Container,
  Input,
  Section,
  TextArea,
  Title,
} from '@allxsmith/bestax-bulma';
import {
  ErrorSummary,
  SentCard,
  type FormProblem,
} from './blocks/inquiry-form';

// The block on its own: a short form that shows the summary when it is sent
// with a field empty, and the sent card once it goes.
// Opened at `#sent` it is the sent card as a page of its own.
const OPENED_SENT = window.location.hash === '#sent';

export default function App() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [problems, setProblems] = useState<FormProblem[]>([]);
  const [sent, setSent] = useState(OPENED_SENT);
  // Send another puts focus back in the form that returns.
  const [again, setAgain] = useState(false);
  const send = (event: FormEvent) => {
    event.preventDefault();
    const found: FormProblem[] = [];
    if (!name.trim()) found.push({ field: 'name', message: 'Enter your name' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      found.push({ field: 'email', message: 'Enter your email address' });
    }
    setProblems(found);
    setSent(found.length === 0);
  };
  const problem = (field: string) =>
    problems.find(p => p.field === field)?.message;
  return (
    <Section>
      <Container breakpoint="tablet" isMax>
        {sent ? (
          <SentCard
            title="Request sent"
            takesFocus={!OPENED_SENT || again}
            next={[
              {
                icon: 'envelope-open-text',
                title: 'Maren reads it today',
                text: 'Requests sent before 4pm get an answer the same day.',
              },
              {
                icon: 'calendar-check',
                title: 'You agree a time',
                text: 'She offers two or three times by email.',
              },
              {
                icon: 'house',
                title: 'You see the home',
                text: 'A tour takes about half an hour.',
              },
            ]}
            actions={
              <Button
                color="primary"
                onClick={() => {
                  setSent(false);
                  setAgain(true);
                }}
              >
                Send another
              </Button>
            }
          >
            Maren Okafor has your request, and a copy is on its way to{' '}
            {email || 'you'}.
          </SentCard>
        ) : (
          <form noValidate onSubmit={send}>
            <Title as="h1" textSize="4">
              Ask about this home
            </Title>
            <ErrorSummary problems={problems} />
            <Input
              id="name"
              autoFocus={again}
              label="Your name"
              value={name}
              onChange={event => setName(event.target.value)}
              color={problem('name') ? 'danger' : undefined}
              message={problem('name')}
              messageColor="danger"
            />
            <Input
              id="email"
              type="email"
              label="Email"
              value={email}
              onChange={event => setEmail(event.target.value)}
              color={problem('email') ? 'danger' : undefined}
              message={problem('email')}
              messageColor="danger"
            />
            <TextArea label="Your question" rows={3} />
            <Button type="submit" color="primary">
              Send request
            </Button>
          </form>
        )}
      </Container>
    </Section>
  );
}
