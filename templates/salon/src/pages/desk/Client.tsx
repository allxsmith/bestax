import { useState } from 'react';
import { Link as RouterLink, useParams } from 'react-router';
import {
  Block,
  Box,
  Button,
  Column,
  Columns,
  EmptyState,
  Flex,
  Paragraph,
  Span,
  Strong,
  Tag,
  Icon,
  TextArea,
  Title,
} from '@allxsmith/bestax-bulma';
import { PaleTag } from '../../blocks/pale-tones';
import { Heading, Line } from '../../composites/Parts';
import { useDraft } from '../../composites/useDraft';
import { LOOK } from '../../composites/looks';
import { TODAY, monthDay, relativeDay, time } from '../../data/dates';
import { personOf, serviceOf } from '../../data/salon';
import { clientOf, historyOf, setNote, useSalon } from '../../data/store';
import type { Client as Known } from '../../data/visits';

/** One client: how to reach them, what's booked and what has been. */
export function Client() {
  const { clientId } = useParams();
  const salon = useSalon();
  const client = clientOf(salon, clientId);
  if (!client)
    return (
      <Box>
        <EmptyState
          icon="user"
          titleAs="h1"
          title="No client here"
          description="They may have been added on another day of the demo."
        >
          <Button as={RouterLink} to="/desk/clients">
            All clients
          </Button>
        </EmptyState>
      </Box>
    );
  const coming = salon.visits
    .filter(
      visit =>
        visit.client === client.id &&
        visit.day >= TODAY &&
        visit.status !== 'done'
    )
    .sort((a, b) => a.day.localeCompare(b.day) || a.at - b.at);
  const past = historyOf(salon, client.id);
  return (
    <>
      <RouterLink to="/desk/clients">All clients</RouterLink>
      <Title as="h1" textSize="3" textSizeMobile="4" mb="4">
        {client.name}
      </Title>
      <Columns isDesktop gap="5">
        <Column>
          <Box>
            <Heading small>Booked</Heading>
            {coming.length ? (
              <ul className="salon-rows">
                {coming.map(visit => {
                  const look = LOOK[visit.status];
                  const Look = look.color ? PaleTag : Tag;
                  return (
                    <li key={visit.id}>
                      <Flex alignItems="center" flexWrap="wrap" gap="3" py="3">
                        <Block flexGrow="1" mb="0">
                          <Strong display="block">
                            {serviceOf(visit.service)?.name}
                          </Strong>
                          <Span textSize="7">
                            {relativeDay(visit.day)}, {time(visit.at)} with{' '}
                            {personOf(visit.who).first}
                          </Span>
                        </Block>
                        <Look color={look.color}>
                          <Icon name={look.icon} size="small" />
                          <span>{look.word}</span>
                        </Look>
                        <Button
                          as={RouterLink}
                          to={
                            visit.day === TODAY
                              ? '/desk'
                              : `/desk?day=${visit.day}`
                          }
                          size="small"
                          aria-label={`See the day, ${relativeDay(visit.day)}`}
                        >
                          See the day
                        </Button>
                      </Flex>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <Paragraph>Nothing booked.</Paragraph>
            )}
          </Box>
          <Box>
            <Heading small>Past visits</Heading>
            {past.length ? (
              <ul className="salon-rows">
                {past.map((visit, k) => (
                  <li key={`${visit.day}-${k}`}>
                    <Block py="3" mb="0">
                      <Strong display="block">
                        {serviceOf(visit.service)?.name}
                      </Strong>
                      <Span textSize="7">
                        {monthDay(visit.day)}, {personOf(visit.who).name}, $
                        {serviceOf(visit.service)?.price}
                      </Span>
                    </Block>
                  </li>
                ))}
              </ul>
            ) : (
              <Paragraph>This is their first time here.</Paragraph>
            )}
          </Box>
        </Column>
        <Column sizeDesktop="4">
          <Box style={{ overflowWrap: 'anywhere' }}>
            <Heading small>Reach them</Heading>
            <Line icon="phone">{client.phone}</Line>
            <Line icon="envelope">{client.email || 'No email'}</Line>
            <Line icon="bell">
              {client.email && !salon.quiet.includes(client.id)
                ? 'Reminder two hours before'
                : 'No reminders'}
            </Line>
          </Box>
          <Note key={client.id} client={client} />
        </Column>
      </Columns>
    </>
  );
}

function Note({ client }: { client: Known }) {
  const draft = useDraft(client.note ?? '');
  const [saved, setSaved] = useState(false);
  return (
    <Box>
      <form
        onSubmit={event => {
          event.preventDefault();
          setNote(client.id, draft.value);
          draft.clear();
          setSaved(true);
        }}
      >
        <TextArea
          id="client-note"
          label="Note"
          rows={4}
          maxLength={300}
          value={draft.value}
          onChange={event => {
            draft.set(event.target.value);
            setSaved(false);
          }}
          message={
            draft.changed
              ? `This changed while you were writing. It says "${client.note ?? ''}" now, and saving replaces that.`
              : 'They see it too, on their visits page.'
          }
        />
        <Flex alignItems="center" gap="3">
          <Button type="submit" color="primary" size="small">
            Save the note
          </Button>
          <Span role="status" textSize="7">
            {saved ? 'Saved.' : ''}
          </Span>
        </Flex>
      </form>
    </Box>
  );
}
