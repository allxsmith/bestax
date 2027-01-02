import {
  memo,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import { Link, useNavigate } from 'react-router';
import {
  Affix,
  Button,
  Column,
  Columns,
  EmptyState,
  EventCalendar,
  Flex,
  Icon,
  IconButton,
  Paragraph,
  SegmentedControl,
  Span,
  Strong,
  Title,
  type EventCalendarEvent,
  type EventCalendarView,
} from '@allxsmith/bestax-bulma';
import { Bars } from '../blocks/message-feed';
import { AgendaCard } from '../composites/AgendaCard';
import { DayPicker } from '../composites/DayPicker';
import { TeamPage } from '../composites/TeamPage';
import { dayOf, fromDate, longDay, toDate } from '../composites/days';
import { callAddress, useHumbrook } from '../composites/humbrook';
import {
  dayBeside,
  daysFrom,
  inCorrow,
  inSaltern,
  lengthOf,
} from '../composites/times';
import { useAgenda, useMinute, type Entry } from '../composites/useAgenda';
import { useChannelName } from '../composites/useTeamData';
import { useWidth } from '../composites/useWidth';
import { capital, listed } from '../composites/words';
import { CORROW, SALTERN, asLocal, minutesAt } from '../data/zones';

const ZONES = {
  corrow: { timeZone: CORROW, name: 'Corrow', from: '09:00', to: '18:00' },
  // The same hours of the day, on the other clock.
  saltern: {
    timeZone: SALTERN,
    name: 'Saltern Bay',
    from: '06:00',
    to: '15:00',
  },
};
type Zone = keyof typeof ZONES;

interface CalendarCall extends EventCalendarEvent {
  entry: Entry;
}

/** "January 10 – 16, 2027" */
const weekOf = (day: string) => {
  const sunday = daysFrom(day, -toDate(day).getDay());
  return new Intl.DateTimeFormat('en-US', { dateStyle: 'long' }).formatRange(
    toDate(sunday),
    toDate(daysFrom(sunday, 6))
  );
};

/** A week of calls, on one workshop's clock. */
const Week = memo(function Week({
  entries,
  now,
}: {
  entries: Entry[];
  now: number;
}) {
  const navigate = useNavigate();
  const [zone, setZone] = useState<Zone>('corrow');
  const { timeZone, name, from, to } = ZONES[zone];
  const today = dayOf(now, CORROW);
  const [view, setView] = useState<EventCalendarView>('week');
  const [date, setDate] = useState(() => toDate(today));
  const boxRef = useRef<HTMLDivElement>(null);
  const events = useMemo(
    () =>
      entries.map((entry): CalendarCall => {
        const start = asLocal(entry.at, timeZone);
        return {
          id: entry.id,
          title: entry.title,
          start,
          end: new Date(start.getTime() + entry.minutes * 60_000),
          entry,
        };
      }),
    [entries, timeZone]
  );

  // The calendar marks today by the browser's clock, and the day here is the
  // visit's. So its marks are left out of the styles and set here.
  const shown = fromDate(date);
  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    for (const day of box.querySelectorAll('.event-calendar-day'))
      if (day.getAttribute('data-day') === today)
        day.setAttribute('aria-current', 'date');
      else day.removeAttribute('aria-current');
  }, [today, view, shown, events]);
  const sunday = daysFrom(today, -toDate(today).getDay());
  const isThisWeek = shown >= sunday && shown < daysFrom(sunday, 7);
  const [hour, minute] = from.split(':').map(Number);
  const past = minutesAt(now, timeZone) - (hour * 60 + minute);
  const isNowShown =
    past >= 0 &&
    past < 9 * 60 &&
    (view === 'day' ? shown === today : view === 'week' && isThisWeek);

  return (
    <div
      ref={boxRef}
      className={`agenda-week is-${view}${isNowShown ? ' has-now' : ''}`}
      data-today={
        view === 'week' && isThisWeek ? toDate(today).getDay() : undefined
      }
      style={
        {
          '--agenda-now': past / (9 * 60),
          '--agenda-column': view === 'week' ? toDate(today).getDay() : 0,
          '--agenda-columns': view === 'week' ? 7 : 1,
        } as CSSProperties
      }
    >
      <EventCalendar<CalendarCall>
        aria-label={`Calls, in ${name} time`}
        locale="en-US"
        firstDayOfWeek={0}
        hourFormat="12"
        color="primary"
        events={events}
        view={view}
        onViewChange={setView}
        date={date}
        onDateChange={setDate}
        minTime={from}
        maxTime={to}
        onEventClick={({ id }) => void navigate(callAddress(String(id)))}
        eventTemplate={({ title, entry }, { layout, time }) => (
          <span
            data-state={
              entry.isBig && entry.state === 'next' ? 'big' : entry.state
            }
          >
            {entry.state === 'live' && <Bars />}
            {title}
            {(view === 'day' || layout === 'bar') && (
              <span className="agenda-time"> {time}</span>
            )}
          </span>
        )}
        getEventLabel={({ entry }, label) =>
          `${label}${entry.state === 'live' ? ', live now' : ''}`
        }
        headerTemplate={({ previous, next, title, viewSwitch }) => (
          <Flex alignItems="center" flexWrap="wrap" gap="2" flexGrow="1">
            <Button size="small" onClick={() => setDate(toDate(today))}>
              Today
            </Button>
            {previous}
            {next}
            <div className="agenda-title">
              {view === 'month' ? (
                title
              ) : (
                <div aria-live="polite">
                  {view === 'week' ? weekOf(shown) : longDay(shown)}
                </div>
              )}
            </div>
            <SegmentedControl
              size="small"
              aria-label="Whose time"
              value={zone}
              onChange={next => setZone(next as Zone)}
              mb="0"
            >
              {Object.entries(ZONES).map(([id, one]) => (
                <SegmentedControl.Segment key={id} value={id}>
                  {one.name} time
                </SegmentedControl.Segment>
              ))}
            </SegmentedControl>
            {viewSwitch}
          </Flex>
        )}
      />
      <Paragraph className="is-quiet" textSize="7" mt="3" mb="0">
        <Icon name="clock" size="small" mr="2" />
        Both workshops are in between{' '}
        {zone === 'corrow'
          ? '12:00 and 5:00 PM, Corrow time'
          : '9:00 AM and 2:00 PM, Saltern Bay time'}
        .
      </Paragraph>
    </div>
  );
});

/** A call later on, in a line. */
function Row({ entry }: { entry: Entry }) {
  const { person } = useHumbrook();
  const nameOf = useChannelName();
  const { id, title, at, minutes, channel, who } = entry;
  const names = who.map(one => person(one)?.first ?? one);
  const about = who.length > 3 ? nameOf(channel) : listed(names);
  return (
    <li>
      <Link to={callAddress(id)} className="hit agenda-row">
        <span className="agenda-row-time">
          <Strong>{inCorrow(at)}</Strong>
          <Span className="is-quiet" textSize="7">
            <Span visibility="sr-only">, </Span>
            {inSaltern(at)}
            <Span visibility="sr-only"> in Saltern Bay, </Span>
          </Span>
        </span>
        <span className="hit-words">
          <Strong>{title}</Strong>
          <Span className="is-quiet" textSize="7">
            {capital(about)}, {lengthOf(minutes)}
          </Span>
        </span>
        <Icon name="arrow-right" size="small" />
      </Link>
    </li>
  );
}

function Cards({ entries }: { entries: Entry[] }) {
  return (
    <ul className="agenda-cards">
      {entries.map(entry => (
        <AgendaCard key={entry.id} entry={entry} />
      ))}
    </ul>
  );
}

const onDay = (entries: Entry[], day: string) =>
  entries.filter(({ at }) => dayOf(at, CORROW) === day);

/** A day at a time, on anything narrower than a desk. */
function Days({
  entries,
  today,
  day,
  onDayChange,
}: {
  entries: Entry[];
  today: string;
  day: string;
  onDayChange: (day: string) => void;
}) {
  const sunday = daysFrom(day, -toDate(day).getDay());
  const week = Array.from({ length: 7 }, (_, k) => daysFrom(sunday, k));
  const shown = onDay(entries, day);
  const later = week
    .filter(one => one > day)
    .map(one => ({ day: one, calls: onDay(entries, one) }))
    .filter(({ calls }) => calls.length > 0);
  return (
    <div className="agenda-days">
      <Flex alignItems="center" gap="1" className="agenda-strip">
        <IconButton
          color="ghost"
          size="small"
          icon={<Icon name="chevron-left" />}
          aria-label="Week before"
          onClick={() => onDayChange(daysFrom(day, -7))}
        />
        <ul>
          {week.map(one => {
            const date = toDate(one);
            const count = onDay(entries, one).length;
            return (
              <li key={one}>
                <button
                  type="button"
                  className={one === today ? 'is-today' : undefined}
                  aria-pressed={one === day}
                  aria-current={one === today ? 'date' : undefined}
                  aria-label={`${longDay(one)}, ${count === 0 ? 'no calls' : count === 1 ? '1 call' : `${count} calls`}`}
                  onClick={() => onDayChange(one)}
                >
                  <span>{'SMTWTFS'[date.getDay()]}</span>
                  <strong>{date.getDate()}</strong>
                  <i className={count ? 'has-calls' : undefined} />
                </button>
              </li>
            );
          })}
        </ul>
        <IconButton
          color="ghost"
          size="small"
          icon={<Icon name="chevron-right" />}
          aria-label="Week after"
          onClick={() => onDayChange(daysFrom(day, 7))}
        />
      </Flex>
      <section aria-labelledby="agenda-day">
        <Title as="h2" id="agenda-day" textSize="5" mb="3">
          {dayBeside(day, today)}
        </Title>
        {shown.length ? (
          <Cards entries={shown} />
        ) : (
          <Paragraph className="is-quiet">
            {day < today ? 'There were no calls.' : 'Nothing is planned.'}
          </Paragraph>
        )}
      </section>
      {later.map(({ day: one, calls }) => (
        <section key={one} aria-label={longDay(one)}>
          <Title as="h2" textSize="6" mb="0">
            {dayBeside(one, today)}
          </Title>
          <ul className="hits">
            {calls.map(entry => (
              <Row key={entry.id} entry={entry} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

/** The calls planned ahead and the ones that were. */
export function Agenda() {
  const entries = useAgenda();
  const width = useWidth();
  const now = useMinute();
  const today = dayOf(now, CORROW);
  const [day, setDay] = useState(today);
  const [isPicking, setIsPicking] = useState(false);
  const isWide = width === 'wide';
  const days = useMemo(
    () => new Set(entries.map(({ at }) => dayOf(at, CORROW))),
    [entries]
  );
  const shown = onDay(entries, today);
  const isPhone = width === 'phone';

  return (
    <TeamPage
      icon="calendar"
      name={isPhone ? 'Calls' : 'Agenda'}
      about={
        isWide
          ? 'Calls planned ahead, and the ones that were'
          : 'Times in Corrow, with Saltern Bay’s beside them'
      }
      isTab
      actions={
        <>
          {!isPhone && (
            <Button
              as={Link}
              to="/app/agenda/plan"
              size="small"
              color="primary"
            >
              <Icon name="plus" size="small" />
              <Span>Plan a call</Span>
            </Button>
          )}
          {!isWide && (
            <DayPicker
              days={days}
              today={today}
              picked={day}
              max={[...days].sort().at(-1)}
              isOpen={isPicking}
              onOpenChange={setIsPicking}
              isOverPage={false}
              note="Days with a dot have calls."
              onPick={next => {
                setIsPicking(false);
                setDay(next);
              }}
            />
          )}
        </>
      }
    >
      {isWide ? (
        <Columns gap="5">
          <Column>
            <Week entries={entries} now={now} />
          </Column>
          <Column size="one-third" className="agenda-today">
            <Title as="h2" textSize="5" mb="3">
              Today
            </Title>
            {shown.length ? (
              <Cards entries={shown} />
            ) : (
              <EmptyState
                icon={<Icon name="mug-hot" />}
                title="No calls today"
                titleAs="h3"
              />
            )}
          </Column>
        </Columns>
      ) : (
        <Days entries={entries} today={today} day={day} onDayChange={setDay} />
      )}
      {isPhone && (
        <Affix position="bottom-right" className="agenda-plan">
          <Button as={Link} to="/app/agenda/plan" color="primary">
            <Icon name="plus" size="small" />
            <Span>Plan a call</Span>
          </Button>
        </Affix>
      )}
    </TeamPage>
  );
}
