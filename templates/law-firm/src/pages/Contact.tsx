import { useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router';
import {
  Block,
  Box,
  Column,
  Columns,
  Container,
  Icon,
  IconText,
  Input,
  Link,
  Media,
  Paragraph,
  Radio,
  RadioCard,
  Radios,
  Section,
  SegmentedControl,
  Select,
  Span,
  Strong,
  TextArea,
  Title,
} from '@allxsmith/bestax-bulma';
import { StepForm, type FormStep, type ReviewStep } from '../blocks/step-form';
import { NextSteps } from '../composites/NextSteps';
import { Note } from '../composites/Note';
import { PageBand } from '../composites/PageBand';
import {
  AREAS,
  EMPTY_REQUEST,
  FIRM,
  OFFICES,
  areaOf,
  type AreaSlug,
  type Consultation,
} from '../content';

const SOON = ['This week', 'This month', 'No rush'];
const TIMES = [
  'Weekday mornings',
  'Weekday afternoons',
  'Thursday evenings',
  'Any time',
];

const areaName = (area: Consultation['area']) =>
  area === 'other' || area === '' ? 'Something else' : areaOf(area).title;

const digits = (phone: string) => phone.replace(/\D/g, '').length;

const STEPS: FormStep<Consultation>[] = [
  {
    id: 'matter',
    label: 'Your matter',
    title: 'What is it about?',
    next: 'Next: about you',
    validate: ({ area, matter }) => ({
      area: area ? undefined : 'Pick what it is about, or “Something else”',
      matter: matter.trim()
        ? undefined
        : 'Tell us in a line or two what’s happening',
    }),
    summary: ({ area, matter, soon }) => [
      ['Area', areaName(area)],
      ['What’s happening', matter],
      ['How soon', soon],
    ],
    render: ({ answers, set, field }) => {
      const area = field('area');
      return (
        <>
          <Radios
            label="Practice area"
            aria-required="true"
            value={answers.area}
            onChange={value => set('area', value as Consultation['area'])}
          >
            {/* The group is a flex row, so the grid grows to the form's width. */}
            <Columns isMultiline gap="3" mb="0" flexGrow="1">
              {[
                ...AREAS.map(({ slug, icon, short }) => ({
                  value: slug as string,
                  icon,
                  label: short,
                })),
                {
                  value: 'other',
                  icon: 'circle-question',
                  label: 'Something else',
                },
              ].map(({ value, icon, label }, index) => (
                <Column key={value} sizeTablet="half">
                  <RadioCard
                    // The summary's link goes to the first of them.
                    id={index === 0 ? area.id : undefined}
                    value={value}
                    color="primary"
                    aria-invalid={area['aria-invalid']}
                    aria-describedby={
                      area.message ? `${area.id}-problem` : undefined
                    }
                    title={
                      <IconText
                        iconProps={{
                          name: icon,
                          textColor: 'warning',
                          colorShade: 'bold',
                        }}
                      >
                        {label}
                      </IconText>
                    }
                  />
                </Column>
              ))}
            </Columns>
          </Radios>
          {area.message && (
            <Paragraph
              id={`${area.id}-problem`}
              textSize="7"
              textColor="danger"
              colorShade="on-scheme"
              mt="2"
            >
              {area.message}
            </Paragraph>
          )}
          <Block mt="5" mb="4">
            <TextArea
              label="Tell us briefly what’s happening"
              {...field('matter')}
              required
              rows={4}
              value={answers.matter}
              onChange={event => set('matter', event.target.value)}
            />
          </Block>
          <Note icon="lock" isSmall>
            {' '}
            Please don’t send confidential details yet. We’ll ask for them once
            we’ve checked we can act for you.
          </Note>
          <Strong display="block" id="contact-soon" mb="2">
            How soon do you need help?
          </Strong>
          {/* One choice, drawn twice: segments where they fit, a Select on a phone. */}
          <Block mb="0" displayMobile="none">
            <SegmentedControl
              aria-labelledby="contact-soon"
              color="primary"
              value={answers.soon}
              onChange={value => set('soon', value)}
            >
              {SOON.map(soon => (
                <SegmentedControl.Segment key={soon} value={soon}>
                  {soon}
                </SegmentedControl.Segment>
              ))}
            </SegmentedControl>
          </Block>
          <Block mb="0" displayTablet="none">
            <Select
              aria-labelledby="contact-soon"
              isExpanded
              isFullwidth
              value={answers.soon}
              onChange={event => set('soon', event.target.value)}
            >
              {SOON.map(soon => (
                <option key={soon}>{soon}</option>
              ))}
            </Select>
          </Block>
        </>
      );
    },
  },
  {
    id: 'you',
    label: 'About you',
    title: 'How do we reach you?',
    next: 'Next: review',
    validate: ({ name, email, phone, others }) => ({
      name: name.trim() ? undefined : 'Enter your name',
      email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
        ? undefined
        : 'Enter an email address, like name@mail.example',
      phone:
        digits(phone) >= 10
          ? undefined
          : 'Enter a phone number with its area code, like (555) 014-2290',
      others: others.trim()
        ? undefined
        : 'Tell us who else is involved, or write “no one”',
    }),
    summary: ({ name, email, phone, time, reach, others }) => [
      ['Name', name],
      ['Email', email],
      ['Phone', phone],
      ['Reach you by', `${reach}, ${time.toLowerCase()}`],
      ['Others involved', others],
    ],
    render: ({ answers, set, field }) => (
      <>
        <Columns isMultiline>
          <Column sizeTablet="half">
            <Input
              label="Your name"
              {...field('name')}
              required
              autoComplete="name"
              iconLeftName="user"
              value={answers.name}
              onChange={event => set('name', event.target.value)}
            />
          </Column>
          <Column sizeTablet="half">
            <Input
              label="Email"
              {...field('email')}
              type="email"
              required
              autoComplete="email"
              iconLeftName="envelope"
              value={answers.email}
              onChange={event => set('email', event.target.value)}
            />
          </Column>
          <Column sizeTablet="half">
            <Input
              label="Phone"
              {...field('phone')}
              type="tel"
              required
              autoComplete="tel"
              iconLeftName="phone"
              value={answers.phone}
              onChange={event => set('phone', event.target.value)}
            />
          </Column>
          <Column sizeTablet="half">
            <Select
              label="Best time to call"
              isFullwidth
              value={answers.time}
              onChange={event => set('time', event.target.value)}
            >
              {TIMES.map(time => (
                <option key={time}>{time}</option>
              ))}
            </Select>
          </Column>
        </Columns>
        <Block mb="4">
          <Radios
            label="How should we reach you?"
            value={answers.reach}
            onChange={value => set('reach', value)}
          >
            <Radio value="Phone"> Phone</Radio>
            <Radio value="Email"> Email</Radio>
          </Radios>
        </Block>
        <TextArea
          label="Who else is involved?"
          {...field('others')}
          required
          rows={3}
          placeholder="Such as a spouse, a family member or another company"
          value={answers.others}
          onChange={event => set('others', event.target.value)}
        />
        <Paragraph textSize="7" textColor="grey" mt="2">
          We check that we don’t already act for someone on the other side. That
          check comes before anything else.
        </Paragraph>
      </>
    ),
  },
];

const REVIEW: ReviewStep = {
  label: 'Review and send',
  title: 'Check your request',
  intro: 'Change anything that looks wrong, then send it.',
  acknowledgement: `I understand that sending this doesn’t make ${FIRM.name} my lawyers, and that nothing on this site is legal advice.`,
  acknowledgementProblem: 'Tick the box to say you understand',
};

const NEXT = [
  {
    icon: 'user-shield',
    title: 'We check for conflicts',
    text: 'So we know we’re free to act for you.',
  },
  {
    icon: 'phone-volume',
    title: 'An attorney calls you',
    text: 'Within one working day, at the time you chose.',
  },
  {
    icon: 'comments',
    title: 'Your free consultation',
    text: 'Thirty minutes, in person or by video.',
  },
];

/** Beside the form: the phone, what happens next, and the offices. */
function Beside() {
  return (
    <>
      <Box className="is-bordered" hasShadow={false} p="5">
        <Title as="h2" textSize="5" mb="2">
          Prefer to call?
        </Title>
        <Title as="p" textSize="4" mb="2">
          <Icon name="phone" textColor="warning" colorShade="bold" mr="1" />
          <Link href={FIRM.phoneHref} textColor="inherit">
            {FIRM.phone}
          </Link>
        </Title>
        <Paragraph textSize="7">{FIRM.hours}</Paragraph>
      </Box>
      <Box hasShadow={false} bgColor="scheme-main-bis" p="5">
        <Title as="h2" textSize="5">
          What happens next
        </Title>
        <NextSteps steps={NEXT} />
      </Box>
      {OFFICES.map(office => (
        <Media key={office.name} mb="3">
          <Media.Left mr="3">
            <Icon name="location-dot" textColor="warning" colorShade="bold" />
          </Media.Left>
          <Media.Content>
            <Strong display="block">{office.name} office</Strong>
            <Span textSize="7">
              {office.street}, {office.city}
            </Span>
          </Media.Content>
        </Media>
      ))}
    </>
  );
}

const DRAFT = { storage: 'session', key: 'consultation-request' } as const;

/**
 * An area named in the address beats the one a draft was left with. It goes
 * in the draft, where the form reads it, and the other answers stay. The
 * browser's history entry is marked, so each visit picks once: a reload, or
 * Back to it, keeps an area the visitor changed since.
 */
function pickInDraft(area: AreaSlug) {
  try {
    if (window.history.state?.areaPicked) return;
    window.history.replaceState(
      { ...window.history.state, areaPicked: true },
      ''
    );
    const saved = JSON.parse(sessionStorage.getItem(DRAFT.key) ?? 'null');
    if (!saved?.answers) return;
    saved.answers.area = area;
    sessionStorage.setItem(DRAFT.key, JSON.stringify(saved));
  } catch {
    // No storage, or a draft that isn't one: the form starts from `initial`.
  }
}

/** The form, opened on an area when the address names one. */
function Request({ area }: { area?: AreaSlug }) {
  const navigate = useNavigate();
  const [initial] = useState<Consultation>(() => {
    if (area) pickInDraft(area);
    return { ...EMPTY_REQUEST, area: area ?? '' };
  });
  return (
    <StepForm
      steps={STEPS}
      initial={initial}
      review={REVIEW}
      draft={DRAFT}
      submitLabel="Send request"
      onSubmit={request =>
        navigate('/contact/received', {
          state: { request, sentAt: Date.now() },
        })
      }
      aside={<Beside />}
    />
  );
}

/**
 * The consultation request, in three steps. Nothing is sent: `onSubmit` is
 * where a real site would post the answers. It hands them to the next page.
 */
export function Contact() {
  const { key: visit } = useLocation();
  const [params] = useSearchParams();
  const asked = AREAS.find(area => area.slug === params.get('area'));
  return (
    <>
      <PageBand
        crumbs={[{ label: 'Request a consultation' }]}
        eyebrow="Free first consultation"
        title="Request a consultation"
        lead="Three short steps. An attorney will call you within one working day to arrange a free 30-minute meeting."
      />
      <Section>
        <Container>
          <Request key={visit} area={asked?.slug} />
        </Container>
      </Section>
    </>
  );
}
