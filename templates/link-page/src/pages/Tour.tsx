import { useState } from 'react';
import {
  Box,
  Button,
  Collapse,
  Flex,
  Icon,
  Span,
  SubTitle,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import { DateTile } from '../composites/DateTile';
import { TicketDialog } from '../composites/TicketDialog';
import { useTitle } from '../composites/useTitle';
import { PAST, SHOWS, type Show } from '../content';

export function Tour() {
  useTitle('Spring tour');
  const [buying, setBuying] = useState<Show | null>(null);
  return (
    <>
      <Flex
        flexDirection="column"
        alignItems="center"
        textAlign="centered"
        mb="5"
      >
        <Tag color="primary" isRounded size="medium">
          <Icon name="ticket" size="small" />
          <span>Paper Moons tour</span>
        </Tag>
        <Title as="h1" textSize="2" textWeight="bold" mt="3" mb="2">
          Spring 2027
        </Title>
        <SubTitle as="p" textSize="5">
          {SHOWS.length} nights, small rooms, and the whole album live.
        </SubTitle>
      </Flex>
      {SHOWS.map(show => (
        <Box key={show.day} p="3" mb="3">
          <Flex alignItems="center" gap="4">
            <DateTile day={show.day} />
            <Span flexGrow="1">
              <Span display="block" textWeight="semibold">
                {show.city}
              </Span>
              <Span display="block" textSize="7">
                {show.venue}
              </Span>
              {show.left === 'few' && (
                <Tag color="warning" isRounded mt="1">
                  Few left
                </Tag>
              )}
            </Span>
            {show.left === 'none' ? (
              <Tag isRounded size="medium">
                Sold out
              </Tag>
            ) : (
              <Button
                color="primary"
                isRounded
                size="small"
                aria-label={`Tickets for ${show.city}, ${show.venue}`}
                onClick={() => setBuying(show)}
              >
                <Icon name="ticket" size="small" />
                <span>Tickets</span>
              </Button>
            )}
          </Flex>
        </Box>
      ))}
      <Collapse title="Past shows">
        {PAST.map(({ when, city, venue }) => (
          <Flex key={when} justifyContent="space-between" gap="4" mb="2">
            <span>
              {city}, {venue}
            </span>
            <span>{when}</span>
          </Flex>
        ))}
      </Collapse>
      {buying && <TicketDialog show={buying} onClose={() => setBuying(null)} />}
    </>
  );
}
