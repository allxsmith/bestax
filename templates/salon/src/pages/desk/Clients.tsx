import { useDeferredValue, useState } from 'react';
import { Link as RouterLink } from 'react-router';
import {
  Block,
  Box,
  EmptyState,
  Flex,
  Input,
  Paragraph,
  Span,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import { ClientFace } from '../../composites/Parts';
import { TODAY, monthDay, relativeDay, time } from '../../data/dates';
import { personOf, serviceOf } from '../../data/salon';
import { historyOf, useSalon } from '../../data/store';

const digits = (text: string) => text.replace(/\D/g, '');

/** Everyone the salon knows, by name, with their last visit and their next. */
export function Clients() {
  const salon = useSalon();
  const [typed, setTyped] = useState('');
  const search = useDeferredValue(typed.trim().toLowerCase());
  const number = digits(search);
  const found = salon.clients
    .filter(
      client =>
        client.name.toLowerCase().includes(search) ||
        client.email.toLowerCase().includes(search) ||
        (number.length > 2 && digits(client.phone).includes(number))
    )
    .sort((a, b) => a.name.localeCompare(b.name));
  return (
    <>
      <Title as="h1" textSize="3" textSizeMobile="4" mb="4">
        Clients
      </Title>
      <Box>
        <Input
          label="Find a client"
          type="search"
          iconLeftName="magnifying-glass"
          placeholder="Name, email or phone"
          autoComplete="off"
          value={typed}
          onChange={event => setTyped(event.target.value)}
        />
        <Paragraph role="status" textSize="7" textColor="grey">
          {found.length} {found.length === 1 ? 'client' : 'clients'}
        </Paragraph>
        {found.length ? (
          <ul className="salon-rows">
            {found.map(client => {
              const next = salon.visits
                .filter(
                  visit =>
                    visit.client === client.id &&
                    visit.day >= TODAY &&
                    visit.status !== 'done'
                )
                .sort((a, b) => a.day.localeCompare(b.day) || a.at - b.at)[0];
              const last = historyOf(salon, client.id)[0];
              return (
                <li key={client.id}>
                  <Flex alignItems="center" flexWrap="wrap" gap="3" py="3">
                    <ClientFace name={client.name} />
                    <Block
                      mb="0"
                      flexGrow="1"
                      style={{ flexBasis: '12rem', overflowWrap: 'anywhere' }}
                    >
                      <Strong display="block">
                        <RouterLink to={`/desk/clients/${client.id}`}>
                          {client.name}
                        </RouterLink>
                      </Strong>
                      <Span textSize="7" textColor="grey">
                        {client.phone}
                      </Span>
                    </Block>
                    <Block
                      mb="0"
                      textSize="7"
                      flexGrow="1"
                      style={{ flexBasis: '12rem' }}
                    >
                      {next
                        ? `Next: ${relativeDay(next.day)}, ${time(next.at)}, ${personOf(next.who).first}`
                        : 'Nothing booked'}
                      <Span display="block" textColor="grey">
                        {last
                          ? `Last: ${monthDay(last.day)}, ${serviceOf(last.service)?.name.toLowerCase()}`
                          : 'New'}
                      </Span>
                    </Block>
                  </Flex>
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState
            icon="magnifying-glass"
            titleAs="h2"
            title="Nobody by that name"
            description="Try part of a name, or a phone number."
          />
        )}
      </Box>
    </>
  );
}
