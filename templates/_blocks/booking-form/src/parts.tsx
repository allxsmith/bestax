/**
 * The parts BookingForm is built from, for a booking form of another shape,
 * such as a table at a restaurant: a numbered section of the form, a day on
 * a Calendar beside that day's open times, and a summary that fills in as
 * the visitor picks.
 */
import './booking-form.css';
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  Block,
  Box,
  Button,
  Calendar,
  Card,
  Column,
  Columns,
  EmptyState,
  Fieldset,
  Flex,
  Icon,
  IconButton,
  ListItem,
  Paragraph,
  Span,
  Strong,
  Tag,
  Title,
  ToggleButton,
  UnorderedList,
} from '@allxsmith/bestax-bulma';
import { formatDay, formatTime, type TimeGroup } from './booking';

/**
 * The number in a section's legend, or a tick once the section is done. What
 * it says aloud is hidden text beside the badge: in the badge, it would give
 * the tick the margin of an icon next to words.
 */
function Step({ n, done }: { n: number; done: boolean }) {
  return (
    <>
      <Span visibility="sr-only">{done ? `Step ${n}, done` : `Step ${n}`}</Span>
      <Tag
        isRounded
        size="medium"
        textWeight="semibold"
        {...(done
          ? { backgroundColor: 'success', backgroundColorShade: 'soft' }
          : { color: 'primary' })}
        aria-hidden
      >
        {done ? (
          <Icon name="check" textColor="success" colorShade="on-scheme" />
        ) : (
          n
        )}
      </Tag>
    </>
  );
}

/** One numbered section of a form, in a Card, its number a tick once it's done. */
export function BookingSection({
  n,
  title,
  done,
  children,
}: {
  n: number;
  title: string;
  done: boolean;
  children: ReactNode;
}) {
  return (
    <Card mb="5">
      <Card.Content>
        <Fieldset
          variant="unstyled"
          legend={
            <Flex alignItems="center" gap="3" mb="4">
              <Step n={n} done={done} />
              <Title as="p" textSize="5" textWeight="semibold">
                {title}
              </Title>
            </Flex>
          }
        >
          {children}
        </Fieldset>
      </Card.Content>
    </Card>
  );
}

/** A day's open times, as ToggleButtons in groups; a taken time is disabled. */
export function TimeSlots({
  groups,
  value,
  onChange,
  label = 'Open times',
}: {
  groups: TimeGroup[];
  value: string | null;
  onChange: (time: string) => void;
  /** The group's accessible name, for a form with more than one. */
  label?: string;
}) {
  return (
    <div role="group" aria-label={label}>
      {groups.map(group => (
        <Block key={group.label} mb="4">
          <Paragraph textSize="7" textWeight="semibold" textColor="grey" mb="2">
            <Icon name={group.icon} size="small" /> {group.label}
          </Paragraph>
          <Columns isMobile isMultiline gap="2">
            {group.times.map(slot => (
              <Column key={slot.time} size="4">
                <ToggleButton
                  color="primary"
                  isFullwidth
                  pressed={slot.time === value}
                  disabled={slot.taken}
                  aria-label={
                    slot.taken
                      ? `${formatTime(slot.time)}, taken`
                      : formatTime(slot.time)
                  }
                  onPressedChange={pressed => pressed && onChange(slot.time)}
                >
                  {formatTime(slot.time)}
                </ToggleButton>
              </Column>
            ))}
          </Columns>
        </Block>
      ))}
    </div>
  );
}

const dayStart = (day: Date) =>
  new Date(day.getFullYear(), day.getMonth(), day.getDate()).getTime();

/** Whether a day can be booked: from `first` to `last`, and open. */
export function bookable(
  day: Date,
  first: Date,
  last: Date,
  isClosed: (day: Date) => boolean
) {
  return (
    dayStart(day) >= dayStart(first) &&
    dayStart(day) <= dayStart(last) &&
    !isClosed(day)
  );
}

export interface DayAndTimeOptions {
  /**
   * The open times on a day, in groups such as morning and afternoon. Leave
   * out a time on today that has started, as a real schedule does: the form
   * checks the picked time against the clock again when it's sent either
   * way, and works the times out again when that drops one.
   */
  openTimes: (day: Date) => TimeGroup[];
  /** Days the place is shut, which the Calendar won't let a visitor pick. */
  isClosed: (day: Date) => boolean;
  /**
   * The first and last days that can be booked. The first is today at the
   * earliest, whatever is passed, since a page left open past midnight
   * keeps the `first` it was given.
   */
  first: Date;
  last: Date;
  /** What to start with, such as a day and time picked on another page. */
  initial?: { day?: Date; time?: string };
}

/**
 * The day and time a visitor picks. A day handed in that can't be booked,
 * one that has passed by the time the form opens, say, starts unpicked, and
 * `time` is the picked time only while it's a free slot on the picked day,
 * since one handed in may have passed or been taken since. Picking a day
 * clears the time.
 *
 * A page left open keeps what was picked while the clock moves on, so a
 * form calls `recheck()` before it sends: it checks the picked start against
 * the clock and the day's open times again, drops the day once that has
 * passed or the time once it has gone, says which in `gone` for
 * `DayAndTime` to show, and returns whether both still hold.
 */
export function useDayAndTime({
  openTimes,
  isClosed,
  first: given,
  last,
  initial,
}: DayAndTimeOptions) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const first = dayStart(given) > today.getTime() ? given : today;
  const [day, setDay] = useState<Date | null>(() =>
    initial?.day && bookable(initial.day, first, last, isClosed)
      ? initial.day
      : null
  );
  const [chosen, setChosen] = useState<string | null>(initial?.time ?? null);
  // What the last recheck dropped. Each drop is a new object with its own
  // number, so the same thing dropped twice still counts as news.
  const [gone, setGone] = useState<{ what: 'day' | 'time'; n: number } | null>(
    null
  );
  const dropsRef = useRef(0);
  const focusedRef = useRef(0);
  const groups = useMemo(
    () => (day ? openTimes(day) : []),
    // `gone` isn't read here: a drop asks for the day's times again, so a
    // schedule that leaves out times gone by no longer offers the one
    // dropped.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [day, openTimes, gone]
  );
  const anyOpen = groups.some(group => group.times.some(slot => !slot.taken));
  const time =
    chosen !== null &&
    groups.some(group =>
      group.times.some(slot => slot.time === chosen && !slot.taken)
    )
      ? chosen
      : null;
  return {
    day,
    time,
    groups,
    anyOpen,
    first,
    last,
    isClosed,
    gone: gone?.what ?? null,
    // Whether the line saying what was dropped should take focus: once for
    // each drop, so showing the line again, after the Calendar comes back
    // in place of a big party's word, say, leaves focus where it is.
    takeFocus: () => {
      if (!gone || gone.n === focusedRef.current) return false;
      focusedRef.current = gone.n;
      return true;
    },
    pickDay: (value: Date | null) => {
      setDay(value);
      setChosen(null);
      setGone(null);
    },
    pickTime: (value: string | null) => {
      setChosen(value);
      setGone(null);
    },
    recheck: () => {
      if (!day || time === null) return false;
      const now = new Date();
      const [hours, minutes] = time.split(':').map(Number);
      const start = new Date(day);
      start.setHours(hours, minutes, 0, 0);
      const open = openTimes(day).some(group =>
        group.times.some(slot => slot.time === time && !slot.taken)
      );
      if (start > now && open) return true;
      const dayGone = dayStart(day) < dayStart(now);
      if (dayGone) setDay(null);
      setChosen(null);
      dropsRef.current += 1;
      setGone({ what: dayGone ? 'day' : 'time', n: dropsRef.current });
      return false;
    },
  };
}

export type DayAndTimeState = ReturnType<typeof useDayAndTime>;

/**
 * A Calendar beside the picked day's open times, from `useDayAndTime`.
 * Before a day is picked, and on a day with no time left, a soft box says
 * so; `noTimes` replaces what that box says on such a day, with a waitlist
 * or the nearest open times, say.
 */
export function DayAndTime({
  state,
  label = 'Day of the visit',
  timesLabel,
  pickFirst = "That day's open times show here.",
  noTimes,
  belowCalendar,
}: {
  state: DayAndTimeState;
  /** The Calendar's accessible name. */
  label?: string;
  /** The times' accessible name, `Open times` unless given. */
  timesLabel?: string;
  /** The line under "Pick a day first", before a day is picked. */
  pickFirst?: ReactNode;
  /** What a day with no time left shows in place of its empty state. */
  noTimes?: (day: Date) => ReactNode;
  /** What sits under the Calendar, such as a key to its marks. */
  belowCalendar?: ReactNode;
}) {
  const { day, time, groups, anyOpen, first, last, isClosed, gone } = state;
  // What a recheck dropped takes focus, so the visitor hears why the form
  // didn't send. takeFocus() says yes once for each drop.
  const goneId = useId();
  useEffect(() => {
    if (state.takeFocus()) document.getElementById(goneId)?.focus();
  }, [state, goneId]);
  return (
    <Columns isDesktop gap="5">
      <Column>
        <Calendar
          aria-label={label}
          // booking-form.css lets its month shrink to a phone's step card.
          className="booking-calendar"
          color="primary"
          isFullwidth
          value={day}
          min={first}
          max={last}
          shouldDisableDate={isClosed}
          onChange={state.pickDay}
        />
        {belowCalendar}
      </Column>
      <Column>
        {gone && (
          <Paragraph
            id={goneId}
            tabIndex={-1}
            textColor="danger"
            colorShade="on-scheme"
            textWeight="semibold"
            mb="3"
          >
            <Icon name="clock-rotate-left" />{' '}
            {gone === 'day'
              ? 'The day you picked has passed. Pick another day and time.'
              : 'The time you picked is no longer open. Pick another.'}
          </Paragraph>
        )}
        {!day ? (
          <Box
            shadow="shadowless"
            bgColor="scheme-main-ter"
            fullHeight
            display="flex"
            alignItems="center"
            justifyContent="center"
          >
            <EmptyState
              size="small"
              icon={<Icon name="calendar-day" />}
              title="Pick a day first"
              description={pickFirst}
            />
          </Box>
        ) : !anyOpen ? (
          <Box shadow="shadowless" bgColor="scheme-main-ter">
            {noTimes ? (
              noTimes(day)
            ) : (
              <EmptyState
                size="small"
                icon={<Icon name="calendar-xmark" />}
                title={
                  day.toDateString() === new Date().toDateString()
                    ? 'No more times today'
                    : 'That day is full'
                }
                description="Try the next day, or call and we'll find you a time."
              />
            )}
          </Box>
        ) : (
          <>
            <Paragraph textWeight="semibold" mb="3">
              {formatDay(day)}
            </Paragraph>
            <TimeSlots
              groups={groups}
              value={time}
              onChange={state.pickTime}
              label={timesLabel}
            />
          </>
        )}
      </Column>
    </Columns>
  );
}

/** A line of the summary: an icon, what was picked, and a detail under it. */
export interface SummaryRow {
  key: string;
  icon: string;
  line: ReactNode;
  detail: ReactNode;
}

/**
 * What the visitor has picked so far, in a Card beside the form, with the
 * button that sends it, or an empty state before anything is picked.
 */
export function BookingSummary({
  title,
  rows,
  empty,
  editLabel,
  onEdit,
  footer,
  submit,
  ready,
  note,
}: {
  title: string;
  rows: SummaryRow[];
  /**
   * The empty state before there's a row: its title, its line, and its icon,
   * `calendar-plus` unless given.
   */
  empty: { title: string; description: string; icon?: string };
  /** The edit button's name, shown while `onEdit` is given. */
  editLabel?: string;
  onEdit?: () => void;
  /** What sits under the rows, above the button, such as a price. */
  footer?: ReactNode;
  /** The submit button's words and icon (`paper-plane` unless given). */
  submit: { label: string; icon?: string };
  /** Whether the button can send yet. */
  ready: boolean;
  /** The fine print under the button. */
  note?: ReactNode;
}) {
  return (
    <Card mb="5">
      <Card.Content>
        <Flex justifyContent="space-between" alignItems="center">
          <Title as="h2" textSize="5" textWeight="semibold" mb="0">
            {title}
          </Title>
          {onEdit && (
            <IconButton
              icon={<Icon name="pen" />}
              aria-label={editLabel ?? `Change ${title.toLowerCase()}`}
              size="small"
              color="ghost"
              onClick={onEdit}
            />
          )}
        </Flex>
        {rows.length === 0 ? (
          <EmptyState
            size="small"
            icon={<Icon name={empty.icon ?? 'calendar-plus'} />}
            title={empty.title}
            description={empty.description}
          />
        ) : (
          <UnorderedList mt="4">
            {rows.map(row => (
              <ListItem key={row.key} mb="3">
                <Flex gap="3">
                  <Icon
                    name={row.icon}
                    textColor="primary"
                    colorShade="on-scheme"
                  />
                  <div>
                    <Strong display="block">{row.line}</Strong>
                    <Span textColor="grey">{row.detail}</Span>
                  </div>
                </Flex>
              </ListItem>
            ))}
          </UnorderedList>
        )}
        {footer != null && footer !== false && (
          <Box
            shadow="shadowless"
            p="0"
            mt="4"
            pt="4"
            mb="0"
            radius="radiusless"
            bgColor="inherit"
          >
            {footer}
          </Box>
        )}
        <Button
          type="submit"
          color="primary"
          isFullwidth
          mt="4"
          disabled={!ready}
        >
          <Icon name={submit.icon ?? 'paper-plane'} />
          <span>{submit.label}</span>
        </Button>
        {note && (
          <Paragraph textSize="7" textColor="grey" textAlign="centered" mt="3">
            {note}
          </Paragraph>
        )}
      </Card.Content>
    </Card>
  );
}

/**
 * The props a field takes for its problem: its id, the message under it in
 * danger, its danger border and `aria-invalid`. Spread on an Input, Select
 * or TextArea.
 */
export const problemProps = (id: string, problem?: string) => ({
  id,
  message: problem,
  messageColor: 'danger' as const,
  color: problem ? ('danger' as const) : undefined,
  'aria-invalid': problem ? true : undefined,
});
