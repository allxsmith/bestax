import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { Box, Button, Icon, Input, Title } from '@allxsmith/bestax-bulma';

/** Takes a flight's number to the page of today's flights. */
export function FlightLookup() {
  const navigate = useNavigate();
  const [number, setNumber] = useState('');
  const check = (event: FormEvent) => {
    event.preventDefault();
    void navigate(`/flights?q=${encodeURIComponent(number.trim())}`);
  };
  return (
    <Box fullHeight>
      <Title as="h2" textSize="5" mb="4">
        <Icon
          name="plane-departure"
          textColor="primary"
          colorShade="on-scheme"
        />{' '}
        Check a flight
      </Title>
      <form onSubmit={check}>
        <Input
          label="Flight or city"
          placeholder="SF 214"
          message="Leave it empty for all of today’s flights."
          value={number}
          autoComplete="off"
          onChange={event => setNumber(event.target.value)}
        />
        <Button type="submit" color="primary" mt="3">
          Check
        </Button>
      </form>
    </Box>
  );
}
