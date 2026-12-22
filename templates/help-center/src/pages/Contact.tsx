import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link as RouterLink, useLocation } from 'react-router';
import {
  Block,
  Box,
  Button,
  Buttons,
  Column,
  Columns,
  Container,
  CopyButton,
  DescriptionList,
  Dropzone,
  Flex,
  Icon,
  Input,
  Link,
  Message,
  Paragraph,
  RadioCard,
  Radios,
  Section,
  Strong,
  SubTitle,
  TextArea,
  Timeline,
  Title,
  UnorderedList,
  ListItem,
} from '@allxsmith/bestax-bulma';
import { ContactCards } from '../composites/ContactCards';
import { Trail } from '../composites/Trail';
import { useTitle } from '../composites/useTitle';
import { CONTACT } from '../content';
import { useSay } from '../composites/useSay';

const ABOUT = [
  { value: 'change', label: 'Change or cancel' },
  { value: 'refund', label: 'Refund or credit' },
  { value: 'baggage', label: 'Baggage' },
  { value: 'other', label: 'Something else' },
];

interface Letter {
  about: string;
  code: string;
  name: string;
  email: string;
  words: string;
}

const EMPTY: Letter = { about: '', code: '', name: '', email: '', words: '' };

type Problems = Partial<Record<keyof Letter, string>>;

/** The fields in the page's order, which the first problem's focus goes by. */
const FIELDS = ['about', 'code', 'name', 'email', 'words'] as const;

function check(letter: Letter): Problems {
  const problems: Problems = {};
  if (!letter.about) problems.about = 'Pick what it’s about.';
  // The booking is optional: not everyone who writes has one.
  if (letter.code.trim() && !/^[a-z0-9]{6}$/i.test(letter.code.trim()))
    problems.code = 'A booking code is six letters and numbers, like K7Q2LM.';
  if (!letter.name.trim()) problems.name = 'Tell us your last name.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(letter.email.trim()))
    problems.email = 'Enter an email address, like name@example.com.';
  if (!letter.words.trim()) problems.words = 'Tell us what you need help with.';
  return problems;
}

const problem = (text?: string) =>
  text
    ? ({
        color: 'danger',
        message: text,
        messageColor: 'danger',
        'aria-invalid': true,
      } as const)
    : {};

function Sent({ letter }: { letter: Letter }) {
  const headingRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // The form is gone, so what replaced it takes the focus and is read out.
    headingRef.current?.focus();
    window.scrollTo({ top: 0 });
  }, []);
  // A demo's case number, the same each time.
  const number = 'SF-48213';
  return (
    <Columns isCentered>
      <Column sizeTablet="10" sizeDesktop="7">
        <Box p="5">
          <Flex ref={headingRef} tabIndex={-1} alignItems="center" gap="4">
            <Icon
              name="circle-check"
              size="large"
              textSize="2"
              textColor="success"
              colorShade="on-scheme"
            />
            <Block mb="0">
              <Title as="h1" textSize="3" mb="1">
                We’ve got your message
              </Title>
              <Paragraph>
                We’ll reply to {letter.email.trim()}. This demo sends nothing.
              </Paragraph>
            </Block>
          </Flex>
          <Box bgColor="scheme-main-bis" shadow="shadowless" p="4" my="5">
            <Flex alignItems="center" justifyContent="space-between">
              <Block mb="0">
                <Paragraph textSize="7" mb="1">
                  Your case number
                </Paragraph>
                <Strong textSize="4" fontFamily="code">
                  {number}
                </Strong>
              </Block>
              <CopyButton value={number} size="small" />
            </Flex>
          </Box>
          <DescriptionList orientation="horizontal" mb="5">
            <DescriptionList.Item
              label="About"
              value={ABOUT.find(({ value }) => value === letter.about)?.label}
            />
            {letter.code.trim() && (
              <DescriptionList.Item
                label="Booking"
                value={letter.code.trim().toUpperCase()}
              />
            )}
            <DescriptionList.Item label="Name" value={letter.name.trim()} />
          </DescriptionList>
          <Title as="h2" textSize="5">
            What happens next
          </Title>
          <Timeline titleAs="h3" active={0}>
            <Timeline.Item title="Received" time="Just now" color="success" />
            <Timeline.Item
              title="A person on our team reads it"
              time="Within one working day"
            />
            <Timeline.Item
              title="We reply by email"
              time="With an answer or the next step"
            />
          </Timeline>
          <Buttons mt="5">
            <Button as={RouterLink} to="/" color="primary">
              Back to help
            </Button>
            <Button
              as={RouterLink}
              to={
                letter.about === 'refund'
                  ? '/articles/refund-canceled-flight'
                  : '/flights'
              }
            >
              {letter.about === 'refund' ? 'How refunds work' : 'Flight status'}
            </Button>
          </Buttons>
        </Box>
      </Column>
    </Columns>
  );
}

/** A message to a person, and what happens to it once it's sent. */
export function Contact() {
  useTitle('Contact us');
  const [letter, setLetter] = useState(EMPTY);
  const [problems, setProblems] = useState<Problems>({});
  // Where it was sent from: following a link here again starts a new one.
  const { key } = useLocation();
  const [sentAt, setSentAt] = useState<string | null>(null);
  if (sentAt !== null && sentAt !== key) {
    setSentAt(null);
    setLetter(EMPTY);
  }
  const formRef = useRef<HTMLFormElement>(null);
  const [say, said] = useSay();

  const set = (key: keyof Letter, value: string) => {
    const next = { ...letter, [key]: value };
    setLetter(next);
    // A field that was wrong is checked again as it's fixed. The others wait
    // for the next send.
    if (problems[key]) setProblems({ ...problems, [key]: check(next)[key] });
  };

  const send = (event: FormEvent) => {
    event.preventDefault();
    const found = check(letter);
    setProblems(found);
    const first = FIELDS.find(field => found[field]);
    if (first) {
      say(FIELDS.flatMap(field => found[field] ?? []).join(' '));
      formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    setSentAt(key);
  };

  const wrong = FIELDS.flatMap(field => problems[field] ?? []);

  return (
    <Section>
      <Container>
        <Trail here="Contact us" />
        {sentAt !== null ? (
          <Sent letter={letter} />
        ) : (
          <Columns isDesktop gap="6">
            <Column>
              <Title as="h1" textSize="2" textSizeMobile="3" mb="3">
                Contact us
              </Title>
              <SubTitle as="p" textSize="5">
                Tell us what happened. A person reads every message and replies
                within one working day.
              </SubTitle>
              {wrong.length > 0 && (
                <Message
                  color="danger"
                  title={
                    wrong.length === 1
                      ? 'Check one thing and send again'
                      : `Check ${wrong.length} things and send again`
                  }
                >
                  <UnorderedList>
                    {wrong.map(text => (
                      <ListItem key={text}>{text}</ListItem>
                    ))}
                  </UnorderedList>
                </Message>
              )}
              <form ref={formRef} noValidate onSubmit={send}>
                {said}
                <Radios
                  label="What’s it about?"
                  name="about"
                  value={letter.about}
                  onChange={value => set('about', value)}
                  message={problems.about}
                  messageColor="danger"
                >
                  {ABOUT.map(({ value, label }) => (
                    <RadioCard
                      key={value}
                      value={value}
                      title={label}
                      color="primary"
                    />
                  ))}
                </Radios>
                <Columns mt="4">
                  <Column>
                    <Input
                      label="Booking code, if you have one"
                      name="code"
                      autoComplete="off"
                      value={letter.code}
                      onChange={event => set('code', event.target.value)}
                      {...problem(problems.code)}
                    />
                  </Column>
                  <Column>
                    <Input
                      label="Last name"
                      name="name"
                      autoComplete="family-name"
                      value={letter.name}
                      onChange={event => set('name', event.target.value)}
                      {...problem(problems.name)}
                    />
                  </Column>
                </Columns>
                <Input
                  label="Email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={letter.email}
                  onChange={event => set('email', event.target.value)}
                  message="We reply here."
                  {...problem(problems.email)}
                />
                <TextArea
                  label="What do you need?"
                  name="words"
                  rows={5}
                  value={letter.words}
                  onChange={event => set('words', event.target.value)}
                  {...problem(problems.words)}
                />
                <Dropzone
                  label="Attachments"
                  multiple
                  maxFiles={5}
                  maxSize={10 * 1024 * 1024}
                  buttonLabel="Drop files here or browse"
                  hint="Receipts or photos, up to 10 MB each."
                  icon={<Icon name="cloud-arrow-up" />}
                />
                <Button type="submit" color="primary" mt="4">
                  <Icon name="paper-plane" />
                  <span>Send message</span>
                </Button>
              </form>
            </Column>
            <Column sizeDesktop="4">
              <Title as="h2" textSize="6">
                Flying in the next 24 hours?
              </Title>
              <Paragraph mb="4">
                Call us instead. A message can take a day to answer. You can
                also{' '}
                <Link as={RouterLink} to="/flights">
                  check your flight
                </Link>
                .
              </Paragraph>
              <ContactCards
                stacked
                ways={CONTACT.filter(({ to }) => to !== '/contact')}
              />
            </Column>
          </Columns>
        )}
      </Container>
    </Section>
  );
}
