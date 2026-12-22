import { useState } from 'react';
import {
  Box,
  Button,
  Buttons,
  Flex,
  Icon,
  Span,
  SubTitle,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import { Cover } from '../composites/Cover';
import { DateTile } from '../composites/DateTile';
import { JoinBox } from '../composites/JoinBox';
import { LinkRow } from '../composites/LinkRow';
import { TicketDialog } from '../composites/TicketDialog';
import { useTitle } from '../composites/useTitle';
import { BAND, DOORS, SHOWS, SOCIALS, lengthLine, tourLine } from '../content';

/** The first show with a ticket left. */
const NEXT = SHOWS.find(show => show.left !== 'none') ?? SHOWS[0];

export function Home() {
  useTitle();
  const [isBuying, setBuying] = useState(false);
  return (
    <>
      <Flex flexDirection="column" alignItems="center" textAlign="centered">
        <Cover size="medium" />
        <Title as="h1" textSize="2" textWeight="bold" mt="5" mb="2">
          {BAND.name}
        </Title>
        <SubTitle as="p" textSize="5" mb="4">
          {BAND.line}
        </SubTitle>
        <Buttons isCentered mb="5">
          {SOCIALS.map(({ icon, label, href }) => (
            <Button key={label} as="a" href={href} isRounded aria-label={label}>
              <Icon name={icon} variant="brands" />
            </Button>
          ))}
          <Button
            as="a"
            href={`mailto:${BAND.booking}`}
            isRounded
            aria-label="Email"
          >
            <Icon name="envelope" />
          </Button>
        </Buttons>
      </Flex>

      <LinkRow
        to="/paper-moons"
        icon="compact-disc"
        title="Paper Moons, out March 14"
        line={`${lengthLine}, the credits and the vinyl`}
        isPrimary
      />
      <LinkRow to="/tour" icon="ticket" title="Spring tour" line={tourLine} />
      <LinkRow
        to="/booking"
        icon="envelope-open-text"
        title="Booking and press"
        line="Festivals, venues, interviews"
      />

      <Box mt="5">
        <Flex justifyContent="space-between" alignItems="center" mb="3">
          <Title as="h2" textSize="6" mb="0">
            Next show
          </Title>
          {NEXT.left === 'few' && (
            <Tag color="warning" isRounded>
              Few left
            </Tag>
          )}
        </Flex>
        <Flex alignItems="center" gap="3">
          <DateTile day={NEXT.day} />
          <Span flexGrow="1">
            <Span display="block" textWeight="semibold">
              {NEXT.venue}, {NEXT.city}
            </Span>
            <Span display="block" textSize="7">
              Doors {DOORS}, with {NEXT.guest}
            </Span>
          </Span>
          <Button
            color="primary"
            isRounded
            size="small"
            onClick={() => setBuying(true)}
          >
            Tickets
          </Button>
        </Flex>
      </Box>

      <JoinBox />
      {isBuying && (
        <TicketDialog show={NEXT} onClose={() => setBuying(false)} />
      )}
    </>
  );
}
