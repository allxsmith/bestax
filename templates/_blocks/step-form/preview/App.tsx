import { useEffect, useState } from 'react';
import {
  Box,
  Checkbox,
  Column,
  Columns,
  Container,
  Icon,
  Input,
  Paragraph,
  Section,
  Select,
  Title,
} from '@allxsmith/bestax-bulma';
import { StepForm, type FormStep } from './blocks/step-form';

// The block on its own: joining an invented tool library. The address picks
// what the browser test needs: `?draft=session` or `?draft=local` keeps the
// answers, all but the email unless `&omit=none`, `?review=off` ends on the
// last step, `?route=hash` keeps the step in the address, and `?guests=on`
// asks a guest, whose email ends in guest.example, who brought them.
const query = new URLSearchParams(window.location.search);
const storage = query.get('draft');

interface Answers {
  firstName: string;
  email: string;
  tool: string;
  delivery: boolean;
  street: string;
  /** What the library said when it was asked for the tool. */
  shelf: string;
}

const initial: Answers = {
  firstName: '',
  email: '',
  tool: '',
  delivery: false,
  street: '',
  shelf: '',
};

const TOOLS: Record<string, string> = {
  drill: 'A cordless drill',
  ladder: 'A step ladder',
  sander: 'An orbital sander',
};

const pause = (ms: number) => new Promise(done => setTimeout(done, ms));

const steps: FormStep<Answers>[] = [
  {
    id: 'you',
    label: 'About you',
    title: 'About you',
    intro: 'So we know who is borrowing.',
    validate: ({ firstName, email }) => ({
      ...(firstName.trim() ? {} : { firstName: 'Enter your first name' }),
      ...(/^\S+@\S+\.\S+$/.test(email)
        ? {}
        : { email: 'Enter an email address, like name@example.com' }),
    }),
    summary: ({ firstName, email }) => [
      ['First name', firstName],
      ['Email', email],
    ],
    render: ({ answers, set, field }) => (
      <Columns>
        <Column sizeTablet="half">
          <Input
            label="First name"
            {...field('firstName')}
            required
            autoComplete="given-name"
            value={answers.firstName}
            onChange={event => set('firstName', event.target.value)}
          />
        </Column>
        <Column sizeTablet="half">
          <Input
            label="Email"
            {...field('email')}
            type="email"
            required
            autoComplete="email"
            value={answers.email}
            onChange={event => set('email', event.target.value)}
          />
        </Column>
      </Columns>
    ),
  },
  {
    id: 'tool',
    label: 'The tool',
    title: 'What would you like to borrow?',
    next: 'Check the shelf',
    nextIcon: 'magnifying-glass',
    // A key with no words is no problem, so a check can be written this way.
    validate: ({ tool }) => ({ tool: tool ? undefined : 'Pick a tool' }),
    // A stand-in for asking a server, which a later step reads.
    onNext: async ({ tool }) => {
      await pause(150);
      return { shelf: `${TOOLS[tool]} is on shelf ${tool.length}` };
    },
    summary: ({ tool, delivery, firstName }) => [
      ['Tool', TOOLS[tool]],
      ['Getting it', delivery ? 'Delivered' : `${firstName} collects it`],
    ],
    render: ({ answers, set, field }) => (
      <>
        <Select
          label="Tool"
          {...field('tool')}
          required
          value={answers.tool}
          onChange={event => set('tool', event.target.value)}
        >
          <option value="">Pick one</option>
          {Object.entries(TOOLS).map(([value, name]) => (
            <option key={value} value={value}>
              {name}
            </option>
          ))}
        </Select>
        <Checkbox
          checked={answers.delivery}
          onChange={event => set('delivery', event.target.checked)}
        >
          {' '}
          Bring it to my door
        </Checkbox>
      </>
    ),
  },
  {
    id: 'delivery',
    label: 'Delivery',
    title: 'Where to?',
    when: ({ delivery }) => delivery,
    validate: ({ street }) =>
      street.trim() ? {} : { street: 'Enter the street to deliver to' },
    summary: ({ street }) => [['Street', street]],
    render: ({ answers, set, field }) => (
      <>
        <Box hasShadow={false} bgColor="info" backgroundColorShade="soft">
          <Paragraph textColor="info" colorShade="bold">
            {answers.shelf}, {answers.firstName}.
          </Paragraph>
        </Box>
        <Input
          label="Street"
          {...field('street')}
          required
          autoComplete="address-line1"
          value={answers.street}
          onChange={event => set('street', event.target.value)}
        />
      </>
    ),
  },
];

// A step that comes and goes before the one that asks the library.
const guest: FormStep<Answers> = {
  id: 'guest',
  label: 'Your host',
  title: 'Who brought you?',
  when: ({ email }) => email.endsWith('@guest.example'),
  render: () => (
    <Paragraph>Your host answers for the tool while you have it.</Paragraph>
  ),
};
const asked =
  query.get('guests') === 'on' ? [steps[0], guest, ...steps.slice(1)] : steps;

const routed = query.get('route') === 'hash';
const stepInAddress = () => window.location.hash.slice(1) || 'you';

export default function App() {
  // The step in the address, as a router would keep it.
  const [step, setStep] = useState(stepInAddress);
  useEffect(() => {
    const follow = () => setStep(stepInAddress());
    window.addEventListener('hashchange', follow);
    return () => window.removeEventListener('hashchange', follow);
  }, []);
  return (
    <Section>
      <Container breakpoint="desktop" isMax>
        <Title as="h1">Join the tool library</Title>
        <StepForm
          steps={asked}
          initial={initial}
          review={
            query.get('review') === 'off'
              ? undefined
              : {
                  intro: 'Change anything that looks wrong, then send it.',
                  acknowledgement: 'I will bring the tool back within a week.',
                  acknowledgementProblem:
                    'Tick the box to say you will bring it back',
                }
          }
          draft={
            storage === 'session' || storage === 'local'
              ? {
                  storage,
                  key: 'tool-library',
                  omit: query.get('omit') === 'none' ? [] : ['email'],
                }
              : undefined
          }
          step={routed ? step : undefined}
          onStepChange={
            routed
              ? to => {
                  if (to !== stepInAddress()) window.location.hash = to;
                }
              : undefined
          }
          submitLabel="Join and borrow"
          // The demo refuses one name, to show a send that fails.
          onSubmit={async answers => {
            await pause(150);
            if (answers.firstName.trim().toLowerCase() === 'nobody')
              throw new Error("We couldn't save that. Try again in a minute.");
            return { reference: `TL-${answers.tool.toUpperCase()}-0042` };
          }}
          sent={({ reference }, answers) => (
            <Box
              hasShadow={false}
              bgColor="success"
              backgroundColorShade="soft"
            >
              <Title as="h2" textSize="4" textColor="success" colorShade="bold">
                You are in, {answers.firstName}
              </Title>
              <Paragraph textColor="success" colorShade="bold">
                Your reference is {reference}.
              </Paragraph>
            </Box>
          )}
          aside={(_, id) =>
            id === 'review' ? null : (
              <Box>
                <Paragraph textWeight="semibold">
                  <Icon name="screwdriver-wrench" /> A week at a time
                </Paragraph>
                <Paragraph textSize="7" textColor="grey">
                  Borrow one tool, bring it back, borrow the next.
                </Paragraph>
              </Box>
            )
          }
        />
      </Container>
    </Section>
  );
}
