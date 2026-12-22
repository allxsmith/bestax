import { useState, type FormEvent } from 'react';
import {
  Box,
  Button,
  Container,
  Flex,
  Icon,
  Input,
  Paragraph,
  Section,
} from '@allxsmith/bestax-bulma';
import { api } from '../api';
import { isEmail } from '../forms';
import { DisplayTitle } from './DisplayTitle';
import { focusOnArrival, focusOn } from './focus';
import { useSay } from './useSay';

const FIELD = 'letters-email';

/** The monthly letter's sign-up. Its welcome lands in the demo's inbox. */
export function Letters() {
  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [problem, setProblem] = useState<string>();
  const [say, said] = useSay();
  const refuse = (why: string) => {
    setProblem(why);
    say(why);
    focusOn(FIELD);
  };
  const subscribe = async (event: FormEvent) => {
    event.preventDefault();
    if (!isEmail(email)) {
      refuse('Enter an email like name@example.com.');
      return;
    }
    setProblem(undefined);
    setState('sending');
    try {
      await api.letter({
        to: email.trim(),
        subject: 'Welcome to letters from the cutting table',
        text: 'One letter a month: new cloth, repair stories and early word on small runs. This is a demo, so there is no next one.',
      });
      setState('sent');
    } catch {
      setState('idle');
      refuse('That didn’t send. Try again in a moment.');
    }
  };
  return (
    <Section>
      <Container>
        <Box
          bgColor="primary"
          textColor="white"
          textAlign="centered"
          p="6"
          mb="0"
        >
          <Icon name="envelope-open-text" size="large" textSize="3" />
          <DisplayTitle as="h2" textSize="2" textColor="white" mt="2" mb="3">
            Letters from the cutting table
          </DisplayTitle>
          <Paragraph mb="5">
            New cloth, repair stories and early word on small runs. One email a
            month.
          </Paragraph>
          <div role="status">
            {state === 'sent' && (
              <div ref={focusOnArrival} tabIndex={-1}>
                <Paragraph textWeight="semibold">
                  <Icon name="check" /> You’re on the list. The welcome is in
                  the page viewer’s inbox.
                </Paragraph>
              </div>
            )}
          </div>
          {state !== 'sent' && (
            <form noValidate onSubmit={event => void subscribe(event)}>
              {said}
              <Flex
                justifyContent="center"
                alignItems="flex-start"
                flexWrap="wrap"
                gap="2"
              >
                <Input
                  id={FIELD}
                  type="email"
                  autoComplete="email"
                  aria-label="Email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={event => setEmail(event.target.value)}
                  color={problem ? 'danger' : undefined}
                  message={problem}
                  aria-invalid={problem ? true : undefined}
                />
                <Button
                  type="submit"
                  color="white"
                  isLoading={state === 'sending'}
                >
                  Subscribe
                </Button>
              </Flex>
            </form>
          )}
          <Paragraph textSize="7" mt="3">
            A demo form: the letter goes no further than this browser.
          </Paragraph>
        </Box>
      </Container>
    </Section>
  );
}
