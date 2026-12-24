import { useId, useRef, useState, type FormEvent } from 'react';
import { Link as RouterLink, useLocation } from 'react-router';
import {
  Block,
  Button,
  Icon,
  Input,
  Link,
  Paragraph,
} from '@allxsmith/bestax-bulma';
import { Eyebrow } from '../blocks/marketing-kit';
import { isEmail } from '../blocks/waitlist';
import { Middle } from '../composites/Middle';
import { Mono } from '../composites/Mono';
import { Note } from '../composites/Note';
import { PageTitle } from '../composites/PageTitle';
import { demoSpot, sendSpot } from '../line';

/** Emails a link to a spot, so nobody can look up another person's. */
export function CheckSpot() {
  const id = useId();
  const { state } = useLocation() as { state: { isOld?: boolean } | null };
  const [email, setEmail] = useState('');
  const [problem, setProblem] = useState('');
  const [tries, setTries] = useState(0);
  const [sentTo, setSentTo] = useState('');
  const [isSending, setIsSending] = useState(false);
  const demo = demoSpot();
  const inputRef = useRef<HTMLInputElement>(null);

  const send = async (event: FormEvent) => {
    event.preventDefault();
    if (isSending) return;
    setTries(tries + 1);
    const address = email.trim();
    setSentTo('');
    if (!isEmail(address)) {
      setProblem('Enter a whole email address, like ana@example.com.');
      inputRef.current?.focus();
      return;
    }
    setProblem('');
    setIsSending(true);
    try {
      await sendSpot();
      setSentTo(address);
    } catch {
      setProblem('That didn’t go through. Try again in a minute.');
      inputRef.current?.focus();
    }
    setIsSending(false);
  };

  return (
    <Middle>
      <Block textAlign="centered" mb="3">
        <Eyebrow icon="ticket">
          <Mono>your spot</Mono>
        </Eyebrow>
      </Block>
      <PageTitle title="Check your spot">
        We email you a link to your spot, so nobody else can look it up.
      </PageTitle>
      {state?.isOld && !sentTo && (
        <Block>
          <Note icon="link-slash" color="warning" title="That link has run out">
            A link to a spot works for 24 hours. Send yourself a new one.
          </Note>
        </Block>
      )}
      <form onSubmit={event => void send(event)} noValidate>
        <div className="waitlist-join">
          <Input
            ref={inputRef}
            type="email"
            autoComplete="email"
            aria-label="Your email"
            placeholder="you@company.com"
            iconLeftName="envelope"
            value={email}
            color={problem ? 'danger' : undefined}
            aria-invalid={problem ? true : undefined}
            aria-describedby={problem ? `${id}-problem` : undefined}
            onChange={event => {
              setEmail(event.target.value);
              setProblem('');
            }}
          />
          <Button type="submit" color="primary" isLoading={isSending}>
            <Icon name="paper-plane" size="small" />
            <span>Email me my spot</span>
          </Button>
        </div>
        {/* New each time, so the same words are read again. */}
        {problem && (
          <Paragraph
            key={tries}
            id={`${id}-problem`}
            role="alert"
            textSize="7"
            textColor="danger"
            colorShade="on-scheme"
            mt="2"
          >
            {problem}
          </Paragraph>
        )}
      </form>
      <div role="status">
        {sentTo && (
          <Block mt="4">
            <Note
              icon="envelope-circle-check"
              color="success"
              title="Check your inbox"
            >
              If {sentTo} is in line, a link to its spot is on the way. It works
              for 24 hours.
            </Note>
          </Block>
        )}
      </div>
      {sentTo && (
        <Paragraph textAlign="centered" textSize="7" textColor="grey" mt="4">
          This demo sends no email.{' '}
          {demo && (
            <Link as={RouterLink} to={`/spot/${demo.key}`}>
              Open a spot as its link would
            </Link>
          )}
        </Paragraph>
      )}
      <Paragraph textAlign="centered" mt="5">
        Not in line yet?{' '}
        <Link as={RouterLink} to="/#join">
          Join the waitlist
        </Link>
      </Paragraph>
    </Middle>
  );
}
