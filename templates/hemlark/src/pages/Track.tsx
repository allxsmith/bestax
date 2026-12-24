import { useState, type FormEvent } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router';
import {
  Box,
  Button,
  Column,
  Columns,
  Container,
  Icon,
  Input,
  Link,
  Message,
  Paragraph,
  Section,
} from '@allxsmith/bestax-bulma';
import { repairs } from '../aftercare';
import { useSession } from '../blocks/auth-kit';
import { DisplayTitle } from '../composites/DisplayTitle';
import { focusOn } from '../composites/focus';
import { useSay } from '../composites/useSay';
import { orderFor } from '../stores';

const MISSED =
  'We can’t find that pair. Check the number on your receipt, and that this is the email it came to.';

/** Finds an order by its number and the email it was placed with, for a shopper with no account. */
export function Track() {
  const navigate = useNavigate();
  const user = useSession()?.user;
  const [number, setNumber] = useState('');
  const [email, setEmail] = useState('');
  const [missed, setMissed] = useState(false);
  const [say, said] = useSay();

  const find = (event: FormEvent) => {
    event.preventDefault();
    const typed = number.trim().toUpperCase();
    const repair = repairs
      .get()
      .find(
        each =>
          each.id === typed &&
          each.email.toLowerCase() === email.trim().toLowerCase()
      );
    const order = orderFor(number, email);
    if (repair) void navigate(`/repairs/${repair.id}`);
    else if (order) void navigate(`/order/${order.id}`);
    else {
      setMissed(true);
      say(MISSED);
      focusOn('track-number');
    }
  };

  return (
    <Section size="medium" bgColor="scheme-main-bis">
      <Container breakpoint="desktop" isMax>
        <Columns isVCentered gap="6">
          <Column>
            <DisplayTitle as="h1" textSize="1" mb="4">
              Track an order
            </DisplayTitle>
            <Paragraph textSize="5" mb="5">
              No account needed. Your order number and the email you used are
              enough to follow it, send something back or book a repair.
            </Paragraph>
            <Paragraph>
              {user ? 'You’re signed in. ' : 'Have an account? '}
              <Link as={RouterLink} to="/account/orders">
                {user ? 'See every order' : 'Sign in to see every order'}
              </Link>
            </Paragraph>
          </Column>
          <Column>
            <Box>
              {said}
              {missed && (
                <Message color="danger" mb="4">
                  {MISSED}
                </Message>
              )}
              <form noValidate onSubmit={find}>
                <Input
                  id="track-number"
                  label="Order number"
                  iconLeftName="hashtag"
                  placeholder="HL-24817"
                  autoCapitalize="characters"
                  autoComplete="off"
                  value={number}
                  onChange={event => {
                    setNumber(event.target.value);
                    setMissed(false);
                  }}
                  color={missed ? 'danger' : undefined}
                  messageColor={missed ? 'danger' : undefined}
                  message={
                    missed
                      ? 'No order or repair with this number and email.'
                      : 'It starts with HL, or with M for a repair.'
                  }
                />
                <Input
                  id="track-email"
                  type="email"
                  label="Email"
                  iconLeftName="envelope"
                  placeholder="you@example.com"
                  autoComplete="email"
                  value={email}
                  onChange={event => {
                    setEmail(event.target.value);
                    setMissed(false);
                  }}
                />
                <Button
                  type="submit"
                  color="primary"
                  size="medium"
                  isFullwidth
                  mt="4"
                >
                  <span>Find my order</span>
                  <Icon name="arrow-right" />
                </Button>
              </form>
              <Paragraph textSize="7" textColor="grey" mt="4">
                <Icon name="flask" size="small" /> To try it, use HL-24816 with
                demo@example.com, or any order you place here.
              </Paragraph>
            </Box>
          </Column>
        </Columns>
      </Container>
    </Section>
  );
}
