import { useState, type FormEvent } from 'react';
import {
  Block,
  Box,
  Button,
  Icon,
  Input,
  Paragraph,
  Title,
} from '@allxsmith/bestax-bulma';
import { IconTile } from '../blocks/marketing-kit';

/**
 * New posts by email. Nothing is sent: hand the address to your own mailing
 * list where `setJoined` is called.
 */
export function Subscribe() {
  const [email, setEmail] = useState('');
  const [problem, setProblem] = useState('');
  const [joined, setJoined] = useState('');

  const join = (event: FormEvent) => {
    event.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setProblem('Add an address like you@example.com.');
      return;
    }
    setJoined(email.trim());
  };

  return (
    <Box>
      <IconTile name="envelope-open-text" />
      <Title as="h2" textSize="5" mt="4" mb="2">
        New posts by email
      </Title>
      <div role="status">
        {joined && (
          <Paragraph>
            <Icon name="circle-check" textColor="success" /> You’re on the list.
            The next post goes to {joined}.
          </Paragraph>
        )}
      </div>
      {!joined && (
        <form noValidate onSubmit={join}>
          <Paragraph mb="4">
            One email a month, when there’s a post. Nothing else, ever.
          </Paragraph>
          <Input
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
              <Icon name="paper-plane" />
              <span>Subscribe</span>
            </Button>
          </Block>
        </form>
      )}
    </Box>
  );
}
