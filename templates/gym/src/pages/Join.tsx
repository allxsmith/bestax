import { useId, useRef, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import {
  Block,
  Checkbox,
  Column,
  Columns,
  Flex,
  Input,
  Link,
  ListItem,
  Message,
  Paragraph,
  RadioCard,
  Radios,
  SegmentedControl,
  Span,
  Strong,
  Tag,
  UnorderedList,
} from '@allxsmith/bestax-bulma';
import {
  BookingSection,
  BookingSummary,
  DayAndTime,
  bookingId,
  formatDay,
  formatTime,
  isEmail,
  isPhone,
  problemProps,
  useDayAndTime,
} from '../blocks/booking-form';
import { Band } from '../blocks/marketing-kit';
import { PageIntro } from '../composites/PageIntro';
import {
  CHOICES,
  choiceOf,
  dueFor,
  introCoach,
  introTimes,
  priceWords,
  type Joining,
  type Period,
} from '../joining';
import { isClosed } from '../week';

const EMPTY = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  contact: '',
  contactPhone: '',
};
type Details = typeof EMPTY;
type Key = keyof Details | 'intro' | 'health' | 'terms';
type Problems = Partial<Record<Key, string>>;

const FIELDS: Array<{
  key: keyof Details;
  label: string;
  icon: string;
  type?: string;
  autoComplete: string;
}> = [
  {
    key: 'firstName',
    label: 'First name',
    icon: 'user',
    autoComplete: 'given-name',
  },
  {
    key: 'lastName',
    label: 'Last name',
    icon: 'user',
    autoComplete: 'family-name',
  },
  {
    key: 'email',
    label: 'Email',
    icon: 'envelope',
    type: 'email',
    autoComplete: 'email',
  },
  {
    key: 'phone',
    label: 'Phone',
    icon: 'phone',
    type: 'tel',
    autoComplete: 'tel',
  },
  {
    key: 'contact',
    label: 'Emergency contact',
    icon: 'user-shield',
    autoComplete: 'off',
  },
  {
    key: 'contactPhone',
    label: 'Their phone',
    icon: 'phone',
    type: 'tel',
    autoComplete: 'off',
  },
];

const WRONG: Record<keyof Details, string> = {
  firstName: 'Enter your first name',
  lastName: 'Enter your last name',
  email: 'Enter an email address, such as sam@example.com',
  phone: 'Enter a phone number, such as (555) 010-2277',
  contact: 'Enter someone we can call in an emergency',
  contactPhone: 'Enter their phone number',
};

const right = (key: keyof Details, value: string) =>
  key === 'email'
    ? isEmail(value)
    : key === 'phone' || key === 'contactPhone'
      ? isPhone(value)
      : Boolean(value.trim());

const dayFrom = (days: number) => {
  const day = new Date();
  day.setHours(0, 0, 0, 0);
  day.setDate(day.getDate() + days);
  return day;
};

/** The way in: a membership, an intro with a coach, and a few details. */
export function Join() {
  const id = useId();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [key, setKey] = useState(() => choiceOf(params.get('plan')).key);
  const [period, setPeriod] = useState<Period>(() =>
    params.get('pay') === 'yearly' ? 'yearly' : 'monthly'
  );
  const [details, setDetails] = useState<Details>(EMPTY);
  const [healthy, setHealthy] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [letter, setLetter] = useState(false);
  const [problems, setProblems] = useState<Problems>({});
  const boxRef = useRef<HTMLDivElement>(null);
  const intro = useDayAndTime({
    openTimes: introTimes,
    isClosed,
    first: dayFrom(1),
    last: dayFrom(28),
  });

  const choice = choiceOf(key);
  const found = Object.entries(problems).filter((one): one is [Key, string] =>
    Boolean(one[1])
  );
  const settle = (...keys: Key[]) =>
    setProblems(all => {
      const next = { ...all };
      for (const one of keys) delete next[one];
      return next;
    });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const next: Problems = {};
    const picked = intro.recheck();
    if (!picked) next.intro = 'Pick a day and a time for your intro';
    for (const field of FIELDS)
      if (!right(field.key, details[field.key]))
        next[field.key] = WRONG[field.key];
    if (!healthy)
      next.health = 'Check the health check, or talk to a coach first';
    if (!agreed) next.terms = 'Check the box to agree to the membership terms';
    setProblems(next);
    if (Object.keys(next).length || !intro.day || !intro.time) {
      requestAnimationFrame(() => boxRef.current?.focus());
      return;
    }
    const joining: Joining = {
      id: bookingId(),
      choice: choice.key,
      period,
      firstName: details.firstName.trim(),
      email: details.email.trim(),
      day: intro.day,
      time: intro.time,
    };
    navigate('/join/welcome', { state: { joining } });
  };

  const goTo = (to: Key) => {
    const target = document.getElementById(`${id}-${to}`);
    target?.scrollIntoView({ block: 'center' });
    target?.focus({ preventScroll: true });
  };

  return (
    <>
      <PageIntro
        icon="id-card"
        crumb="Join"
        title="Join Switchyard"
        text="Pick a membership and book your intro with a coach. Nothing is charged online: you pay at the desk on your first visit."
      />
      <Band tone="muted">
        <form noValidate onSubmit={submit} aria-label="Join">
          <Columns isDesktop gap="5">
            <Column sizeDesktop="8">
              {found.length > 0 && (
                <div ref={boxRef} tabIndex={-1} role="alert">
                  <Message color="danger" mb="5" title="You haven’t joined yet">
                    <Paragraph mb="2">
                      {found.length === 1
                        ? 'One thing needs a look first.'
                        : `${found.length} things need a look first.`}
                    </Paragraph>
                    <UnorderedList>
                      {found.map(([one, words]) => (
                        <ListItem key={one}>
                          <Link
                            href={`#${id}-${one}`}
                            textColor="inherit"
                            onClick={event => {
                              // Go there without the address changing.
                              event.preventDefault();
                              goTo(one);
                            }}
                          >
                            <Span textTransform="underlined">{words}</Span>
                          </Link>
                        </ListItem>
                      ))}
                    </UnorderedList>
                  </Message>
                </div>
              )}
              <BookingSection n={1} title="Choose a membership" done>
                <Paragraph mb="4">
                  Month to month. Change or freeze it at the desk any time.
                </Paragraph>
                <Block mb="4">
                  <SegmentedControl
                    aria-label="How to pay"
                    color="primary"
                    size="small"
                    value={period}
                    onChange={value =>
                      setPeriod(value === 'yearly' ? 'yearly' : 'monthly')
                    }
                  >
                    <SegmentedControl.Segment value="monthly">
                      Pay monthly
                    </SegmentedControl.Segment>
                    <SegmentedControl.Segment value="yearly">
                      Yearly, 2 months free
                    </SegmentedControl.Segment>
                  </SegmentedControl>
                </Block>
                <Radios
                  aria-label="Membership"
                  value={key}
                  onChange={value => setKey(value)}
                >
                  <Columns isMultiline gap="4" flexGrow="1">
                    {CHOICES.map(one => (
                      <Column key={one.key} sizeTablet="half">
                        <RadioCard
                          value={one.key}
                          color="primary"
                          fullHeight
                          title={
                            <Flex alignItems="center" flexWrap="wrap" gap="1">
                              <span>{one.name}</span>
                              {one.popular && (
                                <Tag color="primary" isRounded>
                                  Popular
                                </Tag>
                              )}
                            </Flex>
                          }
                          description={
                            <>
                              <Strong display="block" mb="1">
                                {priceWords(one, period)}
                              </Strong>
                              {one.blurb}
                            </>
                          }
                        />
                      </Column>
                    ))}
                  </Columns>
                </Radios>
              </BookingSection>

              <BookingSection
                n={2}
                title="Book your intro"
                done={Boolean(intro.time)}
              >
                <Paragraph mb="4">
                  Thirty minutes with a coach before your first class: a tour,
                  your goals and your weights.
                </Paragraph>
                <div id={`${id}-intro`} tabIndex={-1}>
                  {problems.intro && !intro.time && (
                    <Paragraph
                      textColor="danger"
                      colorShade="on-scheme"
                      textWeight="semibold"
                      mb="3"
                    >
                      {problems.intro}
                    </Paragraph>
                  )}
                  <DayAndTime
                    state={{
                      ...intro,
                      pickTime: time => {
                        intro.pickTime(time);
                        settle('intro');
                      },
                    }}
                    label="Day of your intro"
                    pickFirst="That day’s intro times show here."
                  />
                  {intro.day && (
                    <Paragraph>
                      With {introCoach(intro.day).name},{' '}
                      {introCoach(intro.day).role.toLowerCase()}
                    </Paragraph>
                  )}
                </div>
              </BookingSection>

              <BookingSection
                n={3}
                title="About you"
                done={FIELDS.every(field =>
                  right(field.key, details[field.key])
                )}
              >
                <Columns isMultiline gap="4">
                  {FIELDS.map(field => (
                    <Column key={field.key} sizeTablet="half">
                      <Input
                        label={field.label}
                        type={field.type}
                        iconLeftName={field.icon}
                        autoComplete={field.autoComplete}
                        required
                        value={details[field.key]}
                        onChange={event => {
                          const { value } = event.target;
                          setDetails(all => ({ ...all, [field.key]: value }));
                          settle(field.key);
                        }}
                        {...problemProps(
                          `${id}-${field.key}`,
                          problems[field.key]
                        )}
                      />
                    </Column>
                  ))}
                </Columns>
              </BookingSection>

              <BookingSection
                n={4}
                title="Before you train"
                done={healthy && agreed}
              >
                <CheckLine
                  id={`${id}-health`}
                  checked={healthy}
                  problem={problems.health}
                  onChange={checked => {
                    setHealthy(checked);
                    settle('health');
                  }}
                >
                  I have no injury or condition that stops me exercising, or
                  I’ll tell my coach at the intro
                </CheckLine>
                <CheckLine
                  id={`${id}-terms`}
                  checked={agreed}
                  problem={problems.terms}
                  onChange={checked => {
                    setAgreed(checked);
                    settle('terms');
                  }}
                >
                  I’ve read the membership terms: no contract, 30 days notice to
                  cancel
                </CheckLine>
                <CheckLine
                  id={`${id}-letter`}
                  checked={letter}
                  onChange={setLetter}
                >
                  Email me the week’s timetable on Sundays
                </CheckLine>
              </BookingSection>
            </Column>
            <Column>
              <div className="yard-sticky">
                <BookingSummary
                  title="Your membership"
                  rows={[
                    {
                      key: 'plan',
                      icon: choice.icon,
                      line: choice.name,
                      detail: priceWords(choice, period),
                    },
                    {
                      key: 'intro',
                      icon: 'handshake',
                      line: intro.day
                        ? `Intro with ${introCoach(intro.day).short}`
                        : 'Your intro',
                      detail: intro.day
                        ? `${formatDay(intro.day)}${intro.time ? `, ${formatTime(intro.time)}` : ', pick a time'}`
                        : 'Pick a day and a time',
                    },
                    {
                      key: 'fee',
                      icon: 'circle-check',
                      line: 'No joining fee',
                      detail: '30 days notice to cancel',
                    },
                  ]}
                  empty={{ title: 'Nothing yet', description: '' }}
                  footer={
                    <Flex justifyContent="space-between" gap="1.5">
                      <Strong>Due at your first visit</Strong>
                      <Strong>{`$${dueFor(choice, period)}.00`}</Strong>
                    </Flex>
                  }
                  submit={{
                    label: choice.price ? 'Join Switchyard' : 'Book my intro',
                    icon: 'id-card',
                  }}
                  ready
                  note="Nothing is charged online. Pay at the desk by card or cash."
                />
              </div>
            </Column>
          </Columns>
        </form>
      </Band>
    </>
  );
}

/** A Checkbox with its problem under it. */
function CheckLine({
  id,
  checked,
  problem,
  onChange,
  children,
}: {
  id: string;
  checked: boolean;
  problem?: string;
  onChange: (checked: boolean) => void;
  children: string;
}) {
  return (
    <Block mb="3">
      <Checkbox
        id={id}
        checked={checked}
        aria-invalid={problem ? true : undefined}
        aria-describedby={problem ? `${id}-problem` : undefined}
        onChange={event => onChange(event.target.checked)}
      >
        {' '}
        {children}
      </Checkbox>
      {problem && (
        <Paragraph
          id={`${id}-problem`}
          textSize="7"
          textColor="danger"
          colorShade="on-scheme"
          mt="1"
        >
          {problem}
        </Paragraph>
      )}
    </Block>
  );
}
