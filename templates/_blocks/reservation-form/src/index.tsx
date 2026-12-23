/**
 * A table reservation: how many and when, where to sit and the occasion,
 * then the guest's details and any dietary needs, in three numbered
 * sections beside a summary of the table that fills in as they pick. It's
 * built from the booking form's parts, and like it, asks the template for
 * the open times and hands back the reservation; where it goes is the
 * template's.
 */
import '@fortawesome/fontawesome-free/css/all.min.css';
import { useId, useState, type FormEvent, type ReactNode } from 'react';
import {
  Block,
  Box,
  Checkbox,
  Column,
  Columns,
  Content,
  Flex,
  Icon,
  Input,
  Paragraph,
  RadioCard,
  Radios,
  SegmentedControl,
  Select,
  Span,
  Strong,
  Tag,
  TextArea,
  ToggleButton,
} from '@allxsmith/bestax-bulma';
import {
  BookingSection,
  BookingSummary,
  DayAndTime,
  bookable,
  bookingId,
  formatDay,
  formatTime,
  isEmail,
  isPhone,
  problemProps,
  useDayAndTime,
  type SummaryRow,
  type TimeGroup,
} from '../booking-form';

export type { TimeGroup } from '../booking-form';

/** A place to sit, as a RadioCard. */
export interface Seat {
  value: string;
  title: string;
  /** A line under the title, such as `By the hearth, our main room`. */
  text: string;
  icon: string;
  /** Why it can't be booked now, such as `Closed for winter`, which takes it out of the choice. */
  closed?: string;
  /** The most guests it seats, such as 4 at a counter; a bigger party can't pick it. */
  maxParty?: number;
}

/** A dietary need the guest can name, as a ToggleButton. */
export interface DietNeed {
  label: string;
  icon: string;
}

export interface GuestDetails {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  /** The labels of the dietary needs picked. */
  diets: string[];
  notes: string;
  reminder: boolean;
  policy: boolean;
}

export interface Reservation {
  /** Made when the guest reserves, and the same for that reservation ever after. */
  id: string;
  party: number;
  day: Date;
  /** The start, `HH:MM`, 24-hour. */
  time: string;
  seat: Seat;
  /** The occasion picked, or the first of the list, which means none. */
  occasion: string;
  details: GuestDetails;
}

export interface ReservationFormProps {
  /** The open times on a day, in groups such as early evening and late. */
  openTimes: (day: Date) => TimeGroup[];
  /** Days the restaurant is shut, which the Calendar won't let a guest pick. */
  isClosed: (day: Date) => boolean;
  /** The first and last days a table can be reserved for. */
  first: Date;
  last: Date;
  seats: Seat[];
  /** The occasions, the first meaning none, such as `Just dinner`. */
  occasions: string[];
  diets: DietNeed[];
  /** The largest party the form books; one more is offered as `n+`, which `bigParty` answers. */
  maxParty?: number;
  /** What a party too big for the form sees in place of the Calendar, such as a link to private dining. */
  bigParty?: ReactNode;
  /** The restaurant, as the summary's last line. */
  place: { name: string; detail: string };
  /** The words beside the policy checkbox, with a link to the policy. */
  policy: ReactNode;
  /** What the summary says once the table is ready to reserve, such as the deposit rules. */
  promise?: ReactNode;
  /** The fine print under the reserve button. */
  note?: ReactNode;
  /** The line under "Pick a day first", before a day is picked. */
  pickFirst?: ReactNode;
  /**
   * What a day with no table left shows, such as the nearest open tables and
   * a waitlist. `pick` moves the form to another day and time, keeping
   * everything else the guest has entered.
   */
  noTimes?: (
    day: Date,
    form: { pick: (day: Date, time: string) => void }
  ) => ReactNode;
  /** What sits under the Calendar, such as the days it's closed. */
  belowCalendar?: ReactNode;
  /** What sits under the summary. */
  aside?: ReactNode;
  /**
   * What to start with: a party, day and time picked on another page, or a
   * whole reservation being changed, whose `id` the form keeps.
   */
  initial?: {
    party?: number;
    day?: Date;
    time?: string;
    /** A seat's `value`. */
    seat?: string;
    occasion?: string;
    details?: Partial<GuestDetails>;
    id?: string;
  };
  onSubmit: (reservation: Reservation) => void;
}

const EMPTY: GuestDetails = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  diets: [],
  notes: '',
  reminder: true,
  policy: false,
};

type Problems = Partial<Record<keyof GuestDetails, string>>;

function check(details: GuestDetails): Problems {
  const problems: Problems = {};
  if (!details.firstName.trim()) problems.firstName = 'Enter your first name';
  if (!details.lastName.trim()) problems.lastName = 'Enter your last name';
  if (!isEmail(details.email))
    problems.email = 'Enter an email address, such as name@example.com';
  if (!isPhone(details.phone))
    problems.phone = 'Enter a phone number we can text';
  if (!details.policy)
    problems.policy = 'Read the booking policy, then tick the box';
  return problems;
}

const NUMBERS = ['One', 'Two', 'Three', 'Four', 'Five'];
const howMany = (n: number) =>
  n === 1 ? 'One thing needs' : `${NUMBERS[n - 1] ?? n} things need`;

export function ReservationForm({
  openTimes,
  isClosed,
  first,
  last,
  seats,
  occasions,
  diets,
  maxParty = 6,
  bigParty,
  place,
  policy,
  promise,
  note,
  pickFirst = 'Open tables for that day show here.',
  noTimes,
  belowCalendar,
  aside,
  initial,
  onSubmit,
}: ReservationFormProps) {
  const id = useId();
  const [party, setParty] = useState(() =>
    Math.min(Math.max(initial?.party ?? 2, 1), maxParty + 1)
  );
  const slots = useDayAndTime({ openTimes, isClosed, first, last, initial });
  const { day, time, anyOpen } = slots;
  const [seatValue, setSeat] = useState(initial?.seat ?? '');
  const [occasion, setOccasion] = useState(
    initial?.occasion && occasions.includes(initial.occasion)
      ? initial.occasion
      : (occasions[0] ?? '')
  );
  const [details, setDetails] = useState<GuestDetails>(() => ({
    ...EMPTY,
    ...initial?.details,
  }));
  // A reservation being changed keeps its id, so a calendar takes the new
  // file as a change to the old one.
  const [reservationId] = useState(() => initial?.id ?? null);
  const [problems, setProblems] = useState<Problems>({});
  // How many times it was sent. The list of problems is a new alert each time,
  // so the same list twice is read out twice.
  const [tries, setTries] = useState(0);

  const big = party > maxParty;
  // A seat the party has outgrown is out of the choice, and a seat picked
  // before the party grew no longer counts.
  const fits = (s: Seat) =>
    !s.closed && (s.maxParty === undefined || party <= s.maxParty);
  const seat = seats.find(s => s.value === seatValue && fits(s)) ?? null;
  const ready = Boolean(!big && day && time && seat);
  const found = Object.values(problems).filter(Boolean) as string[];

  const set = <K extends keyof GuestDetails>(
    key: K,
    value: GuestDetails[K]
  ) => {
    setDetails(current => ({ ...current, [key]: value }));
    setProblems(current => ({ ...current, [key]: undefined }));
  };
  const field = (key: keyof GuestDetails) =>
    problemProps(`${id}-${key}`, problems[key]);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const next = check(details);
    setProblems(next);
    setTries(now => now + 1);
    // A day or time gone since it was picked is dropped now too, and its
    // word takes focus, since it comes first on the page.
    if (!big && day && time && !slots.recheck()) return;
    const firstProblem = Object.keys(next)[0];
    if (firstProblem) {
      document.getElementById(`${id}-${firstProblem}`)?.focus();
      return;
    }
    if (!ready || !day || !time || !seat) return;
    onSubmit({
      id: reservationId ?? bookingId(),
      party,
      day,
      time,
      seat,
      occasion,
      details,
    });
  };

  const rows: SummaryRow[] = [];
  if (day || seat)
    rows.push({
      key: 'party',
      icon: 'user-group',
      line: big
        ? `${maxParty + 1} or more guests`
        : `${party} ${party === 1 ? 'guest' : 'guests'}`,
      detail: big
        ? 'Too many for this form'
        : party === 2
          ? 'A table for two'
          : `A table for ${party}`,
    });
  if (day)
    rows.push({
      key: 'day',
      icon: 'calendar-day',
      line: formatDay(day),
      detail: !anyOpen ? (
        <Span textColor="danger" colorShade="on-scheme">
          {day.toDateString() === new Date().toDateString()
            ? 'No more tables today'
            : 'Fully booked'}
        </Span>
      ) : time ? (
        formatTime(time)
      ) : (
        'Pick a time'
      ),
    });
  if (seat)
    rows.push({
      key: 'seat',
      icon: seat.icon,
      line: seat.title,
      detail: seat.text,
    });
  if (seat && occasion !== occasions[0])
    rows.push({
      key: 'occasion',
      icon: 'champagne-glasses',
      line: occasion,
      detail: "We'll have something ready",
    });
  if (day || seat)
    rows.push({
      key: 'place',
      icon: 'location-dot',
      line: place.name,
      detail: place.detail,
    });

  const partyLabel = `${id}-party-label`;
  const dietsLabel = `${id}-diets-label`;

  return (
    <form onSubmit={submit} noValidate aria-label="Book a table">
      <Columns isDesktop gap="5">
        <Column>
          <BookingSection
            n={1}
            title="How many, and when?"
            done={Boolean(!big && day && time)}
          >
            <Paragraph id={partyLabel} textWeight="semibold" mb="2">
              Guests
            </Paragraph>
            {/* The party sizes share the field's width, with little padding
                each, so a phone's field holds the default sizes in one row and
                a longer list wraps into even rows; from a tablet up the field
                is half the card's, as the fields below are. */}
            <Columns gap="0" mb="0">
              <Column sizeTablet="half">
                <SegmentedControl
                  aria-labelledby={partyLabel}
                  color="primary"
                  value={String(party)}
                  onChange={value => setParty(Number(value))}
                >
                  {Array.from({ length: maxParty + 1 }, (_, i) => i + 1).map(
                    n => (
                      <SegmentedControl.Segment
                        key={n}
                        value={String(n)}
                        flexGrow="1"
                        px="2"
                      >
                        {n > maxParty ? `${n}+` : n}
                      </SegmentedControl.Segment>
                    )
                  )}
                </SegmentedControl>
              </Column>
            </Columns>
            <Block mt="5" mb="0">
              {big ? (
                bigParty
              ) : (
                <DayAndTime
                  state={slots}
                  label="Day of your table"
                  timesLabel="Open tables"
                  pickFirst={pickFirst}
                  noTimes={
                    noTimes &&
                    (day =>
                      noTimes(day, {
                        pick: (next, nextTime) => {
                          // Only a day the Calendar would let the guest pick.
                          if (!bookable(next, first, last, isClosed)) return;
                          slots.pickDay(next);
                          slots.pickTime(nextTime);
                        },
                      }))
                  }
                  belowCalendar={belowCalendar}
                />
              )}
            </Block>
          </BookingSection>

          <BookingSection
            n={2}
            title="Where would you like to sit?"
            done={Boolean(seat)}
          >
            <div id={`${id}-seat`} tabIndex={-1}>
              <Radios
                name={`${id}-seat`}
                value={seatValue}
                onChange={setSeat}
                label="Where to sit"
                labelProps={{ className: 'is-sr-only' }}
              >
                <Columns isMultiline gap="3">
                  {seats.map(s => (
                    <Column key={s.value} sizeTablet="half">
                      <RadioCard
                        value={s.value}
                        color="primary"
                        disabled={!fits(s)}
                        title={
                          // A tag that doesn't fit beside the title takes a
                          // line under it, so the title keeps its own. An
                          // icon is small enough to stay beside it, with a
                          // narrow gap, so a phone's card has room for both.
                          <Flex
                            justifyContent="space-between"
                            alignItems="center"
                            flexWrap={fits(s) ? undefined : 'wrap'}
                            columnGap="0.5"
                            rowGap="1"
                          >
                            <span>{s.title}</span>
                            {!fits(s) ? (
                              <Tag isRounded>
                                {s.closed ?? `Up to ${s.maxParty} guests`}
                              </Tag>
                            ) : (
                              <Icon
                                name={s.icon}
                                textColor={
                                  s.value === seatValue ? 'primary' : 'grey'
                                }
                                colorShade={
                                  s.value === seatValue
                                    ? 'on-scheme'
                                    : undefined
                                }
                              />
                            )}
                          </Flex>
                        }
                        description={s.text}
                      />
                    </Column>
                  ))}
                </Columns>
              </Radios>
            </div>
            <Columns mt="2">
              <Column sizeTablet="half">
                <Select
                  label="What's the occasion?"
                  iconLeftName="champagne-glasses"
                  isExpanded
                  isFullwidth
                  value={occasion}
                  onChange={event => setOccasion(event.target.value)}
                >
                  {occasions.map(option => (
                    <option key={option}>{option}</option>
                  ))}
                </Select>
              </Column>
            </Columns>
          </BookingSection>

          <BookingSection
            n={3}
            title="Your details"
            done={ready && Object.keys(check(details)).length === 0}
          >
            {found.length > 0 && (
              <Box
                key={tries}
                shadow="shadowless"
                bgColor="scheme-main-ter"
                display="flex"
                gap="3"
                p="4"
                role="alert"
              >
                <Icon
                  name="circle-exclamation"
                  textColor="danger"
                  colorShade="on-scheme"
                />
                <div>
                  <Strong
                    display="block"
                    textColor="danger"
                    colorShade="on-scheme"
                  >
                    {howMany(found.length)} a look before we can hold your table
                  </Strong>
                  <Content mt="1">
                    <ul>
                      {found.map(problem => (
                        <li key={problem}>{problem}</li>
                      ))}
                    </ul>
                  </Content>
                </div>
              </Box>
            )}
            <Columns isMultiline gap="4">
              <Column sizeTablet="half">
                <Input
                  label="First name"
                  iconLeftName="user"
                  autoComplete="given-name"
                  required
                  value={details.firstName}
                  onChange={e => set('firstName', e.target.value)}
                  {...field('firstName')}
                />
              </Column>
              <Column sizeTablet="half">
                <Input
                  label="Last name"
                  iconLeftName="user"
                  autoComplete="family-name"
                  required
                  value={details.lastName}
                  onChange={e => set('lastName', e.target.value)}
                  {...field('lastName')}
                />
              </Column>
              <Column sizeTablet="half">
                <Input
                  label="Email"
                  type="email"
                  iconLeftName="envelope"
                  autoComplete="email"
                  placeholder="name@example.com"
                  required
                  value={details.email}
                  onChange={e => set('email', e.target.value)}
                  {...field('email')}
                />
              </Column>
              <Column sizeTablet="half">
                <Input
                  label="Mobile phone"
                  type="tel"
                  iconLeftName="mobile-screen"
                  autoComplete="tel"
                  placeholder="For the reminder text"
                  required
                  value={details.phone}
                  onChange={e => set('phone', e.target.value)}
                  {...field('phone')}
                />
              </Column>
              <Column size="full">
                <Paragraph id={dietsLabel} textWeight="semibold" mb="2">
                  Any dietary needs?
                </Paragraph>
                <Flex
                  role="group"
                  aria-labelledby={dietsLabel}
                  flexWrap="wrap"
                  gap="2"
                >
                  {diets.map(diet => {
                    const on = details.diets.includes(diet.label);
                    return (
                      <ToggleButton
                        key={diet.label}
                        color="primary"
                        size="small"
                        isRounded
                        pressed={on}
                        onPressedChange={next =>
                          set(
                            'diets',
                            next
                              ? [...details.diets, diet.label]
                              : details.diets.filter(d => d !== diet.label)
                          )
                        }
                      >
                        <Icon name={on ? 'check' : diet.icon} />
                        <span>{diet.label}</span>
                      </ToggleButton>
                    );
                  })}
                </Flex>
              </Column>
              <Column size="full">
                <TextArea
                  label="Anything we should know?"
                  rows={3}
                  placeholder="A birthday candle, a high chair, a quiet corner..."
                  value={details.notes}
                  onChange={e => set('notes', e.target.value)}
                />
              </Column>
              <Column size="full">
                <Checkbox
                  checked={details.reminder}
                  onChange={e => set('reminder', e.target.checked)}
                >
                  {' '}
                  Text me a reminder the day before
                </Checkbox>
                <Block mt="2">
                  <Checkbox
                    id={`${id}-policy`}
                    required
                    checked={details.policy}
                    onChange={e => set('policy', e.target.checked)}
                    aria-invalid={problems.policy ? true : undefined}
                    aria-describedby={
                      problems.policy ? `${id}-policy-problem` : undefined
                    }
                  >
                    {' '}
                    {policy}
                  </Checkbox>
                  {problems.policy && (
                    <Paragraph
                      id={`${id}-policy-problem`}
                      textSize="7"
                      textColor="danger"
                      mt="1"
                    >
                      {problems.policy}
                    </Paragraph>
                  )}
                </Block>
              </Column>
            </Columns>
          </BookingSection>
        </Column>
        <Column sizeDesktop="4">
          <BookingSummary
            title="Your table"
            rows={rows}
            empty={{
              title: 'Nothing picked yet',
              description:
                'Pick a day, a time and a seat, and your table shows here.',
            }}
            editLabel="Change the table"
            onEdit={
              rows.length
                ? () => document.getElementById(`${id}-seat`)?.focus()
                : undefined
            }
            footer={ready ? promise : undefined}
            submit={{ label: 'Reserve this table', icon: 'calendar-check' }}
            ready={ready}
            note={
              found.length ? (
                <Span textColor="danger" colorShade="on-scheme">
                  {howMany(found.length)} a look in your details.
                </Span>
              ) : (
                note
              )
            }
          />
          {aside}
        </Column>
      </Columns>
    </form>
  );
}
