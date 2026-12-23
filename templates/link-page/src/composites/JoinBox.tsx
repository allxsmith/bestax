import { useRef, useState, type FormEvent } from 'react';
import {
  Block,
  Box,
  Button,
  Icon,
  Input,
  Paragraph,
  Title,
} from '@allxsmith/bestax-bulma';
import { focusOnArrival } from './focusOnArrival';
import { useSay } from './useSay';

/**
 * The band's letter. Nothing is sent: hand the address to your own mailing
 * list where `setJoined` is called.
 */
export function JoinBox() {
  const [email, setEmail] = useState('');
  const fieldRef = useRef<HTMLInputElement>(null);
  const [problem, setProblem] = useState('');
  const [say, said] = useSay();
  const [joined, setJoined] = useState(false);

  const join = (event: FormEvent) => {
    event.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      const wrong = 'Add an address like you@example.com.';
      setProblem(wrong);
      say(wrong);
      fieldRef.current?.focus();
      return;
    }
    setJoined(true);
  };

  return (
    <Box>
      <Title as="h2" textSize="5" mb="2">
        {joined ? 'You’re on the list' : 'Hear the next song first'}
      </Title>
      <div role="status">
        {joined && (
          <div ref={focusOnArrival} tabIndex={-1}>
            <Paragraph>
              <Icon name="circle-check" textColor="success" /> The next song
              lands in your inbox a week before anywhere else. We write about
              once a month.
            </Paragraph>
          </div>
        )}
      </div>
      {!joined && (
        <form noValidate onSubmit={join}>
          {said}
          <Paragraph mb="4">
            A letter about once a month, with new songs a week early.
          </Paragraph>
          <Input
            ref={fieldRef}
            label="Email"
            type="email"
            autoComplete="email"
            iconLeftName="envelope"
            value={email}
            onChange={event => {
              setEmail(event.target.value);
              setProblem('');
            }}
            message={problem || undefined}
            messageColor="danger"
            color={problem ? 'danger' : undefined}
            aria-invalid={problem ? true : undefined}
          />
          <Block mt="4" mb="0">
            <Button type="submit" color="primary" isFullwidth>
              Join the list
            </Button>
          </Block>
        </form>
      )}
    </Box>
  );
}
