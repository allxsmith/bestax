// A month of events to read: a table of days on a tablet and up, with a bar
// across the days a longer event runs, and on a phone the month in dots with
// its events in a list under it. It books nothing and picks no day.
import { useState, type ReactNode } from 'react';
import {
  Block,
  Box,
  Button,
  Flex,
  Icon,
  IconButton,
  Paragraph,
  Span,
  Strong,
  Table,
  Tag,
  Tbody,
  Td,
  Th,
  Thead,
  Title,
  Tr,
  useLocale,
} from '@allxsmith/bestax-bulma';
import { Link } from 'react-router';
import '@fortawesome/fontawesome-free/css/all.min.css';
import './month-calendar.css';
import {
  addMonths,
  firstWeekday,
  weekendDays,
  foldWeek,
  lanesOf,
  lastDay,
  sameMonth,
  toDate,
  toDay,
  weeksOf,
  type Piece,
  type Segment,
} from './layout';

export type KindColor =
  'primary' | 'link' | 'info' | 'success' | 'warning' | 'danger' | 'grey';

export interface CalendarKind {
  /** The kind's name on its chip and beside an event, such as "No school". */
  label: string;
  color: KindColor;
}

export interface CalendarEvent {
  id: string;
  /** The day it's on, or the first of them, `2026-12-14`. */
  date: string;
  /** The last day it runs, for one longer than a day. */
  end?: string;
  title: string;
  /** Which of `kinds` it is. */
  kind: string;
  /** When, in the words the page uses: "6:00 PM", "8:00 to 3:30". */
  time?: string;
  place?: string;
  /** A page of the event's own, as a router path, which makes its title a link. */
  to?: string;
  /** `moved` and `canceled` strike what no longer holds, and say so. */
  status?: 'final' | 'moved' | 'canceled';
}

export interface EventSpan extends Omit<Segment<CalendarEvent>, 'event'> {
  /** Whether this piece carries the event's words: the first of its days in the week that shows. */
  named: boolean;
}

export interface MonthCalendarProps {
  events: CalendarEvent[];
  kinds: Record<string, CalendarKind>;
  /** Any day in the month on show, when the page holds it. */
  month?: string;
  /** The month it opens on. Unset, it's today's. */
  defaultMonth?: string;
  /** Called with the first day of the month a visitor moves to. */
  onMonthChange?: (month: string) => void;
  /** The day marked as today, for a site set on a fixed one. */
  today?: string;
  /** The month's name, the arrows and Today. `false` leaves them to the page. */
  head?: boolean;
  /** The month's heading level, under the page's own `h1`. */
  level?: 'h2' | 'h3';
  /** 0 for Sunday, 1 for Monday. Unset, a LocaleProvider's locale says, and without one it's Sunday. */
  weekStart?: number;
  /** A small mark beside a day's number, such as an early closing time. */
  dayMarker?: (day: string) => ReactNode;
  /** The chips that show or hide each kind. */
  legend?: boolean;
  /** The kinds on show, when the page holds them. */
  selectedKinds?: string[];
  onKindsChange?: (kinds: string[]) => void;
  /** How many events a day shows before "+2 more". */
  maxPerDay?: number;
  /** Draws an event in the grid, on one line. The block says when it runs on from the day before. */
  renderEvent?: (
    event: CalendarEvent,
    context: { day: string; span: EventSpan }
  ) => ReactNode;
  /** The list under the month on a phone. `false` leaves it to the page. */
  agenda?: boolean;
  /** Draws the month's events in place of that list. */
  renderAgenda?: (events: CalendarEvent[]) => ReactNode;
  /** On a phone, the month in dots over the list, or the list alone. */
  phoneView?: 'month' | 'list';
  /** The day a page has open, `2026-12-17`, marked in the grid. */
  selectedDay?: string;
  /** Makes each day's number a button, for a page with a list of its own to go to. */
  onDayClick?: (day: string) => void;
}

/** A kind's color as a soft fill and the text that reads on it. Grey has no soft shade, so the stylesheet's plain one stays. */
function softly(color: KindColor) {
  return color === 'grey'
    ? {}
    : ({
        bgColor: color,
        backgroundColorShade: 'soft',
        textColor: color,
        colorShade: 'on-scheme',
      } as const);
}

const FALLBACK: CalendarKind = { label: 'Event', color: 'grey' };

/** What a status says in words, for the ones that change what's shown. */
const CHANGED = { moved: 'Moved', canceled: 'Canceled' } as const;

/** An event's title, linked to its page, and struck through where its status says so. */
function EventWords({ event }: { event: CalendarEvent }) {
  const title =
    event.status === 'canceled' ? <s>{event.title}</s> : event.title;
  return event.to ? (
    <Link to={event.to} className="month-calendar-link">
      {title}
    </Link>
  ) : (
    title
  );
}

/** What changed about an event, for one that did. */
const changeOf = ({ status }: CalendarEvent) =>
  status && status !== 'final' ? CHANGED[status] : undefined;

/** An event in the grid: its title on the first of its days in the week, and the bar alone after it. */
function Pill({
  event,
  kind,
  span,
}: {
  event: CalendarEvent;
  kind: CalendarKind;
  span: EventSpan;
}) {
  const color = event.status === 'moved' ? 'warning' : kind.color;
  const change = changeOf(event);
  // The time a moved event is given is the one it no longer has.
  const time =
    event.time && event.status === 'moved' ? `was ${event.time}` : event.time;
  const details = [time, event.place].filter(Boolean).join(', ');
  const words = (
    <>
      {change && (
        // A line through the title shows a canceled one.
        <Span visibility={event.status === 'canceled' ? 'sr-only' : undefined}>
          {change}:{' '}
        </Span>
      )}
      {/* The link is on the piece with the words, so the rest only repeat them. */}
      <EventWords event={span.named ? event : { ...event, to: undefined }} />
    </>
  );
  return (
    <Span
      className="month-calendar-event"
      textSize="7"
      textWeight="medium"
      title={[change ? `${change}: ${event.title}` : event.title, details]
        .filter(Boolean)
        .join(', ')}
      {...softly(event.status === 'canceled' ? 'grey' : color)}
    >
      {span.named ? words : <Span visibility="sr-only">{words}</Span>}
      {details && <Span visibility="sr-only">, {details}</Span>}
    </Span>
  );
}

/** One day's events in the grid, by lane, and the way to the rest of the week's. */
function Day({
  day,
  name,
  pieces,
  folded,
  open,
  onOpen,
  kinds,
  renderEvent,
}: {
  day: string;
  name: string;
  pieces: (Piece<CalendarEvent> | undefined)[];
  /** How many of the day's events don't show while the week is closed. */
  folded: number;
  open: boolean;
  onOpen: () => void;
  kinds: MonthCalendarProps['kinds'];
  renderEvent: MonthCalendarProps['renderEvent'];
}) {
  return (
    <>
      {/* The role, since Safari drops a list's with its markers. */}
      <ul role="list" className="month-calendar-events">
        {pieces.map((piece, lane) => {
          if (!piece) return <li key={`gap-${lane}`} aria-hidden="true" />;
          const { event, ...span } = piece;
          const classes = [
            !span.rowStart && 'is-from-before',
            !span.rowEnd && 'is-to-after',
            !span.starts && 'is-cut-start',
            !span.ends && 'is-cut-end',
          ].filter(Boolean);
          return (
            <li key={event.id} className={classes.join(' ') || undefined}>
              {renderEvent ? (
                renderEvent(event, { day, span })
              ) : (
                <Pill
                  event={event}
                  kind={kinds[event.kind] ?? FALLBACK}
                  span={span}
                />
              )}
            </li>
          );
        })}
      </ul>
      {folded > 0 && (
        <Button
          color="ghost"
          size="small"
          px="2"
          aria-expanded={open}
          aria-label={open ? `Fewer on ${name}` : `+${folded} more on ${name}`}
          onClick={onOpen}
        >
          {open ? 'Fewer' : `+${folded} more`}
        </Button>
      )}
    </>
  );
}

export function MonthCalendar({
  events,
  kinds,
  month: monthProp,
  defaultMonth,
  onMonthChange,
  today = toDay(new Date()),
  head = true,
  level = 'h2',
  weekStart: weekStartProp,
  dayMarker,
  legend = true,
  selectedKinds,
  onKindsChange,
  maxPerDay = 3,
  renderEvent,
  agenda = true,
  renderAgenda,
  phoneView = 'month',
  selectedDay,
  onDayClick,
}: MonthCalendarProps) {
  const [ownMonth, setOwnMonth] = useState(defaultMonth ?? today);
  // The kinds turned off, so one that arrives with the page's data shows.
  const [hidden, setHidden] = useState<string[]>([]);
  const { locale } = useLocale();
  const weekend = weekendDays(locale);
  const weekStart = weekStartProp ?? (locale ? firstWeekday(locale) : 0);
  const month = monthProp ?? ownMonth;
  // The week whose folded events are open, by its first day.
  const [openWeek, setOpenWeek] = useState<string>();
  const selected =
    selectedKinds ?? Object.keys(kinds).filter(kind => !hidden.includes(kind));

  const say = (day: string, options: Intl.DateTimeFormatOptions) =>
    toDate(day).toLocaleDateString(locale, options);
  const title = say(month, { month: 'long', year: 'numeric' });

  const goTo = (day: string) => {
    const first = addMonths(day, 0);
    setOwnMonth(first);
    onMonthChange?.(first);
  };
  const toggle = (kind: string, pressed: boolean) => {
    const next = pressed
      ? [...selected, kind]
      : selected.filter(one => one !== kind);
    setHidden(pressed ? hidden.filter(one => one !== kind) : [...hidden, kind]);
    onKindsChange?.(next);
  };

  // An event of a kind the page never named has no chip, so it always shows.
  const listed = events.filter(
    event => !(event.kind in kinds) || selected.includes(event.kind)
  );
  const weeks = weeksOf(month, weekStart);
  const first = addMonths(month, 0);
  const next = addMonths(month, 1);
  const inMonth = listed
    .filter(event => event.date < next && lastDay(event) >= first)
    .sort((a, b) => a.date.localeCompare(b.date));

  return (
    <div>
      {(head || legend) && (
        <Flex
          justifyContent="space-between"
          alignItems="center"
          flexWrap="wrap"
          gap="3"
          mb="4"
        >
          {head && (
            <Flex alignItems="center" flexWrap="wrap" gap="2">
              <Flex alignItems="center" gap="2">
                <IconButton
                  aria-label={say(addMonths(month, -1), { month: 'long' })}
                  icon={<Icon name="chevron-left" />}
                  onClick={() => goTo(addMonths(month, -1))}
                />
                <Title
                  as={level}
                  textSize="4"
                  textSizeMobile="5"
                  mb="0"
                  px="2"
                  aria-live="polite"
                  style={{ wordBreak: 'normal' }}
                >
                  {title}
                </Title>
                <IconButton
                  aria-label={say(addMonths(month, 1), { month: 'long' })}
                  icon={<Icon name="chevron-right" />}
                  onClick={() => goTo(addMonths(month, 1))}
                />
              </Flex>
              <Button onClick={() => goTo(today)}>Today</Button>
            </Flex>
          )}
          {/* Buttons that carry aria-pressed: ToggleButton fills its pressed
              state solid, and takes no soft color of a kind's own. */}
          {legend && (
            <Flex
              role="group"
              aria-label="Show"
              alignItems="center"
              flexWrap="wrap"
              gap="2"
            >
              {Object.entries(kinds).map(([id, kind]) => {
                const on = selected.includes(id);
                return (
                  <Button
                    key={id}
                    size="small"
                    isRounded
                    className="month-calendar-chip"
                    aria-pressed={on}
                    {...(on ? softly(kind.color) : {})}
                    onClick={() => toggle(id, !on)}
                  >
                    <Span className="month-calendar-dot" bgColor={kind.color} />
                    <Span ml="2">{kind.label}</Span>
                    <Icon
                      name={on ? 'check' : 'plus'}
                      size="small"
                      ml="1"
                      mr="0"
                    />
                  </Button>
                );
              })}
            </Flex>
          )}
        </Flex>
      )}
      <Block
        mb="0"
        visibilityMobile={phoneView === 'list' ? 'hidden' : undefined}
      >
        <Table
          className="month-calendar-grid"
          isBordered
          isFullwidth
          aria-label={title}
          mb="0"
        >
          <Thead>
            <Tr>
              {weeks[0].map(day => (
                <Th
                  key={day}
                  scope="col"
                  textAlign="centered"
                  abbr={say(day, { weekday: 'long' })}
                >
                  <Span visibilityMobile="hidden">
                    {say(day, { weekday: 'short' })}
                  </Span>
                  <Span visibilityTablet="hidden">
                    {say(day, { weekday: 'narrow' })}
                  </Span>
                </Th>
              ))}
            </Tr>
          </Thead>
          <Tbody>
            {weeks.map(week => {
              const lanes = lanesOf(week, listed);
              const open = openWeek === week[0];
              const { days, folded } = foldWeek(
                lanes,
                open ? Infinity : maxPerDay,
                maxPerDay
              );
              return (
                <Tr key={week[0]}>
                  {week.map((day, k) => {
                    const weekday = toDate(day).getDay();
                    const here = lanes[k].filter(
                      segment => segment !== undefined
                    );
                    const classes = [
                      'month-calendar-day',
                      !sameMonth(day, month) && 'is-outside',
                      weekend.includes(weekday) && 'is-weekend',
                      day === today && 'is-today',
                      day === selectedDay && 'is-selected',
                    ];
                    const number = (
                      <time dateTime={day}>
                        <span
                          className="month-calendar-number"
                          aria-hidden="true"
                        >
                          {Number(day.slice(8))}
                        </span>
                        <Span visibility="sr-only">
                          {say(day, { month: 'long', day: 'numeric' })}
                        </Span>
                      </time>
                    );
                    return (
                      <Td
                        key={day}
                        className={classes.filter(Boolean).join(' ')}
                        aria-current={day === today ? 'date' : undefined}
                      >
                        {onDayClick ? (
                          <button
                            type="button"
                            className="month-calendar-pick"
                            aria-pressed={day === selectedDay}
                            onClick={() => onDayClick(day)}
                          >
                            {number}
                          </button>
                        ) : (
                          number
                        )}
                        {dayMarker?.(day)}
                        <Block mb="0" visibilityMobile="hidden">
                          <Day
                            day={day}
                            name={say(day, { month: 'long', day: 'numeric' })}
                            pieces={days[k]}
                            folded={folded[k]}
                            open={open}
                            onOpen={() =>
                              setOpenWeek(open ? undefined : week[0])
                            }
                            kinds={kinds}
                            renderEvent={renderEvent}
                          />
                        </Block>
                        <Flex
                          className="month-calendar-dots"
                          visibilityTablet="hidden"
                          justifyContent="center"
                          gap="0.5"
                        >
                          {here.slice(0, 3).map(({ event }) => (
                            <Span
                              key={event.id}
                              className="month-calendar-dot"
                              bgColor={(kinds[event.kind] ?? FALLBACK).color}
                            />
                          ))}
                          {here.length > 0 && (
                            <Span visibility="sr-only">
                              {here.map(({ event }) => event.title).join(', ')}
                            </Span>
                          )}
                        </Flex>
                      </Td>
                    );
                  })}
                </Tr>
              );
            })}
          </Tbody>
        </Table>
      </Block>
      {agenda && (
        <Block mb="0" visibilityTablet="hidden">
          {renderAgenda ? (
            renderAgenda(inMonth)
          ) : inMonth.length === 0 ? (
            <Paragraph textColor="grey" mt="5">
              Nothing on in {title}.
            </Paragraph>
          ) : (
            <ul
              role="list"
              className="month-calendar-agenda"
              aria-label={title}
            >
              {inMonth.map(event => {
                const kind = kinds[event.kind] ?? FALLBACK;
                const last = lastDay(event);
                const days =
                  last === event.date
                    ? say(event.date, { weekday: 'long' })
                    : `Through ${say(last, { weekday: 'long', month: 'long', day: 'numeric' })}`;
                const changed = changeOf(event);
                return (
                  <li key={event.id}>
                    <Box p="3" mb="3">
                      <Flex alignItems="center" gap="3">
                        <Flex
                          flexDirection="column"
                          alignItems="center"
                          flexShrink="0"
                          px="3"
                          py="1"
                          className="month-calendar-date"
                          radius="normal"
                          {...softly(kind.color)}
                        >
                          <Span textSize="7">
                            {say(event.date, { month: 'short' })}
                          </Span>
                          <Span textSize="5" textWeight="bold">
                            {Number(event.date.slice(8))}
                          </Span>
                        </Flex>
                        {/* The words and the tag share a line, and the tag
                            drops under them where the two won't fit. */}
                        <Flex
                          alignItems="center"
                          flexWrap="wrap"
                          flexGrow="1"
                          gap="2"
                        >
                          <Block mb="0" className="month-calendar-words">
                            <Strong display="block">
                              <EventWords event={event} />
                            </Strong>
                            <Paragraph textSize="7">
                              {days}
                              {event.time && (
                                <>
                                  {', '}
                                  {event.status === 'moved' ? (
                                    <>
                                      <Span visibility="sr-only">was </Span>
                                      <s>{event.time}</s>
                                    </>
                                  ) : (
                                    event.time
                                  )}
                                </>
                              )}
                              {event.place && ` · ${event.place}`}
                            </Paragraph>
                          </Block>
                          {changed ? (
                            <Tag
                              backgroundColor="warning"
                              backgroundColorShade="soft"
                            >
                              <Span textColor="warning" colorShade="on-scheme">
                                {changed}
                              </Span>
                            </Tag>
                          ) : (
                            <Tag>{kind.label}</Tag>
                          )}
                        </Flex>
                      </Flex>
                    </Box>
                  </li>
                );
              })}
            </ul>
          )}
        </Block>
      )}
    </div>
  );
}
