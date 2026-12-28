import type { ComponentProps, ReactNode } from 'react';
import { Link as RouterLink } from 'react-router';
import {
  Avatar,
  Block,
  Button,
  Container,
  Flex,
  IconText,
  Paragraph,
  Section,
  Span,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import { useSalon, firstFor, type Slot } from '../data/store';
import { lasts, relativeDay, time } from '../data/dates';
import type { Person, Service } from '../data/salon';

/** One of the team, as their initials in their own color. Their name is always beside it. */
export function Face({
  person,
  size = '48x48',
}: {
  person: Person;
  size?: ComponentProps<typeof Avatar>['size'];
}) {
  return (
    <Avatar
      name={person.name}
      color={person.color}
      size={size}
      flexShrink="0"
      aria-hidden
    />
  );
}

/** A client, as their initials on gray. */
export function ClientFace({ name }: { name: string }) {
  return (
    <Avatar name={name} color="light" size="32x32" flexShrink="0" aria-hidden />
  );
}

/** A page's body on a tone: a Section round a Container. */
export function Band({
  muted,
  id,
  labelledBy,
  children,
}: {
  muted?: boolean;
  id?: string;
  labelledBy?: string;
  children: ReactNode;
}) {
  return (
    <Section
      id={id}
      aria-labelledby={labelledBy}
      bgColor={muted ? 'scheme-main-bis' : undefined}
    >
      <Container>{children}</Container>
    </Section>
  );
}

/** A page's one `h1` and the line under it. */
export function PageHead({
  title,
  lead,
}: {
  title: ReactNode;
  lead?: ReactNode;
}) {
  return (
    <Block mb="5">
      <Title as="h1" textSize="2" textSizeMobile="3" mb="2">
        {title}
      </Title>
      {lead && (
        <Paragraph textSize="5" textSizeMobile="6">
          {lead}
        </Paragraph>
      )}
    </Block>
  );
}

/** A section's heading. */
export function Heading({
  id,
  icon,
  small,
  children,
}: {
  id?: string;
  icon?: string;
  small?: boolean;
  children: ReactNode;
}) {
  return (
    <Title as="h2" id={id} textSize={small ? '4' : '3'} mb="4">
      {icon ? (
        <IconText
          iconProps={{ name: icon, textColor: 'primary', textSize: '5' }}
          display="inline-flex"
          flexWrap="nowrap"
        >
          <span>{children}</span>
        </IconText>
      ) : (
        children
      )}
    </Title>
  );
}

/** An icon and a line of text that wraps beside it. */
export function Line({
  icon,
  children,
}: {
  icon: string;
  children: ReactNode;
}) {
  return (
    <IconText
      iconProps={{
        name: icon,
        textColor: 'primary',
        colorShade: 'on-scheme',
        flexShrink: '0',
      }}
      display="flex"
      flexWrap="nowrap"
    >
      <span>{children}</span>
    </IconText>
  );
}

/** Where a booking of this service starts. */
export const bookPath = (service: Service, more: Record<string, string> = {}) =>
  `/book/time?${new URLSearchParams({ service: service.id, ...more })}`;

/** The services with their prices, each with a button that starts a booking. */
export function PriceList({
  services,
  person,
}: {
  services: Service[];
  /** Books with this person. */
  person?: Person;
}) {
  return (
    <ul className="salon-rows">
      {services.map(service => (
        <li key={service.id}>
          <Flex alignItems="center" gap="3" py="3">
            <Block flexGrow="1" mb="0">
              <Strong display="block">{service.name}</Strong>
              <Span textSize="7" textColor="grey">
                {service.text}
              </Span>
            </Block>
            <Block textAlign="right" mb="0" flexShrink="0">
              <Strong display="block">${service.price}</Strong>
              <Span textSize="7" textColor="grey">
                {lasts(service.slots)}
              </Span>
            </Block>
            <Button
              as={RouterLink}
              to={bookPath(service, person ? { with: person.id } : {})}
              size="small"
              flexShrink="0"
              aria-label={`Book: ${service.name}${person ? ` with ${person.first}` : ''}`}
            >
              Book
            </Button>
          </Flex>
        </li>
      ))}
    </ul>
  );
}

/** "First open: today, 2:00 PM", from the book. */
export function FirstOpen({ service }: { service: Service }) {
  const first = firstFor(useSalon(), service);
  return (
    <>
      {first
        ? `First open: ${relativeDay(first.day)}, ${time(first.at)}`
        : 'Fully booked for three weeks'}
    </>
  );
}

const LENGTH: Record<number, string> = {
  1: 'half an hour',
  2: 'an hour',
  3: 'an hour and a half',
  4: 'two hours',
};

/**
 * What a grid of times says under it: the ones already taken, which the grid
 * itself can only dim. TimeGrid's `message` ties it to the grid, so it's
 * read with it.
 */
export function takenLine(list: Slot[], slots: number) {
  if (!list.length) return 'There are no times on this day.';
  const taken = list.filter(slot => !slot.open).map(slot => slot.at);
  if (!taken.length) return 'Every time is open.';
  if (taken.length === list.length)
    return `Nothing is free for ${LENGTH[slots]} on this day.`;
  // Three or more in a row are said as one stretch.
  const runs: number[][] = [];
  for (const at of taken) {
    const run = runs[runs.length - 1];
    if (run && run[run.length - 1] === at - 1) run.push(at);
    else runs.push([at]);
  }
  const said = runs.flatMap(run =>
    run.length > 2
      ? [`${time(run[0])} through ${time(run[run.length - 1])}`]
      : run.map(at => time(at))
  );
  return `Not free for ${LENGTH[slots]}: ${said.join(', ')}.`;
}
