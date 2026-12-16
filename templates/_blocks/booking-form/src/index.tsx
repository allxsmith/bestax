/**
 * A booking form for an appointment: what it's for and who with, a day on a
 * Calendar and a time from that day's open ones, and the visitor's details,
 * in three numbered sections beside a summary of the visit that fills in as
 * they pick. It asks the template for the open times and hands back the
 * booking; where the booking goes, a server or a mock, is the template's.
 */
import '@fortawesome/fontawesome-free/css/all.min.css';
import {
  useId,
  useMemo,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import {
  Block,
  Box,
  Button,
  Calendar,
  Card,
  Checkbox,
  Column,
  Columns,
  EmptyState,
  Fieldset,
  Flex,
  Icon,
  IconButton,
  Input,
  ListItem,
  Paragraph,
  RadioCard,
  Radios,
  SegmentedControl,
  Select,
  Span,
  Strong,
  Tag,
  TextArea,
  Title,
  ToggleButton,
  UnorderedList,
} from '@allxsmith/bestax-bulma';
import {
  bookingId,
  formatDay,
  formatTime,
  type Booking,
  type Details,
  type Reason,
  type Provider,
  type TimeGroup,
} from './booking';

export * from './booking';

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
  if (!/^\S+@\S+\.\S+$/.test(details.email))
    problems.email = 'Enter an email address, such as name@example.com';
  if (details.phone.replace(/\D/g, '').length < 7)
    problems.phone = 'Enter a phone number we can text';
  if (!details.consent)
    problems.consent = 'Read the privacy notice, then tick the box';
  return problems;
}

/** The number in a section's legend, or a tick once the section is done. */
function Step({ n, done }: { n: number; done: boolean }) {
  return (
    <Tag
      isRounded
      size="medium"
      textWeight="semibold"
      {...(done
        ? {
            bgColor: 'success',
            backgroundColorShade: 'soft',
            textColor: 'success',
            colorShade: 'on-scheme',
          }
        : { color: 'primary' })}
      aria-label={done ? `Step ${n}, done` : `Step ${n}`}
    >
      {done ? (
        <Icon name="check" textColor="success" colorShade="on-scheme" />
      ) : (
        n
      )}
    </Tag>
  );
}

function Section({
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
function Times({
  groups,
  value,
  onChange,
}: {
  groups: TimeGroup[];
  value: string | null;
  onChange: (time: string) => void;
}) {
  return (
    <div role="group" aria-label="Open times">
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

/** The visit as picked so far, or an empty state before anything is. */
function Summary({
  reason,
  provider,
  day,
  time,
  place,
  price,
  ready,
  note,
  providerIcon,
  onEdit,
}: {
  providerIcon: string;
  reason: Reason | null;
  provider: Provider | null;
  day: Date | null;
  time: string | null;
  place: { name: string; detail: string };
  price: ReactNode;
  ready: boolean;
  note?: ReactNode;
  onEdit: () => void;
}) {
  const rows: [role: string, icon: string, line: string, detail: string][] = [];
  if (reason)
    rows.push([
      'reason',
      reason.icon ?? 'clipboard-check',
      reason.title,
      `About ${reason.minutes} minutes`,
    ]);
  if (reason)
    rows.push([
      'provider',
      providerIcon,
      provider?.name ?? 'Anyone, the soonest time',
      provider?.focus ?? 'Whoever is free first',
    ]);
  if (day)
    rows.push([
      'day',
      'calendar-day',
      formatDay(day),
      time ? formatTime(time) : 'Pick a time',
    ]);
  if (reason) rows.push(['place', 'location-dot', place.name, place.detail]);
  return (
    <Card mb="5">
      <Card.Content>
        <Flex justifyContent="space-between" alignItems="center">
          <Title as="h2" textSize="5" textWeight="semibold" mb="0">
            Your visit
          </Title>
          {reason && (
            <IconButton
              icon={<Icon name="pen" />}
              aria-label="Change the visit"
              size="small"
              color="ghost"
              onClick={onEdit}
            />
          )}
        </Flex>
        {rows.length === 0 ? (
          <EmptyState
            size="small"
            icon={<Icon name="calendar-plus" />}
            title="Nothing picked yet"
            description="Pick a reason and a time, and your visit shows here."
          />
        ) : (
          <UnorderedList mt="4">
            {rows.map(([role, icon, line, detail]) => (
              <ListItem key={role} mb="3">
                <Flex gap="3">
                  <Icon
                    name={icon}
                    textColor="primary"
                    colorShade="on-scheme"
                  />
                  <div>
                    <Strong display="block">{line}</Strong>
                    <Span textColor="grey">{detail}</Span>
                  </div>
                </Flex>
              </ListItem>
            ))}
          </UnorderedList>
        )}
        {price && reason && (
          <Box
            shadow="shadowless"
            p="0"
            mt="4"
            pt="4"
            mb="0"
            radius="radiusless"
            bgColor="inherit"
          >
            {price}
          </Box>
        )}
        <Button
          type="submit"
          color="primary"
          isFullwidth
          mt="4"
          disabled={!ready}
        >
          <Icon name="paper-plane" />
          <span>Request this visit</span>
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

const dayStart = (day: Date) =>
  new Date(day.getFullYear(), day.getMonth(), day.getDate()).getTime();

/** Whether a visit can be booked for a day: from `first` to `last`, and open. */
function bookable(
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
  // A day handed in from another page may have passed by the time the form
  // opens, after a reload or a step back, so the form starts without it then.
  const [day, setDay] = useState<Date | null>(() =>
    initial?.day && bookable(initial.day, first, last, isClosed)
      ? initial.day
      : null
  );
  const [time, setTime] = useState<string | null>(initial?.time ?? null);
  const [details, setDetails] = useState<Details>({
    ...EMPTY,
    payment: payment[0] ?? '',
  });
  const [problems, setProblems] = useState<Problems>({});

  const reason = reasons.find(r => r.value === reasonValue) ?? null;
  const provider = providers.find(p => p.value === providerValue) ?? null;
  const groups = useMemo(() => (day ? openTimes(day) : []), [day, openTimes]);
  const anyOpen = groups.some(group => group.times.some(slot => !slot.taken));
  // The time counts only while it's a free slot on the picked day, since one
  // handed in may have passed or been taken since.
  const picked =
    time !== null &&
    groups.some(group =>
      group.times.some(slot => slot.time === time && !slot.taken)
    )
      ? time
      : null;
  const ready = Boolean(reason && day && picked);

  const set = <K extends keyof Details>(key: K, value: Details[K]) => {
    setDetails(current => ({ ...current, [key]: value }));
    setProblems(current => ({ ...current, [key]: undefined }));
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const found = check(details);
    setProblems(found);
    const firstProblem = Object.keys(found)[0];
    if (firstProblem) {
      document.getElementById(`${id}-${firstProblem}`)?.focus();
      return;
    }
    if (!reason || !day || !picked) return;
    onSubmit({ id: bookingId(), reason, provider, day, time: picked, details });
  };

  const field = (key: keyof Details) => ({
    id: `${id}-${key}`,
    message: problems[key],
    messageColor: 'danger' as const,
    color: problems[key] ? ('danger' as const) : undefined,
    'aria-invalid': problems[key] ? true : undefined,
  });

  return (
    <form onSubmit={submit} noValidate aria-label="Book a visit">
      <Columns isDesktop gap="5">
        <Column>
          <Section n={1} title="What brings you in?" done={Boolean(reason)}>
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
          </Section>

          <Section
            n={2}
            title="Pick a day and a time"
            done={Boolean(day && picked)}
          >
            <Columns isDesktop gap="5">
              <Column>
                <Calendar
                  aria-label="Day of the visit"
                  color="primary"
                  isFullwidth
                  value={day}
                  min={first}
                  max={last}
                  shouldDisableDate={isClosed}
                  onChange={value => {
                    setDay(value);
                    setTime(null);
                  }}
                />
              </Column>
              <Column>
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
                      description="That day's open times show here."
                    />
                  </Box>
                ) : !anyOpen ? (
                  <Box shadow="shadowless" bgColor="scheme-main-ter">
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
                  </Box>
                ) : (
                  <>
                    <Paragraph textWeight="semibold" mb="3">
                      {formatDay(day)}
                    </Paragraph>
                    <Times groups={groups} value={picked} onChange={setTime} />
                  </>
                )}
              </Column>
            </Columns>
          </Section>

          <Section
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
                    checked={details.consent}
                    onChange={e => set('consent', e.target.checked)}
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
          </Section>
        </Column>
        <Column sizeDesktop="4">
          <Summary
            reason={reason}
            provider={provider}
            day={day}
            time={picked}
            place={place}
            price={reason && price ? price(reason, details.isNew) : null}
            ready={ready}
            note={note}
            providerIcon={providerIcon}
            onEdit={() => document.getElementById(`${id}-reason`)?.focus()}
          />
          {aside}
        </Column>
      </Columns>
    </form>
  );
}
