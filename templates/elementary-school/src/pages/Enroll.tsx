import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import {
  Block,
  Box,
  Button,
  Buttons,
  Checkbox,
  Code,
  Column,
  Columns,
  Flex,
  Icon,
  IconText,
  Input,
  Paragraph,
  SegmentedControl,
  Select,
  Span,
  Strong,
  SubTitle,
  TextArea,
  Title,
} from '@allxsmith/bestax-bulma';
import { DateTile } from '../blocks/event-list';
import { Band } from '../blocks/marketing-kit';
import { Steps } from '../blocks/steps';
import { saveEvents } from '../composites/files';
import { Note } from '../composites/Note';
import { PageHead } from '../composites/PageHead';
import { PersonLine } from '../composites/PersonLine';
import { ToneTile } from '../composites/ToneTile';
import { OPEN_HOUSE, SCHOOL } from '../content';

const GRADES = [
  'Kindergarten',
  'Grade 1',
  'Grade 2',
  'Grade 3',
  'Grade 4',
  'Grade 5',
];

const EMPTY = {
  name: '',
  email: '',
  phone: '',
  time: 'Any time',
  child: '',
  grade: '',
  start: 'fall',
  notes: '',
  tour: true,
};

type Values = typeof EMPTY;
type Problems = Partial<Record<keyof Values, string>>;

function check(values: Values): Problems {
  const problems: Problems = {};
  if (!values.name.trim()) problems.name = 'Tell us your name.';
  if (!values.email.trim())
    problems.email = 'We need an email to write back to.';
  else if (!/^\S+@\S+\.\S+$/.test(values.email.trim()))
    problems.email = 'That email needs a name, an @ and a domain.';
  if (!values.child.trim()) problems.child = 'Tell us your child’s name.';
  if (!values.grade) problems.grade = 'Pick a grade.';
  return problems;
}

const optional = (label: string) => (
  <>
    {label}{' '}
    <Span textColor="grey" textWeight="normal" textSize="7">
      Optional
    </Span>
  </>
);

// Your server's request goes here. This one sends nothing, and answers with
// a made-up request number.
const send = () =>
  new Promise<string>(resolve => setTimeout(() => resolve('TB-27-0142'), 600));

function EnrollForm({ onSent }: { onSent: (reference: string) => void }) {
  const [values, setValues] = useState(EMPTY);
  const [problems, setProblems] = useState<Problems>({});
  const [busy, setBusy] = useState(false);
  const [tries, setTries] = useState(0);
  const [failed, setFailed] = useState(false);
  const troubleRef = useRef<HTMLDivElement>(null);
  const count = Object.keys(problems).length;

  // Each failed send takes focus to what's wrong.
  useEffect(() => {
    if (tries > 0) troubleRef.current?.focus();
  }, [tries]);

  const set = (next: Partial<Values>) => {
    setValues(now => ({ ...now, ...next }));
    setProblems(now =>
      Object.fromEntries(
        Object.entries(now).filter(([field]) => !(field in next))
      )
    );
  };
  const field = (name: keyof Values) => ({
    id: `enroll-${name}`,
    message: problems[name],
    messageColor: 'danger' as const,
    color: problems[name] ? ('danger' as const) : undefined,
    'aria-invalid': problems[name] ? true : undefined,
  });
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    const found = check(values);
    setProblems(found);
    setFailed(false);
    if (Object.keys(found).length > 0) {
      setTries(n => n + 1);
      return;
    }
    setBusy(true);
    try {
      onSent(await send());
    } catch {
      setFailed(true);
      setTries(n => n + 1);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Box mb="0">
      <form noValidate onSubmit={submit}>
        <Title as="h2" id="start" textSize="4" mb="2">
          Start enrollment
        </Title>
        <Paragraph mb="5">
          We’ll email you within two school days to set up a visit.
        </Paragraph>
        {(count > 0 || failed) && (
          <Block>
            <div ref={troubleRef} tabIndex={-1} role="alert">
              <Note
                icon="circle-exclamation"
                tone="danger"
                title={
                  failed
                    ? 'That didn’t go through'
                    : count === 1
                      ? 'One thing needs a look'
                      : `${count} things need a look`
                }
              >
                {failed
                  ? 'Nothing you typed is lost. Try again in a moment.'
                  : 'Fill in the fields marked below, then send the form again.'}
              </Note>
            </div>
          </Block>
        )}
        <Title as="h3" textSize="6" mb="3">
          You
        </Title>
        <Columns isMultiline gap="3">
          <Column sizeTablet="half">
            <Input
              label="Your name"
              iconLeftName="user"
              autoComplete="name"
              placeholder="First and last"
              required
              value={values.name}
              onChange={event => set({ name: event.target.value })}
              {...field('name')}
            />
          </Column>
          <Column sizeTablet="half">
            <Input
              label="Email"
              type="email"
              iconLeftName="envelope"
              autoComplete="email"
              placeholder="you@example.com"
              required
              value={values.email}
              onChange={event => set({ email: event.target.value })}
              {...field('email')}
            />
          </Column>
          <Column sizeTablet="half">
            <Input
              label={optional('Phone')}
              type="tel"
              iconLeftName="phone"
              autoComplete="tel"
              value={values.phone}
              onChange={event => set({ phone: event.target.value })}
              {...field('phone')}
            />
          </Column>
          <Column sizeTablet="half">
            <Select
              label={optional('Best time to call')}
              isFullwidth
              value={values.time}
              onChange={event => set({ time: event.target.value })}
              {...field('time')}
            >
              <option>Any time</option>
              <option>Mornings</option>
              <option>Afternoons</option>
            </Select>
          </Column>
        </Columns>
        <Title as="h3" textSize="6" mb="3">
          Your child
        </Title>
        <Columns isMultiline gap="3">
          <Column sizeTablet="half">
            <Input
              label="Child’s first name"
              iconLeftName="child-reaching"
              autoComplete="off"
              required
              value={values.child}
              onChange={event => set({ child: event.target.value })}
              {...field('child')}
            />
          </Column>
          <Column sizeTablet="half">
            <Select
              label="Grade they’ll start in"
              isFullwidth
              required
              value={values.grade}
              onChange={event => set({ grade: event.target.value })}
              {...field('grade')}
            >
              <option value="">Choose a grade</option>
              {GRADES.map(grade => (
                <option key={grade}>{grade}</option>
              ))}
            </Select>
          </Column>
          <Column size="full">
            <Paragraph id="enroll-start" textWeight="semibold" mb="2">
              When would they start?
            </Paragraph>
            <SegmentedControl
              aria-labelledby="enroll-start"
              color="primary"
              value={values.start}
              onChange={start => set({ start })}
            >
              <SegmentedControl.Segment value="fall">
                <Icon name="leaf" />
                <span>Next fall</span>
              </SegmentedControl.Segment>
              <SegmentedControl.Segment value="now">
                <Icon name="calendar-day" />
                <span>This school year</span>
              </SegmentedControl.Segment>
            </SegmentedControl>
          </Column>
          <Column size="full">
            <TextArea
              label={optional('Anything we should know?')}
              rows={3}
              value={values.notes}
              onChange={event => set({ notes: event.target.value })}
              {...field('notes')}
              message="Allergies, a sibling here already, or questions for us."
              messageColor={undefined}
            />
          </Column>
        </Columns>
        <Block>
          <Checkbox
            checked={values.tour}
            onChange={event => set({ tour: event.target.checked })}
          >
            We’d like a tour before the visit day
          </Checkbox>
        </Block>
        <Flex
          justifyContent="space-between"
          alignItems="center"
          flexWrap="wrap"
          gap="2"
        >
          <IconText textSize="7" textColor="grey">
            <Icon name="lock" />
            <span>Only the front office sees this.</span>
          </IconText>
          <Button type="submit" color="primary" size="medium" isLoading={busy}>
            <span>Send to the office</span>
            <Icon name="paper-plane" />
          </Button>
        </Flex>
      </form>
    </Box>
  );
}

function OpenHouse() {
  return (
    <Box shadow="shadowless" bgColor="primary" backgroundColorShade="soft">
      <Flex alignItems="center" gap="2" mb="4">
        <DateTile date={OPEN_HOUSE.date} color="primary" />
        <div>
          <Strong textColor="primary" colorShade="bold">
            {OPEN_HOUSE.title}
          </Strong>
          <Paragraph textSize="7" textColor="primary" colorShade="bold">
            5:30 to 7 PM, in the library. Children welcome.
          </Paragraph>
        </div>
      </Flex>
      <Button
        isFullwidth
        onClick={() => saveEvents('thimbleberry-open-house.ics', [OPEN_HOUSE])}
      >
        <Icon name="calendar-plus" />
        <span>Add to my calendar</span>
      </Button>
    </Box>
  );
}

const BRING = [
  'Your child’s birth certificate',
  'Something with your address, such as a bill',
  'Their shot records',
  'Any notes from their last school',
];

function Sent({ reference }: { reference: string }) {
  const headRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    window.scrollTo(0, 0);
    headRef.current?.focus({ preventScroll: true });
  }, []);
  return (
    <Band>
      <Columns isCentered>
        <Column sizeDesktop="7">
          <Box p="5">
            <div ref={headRef} tabIndex={-1}>
              <Block textAlign="centered">
                <Block display="inline-block" mb="4">
                  <ToneTile name="check" tone="success" />
                </Block>
                <Title as="h1" textSize="3" mb="4">
                  We’ve got it, thank you
                </Title>
                <SubTitle as="p" textSize="5">
                  The front office will email you within two school days to set
                  up your visit.
                </SubTitle>
                <Paragraph>
                  Your request number is{' '}
                  {/* On one line, so it reads as one number. */}
                  <Span display="inline-block">
                    <Code>{reference}</Code>
                  </Span>
                </Paragraph>
              </Block>
            </div>
          </Box>
          <Box p="5">
            <Title as="h2" textSize="5" mb="4">
              What happens next
            </Title>
            <Flex flexDirection="column" gap="2" mb="5">
              {[
                {
                  icon: 'envelope',
                  title: 'An email from Ms. Halvorsen',
                  text: 'With two or three times for a visit.',
                },
                {
                  icon: 'school',
                  title: 'Your visit',
                  text: 'Bring the papers on the list. It takes about half an hour.',
                },
                {
                  icon: 'seedling',
                  title: 'A welcome packet',
                  text: 'Their teacher, their room and their first-day buddy.',
                },
              ].map(step => (
                <Flex key={step.title} alignItems="center" gap="2">
                  <ToneTile name={step.icon} />
                  <div>
                    <Strong display="block">{step.title}</Strong>
                    <Paragraph>{step.text}</Paragraph>
                  </div>
                </Flex>
              ))}
            </Flex>
            <Buttons>
              <Button
                color="primary"
                onClick={() =>
                  saveEvents('thimbleberry-open-house.ics', [OPEN_HOUSE])
                }
              >
                <Icon name="calendar-plus" />
                <span>Add the open house</span>
              </Button>
              <Button as={Link} to="/">
                <Icon name="house" />
                <span>Back to the home page</span>
              </Button>
            </Buttons>
          </Box>
        </Column>
      </Columns>
    </Band>
  );
}

export function Enroll() {
  const [reference, setReference] = useState('');
  if (reference) return <Sent reference={reference} />;
  return (
    <>
      <PageHead
        title="Enroll at Thimbleberry"
        icon="seedling"
        text="New to Kitefield, or starting kindergarten? Tell us about your family and we’ll walk you through the rest."
      />
      <Band aria-label="How it works">
        <Steps
          label="How enrollment works"
          headingLevel="h2"
          steps={[
            {
              icon: 'clipboard-list',
              title: 'Gather papers',
              text: 'A birth certificate, proof of address and shot records.',
            },
            {
              icon: 'pen-to-square',
              title: 'Send the form',
              text: 'A few minutes, below. No account needed.',
            },
            {
              icon: 'school',
              title: 'Visit day',
              text: 'Meet the teachers, see the classrooms and take home a welcome packet.',
            },
          ]}
        />
      </Band>
      <Band tone="muted" aria-labelledby="start">
        <Columns isDesktop gap="5">
          <Column>
            <EnrollForm onSent={setReference} />
          </Column>
          <Column sizeDesktop="4">
            <OpenHouse />
            <Box>
              <Title as="h2" textSize="5" mb="4">
                What to bring to the visit
              </Title>
              <Flex flexDirection="column" gap="2">
                {BRING.map(item => (
                  <Flex key={item} gap="2">
                    <Icon
                      name="circle-check"
                      textColor="success"
                      colorShade="on-scheme"
                    />
                    <span>{item}</span>
                  </Flex>
                ))}
              </Flex>
            </Box>
            <Box>
              <PersonLine
                name="Ms. Junie Halvorsen"
                line={`Questions? Our office manager answers at ${SCHOOL.phone}`}
              />
            </Box>
          </Column>
        </Columns>
      </Band>
    </>
  );
}
