import { useRef, useState, type FormEvent } from 'react';
import { Link as RouterLink } from 'react-router';
import {
  Box,
  Button,
  Buttons,
  Icon,
  Input,
  Radio,
  Radios,
  StatusRegion,
} from '@allxsmith/bestax-bulma';
import { isEmail } from '../blocks/waitlist';
import { Middle } from '../composites/Middle';
import { PageTitle, focusTitle } from '../composites/PageTitle';
import { REASONS } from '../content';
import { latestSpot, leave } from '../line';

export function Leave() {
  const [email, setEmail] = useState(() => latestSpot()?.email ?? '');
  const [reason, setReason] = useState('');
  const [problem, setProblem] = useState('');
  // What a refused form says aloud. Moving the focus isn't enough, since Enter
  // can send the form from the field that's wrong.
  const [said, setSaid] = useState<{ id: string; text: string }[]>([]);
  const [status, setStatus] = useState<'open' | 'leaving' | 'left'>('open');
  const [left, setLeft] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const refuse = (text: string) => {
    setProblem(text);
    setSaid(([last]) => [{ id: String(Number(last?.id ?? 0) + 1), text }]);
    inputRef.current?.focus();
  };

  const remove = async (event: FormEvent) => {
    event.preventDefault();
    if (status === 'leaving') return;
    const address = email.trim();
    if (!isEmail(address)) {
      refuse('Enter the whole email address you joined with.');
      return;
    }
    setEmail(address);
    setStatus('leaving');
    try {
      await leave(address);
    } catch {
      setStatus('open');
      refuse('That didn’t go through. Try again in a minute.');
      return;
    }
    setLeft(address);
    setStatus('left');
    focusTitle();
  };

  if (status === 'left') {
    return (
      <Middle>
        <Box p="5" textAlign="centered">
          <PageTitle icon="hand" title="You’re off the list">
            If {left} was in line, we deleted it and its place. If you change
            your mind, you can join again, at the back of the line.
          </PageTitle>
          <Button as={RouterLink} to="/">
            <Icon name="arrow-left" size="small" />
            <span>Back to Tapewright</span>
          </Button>
        </Box>
      </Middle>
    );
  }
  return (
    <Middle>
      <Box p="5">
        <PageTitle title="Leave the waitlist">
          We’ll delete your email and your place in line today. This can’t be
          undone.
        </PageTitle>
        <form onSubmit={event => void remove(event)} noValidate>
          <StatusRegion items={said} describe={({ text }) => text} />
          <Input
            ref={inputRef}
            type="email"
            autoComplete="email"
            label="Email"
            iconLeftName="envelope"
            value={email}
            color={problem ? 'danger' : undefined}
            message={problem || undefined}
            messageColor="danger"
            onChange={event => {
              setEmail(event.target.value);
              setProblem('');
            }}
          />
          <Radios
            as="fieldset"
            label="Why are you leaving? (optional)"
            name="reason"
            value={reason}
            onChange={setReason}
            className="tape-reasons"
          >
            {REASONS.map(one => (
              <Radio key={one} value={one}>
                {one}
              </Radio>
            ))}
          </Radios>
          <Buttons mt="5" mb="0">
            <Button
              type="submit"
              color="danger"
              isOutlined
              textColor="danger"
              colorShade="on-scheme"
              isLoading={status === 'leaving'}
            >
              <Icon name="user-minus" size="small" />
              <span>Remove me from the list</span>
            </Button>
            <Button as={RouterLink} to="/spot" color="text">
              Keep my spot
            </Button>
          </Buttons>
        </form>
      </Box>
    </Middle>
  );
}
