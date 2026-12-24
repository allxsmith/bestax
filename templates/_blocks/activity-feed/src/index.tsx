// An activity feed: what just happened, newest first. Each event has a line
// saying what happened, a line of detail, a figure such as an amount, and
// when. As a Timeline, each sits on the rail with an icon in its marker,
// tinted by what kind of event it is; as a list, each is a row with an
// avatar for who or what it's about, divided edge to edge in a flush section
// box. A live feed, one that grows on its own, tells screen readers about
// each event that arrives and tints the newest row.
import { useState, type ReactNode } from 'react';
import {
  Avatar,
  Column,
  Columns,
  Divider,
  Flex,
  Icon,
  Paragraph,
  Skeleton,
  Span,
  Strong,
  Timeline,
} from '@allxsmith/bestax-bulma';
import '@fortawesome/fontawesome-free/css/all.min.css';

type Tone = 'primary' | 'link' | 'info' | 'success' | 'warning' | 'danger';

export interface ActivityEvent {
  id: string;
  /** A Font Awesome name for the icon in the event's marker. */
  icon: string;
  /** The marker's color, by what kind of event it is, and the tint of a live list's newest row. */
  color?: Tone;
  /** In a list, who or what the event is about, whose initials its avatar shows. Left out, its icon. */
  subject?: string;
  /** What happened, in a line. */
  title: ReactNode;
  /** A line of detail under it. */
  detail?: ReactNode;
  /** A figure at the end of the title's line, such as an amount. */
  value?: ReactNode;
  /** When, written for people: "4 min ago". */
  time: ReactNode;
  /** When, for machines, as an ISO date and time. */
  dateTime?: string;
  /** What a screen reader hears when a live feed gains this event. Left out, its title, if that's text. */
  announce?: string;
}

export interface ActivityFeedProps {
  /** The events, newest first. */
  events: ActivityEvent[];
  /** Whether the feed grows on its own, so each new event is announced. */
  live?: boolean;
  /** Skeleton events while the feed loads. */
  loading?: boolean;
  /** How many skeleton events `loading` shows. */
  rows?: number;
  /** What shows with no events, such as an `EmptyState`. */
  empty?: ReactNode;
  /** A Timeline on its rail, or a list of rows with an avatar each, for a flush section box. */
  variant?: 'timeline' | 'list';
}

/** A list's row: a divider above every row but the first, then its columns. */
function Row({
  first,
  tint,
  children,
}: {
  first: boolean;
  tint?: Tone;
  children: ReactNode;
}) {
  return (
    <li>
      {!first && <Divider my="0" />}
      <Columns
        isMobile
        isVCentered
        gap="2"
        px="5"
        py="1"
        mx="0"
        my="0"
        bgColor={tint}
        backgroundColorShade={tint ? 'soft' : undefined}
      >
        {children}
      </Columns>
    </li>
  );
}

function List({ events, live }: { events: ActivityEvent[]; live: boolean }) {
  return (
    <Flex as="ul" role="list" flexDirection="column">
      {events.map((event, k) => (
        <Row
          key={event.id}
          first={k === 0}
          tint={live && k === 0 ? (event.color ?? 'success') : undefined}
        >
          {/* On a phone the avatar or the icon steps aside, so the event and
              its value have the row. */}
          <Column isNarrow displayMobile="none">
            {event.subject ? (
              <Avatar
                name={event.subject}
                size={36}
                shape="rounded"
                color={event.color}
                aria-hidden
              />
            ) : (
              <Icon
                name={event.icon}
                size="medium"
                bgColor={event.color}
                backgroundColorShade="soft"
                textColor={event.color}
                colorShade="bold"
                radius="normal"
              />
            )}
          </Column>
          <Column>
            <Strong display="block">{event.title}</Strong>
            {event.detail && (
              <Paragraph textSize="7" textColor="grey">
                {event.detail}
              </Paragraph>
            )}
          </Column>
          <Column isNarrow textAlign="right">
            {event.value !== undefined && (
              <Strong display="block">{event.value}</Strong>
            )}
            <Paragraph textSize="7" textColor="grey">
              {event.dateTime ? (
                <time dateTime={event.dateTime}>{event.time}</time>
              ) : (
                event.time
              )}
            </Paragraph>
          </Column>
        </Row>
      ))}
    </Flex>
  );
}

/**
 * The words to announce when events arrive: those the list gains ahead of
 * the event it last showed first. A list that loads, swaps for another set,
 * loses its newest event, or changes while it's loading or as a load ends
 * has gained nothing, so it announces nothing.
 * The newest event's id is kept in state and moved on as it changes, during
 * render, as React does for state that follows a prop.
 */
function useArrival(events: ActivityEvent[], live: boolean, loading: boolean) {
  const newest = events[0]?.id;
  const [shown, setShown] = useState(newest);
  const [said, setSaid] = useState({ text: '', count: 0 });
  // Whether the last render was loading: a load's events often land in the
  // same render that ends it, and they're where the feed starts from too.
  const [wasLoading, setWasLoading] = useState(loading);
  if (loading !== wasLoading) setWasLoading(loading);
  if (newest !== shown) {
    setShown(newest);
    const before = events.findIndex(event => event.id === shown);
    // What a load brings is where the feed starts from, not news, so a list
    // that changes while it loads, or as it finishes, moves the baseline and
    // says nothing.
    const loaded = loading || wasLoading;
    if (live && !loaded && shown !== undefined && before > 0) {
      const first = events[0];
      const words =
        first.announce ??
        (typeof first.title === 'string' ? first.title : 'an event');
      setSaid({
        text:
          before === 1
            ? `New: ${words}`
            : `${before} new, the latest: ${words}`,
        count: said.count + 1,
      });
    }
  }
  // A space that comes and goes changes the region's text each time, so the
  // same words arriving twice are read twice.
  return said.text && `${said.text}${said.count % 2 ? '\u00a0' : ''}`;
}

export function ActivityFeed({
  events,
  live = false,
  loading = false,
  rows = 4,
  empty,
  variant = 'timeline',
}: ActivityFeedProps) {
  const said = useArrival(events, live, loading);
  // The region is there from the first render, whatever the feed shows, since
  // a screen reader reads changes to a region it already knows.
  const status = live && (
    <Span visibility="sr-only" role="status">
      {said}
    </Span>
  );
  return (
    <>
      <Feed
        events={events}
        live={live}
        loading={loading}
        rows={rows}
        empty={empty}
        variant={variant}
      />
      {status}
    </>
  );
}

function Feed({
  events,
  live,
  loading,
  rows,
  empty,
  variant,
}: Required<Omit<ActivityFeedProps, 'empty'>> &
  Pick<ActivityFeedProps, 'empty'>) {
  if (loading && variant === 'list') {
    return (
      <Flex as="ul" role="list" flexDirection="column" aria-busy>
        {Array.from({ length: rows }, (_, k) => (
          <Row key={k} first={k === 0}>
            <Column isNarrow>
              <Icon name="clock" size="medium" textColor="grey" />
            </Column>
            <Column>
              <Skeleton variant="lines" lines={2} />
            </Column>
          </Row>
        ))}
      </Flex>
    );
  }
  if (loading) {
    return (
      <Timeline titleAs="p" aria-busy>
        {Array.from({ length: rows }, (_, k) => (
          <Timeline.Item key={k}>
            <Skeleton variant="lines" lines={2} />
          </Timeline.Item>
        ))}
      </Timeline>
    );
  }
  if (events.length === 0 && empty) return <>{empty}</>;
  return variant === 'list' ? (
    <List events={events} live={live} />
  ) : (
    <Timeline titleAs="p">
      {events.map(event => (
        <Timeline.Item
          key={event.id}
          icon={event.icon}
          color={event.color}
          time={event.time}
          dateTime={event.dateTime}
          title={
            event.value === undefined ? (
              event.title
            ) : (
              <Span display="flex" justifyContent="space-between" gap="3">
                <Span>{event.title}</Span>
                <Strong>{event.value}</Strong>
              </Span>
            )
          }
        >
          {event.detail && (
            <Paragraph textSize="7" textColor="grey">
              {event.detail}
            </Paragraph>
          )}
        </Timeline.Item>
      ))}
    </Timeline>
  );
}
