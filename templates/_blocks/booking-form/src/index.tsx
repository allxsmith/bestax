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
import { useId, useState, type FormEvent, type ReactNode } from 'react';
import {
  Block,
  Checkbox,
  Column,
  Columns,
  Icon,
  Input,
  Paragraph,
  RadioCard,
  Radios,
  SegmentedControl,
  Select,
  TextArea,
} from '@allxsmith/bestax-bulma';
import {
  bookingId,
  formatDay,
  formatTime,
  isEmail,
  isPhone,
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
  /** Who the visitor can ask for, after "Anyone, the soonest time". */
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

function check(details: Details): Problems {
  const problems: Problems = {};
  if (!details.firstName.trim()) problems.firstName = 'Enter your first name';
  if (!details.lastName.trim()) problems.lastName = 'Enter your last name';
  if (!isEmail(details.email))
    problems.email = 'Enter an email address, such as name@example.com';
  if (!isPhone(details.phone))
    problems.phone = 'Enter a phone number we can text';
  if (!details.consent)
    problems.consent = 'Read the privacy notice, then tick the box';
  return problems;
}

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

  const reason = reasons.find(r => r.value === reasonValue) ?? null;
  const provider = providers.find(p => p.value === providerValue) ?? null;
  const ready = Boolean(reason && day && picked);

  const set = <K extends keyof Details>(key: K, value: Details[K]) => {
    setDetails(current => ({ ...current, [key]: value }));
    setProblems(current => ({ ...current, [key]: undefined }));
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const found = check(details);
    setProblems(found);
    // A day or time gone since it was picked is dropped now too, and its
    // word takes focus, since it comes first on the page.
    if (day && picked && !slots.recheck()) return;
    const firstProblem = Object.keys(found)[0];
    if (firstProblem) {
      document.getElementById(`${id}-${firstProblem}`)?.focus();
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
      line: provider?.name ?? 'Anyone, the soonest time',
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
                  <option value="">Anyone, the soonest time</option>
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
            done={ready && Object.keys(check(details)).length === 0}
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
                <Input
                  label="Date of birth"
                  type="date"
                  iconLeftName="cake-candles"
                  autoComplete="bday"
                  value={details.birthday}
                  onChange={e => set('birthday', e.target.value)}
                  {...field('birthday')}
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
