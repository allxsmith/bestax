import { useRef, useState, type FormEvent } from 'react';
import { Link as RouterLink } from 'react-router';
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
  RadioCard,
  Radio,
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
import { Band } from '../blocks/marketing-kit';
import { IconPoints } from '../composites/IconPoints';
import { PageHead } from '../composites/PageHead';
import { ToneTag } from '../composites/ToneTag';
import {
  CFP_CLOSES,
  CFP_STEPS,
  FILTER_TRACKS,
  SPEAKER_PERKS,
  TRACKS,
  daysUntil,
} from '../content';

const FORMATS = [
  { value: 'Talk', text: '40 minutes' },
  { value: 'Short talk', text: '20 minutes' },
  { value: 'Workshop', text: '3 hours, 30 people' },
];
const SPOKEN = ['No, this would be my first', 'Once or twice', 'Yes, often'];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ABSTRACT = { min: 300, max: 1200 };
const BIO_MAX = 400;

interface Proposal {
  name: string;
  email: string;
  bio: string;
  spoken: string;
  mentor: boolean;
  title: string;
  format: string;
  track: string;
  level: string;
  abstract: string;
  takeaway: string;
  publish: boolean;
}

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

type Problems = Partial<Record<keyof Proposal, string>>;

const check = (proposal: Proposal): Problems => ({
  name: proposal.name.trim() ? undefined : 'Enter your name',
  email: EMAIL.test(proposal.email.trim())
    ? undefined
    : 'Enter an email we can answer, like leilani@ottermere.example',
  title: proposal.title.trim()
    ? undefined
    : 'Give your talk a title, even a working one',
  abstract:
    proposal.abstract.trim().length >= ABSTRACT.min
      ? undefined
      : `Tell the panel a little more: at least ${ABSTRACT.min} characters`,
  publish: proposal.publish
    ? undefined
    : 'We can’t schedule a talk we can’t announce, so we need your yes',
});

const listed = (problems: Problems) =>
  Object.entries(problems).filter((each): each is [string, string] =>
    Boolean(each[1])
  );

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
  const [proposal, setProposal] = useState(EMPTY);
  const [problems, setProblems] = useState<Problems>({});
  const [sent, setSent] = useState<Proposal | null>(null);
  const summaryRef = useRef<HTMLDivElement>(null);
  const sentRef = useRef<HTMLDivElement>(null);
  const days = daysUntil(CFP_CLOSES);
  const found = listed(problems);

  const set = <Key extends keyof Proposal>(key: Key, value: Proposal[Key]) =>
    setProposal(all => ({ ...all, [key]: value }));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const next = check(proposal);
    setProblems(next);
    if (listed(next).length) {
      requestAnimationFrame(() => summaryRef.current?.focus());
      return;
    }
    setSent(proposal);
    requestAnimationFrame(() => sentRef.current?.focus());
  };

  const invalid = (text?: string) => ({
    messageColor: text ? ('danger' as const) : undefined,
    color: text ? ('danger' as const) : undefined,
    'aria-invalid': text ? true : undefined,
  });

  return (
    <>
      <PageHead
        crumbs={[['Call for proposals']]}
        eyebrow={
          <ToneTag tone="warning" icon="hourglass-half" isRounded>
            {days > 0
              ? `Closes 28 February · ${days} days left`
              : 'Proposals have closed'}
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
                    colorShade="on-scheme"
                  />
                  <Title as="h2" textSize="3" textWeight="bold" mt="4">
                    Thanks, {sent.name.trim().split(' ')[0]}. Your proposal is
                    in.
                  </Title>
                </div>
                <Paragraph>
                  We’ve emailed a copy to <strong>{sent.email}</strong>, with a
                  link to change it until 28 February.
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
                          value={
                            TRACKS[sent.track as keyof typeof TRACKS].label
                          }
                        />
                        <DescriptionList.Item
                          label="Answer by"
                          value="31 March"
                        />
                      </DescriptionList>
                    </Box>
                  </Column>
                </Columns>
                <Buttons isCentered>
                  <Button
                    color="primary"
                    onClick={() => {
                      setProposal({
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
              <form noValidate onSubmit={submit}>
                {found.length > 0 && (
                  <div ref={summaryRef} tabIndex={-1} role="alert">
                    <Message
                      color="danger"
                      title="Your proposal isn’t sent yet"
                    >
                      <Paragraph mb="2">
                        {found.length === 1
                          ? 'One answer needs another look.'
                          : `${found.length} answers need another look.`}
                      </Paragraph>
                      <UnorderedList>
                        {found.map(([key, text]) => (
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
                        label="Name"
                        autoComplete="name"
                        required
                        value={proposal.name}
                        onChange={event => set('name', event.target.value)}
                        message={problems.name}
                        {...invalid(problems.name)}
                      />
                    </Column>
                    <Column>
                      <Input
                        id="cfp-email"
                        type="email"
                        label="Email"
                        iconLeftName="envelope"
                        autoComplete="email"
                        required
                        value={proposal.email}
                        onChange={event => set('email', event.target.value)}
                        message={problems.email}
                        {...invalid(problems.email)}
                      />
                    </Column>
                  </Columns>
                  <TextArea
                    label="A short bio"
                    rows={3}
                    maxLength={BIO_MAX}
                    message={`Shown on your speaker page if you’re picked · ${proposal.bio.length} / ${BIO_MAX}`}
                    value={proposal.bio}
                    onChange={event => set('bio', event.target.value)}
                  />
                  <Radios
                    label="Have you spoken at a conference before?"
                    value={proposal.spoken}
                    onChange={value => set('spoken', value)}
                  >
                    {SPOKEN.map(answer => (
                      <Radio key={answer} value={answer}>
                        {' '}
                        {answer}
                      </Radio>
                    ))}
                  </Radios>
                  <Switch
                    color="primary"
                    checked={proposal.mentor}
                    onChange={event => set('mentor', event.target.checked)}
                  >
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
                    label="Title"
                    placeholder="What would you call it?"
                    required
                    value={proposal.title}
                    onChange={event => set('title', event.target.value)}
                    message={problems.title}
                    {...invalid(problems.title)}
                  />
                  <Radios
                    label="Format"
                    value={proposal.format}
                    onChange={value => set('format', value)}
                  >
                    <Columns>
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
                        label="Track"
                        iconLeftName={
                          TRACKS[proposal.track as keyof typeof TRACKS].icon
                        }
                        isFullwidth
                        isExpanded
                        value={proposal.track}
                        onChange={event => set('track', event.target.value)}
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
                      <SegmentedControl
                        aria-labelledby="cfp-level"
                        color="primary"
                        value={proposal.level}
                        onChange={value => set('level', value)}
                      >
                        {['Beginner', 'Intermediate', 'Advanced'].map(level => (
                          <SegmentedControl.Segment key={level} value={level}>
                            {level}
                          </SegmentedControl.Segment>
                        ))}
                      </SegmentedControl>
                    </Column>
                  </Columns>
                  <TextArea
                    id="cfp-abstract"
                    label="Abstract"
                    rows={5}
                    maxLength={ABSTRACT.max}
                    required
                    value={proposal.abstract}
                    onChange={event => set('abstract', event.target.value)}
                    message={`${
                      problems.abstract ??
                      `What happens in the session, for the panel. ${ABSTRACT.min} to ${ABSTRACT.max.toLocaleString('en-US')} characters.`
                    } · ${proposal.abstract.length} / ${ABSTRACT.max.toLocaleString('en-US')}`}
                    {...invalid(problems.abstract)}
                  />
                  <TextArea
                    label="What will people take away? (optional)"
                    rows={2}
                    value={proposal.takeaway}
                    onChange={event => set('takeaway', event.target.value)}
                  />
                  <Divider my="4" />
                  <Checkbox
                    id="cfp-publish"
                    checked={proposal.publish}
                    aria-invalid={problems.publish ? true : undefined}
                    aria-describedby={
                      problems.publish ? 'cfp-publish-problem' : undefined
                    }
                    onChange={event => set('publish', event.target.checked)}
                  >
                    {' '}
                    Glasspier may publish my name, bio and abstract if the talk
                    is picked.
                  </Checkbox>
                  {problems.publish && (
                    <Paragraph
                      id="cfp-publish-problem"
                      textColor="danger"
                      colorShade="on-scheme"
                      textSize="7"
                      mt="1"
                    >
                      {problems.publish}
                    </Paragraph>
                  )}
                  <Flex flexWrap="wrap" alignItems="center" gap="3" mt="5">
                    <Button type="submit" color="primary" size="medium">
                      <Icon name="paper-plane" />
                      <span>Send proposal</span>
                    </Button>
                    <Block mb="0" textSize="7" textColor="grey">
                      You can change it until 28 February from the link we email
                      you.
                    </Block>
                  </Flex>
                </Box>
              </form>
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
