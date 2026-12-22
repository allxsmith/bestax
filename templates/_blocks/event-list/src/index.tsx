// Events by date: rows, a grid of cards, or short lines for a sidebar, alone
// or in groups. An event can count its spots and offer a sign-up, and
// `SignUpDialog` is the dialog that opens.
import { useId, type ReactNode } from 'react';
import {
  Block,
  Box,
  Button,
  Flex,
  Grid,
  Cell,
  Icon,
  Paragraph,
  Progress,
  Span,
  Tag,
  Title,
  useLocale,
} from '@allxsmith/bestax-bulma';
import { Link } from 'react-router';
import '@fortawesome/fontawesome-free/css/all.min.css';
import './event-list.css';
import { DateTile, type EventColor, type EventItem } from './DateTile';
import { say, sayDays } from './dates';

export { DateTile, type EventColor, type EventItem } from './DateTile';
export { SignUpDialog, type SignUpDialogProps } from './SignUpDialog';

export interface EventGroup {
  heading: string;
  /** A Font Awesome name for the icon before the heading. */
  icon?: string;
  items: EventItem[];
}

export interface EventSignUp {
  /** What the button says, "Sign up". */
  label: string;
  icon?: string;
  onSelect: (event: EventItem) => void;
  /** For a full event: its button, such as a waitlist. Without it a full event says Full. */
  whenFull?: { label: string; icon?: string };
  /** Which events take a sign-up. Unset, those with `spots`. */
  for?: (event: EventItem) => boolean;
}

export interface EventListProps {
  /** The events, in the order they show. */
  items?: EventItem[];
  /** The same in groups, each under its heading: a month, or one event's shifts. */
  groups?: EventGroup[];
  /** The list's name for a screen reader, for one without groups. */
  label?: string;
  /** Boxes one under another, a grid of cards, or short lines with a rule between. */
  layout?: 'rows' | 'cards' | 'lines';
  /** Whether each event shows its date tile. */
  tile?: boolean;
  /** Puts each group of `lines` in a Box, with its heading at the top. */
  boxed?: boolean;
  /** The level of a group's heading. An event's title is one below it. */
  level?: 'h2' | 'h3';
  /** The least a card is wide, in Bulma's grid steps. */
  minCol?: 8 | 9 | 10 | 11 | 12 | 13 | 14;
  signUp?: EventSignUp;
  /** Buttons at an event's end, such as one that adds it to a calendar. */
  actions?: (event: EventItem) => ReactNode;
}

function SoftTag({
  label,
  color,
  icon,
}: {
  label: string;
  color: EventColor;
  icon?: string;
}) {
  return (
    <Tag isRounded backgroundColor={color} backgroundColorShade="soft">
      {icon && (
        <Icon
          name={icon}
          size="small"
          textColor={color}
          colorShade="on-scheme"
        />
      )}
      <Span textColor={color} colorShade="on-scheme">
        {label}
      </Span>
    </Tag>
  );
}

/** When and where, each with its icon. A longer event says the day it runs through. */
function WhenAndWhere({ event }: { event: EventItem }) {
  const { locale } = useLocale();
  const through =
    event.date && event.end && event.end > event.date
      ? `Through ${say(event.end, locale, { weekday: 'short', month: 'short', day: 'numeric' })}`
      : undefined;
  const when = [through, event.time].filter(Boolean).join(', ');
  if (!when && !event.place) return null;
  return (
    <Flex flexWrap="wrap" columnGap="2" rowGap="0" textSize="6">
      {when && (
        <Span>
          <Icon name="clock" size="small" textColor="grey" mr="1" />
          {when}
        </Span>
      )}
      {event.place && (
        <Span>
          <Icon name="location-dot" size="small" textColor="grey" mr="1" />
          {event.place}
        </Span>
      )}
    </Flex>
  );
}

const isFull = ({ spots }: EventItem) =>
  spots !== undefined && spots.taken >= spots.cap;

/** How many spots are left, over a bar of the ones taken. `which` names the bar's event. */
function Spots({
  event,
  which,
  waitlist,
}: {
  event: EventItem;
  which: string;
  waitlist: boolean;
}) {
  if (!event.spots) return null;
  const { taken, cap } = event.spots;
  const left = Math.max(cap - taken, 0);
  // Full is the end of it for a visitor, or the list of shifts done for the page.
  const words =
    left === 0
      ? waitlist
        ? 'Full'
        : 'All filled'
      : `${left} ${left === 1 ? 'spot' : 'spots'} left`;
  return (
    <Block className="event-list-spots" mb="0">
      <Flex justifyContent="space-between" gap="1" mb="1" textSize="7">
        <Span textWeight="semibold">{words}</Span>
        <Span textColor="grey">
          {taken} of {cap}
        </Span>
      </Flex>
      <Progress
        value={taken}
        max={cap}
        size="small"
        color={left > 0 ? 'primary' : waitlist ? 'danger' : 'success'}
        aria-label={`Spots taken: ${which}`}
      />
    </Block>
  );
}

/** The spots, the sign-up and the page's own buttons, in that order. */
function End({
  event,
  signUp,
  actions,
}: {
  event: EventItem;
  signUp?: EventSignUp;
  actions?: EventListProps['actions'];
}) {
  const { locale } = useLocale();
  const full = isFull(event);
  const takes =
    signUp && (signUp.for ? signUp.for(event) : event.spots !== undefined);
  const button = full ? signUp?.whenFull : signUp;
  const own = actions?.(event);
  if (!event.spots && !takes && !own) return null;
  // Shifts share a title, and so does an event that repeats, so the day and
  // the time tell them apart.
  const which = [
    event.title,
    event.date && sayDays(event.date, event.end, locale),
    event.time,
  ]
    .filter(Boolean)
    .join(', ');
  return (
    <div className="event-list-end">
      <Spots
        event={event}
        which={which}
        waitlist={signUp?.whenFull !== undefined}
      />
      {takes &&
        (button ? (
          <Button
            type="button"
            size="small"
            color={full ? undefined : 'primary'}
            aria-label={`${button.label}: ${which}`}
            onClick={() => signUp.onSelect(event)}
          >
            {button.icon && <Icon name={button.icon} />}
            <span>{button.label}</span>
          </Button>
        ) : (
          <SoftTag label="Full" color="success" icon="check" />
        ))}
      {own}
    </div>
  );
}

type Level = 'h2' | 'h3' | 'h4';

function EventTitle({
  event,
  level,
  textSize,
}: {
  event: EventItem;
  level: Level;
  textSize: '5' | '6';
}) {
  return (
    <Title as={level} textSize={textSize} textWeight="semibold" mb="0">
      {event.to ? (
        <Link to={event.to} className="event-list-title">
          {event.title}
        </Link>
      ) : (
        event.title
      )}
    </Title>
  );
}

interface EventProps {
  event: EventItem;
  level: Level;
  tile: boolean;
  signUp?: EventSignUp;
  actions?: EventListProps['actions'];
}

const Tags = ({ event }: { event: EventItem }) => (
  <>
    {event.tag && <SoftTag {...event.tag} />}
    {event.note && <SoftTag {...event.note} />}
  </>
);

function EventRow({ event, level, tile, signUp, actions }: EventProps) {
  return (
    <Box p="4" mb="0">
      <div className="event-list-row">
        {tile && event.date && (
          <DateTile
            date={event.date}
            end={event.end}
            color={event.color ?? event.tag?.color}
            isLarge
          />
        )}
        <div className="event-list-words">
          <Flex flexWrap="wrap" alignItems="center" gap="1">
            <EventTitle event={event} level={level} textSize="5" />
            <Tags event={event} />
          </Flex>
          {event.text && <Paragraph my="1">{event.text}</Paragraph>}
          <WhenAndWhere event={event} />
        </div>
        <End event={event} signUp={signUp} actions={actions} />
      </div>
    </Box>
  );
}

function EventCard({ event, level, tile, signUp, actions }: EventProps) {
  return (
    <Box className="event-list-card" p="5" mb="0">
      <Flex gap="2" alignItems="flex-start" mb="3">
        {tile && event.date && (
          <DateTile
            date={event.date}
            end={event.end}
            color={event.color ?? event.tag?.color}
            isLarge
          />
        )}
        <div>
          {event.tag && <SoftTag {...event.tag} />}
          <Block mt="1" mb="0">
            <EventTitle event={event} level={level} textSize="5" />
          </Block>
        </div>
      </Flex>
      {event.text && <Paragraph mb="3">{event.text}</Paragraph>}
      <WhenAndWhere event={event} />
      <div className="event-list-foot">
        <Flex
          flexWrap="wrap"
          alignItems="center"
          justifyContent="space-between"
          gap="1"
          pt="4"
        >
          {event.note && <SoftTag {...event.note} />}
          <End event={event} signUp={signUp} actions={actions} />
        </Flex>
      </div>
    </Box>
  );
}

/** One line: the tile, the title, and when and where in a small line under it. */
function EventLine({
  event,
  level,
  tile,
  signUp,
  actions,
  inset,
}: EventProps & { inset: boolean }) {
  const { locale } = useLocale();
  const through =
    event.date && event.end && event.end > event.date
      ? `Through ${say(event.end, locale, { month: 'short', day: 'numeric' })}`
      : undefined;
  const when = [through, event.time, event.place].filter(Boolean).join(', ');
  return (
    <Block
      className={`event-list-line${event.selected ? ' is-selected' : ''}`}
      aria-current={event.selected ? 'true' : undefined}
      mb="0"
      px={inset ? '5' : undefined}
      py="3"
    >
      <div className="event-list-row">
        {tile && event.date && (
          <DateTile
            date={event.date}
            end={event.end}
            color={event.color ?? event.tag?.color}
          />
        )}
        <div className="event-list-words">
          <EventTitle event={event} level={level} textSize="6" />
          {when && <Paragraph textSize="7">{when}</Paragraph>}
        </div>
        <End event={event} signUp={signUp} actions={actions} />
      </div>
    </Block>
  );
}

export function EventList({
  items,
  groups,
  label,
  layout = 'rows',
  tile = true,
  boxed = false,
  level = 'h2',
  minCol = 12,
  signUp,
  actions,
}: EventListProps) {
  const id = useId();

  const draw = (events: EventItem[], names: object, under: Level) => {
    const shared = { level: under, tile, signUp, actions };
    if (layout === 'cards')
      return (
        <Grid role="list" minCol={minCol} className="event-list" {...names}>
          {events.map(event => (
            <Cell role="listitem" key={event.id}>
              <EventCard event={event} {...shared} />
            </Cell>
          ))}
        </Grid>
      );
    return (
      // The role, since Safari drops a list's with its markers.
      <ul role="list" className={`event-list is-${layout}`} {...names}>
        {events.map(event => (
          <li key={event.id}>
            {layout === 'lines' ? (
              <EventLine event={event} inset={boxed} {...shared} />
            ) : (
              <EventRow event={event} {...shared} />
            )}
          </li>
        ))}
      </ul>
    );
  };

  if (!groups) {
    const list = draw(items ?? [], { 'aria-label': label }, level);
    return boxed && layout === 'lines' ? (
      <Box p="0" mb="0">
        {list}
      </Box>
    ) : (
      list
    );
  }

  const under = level === 'h2' ? 'h3' : 'h4';
  return groups.map((group, k) => {
    const named = { 'aria-labelledby': `${id}-${k}` };
    const heading = (
      <Title as={level} id={`${id}-${k}`} textSize="5" mb="0">
        {group.icon && (
          <Icon
            name={group.icon}
            textColor="primary"
            colorShade="on-scheme"
            mr="2"
          />
        )}
        {group.heading}
      </Title>
    );
    return boxed && layout === 'lines' ? (
      <Box key={`${group.heading}-${k}`} p="0">
        <Block px="5" pt="4" pb="2" mb="0">
          {heading}
        </Block>
        {draw(group.items, named, under)}
      </Box>
    ) : (
      <Block key={`${group.heading}-${k}`} mb="6">
        <Block mb="4">{heading}</Block>
        {draw(group.items, named, under)}
      </Block>
    );
  });
}
