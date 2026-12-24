/**
 * A booking form for an appointment: what it's for and who with, a day on a
 * Calendar and a time from that day's open ones, and the visitor's details,
 * in three numbered sections beside a summary of the visit that fills in as
 * they pick. It asks the template for the open times and hands back the
 * booking; where the booking goes, a server or a mock, is the template's.
 * It's built from the parts in ./parts, which a form of another shape can
 * use on their own.
 */
import '@fortawesome/fontawesome-free/css/all.min.css';
import { useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import {
  Block,
  Checkbox,
  Column,
  Columns,
  DateInput,
  Icon,
  Input,
  Paragraph,
  RadioCard,
  Radios,
  SegmentedControl,
  Select,
  StatusRegion,
  TextArea,
} from '@allxsmith/bestax-bulma';
import {
  DAY_FORMAT,
  bookingId,
  formatDay,
  formatTime,
  isEmail,
  isPhone,
  isoDay,
  parseDay,
  type Booking,
  type Details,
  type Reason,
  type Provider,
  type TimeGroup,
} from './booking';
import {
  BookingSection,
  BookingSummary,
  DayAndTime,
  problemProps,
  useDayAndTime,
  type SummaryRow,
} from './parts';

export * from './booking';
export * from './parts';

export interface BookingFormProps {
  /** What a visit can be for, each with how long it takes. */
  reasons: Reason[];
  /** Who the visitor can ask for, after "First available". */
  providers: Provider[];
  /** The open times on a day, in groups such as morning and afternoon. */
  openTimes: (day: Date) => TimeGroup[];
  /** Days the place is shut, which the Calendar won't let a visitor pick. */
  isClosed: (day: Date) => boolean;
  /** The first and last days a visit can be booked for. */
  first: Date;
  last: Date;
  /** How the visitor can pay, as the Select's options. */
  payment: string[];
  /** The price line under the summary, for a reason and a new or returning visitor. */
  price?: (reason: Reason, isNew: boolean) => ReactNode;
  /** The place, as the summary's last line. */
  place: { name: string; detail: string };
  /** The fine print under the request button. */
  note?: ReactNode;
  /** The icon beside who the visit is with, `user` unless the template says. */
  providerIcon?: string;
  /** What sits under the summary, such as a box for urgent visits. */
  aside?: ReactNode;
  /** What to start with, such as a time picked on another page. */
  initial?: { reason?: string; provider?: string; day?: Date; time?: string };
  onSubmit: (booking: Booking) => void;
}

const EMPTY: Details = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  birthday: '',
  isNew: true,
  payment: '',
  notes: '',
  reminder: true,
  consent: false,
};

type Problems = Partial<Record<keyof Details, string>>;

/** A birthday that isn't a date, by what was typed, kept to one short line. */
const notADate = (typed: string) =>
  `“${typed.length > 10 ? `${typed.slice(0, 10)}…` : typed}” isn't a date. Use MM/DD/YYYY`;

function check(details: Details, unread: string): Problems {
  const problems: Problems = {};
  if (!details.firstName.trim()) problems.firstName = 'Enter your first name';
  if (!details.lastName.trim()) problems.lastName = 'Enter your last name';
  if (!isEmail(details.email))
    problems.email = 'Enter an email address, such as name@example.com';
  if (!isPhone(details.phone))
    problems.phone = 'Enter a phone number we can text';
  // Optional, but one that's typed is a real day that has come.
  if (unread) problems.birthday = notADate(unread);
  else if (details.birthday >= isoDay(new Date()))
    problems.birthday = 'Enter a day before today';
  if (!details.consent)
    problems.consent = 'Read the privacy notice, then tick the box';
  return problems;
}

interface Said {
  id: string;
  text: string;
}
const sayText = ({ text }: Said) => text;

export function BookingForm({
  reasons,
  providers,
  openTimes,
  isClosed,
  first,
  last,
  payment,
  price,
  place,
  note,
  providerIcon = 'user',
  aside,
  initial,
  onSubmit,
}: BookingFormProps) {
  const id = useId();
  const [reasonValue, setReason] = useState<string>(initial?.reason ?? '');
  const [providerValue, setProvider] = useState<string>(
    initial?.provider ?? ''
  );
  const slots = useDayAndTime({ openTimes, isClosed, first, last, initial });
  const { day, time: picked } = slots;
  const [details, setDetails] = useState<Details>({
    ...EMPTY,
    payment: payment[0] ?? '',
  });
  const [problems, setProblems] = useState<Problems>({});

  // What the form says when it's sent with something to fix. Enter leaves focus
  // in the field, and one that has it already gives a screen reader no news. It
  // says why a birthday was refused too, since the focus has left it by then.
  const [said, setSaid] = useState<Said[]>([]);
  const linesRef = useRef(0);
  const say = (text: string) =>
    setSaid([{ id: String(++linesRef.current), text }]);

  const reason = reasons.find(r => r.value === reasonValue) ?? null;
  const provider = providers.find(p => p.value === providerValue) ?? null;
  const ready = Boolean(reason && day && picked);

  const set = <K extends keyof Details>(key: K, value: Details[K]) => {
    setDetails(current => ({ ...current, [key]: value }));
    setProblems(current => ({ ...current, [key]: undefined }));
  };

  // The birthday last typed, when it wasn't a date. The field drops such text
  // as it's left, so the line under it names it, and the next try to book
  // stops there. Left empty after that, the birthday is left out.
  const [unread, setUnread] = useState('');
  const setBirthday = (birthday: string) => {
    set('birthday', birthday);
    setUnread('');
    setSaid([]);
  };
  // The birthday as focus leaves its text, emptied or on the way to the
  // calendar's button too, which the field itself doesn't read.
  const readBirthday = (typed: string) => {
    const birthday = isoDay(parseDay(typed));
    if (birthday && birthday === details.birthday) return;
    setBirthday(birthday);
    if (typed.trim() && !birthday) {
      setUnread(typed.trim());
      setProblems(current => ({
        ...current,
        birthday: notADate(typed.trim()),
      }));
      say(notADate(typed.trim()));
    }
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // A birthday the browser filled in goes to the field without focus, so
    // one that isn't a date is only in its text.
    const birthday = document.getElementById(
      `${id}-birthday`
    ) as HTMLInputElement | null;
    const typed = birthday?.value.trim();
    const found = check(
      details,
      unread || (typed && !parseDay(typed) ? typed : '')
    );
    setProblems(found);
    // A day or time gone since it was picked is dropped now too, and its
    // word takes focus, since it comes first on the page.
    if (day && picked && !slots.recheck()) return;
    const firstProblem = Object.keys(found)[0] as keyof Details | undefined;
    if (firstProblem) {
      const target = document.getElementById(`${id}-${firstProblem}`);
      // Focus moving there reads the problem out. Where it is already, the
      // region does, with a new id so the same words are said again.
      if (target === document.activeElement) say(found[firstProblem] ?? '');
      else if (firstProblem === 'birthday') setSaid([]);
      target?.focus();
      return;
    }
    if (!reason || !day || !picked) return;
    onSubmit({ id: bookingId(), reason, provider, day, time: picked, details });
  };

  const field = (key: keyof Details) =>
    problemProps(`${id}-${key}`, problems[key]);

  // The summary's lines, in the order a visitor picks them.
  const rows: SummaryRow[] = [];
  if (reason)
    rows.push({
      key: 'reason',
      icon: reason.icon ?? 'clipboard-check',
      line: reason.title,
      detail: `About ${reason.minutes} minutes`,
    });
  if (reason)
    rows.push({
      key: 'provider',
      icon: providerIcon,
      line: provider?.name ?? 'First available',
      detail: provider?.focus ?? 'Whoever is free first',
    });
  if (day)
    rows.push({
      key: 'day',
      icon: 'calendar-day',
      line: formatDay(day),
      detail: picked ? formatTime(picked) : 'Pick a time',
    });
  if (reason)
    rows.push({
      key: 'place',
      icon: 'location-dot',
      line: place.name,
      detail: place.detail,
    });

  return (
    <form onSubmit={submit} noValidate aria-label="Book a visit">
      <StatusRegion items={said} describe={sayText} />
      <Columns isDesktop gap="5">
        <Column>
          <BookingSection
            n={1}
            title="What brings you in?"
            done={Boolean(reason)}
          >
            <div id={`${id}-reason`} tabIndex={-1}>
              <Radios
                name={`${id}-reason`}
                value={reasonValue}
                onChange={setReason}
                label="Reason for the visit"
                labelProps={{ className: 'is-sr-only' }}
              >
                <Columns isMultiline gap="3">
                  {reasons.map(r => (
                    <Column key={r.value} sizeTablet="half">
                      <RadioCard
                        value={r.value}
                        color="primary"
                        title={r.title}
                        description={`About ${r.minutes} minutes`}
                      />
                    </Column>
                  ))}
                </Columns>
              </Radios>
            </div>
            <Columns mt="2">
              <Column sizeTablet="half">
                <Select
                  label="Who would you like to see?"
                  iconLeftName={providerIcon}
                  isExpanded
                  isFullwidth
                  value={providerValue}
                  onChange={event => setProvider(event.target.value)}
                >
                  <option value="">First available</option>
                  {providers.map(p => (
                    <option key={p.value} value={p.value}>
                      {p.name}
                    </option>
                  ))}
                </Select>
              </Column>
            </Columns>
          </BookingSection>

          <BookingSection
            n={2}
            title="Pick a day and a time"
            done={Boolean(day && picked)}
          >
            <DayAndTime state={slots} />
          </BookingSection>

          <BookingSection
            n={3}
            title="Your details"
            done={ready && Object.keys(check(details, unread)).length === 0}
          >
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
                  required
                  value={details.phone}
                  onChange={e => set('phone', e.target.value)}
                  {...field('phone')}
                />
              </Column>
              <Column sizeTablet="half">
                {/* A phone gets the same field as a laptop. An Intl format
                    makes it plain text, read whole as it's left, so a
                    birthday is typed, not paged back to. A token format would
                    start from today and read each part as it's typed, so half
                    a birthday would count as one, and it couldn't be emptied
                    again. */}
                <DateInput
                  label="Date of birth"
                  format={DAY_FORMAT}
                  locale="en-US"
                  placeholder="MM/DD/YYYY"
                  parse={parseDay}
                  iconLeftName="cake-candles"
                  triggerIconName="calendar-day"
                  openOnFocus={false}
                  mobileNative={false}
                  autoComplete="bday"
                  value={parseDay(details.birthday)}
                  onChange={day => setBirthday(isoDay(day))}
                  onBlur={event => readBirthday(event.target.value)}
                  {...field('birthday')}
                  // Always a line here: one that came as the field is left
                  // would move the button out from under the click that left it.
                  message={problems.birthday ?? 'Optional, as MM/DD/YYYY'}
                  messageColor={problems.birthday ? 'danger' : undefined}
                />
              </Column>
              <Column sizeTablet="half">
                <Paragraph id={`${id}-new-label`} textWeight="semibold" mb="2">
                  Have you been to us before?
                </Paragraph>
                <SegmentedControl
                  aria-labelledby={`${id}-new-label`}
                  color="primary"
                  value={details.isNew ? 'new' : 'returning'}
                  onChange={value => set('isNew', value === 'new')}
                >
                  <SegmentedControl.Segment value="returning">
                    <Icon name="rotate-left" />
                    <span>Yes</span>
                  </SegmentedControl.Segment>
                  <SegmentedControl.Segment value="new">
                    <Icon name="user-plus" />
                    <span>No, I'm new</span>
                  </SegmentedControl.Segment>
                </SegmentedControl>
              </Column>
              <Column size="full">
                <Select
                  label="How will you pay?"
                  iconLeftName="shield-heart"
                  isExpanded
                  isFullwidth
                  value={details.payment}
                  onChange={e => set('payment', e.target.value)}
                >
                  {payment.map(option => (
                    <option key={option}>{option}</option>
                  ))}
                </Select>
              </Column>
              <Column size="full">
                <TextArea
                  label="Anything we should know?"
                  rows={3}
                  placeholder="Nervous about visits, a sore spot, access needs..."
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
                    id={`${id}-consent`}
                    required
                    checked={details.consent}
                    onChange={e => set('consent', e.target.checked)}
                    aria-invalid={problems.consent ? true : undefined}
                    aria-describedby={
                      problems.consent ? `${id}-consent-problem` : undefined
                    }
                  >
                    {' '}
                    I have read the privacy notice
                  </Checkbox>
                  {problems.consent && (
                    <Paragraph
                      id={`${id}-consent-problem`}
                      textSize="7"
                      textColor="danger"
                      mt="1"
                    >
                      {problems.consent}
                    </Paragraph>
                  )}
                </Block>
              </Column>
            </Columns>
          </BookingSection>
        </Column>
        <Column sizeDesktop="4">
          <BookingSummary
            title="Your visit"
            rows={rows}
            empty={{
              title: 'Nothing picked yet',
              description:
                'Pick a reason and a time, and your visit shows here.',
            }}
            editLabel="Change the visit"
            onEdit={
              reason
                ? () => document.getElementById(`${id}-reason`)?.focus()
                : undefined
            }
            footer={reason && price ? price(reason, details.isNew) : undefined}
            submit={{ label: 'Request this visit' }}
            ready={ready}
            note={note}
          />
          {aside}
        </Column>
      </Columns>
    </form>
  );
}
