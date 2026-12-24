import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  Avatar,
  Block,
  Box,
  Button,
  Buttons,
  Checkbox,
  Column,
  Columns,
  Flex,
  Icon,
  Input,
  Message,
  Modal,
  Paragraph,
  Progress,
  Span,
  StatusRegion,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import {
  downloadCalendarFile,
  formatTime,
  isEmail,
  problemProps,
} from '../blocks/booking-form';
import { CLUB, TYPES } from '../content';
import {
  countOf,
  giveUpSpot,
  takeSpot,
  useEmails,
  useFirstClass,
  useSpots,
} from '../spots';
import {
  allSessions,
  isLate,
  opensOn,
  shortDay,
  stateOf,
  type Session,
} from '../week';
import { IconRow } from './IconRow';
import { Intensity } from './Intensity';
import { TypeTag } from './ToneTag';

const ordinal = (n: number) => {
  const teen = n % 100 >= 11 && n % 100 <= 13;
  return `${n}${teen ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th')}`;
};

/** Ten minutes before a class, when its coach meets a first-timer. */
const early = (session: Session) =>
  new Date(session.start.getTime() - 10 * 60_000).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });

/** What a class is: when, who, where, how hard, and how full. */
function Facts({ session, taken }: { session: Session; taken: boolean }) {
  const { coach, format, room, start, time, cap } = session;
  const spot = useSpots()[session.id];
  const { booked, left, waiting } = countOf(session, spot);
  return (
    <>
      <TypeTag type={format.type} />
      <Columns isMultiline mt="3" mb="2">
        <Column sizeTablet="half">
          <IconRow
            icon="calendar-day"
            title="When"
            text={
              <>
                {shortDay(start)}, {formatTime(time)}
                <br />
                {format.minutes} minutes
              </>
            }
          />
        </Column>
        <Column sizeTablet="half">
          <Flex gap="1.5">
            <Avatar
              name={coach.name}
              size={32}
              color={TYPES[coach.type].color}
            />
            <div>
              <Strong display="block">Coach</Strong>
              <Paragraph>{coach.name}</Paragraph>
            </div>
          </Flex>
        </Column>
        <Column sizeTablet="half">
          <IconRow icon="location-dot" title="Where" text={room} />
        </Column>
        <Column sizeTablet="half">
          <IconRow
            icon="signal"
            title={format.level}
            text={<Intensity level={TYPES[format.type].intensity} />}
          />
        </Column>
      </Columns>
      <Paragraph mb="4">{format.blurb}</Paragraph>
      {!taken && (
        <>
          <Flex justifyContent="space-between" flexWrap="wrap" gap="1" mb="2">
            <Strong id="class-spots">
              {booked} of {cap} spots taken
            </Strong>
            <Span>
              {left > 0
                ? `${left} left`
                : waiting
                  ? `Full, ${waiting} on the waitlist`
                  : 'Full'}
            </Span>
          </Flex>
          <Progress
            aria-labelledby="class-spots"
            color={left > 0 ? 'primary' : 'danger'}
            size="small"
            value={booked}
            max={cap}
          />
        </>
      )}
    </>
  );
}

type Problems = { name?: string; email?: string };

/**
 * A class, over the timetable: what it is and how full, then a spot booked in
 * it, or a place on its waitlist with other times to pick. Once that's done
 * it says so, and the same class opened again says it too, with a way to
 * give the spot up.
 */
export function ClassDialog({
  session,
  first,
  onClose,
  onPick,
}: {
  session: Session | null;
  /** Whether the visitor came to book a free first class. */
  first: boolean;
  onClose: () => void;
  /** Opens another class in this one's place. */
  onPick: (session: Session) => void;
}) {
  const spots = useSpots();
  const emails = useEmails();
  const [who, setWho] = useState({ name: '', email: '' });
  // Whether this booking is the free first class. Until the visitor says, it
  // is when they came for one and haven't booked it.
  const firstClass = useFirstClass();
  const [says, setSays] = useState<boolean | null>(null);
  const isFirst = !firstClass && (says ?? first);
  const [problems, setProblems] = useState<Problems>({});
  // What a refused form says aloud. Moving the focus isn't enough, since Enter
  // can send the form from the very field that's wrong.
  const [said, setSaid] = useState<{ id: string; text: string }[]>([]);
  // The class just booked, whose words take the focus the form had.
  const [fresh, setFresh] = useState<string | null>(null);
  const doneRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (fresh) doneRef.current?.focus();
  }, [fresh]);
  // Another time picked in this dialog takes its button away, so the new
  // class's facts take the focus.
  const [moved, setMoved] = useState<string | null>(null);
  const factsRef = useRef<HTMLDivElement>(null);
  const id = session?.id;
  useEffect(() => {
    if (moved && moved === id) factsRef.current?.focus();
  }, [moved, id]);

  const spot = session ? spots[session.id] : undefined;
  const full = session ? countOf(session, spot).left === 0 : false;
  // The address can name a class that is over, or not open for booking yet.
  const state = session ? stateOf(session) : 'open';
  const bookable = state === 'open';

  const close = () => {
    setProblems({});
    // Or the next class to open would say it again.
    setSaid([]);
    setFresh(null);
    setMoved(null);
    setSays(null);
    onClose();
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!session) return;
    if (stateOf(session) !== 'open') {
      // It began while the dialog was open: draw it again, as it is now.
      setProblems({});
      return;
    }
    const found: Problems = {
      name: who.name.trim() ? undefined : 'Enter your name',
      email: isEmail(who.email)
        ? undefined
        : 'Enter an email address, such as sam@example.com',
    };
    setProblems(found);
    const wrong = found.name ? 'name' : found.email ? 'email' : null;
    if (wrong) {
      const text = found[wrong] ?? '';
      setSaid(([last]) => [{ id: String(Number(last?.id ?? 0) + 1), text }]);
      document.getElementById(`class-${wrong}`)?.focus();
      return;
    }
    // A place on a waitlist isn't a class yet, so it isn't the free one.
    takeSpot(
      session.id,
      full ? 'waiting' : 'booked',
      who.email,
      isFirst && !full
    );
    setSays(null);
    setFresh(session.id);
  };

  const field = (key: 'name' | 'email') => ({
    value: who[key],
    onChange: (event: { target: { value: string } }) => {
      setWho(all => ({ ...all, [key]: event.target.value }));
      setProblems(all => ({ ...all, [key]: undefined }));
    },
    ...problemProps(`class-${key}`, problems[key]),
  });

  const others =
    session && full && !spot && bookable
      ? allSessions().filter(
          other =>
            other.name === session.name &&
            other.id !== session.id &&
            stateOf(other) === 'open' &&
            !spots[other.id] &&
            countOf(other).left > 0
        )
      : [];

  return (
    <Modal
      type="card"
      active={session !== null}
      onClose={close}
      modalCardTitle={session?.name ?? 'A class'}
      modalCardFoot={
        session && spot ? (
          <Buttons>
            <Button color="primary" onClick={close}>
              Done
            </Button>
            {spot === 'booked' && (
              <Button
                onClick={() =>
                  downloadCalendarFile(
                    {
                      id: session.id,
                      day: session.start,
                      time: session.time,
                      reason: { minutes: session.format.minutes },
                    },
                    {
                      title: `${session.name} at ${CLUB.name}`,
                      location: session.address,
                      uid: `${session.id}@switchyard.example`,
                      fileName: 'switchyard-class.ics',
                    }
                  )
                }
              >
                <Icon name="calendar-plus" />
                <span>Add to calendar</span>
              </Button>
            )}
          </Buttons>
        ) : !bookable ? (
          <Button color="primary" onClick={close}>
            Done
          </Button>
        ) : (
          <Buttons>
            <Button type="submit" form="class-form" color="primary">
              <Icon name={full ? 'list' : 'ticket'} />
              <span>{full ? 'Join the waitlist' : 'Book my spot'}</span>
            </Button>
            <Button onClick={close}>Cancel</Button>
          </Buttons>
        )
      }
    >
      {session && spot && (
        <>
          <div ref={doneRef} tabIndex={-1}>
            <Message color="success" mb="5">
              <Strong textColor="inherit" display="block">
                {spot === 'booked'
                  ? 'You’re booked'
                  : `You’re ${ordinal(countOf(session, spot).waiting)} on the waitlist`}
              </Strong>
              {spot === 'booked'
                ? `The details are on their way to ${emails[session.id]}. Arrive by ${early(session)}, ${session.meet}${firstClass === session.id ? `, and ${session.coach.short} will show you around. Your first class is free.` : '.'}`
                : `We email you at ${emails[session.id]} the moment a spot opens, up to two hours before.`}
            </Message>
          </div>
          <Facts session={session} taken />
          {spot === 'booked' && isLate(session) ? (
            <Paragraph textSize="7">
              It’s too close to the class to give your spot up here. Call the
              desk on {CLUB.phone} if you can’t come.
            </Paragraph>
          ) : (
            <Button
              isOutlined
              color="danger"
              size="small"
              onClick={() => {
                if (spot === 'booked' && isLate(session)) {
                  // It got too late while the dialog was open: draw it again.
                  setProblems({});
                  return;
                }
                giveUpSpot(session.id);
                close();
              }}
            >
              <Icon name="xmark" />
              <span>
                {spot === 'booked' ? 'Give up my spot' : 'Leave the waitlist'}
              </span>
            </Button>
          )}
        </>
      )}
      {session && !spot && (
        <>
          <div
            ref={factsRef}
            tabIndex={-1}
            role="group"
            aria-label={`${session.name}, ${shortDay(session.start)}, ${formatTime(session.time)}`}
          >
            <Facts session={session} taken={false} />
          </div>
          {!bookable ? (
            <Box shadow="shadowless" bgColor="scheme-main-bis" p="4" mt="4">
              <Icon name="clock" size="small" />{' '}
              {state === 'past'
                ? 'This class has already started. Pick another on the timetable.'
                : `Booking opens ${shortDay(opensOn(session))}.`}
            </Box>
          ) : full ? (
            <Box
              shadow="shadowless"
              bgColor="warning"
              backgroundColorShade="soft"
              p="4"
              mt="4"
            >
              <Strong display="block" textColor="warning" colorShade="bold">
                This class is full
              </Strong>
              <Paragraph textColor="warning" colorShade="bold">
                Join the waitlist and you’ll be{' '}
                {ordinal(countOf(session).waiting + 1)}. We email you the moment
                a spot opens, up to two hours before.
              </Paragraph>
            </Box>
          ) : (
            session.format.type === 'boxing' && (
              <Box shadow="shadowless" bgColor="scheme-main-bis" p="4" mt="4">
                <Icon name="hand-fist" size="small" /> Gloves and wraps are lent
                at the desk.
              </Box>
            )
          )}
          {others.length > 0 && (
            <Block>
              <Strong display="block" mb="2">
                Or take another {session.name}
              </Strong>
              <Buttons>
                {others.map(other => (
                  <Button
                    key={other.id}
                    size="small"
                    color="primary"
                    isOutlined
                    onClick={() => {
                      setMoved(other.id);
                      onPick(other);
                    }}
                  >
                    {shortDay(other.start)}, {formatTime(other.time)} ·{' '}
                    {countOf(other).left} left
                  </Button>
                ))}
              </Buttons>
            </Block>
          )}
          {bookable && (
            <form id="class-form" noValidate onSubmit={submit}>
              <StatusRegion items={said} describe={({ text }) => text} />
              <Title as="h3" textSize="5" textWeight="semibold" mb="3">
                {full ? 'Join the waitlist' : 'Book your spot'}
              </Title>
              <Columns>
                <Column>
                  <Input
                    label="Name"
                    iconLeftName="user"
                    autoComplete="name"
                    required
                    {...field('name')}
                  />
                </Column>
                <Column>
                  <Input
                    label="Email"
                    type="email"
                    iconLeftName="envelope"
                    autoComplete="email"
                    required
                    {...field('email')}
                  />
                </Column>
              </Columns>
              {!firstClass && !full && (
                <Checkbox
                  checked={isFirst}
                  onChange={event => setSays(event.target.checked)}
                >
                  {' '}
                  This is my first class at {CLUB.name}, so it’s free
                </Checkbox>
              )}
              <Paragraph textSize="7" mt="3">
                Cancel up to two hours before, and your spot goes to the next
                person waiting. This is a demo, so no email is sent.
              </Paragraph>
            </form>
          )}
        </>
      )}
    </Modal>
  );
}
