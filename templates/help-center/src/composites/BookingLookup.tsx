import { useState, type FormEvent } from 'react';
import { Link as RouterLink } from 'react-router';
import {
  Box,
  Button,
  Column,
  Columns,
  DescriptionList,
  Icon,
  Input,
  Link,
  Paragraph,
  Title,
} from '@allxsmith/bestax-bulma';
import { BOOKING } from '../content';
import { useSay } from './useSay';

const FOUND = `Found your booking: ${BOOKING.trip}, flight ${BOOKING.flight}, ${BOOKING.day}.`;
const MISSING = `We can’t find that one. This demo has a single booking, ${BOOKING.code} for ${BOOKING.lastName}.`;

/**
 * Finds a booking by its code and a last name. It knows the one booking in
 * content.ts: ask your own bookings service in `find`.
 */
export function BookingLookup() {
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [answer, setAnswer] = useState<'none' | 'found' | 'missing'>('none');
  const [say, said] = useSay();

  const find = (event: FormEvent) => {
    event.preventDefault();
    const matches =
      code.trim().toUpperCase() === BOOKING.code &&
      name.trim().toLowerCase() === BOOKING.lastName.toLowerCase();
    setAnswer(matches ? 'found' : 'missing');
    say(matches ? FOUND : MISSING);
  };

  return (
    <Box fullHeight>
      <Title as="h2" textSize="5" mb="4">
        <Icon name="ticket" textColor="primary" colorShade="on-scheme" /> Find
        your booking
      </Title>
      <form onSubmit={find}>
        {said}
        <Columns gap="3">
          <Column>
            <Input
              label="Booking code"
              placeholder={BOOKING.code}
              value={code}
              autoComplete="off"
              onChange={event => setCode(event.target.value)}
            />
          </Column>
          <Column>
            <Input
              label="Last name"
              placeholder={BOOKING.lastName}
              value={name}
              autoComplete="family-name"
              onChange={event => setName(event.target.value)}
            />
          </Column>
        </Columns>
        <Button type="submit" color="primary" mt="3">
          Find it
        </Button>
      </form>
      {answer === 'missing' && <Paragraph mt="4">{MISSING}</Paragraph>}
      {answer === 'found' && (
        <>
          <DescriptionList orientation="horizontal" mt="4" mb="3">
            <DescriptionList.Item label="Trip" value={BOOKING.trip} />
            <DescriptionList.Item
              label="Flight"
              value={`${BOOKING.flight}, ${BOOKING.day}`}
            />
            <DescriptionList.Item label="Fare" value={BOOKING.fare} />
            <DescriptionList.Item label="Bags" value={BOOKING.bags} />
          </DescriptionList>
          <Link as={RouterLink} to="/articles/change-a-flight">
            Change this flight
          </Link>
        </>
      )}
    </Box>
  );
}
