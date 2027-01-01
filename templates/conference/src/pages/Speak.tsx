import { useEffect, useRef, useState } from 'react';
import { useWatch } from 'react-hook-form';
import { Link as RouterLink } from 'react-router';
import { z } from 'zod';
import {
  Block,
  Box,
  Button,
  Buttons,
  Checkbox,
  Column,
  Columns,
  DescriptionList,
  Divider,
  Flex,
  Icon,
  Input,
  Link,
  ListItem,
  Message,
  Paragraph,
  Radio,
  RadioCard,
  Radios,
  SegmentedControl,
  Select,
  Span,
  Switch,
  TextArea,
  Timeline,
  Title,
  UnorderedList,
} from '@allxsmith/bestax-bulma';
import { Form, FormField, FormSubmit, useForm } from '@allxsmith/bestax-forms';
import { Band } from '../blocks/marketing-kit';
import { IconPoints } from '../composites/IconPoints';
import { PageHead } from '../composites/PageHead';
import { ToneTag } from '../composites/ToneTag';
import { useListed } from '../composites/useListed';
import { CFP_STEPS, FILTER_TRACKS, SPEAKER_PERKS, TRACKS } from '../content';

const FORMATS = [
  { value: 'Talk', text: '40 minutes' },
  { value: 'Short talk', text: '20 minutes' },
  { value: 'Workshop', text: '3 hours, 30 people' },
];
const SPOKEN = ['No, this would be my first', 'Once or twice', 'Yes, often'];
const LEVELS = ['Beginner', 'Intermediate', 'Advanced'];
const ABSTRACT = { min: 300, max: 1200 };
const BIO_MAX = 400;

/** What a proposal has to be, in the order the form asks, with what to say when it isn't. */
const schema = z.object({
  name: z.string().trim().min(1, 'Enter your name'),
  // Trimmed first, since a phone can fill in an address with a space after it.
  email: z
    .string()
    .trim()
    .pipe(
      z.email('Enter an email we can answer, like leilani@ottermere.example')
    ),
  bio: z.string(),
  spoken: z.string(),
  mentor: z.boolean(),
  title: z.string().trim().min(1, 'Give your talk a title, even a working one'),
  format: z.string(),
  track: z.enum(FILTER_TRACKS),
  level: z.string(),
  abstract: z
    .string()
    .trim()
    .min(
      ABSTRACT.min,
      `Tell the panel a little more: at least ${ABSTRACT.min} characters`
    ),
  takeaway: z.string(),
  publish: z
    .boolean()
    .refine(
      yes => yes,
      'We can’t schedule a talk we can’t announce, so we need your yes'
    ),
});

type Proposal = z.output<typeof schema>;

/** The fields that can need another look, in the order the form asks. */
const CHECKED = ['name', 'email', 'title', 'abstract', 'publish'] as const;

const EMPTY: Proposal = {
  name: '',
  email: '',
  bio: '',
  spoken: SPOKEN[0],
  mentor: true,
  title: '',
  format: 'Talk',
  track: 'a11y',
  level: 'Beginner',
  abstract: '',
  takeaway: '',
  publish: false,
};

function Aside() {
  return (
    <>
      <Box>
        <Title as="h2" textSize="6" textWeight="semibold">
          What speakers get
        </Title>
        <IconPoints points={SPEAKER_PERKS} />
      </Box>
      <Box>
        <Title as="h2" textSize="6" textWeight="semibold">
          How it goes
        </Title>
        <Timeline titleAs="p">
          {CFP_STEPS.map(step => (
            <Timeline.Item
              key={step.title}
              icon={step.icon}
              color={step.color}
              title={step.title}
              time={step.time}
            >
              {step.text}
            </Timeline.Item>
          ))}
        </Timeline>
      </Box>
    </>
  );
}

export function Speak() {
  const form = useForm({
    schema,
    defaultValues: EMPTY,
    // The list of what to fix takes the focus, not the first field.
    shouldFocusError: false,
  });
  const { errors, submitCount } = form.formState;
  const [bio, track, abstract] = useWatch({
    control: form.control,
    name: ['bio', 'track', 'abstract'],
  });
  const [sent, setSent] = useState<Proposal | null>(null);
  const summaryRef = useRef<HTMLDivElement>(null);
  const sentRef = useRef<HTMLDivElement>(null);
  const names = useListed(
    CHECKED.filter(key => errors[key]),
    submitCount
  );
  const found = CHECKED.flatMap(key => {
    const text = errors[key]?.message;
    return text && names.includes(key) ? [{ key, text }] : [];
  });

  // Each send that finds something to fix takes focus to the list, so a screen
  // reader starts there, and a good one takes it to the thanks.
  useEffect(() => {
    if (submitCount === 0) return;
    // A frame later, since Safari doesn't scroll to what was only just added.
    const frame = requestAnimationFrame(() => summaryRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [submitCount]);
  useEffect(() => {
    if (!sent) return;
    const frame = requestAnimationFrame(() => sentRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [sent]);

  return (
    <>
      <PageHead
        crumbs={[['Call for proposals']]}
        eyebrow={
          <ToneTag tone="warning" icon="hourglass-half" isRounded>
            Closes February 28
          </ToneTag>
        }
        title="Speak at Glasspier 2027"
        text="We want talks from people who build real things. Half our speakers each year have never given a conference talk before."
      />
      <Band>
        <Columns isDesktop gap="6">
          <Column>
            {sent ? (
              <Box textAlign="centered" p="6">
                <div ref={sentRef} tabIndex={-1}>
                  <Icon
                    name="paper-plane"
                    size="large"
                    textSize="3"
                    radius="rounded"
                    bgColor="success"
                    backgroundColorShade="soft"
                    textColor="success"
                    colorShade="bold"
                  />
                  <Title as="h2" textSize="3" textWeight="bold" mt="4">
                    Thanks, {sent.name.split(' ')[0]}. Your proposal is in.
                  </Title>
                </div>
                <Paragraph>
                  We’ve emailed a copy to <strong>{sent.email}</strong>, with a
                  link to change it until February 28.
                  {sent.mentor &&
                    ' Your mentor will be in touch within a week.'}
                </Paragraph>
                <Columns isCentered mt="4">
                  <Column sizeTablet="8">
                    <Box
                      bgColor="scheme-main-bis"
                      shadow="shadowless"
                      textAlign="left"
                    >
                      <DescriptionList hasDividers>
                        <DescriptionList.Item
                          label="Proposal"
                          value="CFP27-0193"
                        />
                        <DescriptionList.Item
                          label="Format"
                          value={`${sent.format}, ${FORMATS.find(f => f.value === sent.format)?.text}`}
                        />
                        <DescriptionList.Item
                          label="Track"
                          value={TRACKS[sent.track].label}
                        />
                        <DescriptionList.Item
                          label="Answer by"
                          value="March 31"
                        />
                      </DescriptionList>
                    </Box>
                  </Column>
                </Columns>
                <Buttons isCentered>
                  <Button
                    color="primary"
                    onClick={() => {
                      form.reset({
                        ...EMPTY,
                        name: sent.name,
                        email: sent.email,
                      });
                      setSent(null);
                    }}
                  >
                    <Icon name="plus" />
                    <span>Send another</span>
                  </Button>
                  <Button as={RouterLink} to="/schedule">
                    <Icon name="calendar-days" />
                    <span>See the schedule</span>
                  </Button>
                </Buttons>
              </Box>
            ) : (
              <Form form={form} onSubmit={setSent}>
                {found.length > 0 && (
                  <div ref={summaryRef} tabIndex={-1} role="alert">
                    <Message
                      color="danger"
                      mb="5"
                      title="Your proposal isn’t sent yet"
                    >
                      <Paragraph mb="2">
                        {found.length === 1
                          ? 'One answer needs another look.'
                          : `${found.length} answers need another look.`}
                      </Paragraph>
                      <UnorderedList>
                        {found.map(({ key, text }) => (
                          <ListItem key={key}>
                            <Link href={`#cfp-${key}`} textColor="inherit">
                              <Span textTransform="underlined">{text}</Span>
                            </Link>
                          </ListItem>
                        ))}
                      </UnorderedList>
                    </Message>
                  </div>
                )}
                <Box>
                  <Title as="h2" textSize="5" textWeight="semibold">
                    About you
                  </Title>
                  <Columns>
                    <Column>
                      <Input
                        id="cfp-name"
                        bind={form.field('name')}
                        label="Name"
                        autoComplete="name"
                        required
                      />
                    </Column>
                    <Column>
                      <Input
                        id="cfp-email"
                        bind={form.field('email')}
                        type="email"
                        label="Email"
                        iconLeftName="envelope"
                        autoComplete="email"
                        required
                      />
                    </Column>
                  </Columns>
                  <TextArea
                    bind={form.field('bio')}
                    label="A short bio"
                    rows={3}
                    maxLength={BIO_MAX}
                    message={`Shown on your speaker page if you’re picked · ${bio.length} / ${BIO_MAX}`}
                  />
                  <Radios
                    bind={form.field('spoken')}
                    label="Have you spoken at a conference before?"
                  >
                    {SPOKEN.map(answer => (
                      <Radio key={answer} value={answer}>
                        {' '}
                        {answer}
                      </Radio>
                    ))}
                  </Radios>
                  <Switch bind={form.field('mentor')} color="primary">
                    Pair me with a mentor
                  </Switch>
                  <Paragraph textSize="7" textColor="grey">
                    Someone who has spoken here before helps you shape the talk.
                  </Paragraph>
                </Box>

                <Box>
                  <Title as="h2" textSize="5" textWeight="semibold">
                    Your talk
                  </Title>
                  <Input
                    id="cfp-title"
                    bind={form.field('title')}
                    label="Title"
                    placeholder="What would you call it?"
                    required
                  />
                  <Radios bind={form.field('format')} label="Format">
                    <Columns flexGrow="1">
                      {FORMATS.map(format => (
                        <Column key={format.value}>
                          <RadioCard
                            value={format.value}
                            color="primary"
                            title={format.value}
                            description={format.text}
                          />
                        </Column>
                      ))}
                    </Columns>
                  </Radios>
                  <Columns>
                    <Column>
                      <Select
                        bind={form.field('track')}
                        label="Track"
                        iconLeftName={TRACKS[track].icon}
                        isFullwidth
                        isExpanded
                      >
                        {FILTER_TRACKS.map(id => (
                          <option key={id} value={id}>
                            {TRACKS[id].label}
                          </option>
                        ))}
                      </Select>
                    </Column>
                    <Column>
                      <Paragraph id="cfp-level" textWeight="semibold" mb="2">
                        Level
                      </Paragraph>
                      <FormField
                        name="level"
                        control={form.control}
                        render={({
                          field: { value, onChange, onBlur, ref },
                        }) => (
                          <SegmentedControl
                            ref={ref}
                            aria-labelledby="cfp-level"
                            color="primary"
                            size="small"
                            value={value}
                            onChange={onChange}
                            onBlur={onBlur}
                          >
                            {LEVELS.map(level => (
                              <SegmentedControl.Segment
                                key={level}
                                value={level}
                              >
                                {level}
                              </SegmentedControl.Segment>
                            ))}
                          </SegmentedControl>
                        )}
                      />
                    </Column>
                  </Columns>
                  <FormField
                    name="abstract"
                    control={form.control}
                    render={({ field: { message, ...field } }) => (
                      <TextArea
                        {...field}
                        id="cfp-abstract"
                        label="Abstract"
                        rows={5}
                        maxLength={ABSTRACT.max}
                        required
                        // The count stays on the line, whether it asks for
                        // more or says what to write.
                        message={`${
                          message ??
                          `What happens in the session, for the panel. ${ABSTRACT.min} to ${ABSTRACT.max.toLocaleString('en-US')} characters.`
                        } · ${abstract.length} / ${ABSTRACT.max.toLocaleString('en-US')}`}
                      />
                    )}
                  />
                  <TextArea
                    bind={form.field('takeaway')}
                    label="What will people take away? (optional)"
                    rows={2}
                  />
                  <Divider my="4" />
                  <Checkbox id="cfp-publish" bind={form.field('publish')}>
                    {' '}
                    Glasspier may publish my name, bio and abstract if the talk
                    is picked.
                  </Checkbox>
                  <Flex flexWrap="wrap" alignItems="center" gap="3" mt="5">
                    <FormSubmit color="primary" size="medium">
                      <Icon name="paper-plane" />
                      <span>Send proposal</span>
                    </FormSubmit>
                    <Block mb="0" textSize="7" textColor="grey">
                      You can change it until February 28 from the link we email
                      you.
                    </Block>
                  </Flex>
                </Box>
              </Form>
            )}
          </Column>
          <Column size="4">
            <Aside />
          </Column>
        </Columns>
      </Band>
    </>
  );
}
