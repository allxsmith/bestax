import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Button, Group, Icon, Input, Paragraph } from '@allxsmith/bestax-bulma';
import { isEmail } from '../blocks/booking-form';
import { CallToAction } from '../blocks/call-to-action';

/** The newsletter's sign-up. A demo: a real site sends the address to its list. */
export function RootLetter() {
  const [email, setEmail] = useState('');
  const [problem, setProblem] = useState(false);
  const [tries, setTries] = useState(0);
  const [joined, setJoined] = useState(false);
  const noteRef = useRef<HTMLDivElement>(null);
  // The form goes once it's sent, so its thanks take the focus.
  useEffect(() => {
    if (joined) noteRef.current?.focus();
  }, [joined]);

  const send = (event: FormEvent) => {
    event.preventDefault();
    const good = isEmail(email);
    setTries(tries + 1);
    setProblem(!good);
    setJoined(good);
    if (!good) document.getElementById('letter-email')?.focus();
  };

  return (
    <CallToAction
      layout="centered"
      icon="envelope-open-text"
      titleId="letter-title"
      title="Get the Root Letter"
      text="One email a month: what we planted, what’s next, and the trees your gifts put in the ground."
      actions={
        <>
          {!joined && (
            <form noValidate onSubmit={send}>
              <Group
                breakpoint="tablet"
                justifyContent="center"
                alignItems="stretch"
                gap="1"
              >
                <Input
                  id="letter-email"
                  type="email"
                  aria-label="Your email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  iconLeftName="envelope"
                  value={email}
                  aria-invalid={problem || undefined}
                  aria-describedby="letter-note"
                  onChange={event => {
                    setEmail(event.target.value);
                    setProblem(false);
                  }}
                />
                <Button type="submit" color="white">
                  <Icon name="paper-plane" />
                  <span>Subscribe</span>
                </Button>
              </Group>
            </form>
          )}
          <div ref={noteRef} role="status" tabIndex={-1}>
            <Paragraph
              // New each time, so the same words are read again.
              key={tries}
              id="letter-note"
              textColor="white"
              textWeight={problem || joined ? 'semibold' : undefined}
              mt="3"
            >
              {joined
                ? `Thank you. The next Root Letter goes to ${email}.`
                : problem
                  ? 'Enter an email address, such as jordan@example.com.'
                  : 'No spam, and one click to leave.'}
            </Paragraph>
          </div>
        </>
      }
    />
  );
}
