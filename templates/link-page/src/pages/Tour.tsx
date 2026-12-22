import { useState } from 'react';
import {
  Block,
  Box,
  Button,
  Collapse,
  Flex,
  Icon,
  Span,
  Strong,
  SubTitle,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import { DateTile } from '../composites/DateTile';
import { TicketDialog } from '../composites/TicketDialog';
import { useTitle } from '../composites/useTitle';
import { PAST, TOUR, upcoming, type Show } from '../content';

export function Tour() {
  useTitle(TOUR.title);
  const shows = upcoming();
  const [buying, setBuying] = useState<Show | null>(null);
  const [isPastOpen, setPastOpen] = useState(false);
  return (
    <>
      <Flex
        flexDirection="column"
        alignItems="center"
        textAlign="centered"
        mb="5"
      >
        <Tag color="primary" isRounded size="medium">
          <Icon name="ticket" size="small" mx="1" />
          <span>Paper Moons tour</span>
        </Tag>
        <Title as="h1" textSize="2" textWeight="bold" mt="3" mb="2">
          {TOUR.season}
        </Title>
        <SubTitle as="p" textSize="5">
          {shows.length
            ? `${shows.length} ${shows.length === 1 ? 'night' : 'nights'}, small rooms, and the whole album live.`
            : 'No dates right now. The band’s letter has the next ones first.'}
        </SubTitle>
      </Flex>
      {shows.map(show => (
        <Box key={show.day} p="3" mb="3">
          <Flex alignItems="center" gap="3">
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
              <Tag isRounded>Sold out</Tag>
            ) : (
              <Button
                color="primary"
                isRounded
                size="small"
                aria-label={`Tickets for ${show.city}, ${show.venue}`}
                onClick={() => setBuying(show)}
              >
                Tickets
              </Button>
            )}
          </Flex>
        </Box>
      ))}
      <Collapse
        bordered
        onOpenChange={setPastOpen}
        trigger={
          <Flex p="4" justifyContent="space-between" alignItems="center">
            <Strong>Past shows</Strong>
            <Icon name={isPastOpen ? 'chevron-up' : 'chevron-down'} />
          </Flex>
        }
      >
        <Block p="4">
          {PAST.map(({ when, city, venue }) => (
            <Flex key={when} justifyContent="space-between" gap="4" mb="2">
              <span>
                {city}, {venue}
              </span>
              <span>{when}</span>
            </Flex>
          ))}
        </Block>
      </Collapse>
      {buying && <TicketDialog show={buying} onClose={() => setBuying(null)} />}
    </>
  );
}
