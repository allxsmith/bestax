import { Link } from 'react-router';
import {
  Block,
  Box,
  Button,
  Buttons,
  Checkbox,
  Column,
  Columns,
  Container,
  DescriptionList,
  Divider,
  Flex,
  Icon,
  Input,
  Numberinput,
  Paragraph,
  RadioCard,
  Radios,
  ScrollArea,
  Section,
  Span,
  Strong,
  Timeline,
  Title,
} from '@allxsmith/bestax-bulma';
import {
  Callout,
  DemoTag,
  dollars,
  type Tone,
  ChoiceGrid,
} from '../blocks/fintech-kit';
import {
  StepFormBody,
  StepFormSteps,
  useStepForm,
  type FormStep,
  type StepContext,
} from '../blocks/step-form';
import { CARD_DESIGN_NAMES, type CardDesign } from '../scenes/card-art';
import { bankApi } from '../api';
import {
  APPLICANT,
  APPLICATION_DRAFT,
  NAME_LENGTH,
  holderOf,
  type Answers,
} from '../composites/application';
import { Brand } from '../composites/Brand';
import { CardFace } from '../composites/CardFace';
import { TERMS } from '../data/seed';

const approved = ({ application }: Answers) =>
  application?.decision === 'approved';
/** The terms and the card are ahead until a decision says they aren't. */
const mayGoOn = (answers: Answers) =>
  answers.application === null || approved(answers);

const DESIGNS: CardDesign[] = ['night', 'dawn', 'fern', 'glacier', 'graphite'];

const missing = (value: string, problem: string) =>
  value.trim() ? undefined : problem;

const steps: FormStep<Answers>[] = [
  {
    id: 'you',
    label: 'About you',
    title: 'About you',
    intro:
      "Filled in with an invented applicant. Change it to anyone else you'd like to invent.",
    validate: answers => ({
      firstName: missing(answers.firstName, 'Enter a first name'),
      lastName: missing(answers.lastName, 'Enter a last name'),
      email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(answers.email)
        ? undefined
        : 'Enter an email address, like name@example.com',
      street: missing(answers.street, 'Enter a street'),
      city: missing(answers.city, 'Enter a city'),
      state: missing(answers.state, 'Enter a state'),
      zip: /^\d{5}$/.test(answers.zip.trim())
        ? undefined
        : 'Enter a ZIP code, five digits',
    }),
    render: step => (
      <>
        <Columns>
          <Column sizeTablet="half">
            <Answer step={step} name="firstName" label="First name" />
          </Column>
          <Column sizeTablet="half">
            <Answer step={step} name="lastName" label="Last name" />
          </Column>
        </Columns>
        <Answer
          step={step}
          name="email"
          label="Email"
          type="email"
          iconLeftName="envelope"
        />
        <Answer step={step} name="street" label="Street" />
        <Columns>
          <Column sizeTablet="half">
            <Answer step={step} name="city" label="City" />
          </Column>
          <Column sizeTablet="one-quarter">
            <Answer step={step} name="state" label="State" />
          </Column>
          <Column sizeTablet="one-quarter">
            <Answer
              step={step}
              name="zip"
              label="ZIP code"
              inputMode="numeric"
            />
          </Column>
        </Columns>
      </>
    ),
  },
  {
    id: 'income',
    label: 'Income',
    title: 'Your income',
    intro: 'Before tax, for a year. Make up any figure: not your own.',
    next: 'See the decision',
    nextIcon: 'scale-balanced',
    validate: ({ income }) => ({
      income:
        Number.isFinite(income) && income > 0
          ? undefined
          : 'Enter a yearly income, any number over 0',
    }),
    onNext: async ({ firstName, lastName, income }) => ({
      application: await bankApi.decide({
        name: `${firstName} ${lastName}`,
        income,
      }),
    }),
    render: ({ answers, set, field }) => (
      <>
        <Radios
          label="What does the applicant do?"
          name="work"
          value={answers.work}
          onChange={value => set('work', value as Answers['work'])}
        >
          <ChoiceGrid>
            {' '}
            <RadioCard
              value="employed"
              title="Employed"
              description="Paid by an employer"
            />
            <RadioCard
              value="self-employed"
              title="Self-employed"
              description="Their own business or freelance"
            />
            <RadioCard
              value="retired"
              title="Retired"
              description="A pension or savings"
            />
            <RadioCard
              value="student"
              title="Student"
              description="Or something else"
            />
          </ChoiceGrid>
        </Radios>
        <Numberinput
          label="Made-up yearly income, in dollars"
          {...field('income')}
          min={0}
          max={1000000}
          step={1000}
          value={answers.income}
          onChange={value => set('income', value)}
          autoComplete="off"
        />
        <Callout color="warning" icon="flask" title="Try each outcome">
          The demo decides from the income alone: under $15,000 is declined,
          $15,000 up to $30,000 gets a closer look, and anything from there is
          approved.
        </Callout>
      </>
    ),
  },
  {
    id: 'decision',
    label: 'Decision',
    title: 'Your decision',
    actions: false,
    render: step => <Decision step={step} />,
  },
  {
    id: 'terms',
    label: 'Terms',
    title: 'The terms',
    intro:
      'The rates and fees, then the agreement in full. Agree to both to get the card.',
    next: 'Accept and continue',
    nextIcon: 'file-signature',
    when: mayGoOn,
    validate: ({ agreed, signature, firstName, lastName }) => ({
      agreed: agreed ? undefined : 'Tick the box to agree to the terms',
      signature:
        signature.trim().toLowerCase() ===
        `${firstName} ${lastName}`.trim().toLowerCase()
          ? undefined
          : `Sign with the applicant's full name, ${firstName} ${lastName}`,
    }),
    render: step => <Terms step={step} />,
  },
  {
    id: 'card',
    label: 'Your card',
    title: 'Pick your card',
    intro:
      'Choose a design. The virtual card takes it today, and the plastic one when it arrives.',
    when: mayGoOn,
    validate: answers => ({
      holder: missing(holderOf(answers), 'Enter the name to print on the card'),
    }),
    render: step => <Picker step={step} />,
  },
];

/** A text answer: the browser's own saved details are kept out of it. */
function Answer({
  step: { answers, set, field },
  name,
  ...input
}: {
  step: StepContext<Answers>;
  name:
    'firstName' | 'lastName' | 'email' | 'street' | 'city' | 'state' | 'zip';
  label: string;
  type?: 'email';
  inputMode?: 'numeric';
  iconLeftName?: string;
}) {
  return (
    <Input
      {...input}
      {...field(name)}
      required
      autoComplete="off"
      value={answers[name]}
      onChange={event => set(name, event.target.value)}
    />
  );
}

/** The decision's icon and headline. */
function Verdict({
  color,
  icon,
  title,
  children,
}: {
  color: Tone;
  icon: string;
  title: string;
  children: string;
}) {
  return (
    <Block textAlign="centered">
      <Icon name={icon} size="large" textColor={color} textSize="2" />
      <Title as="h2" textSize="3" mb="2">
        {title}
      </Title>
      <Paragraph textColor="grey">{children}</Paragraph>
    </Block>
  );
}

function Decision({ step }: { step: StepContext<Answers> }) {
  const { answers, next, back } = step;
  const { application } = answers;
  if (!application) return null;
  const { decision, limit = 0, reasons = [], reference } = application;
  return (
    <>
      {decision === 'approved' && (
        <>
          <Verdict color="success" icon="circle-check" title="You're approved">
            {`For the Everyday card, with a credit limit of ${dollars(limit)}.`}
          </Verdict>
          <Columns isCentered>
            <Column sizeTablet="7">
              <CardFace holder={`${answers.firstName} ${answers.lastName}`} />
            </Column>
          </Columns>
          <DescriptionList hasDividers>
            <DescriptionList.Item label="Credit limit" value={dollars(limit)} />
            <DescriptionList.Item label="Purchase APR" value="21.49%" />
            <DescriptionList.Item label="Annual fee" value="$0" />
            <DescriptionList.Item
              label="Rewards"
              value="2% back, 3% on groceries"
            />
          </DescriptionList>
          <Buttons isCentered mt="5">
            <Button type="button" color="primary" size="medium" onClick={next}>
              <Span>Review the terms</Span>
              <Icon name="arrow-right" />
            </Button>
          </Buttons>
        </>
      )}
      {decision === 'review' && (
        <>
          <Verdict
            color="warning"
            icon="hourglass-half"
            title="We need a closer look"
          >
            Most reviews finish within two business days, and the decision comes
            by email. This one, being a demo, never will.
          </Verdict>
          <Timeline active={1} titleAs="h3" aria-label="What happens next">
            <Timeline.Item
              title="Application received"
              time="Just now"
              icon={<Icon name="check" size="small" />}
            />
            <Timeline.Item
              title="A closer look at the income"
              time="A day or two"
              icon={<Icon name="magnifying-glass" size="small" />}
            />
            <Timeline.Item
              title="A decision by email"
              time="After that"
              icon={<Icon name="envelope" size="small" />}
            />
          </Timeline>
        </>
      )}
      {decision === 'declined' && (
        <>
          <Verdict
            color="info"
            icon="circle-info"
            title="We can't approve this application"
          >
            Not for the Everyday card, this time.
          </Verdict>
          <Box hasShadow={false} bgColor="scheme-main-bis">
            <Strong>Why</Strong>
            {reasons.map(reason => (
              <Flex key={reason} gap="2" mt="2">
                <Icon name="minus" size="small" textColor="grey" />
                <Span>{reason}</Span>
              </Flex>
            ))}
          </Box>
          <Callout icon="seedling" title="The Starter card may fit">
            A deposit sets its limit, and it builds credit from the first month.{' '}
            <Link to="/card#compare">Compare the cards</Link>
          </Callout>
        </>
      )}
      <Paragraph textSize="7" textColor="grey" textAlign="centered" mt="4">
        <Icon name="flask" size="small" /> A demo decision from the income typed
        in. No credit bureau saw it. Reference {reference}.
      </Paragraph>
      <Divider my="5" />
      <Flex justifyContent="space-between" flexWrap="wrap" gap="3">
        <Button type="button" color="ghost" onClick={back}>
          <Icon name="arrow-left" />
          <Span>Change the income</Span>
        </Button>
        {decision !== 'approved' && (
          <Button as={Link} to="/">
            Back to Thistlebrook
          </Button>
        )}
      </Flex>
    </>
  );
}

const AGREEMENT = [
  'This agreement is between the applicant and Thistlebrook, an invented bank in a bestax demo. It covers the card, any virtual card on the same account, and how interest and fees are worked out.',
  'The credit limit is set on approval and shown in the app. It can be changed from the card’s controls at any time.',
  'Each month there’s a statement. Pay at least the minimum by the due date. Pay the statement balance and no interest is charged on purchases.',
  'Rewards are earned on purchases, and not on cash advances, fees or interest.',
  'A card reported lost or stolen stops working at once, and a new one is sent.',
  'None of this binds anyone. The card, the bank and the terms are made up for a template.',
];

function Terms({
  step: { answers, set, field, problems },
}: {
  step: StepContext<Answers>;
}) {
  const agreed = field('agreed');
  return (
    <>
      <Box hasShadow={false} bgColor="scheme-main-bis">
        <Title as="h3" textSize="6" mb="3">
          Rates and fees
        </Title>
        <DescriptionList hasDividers>
          {TERMS.map(([label, value]) => (
            <DescriptionList.Item key={label} label={label} value={value} />
          ))}
        </DescriptionList>
      </Box>
      <Title as="h3" textSize="6" mb="3">
        Everyday card agreement
      </Title>
      <ScrollArea aria-label="Everyday card agreement" mb="5" maxHeight="12rem">
        {AGREEMENT.map((clause, at) => (
          <Paragraph key={clause} mb="3" textSize="7">
            {at + 1}. {clause}
          </Paragraph>
        ))}
      </ScrollArea>
      <Block>
        <Checkbox
          id={agreed.id}
          required
          checked={answers.agreed}
          aria-invalid={agreed['aria-invalid']}
          aria-describedby={
            problems.agreed ? `${agreed.id}-problem` : undefined
          }
          onChange={event => set('agreed', event.target.checked)}
        >
          {' '}
          I&apos;ve read the card agreement and the rates and fees.
        </Checkbox>
        {problems.agreed && (
          <Paragraph
            id={`${agreed.id}-problem`}
            textSize="7"
            textColor="danger"
            colorShade="on-scheme"
          >
            {problems.agreed}
          </Paragraph>
        )}
      </Block>
      <Block>
        <Checkbox
          checked={answers.paperless}
          onChange={event => set('paperless', event.target.checked)}
        >
          {' '}
          Send statements and notices electronically. (Optional)
        </Checkbox>
      </Block>
      <Input
        label="Sign with the applicant's full name"
        {...field('signature')}
        required
        autoComplete="off"
        placeholder={`${answers.firstName} ${answers.lastName}`}
        value={answers.signature}
        onChange={event => set('signature', event.target.value)}
      />
    </>
  );
}

function Picker({
  step: { answers, set, field },
}: {
  step: StepContext<Answers>;
}) {
  return (
    <Columns>
      <Column sizeDesktop="6">
        <CardFace design={answers.design} holder={holderOf(answers)} />
        <Paragraph textAlign="centered" textSize="7" mt="2">
          <Strong>{CARD_DESIGN_NAMES[answers.design]}</Strong> · Everyday card
        </Paragraph>
      </Column>
      <Column sizeDesktop="6">
        <Radios
          label="Design"
          name="design"
          value={answers.design}
          onChange={value => set('design', value as CardDesign)}
        >
          <ChoiceGrid>
            {' '}
            {DESIGNS.map(design => (
              <RadioCard
                key={design}
                value={design}
                title={CARD_DESIGN_NAMES[design]}
              >
                <CardFace design={design} holder="" still label="" />
              </RadioCard>
            ))}
          </ChoiceGrid>
        </Radios>
        <Input
          label="Name on the card"
          {...field('holder')}
          required
          autoComplete="off"
          maxLength={NAME_LENGTH}
          value={holderOf(answers)}
          onChange={event => set('holder', event.target.value.toUpperCase())}
        />
        <Paragraph textSize="7" textColor="grey">
          Up to {NAME_LENGTH} letters, printed in capitals.
        </Paragraph>
      </Column>
    </Columns>
  );
}

/** The card's summary beside the first steps and the terms. */
function Aside() {
  return (
    <>
      <Box>
        <CardFace />
        <Title as="h2" textSize="6" mt="4" mb="1">
          Everyday card
        </Title>
        <Paragraph textColor="grey">
          2% back on everything, 3% on groceries, no annual fee.
        </Paragraph>
      </Box>
      <Box hasShadow={false} bgColor="scheme-main-bis">
        <Flex gap="2" mb="1">
          <Icon name="lock" textColor="primary" />
          <Strong>The answers stay here</Strong>
        </Flex>
        <Paragraph textSize="7" textColor="grey">
          They&apos;re kept in this tab only. Closing it clears them, and so
          does finishing.
        </Paragraph>
      </Box>
    </>
  );
}

function Finished({ answers }: { answers: Answers }) {
  return (
    <Box p="5">
      <Verdict color="success" icon="circle-check" title="The card is ready">
        The virtual card is in the app now. The plastic one would follow in the
        post, if any of this were real.
      </Verdict>
      <Columns isCentered>
        <Column sizeTablet="7">
          <CardFace design={answers.design} holder={holderOf(answers)} />
        </Column>
      </Columns>
      <Buttons isCentered>
        <Button as={Link} to="/app/cards" color="primary" size="medium">
          <Span>Open the app</Span>
          <Icon name="arrow-right" />
        </Button>
        <Button as={Link} to="/" size="medium">
          Back to Thistlebrook
        </Button>
      </Buttons>
    </Box>
  );
}

const WITH_ASIDE = ['you', 'income', 'terms'];

/** The application, in a frame of its own with nothing else to go to. */
export function ApplyForm() {
  const form = useStepForm({
    steps,
    initial: APPLICANT,
    draft: { ...APPLICATION_DRAFT, omit: ['signature', 'agreed'] },
    submitLabel: 'Finish',
    onSubmit: answers =>
      bankApi.issue({ design: answers.design, holder: holderOf(answers) }),
  });
  const at = form.walked[form.index]?.id ?? '';
  const beside = !form.result && WITH_ASIDE.includes(at);
  return (
    <>
      <header>
        <Section py="4">
          <Container>
            <Flex justifyContent="space-between" alignItems="center" gap="3">
              <Flex alignItems="center" gap="3">
                <Link to="/" aria-label="Thistlebrook home">
                  <Brand compact />
                </Link>
                <Span displayMobile="none">Everyday card application</Span>
              </Flex>
              <Flex alignItems="center" gap="3">
                <DemoTag />
                <Button as={Link} to="/apply" size="small" color="ghost">
                  Save and exit
                </Button>
              </Flex>
            </Flex>
          </Container>
        </Section>
      </header>
      <Divider my="0" />
      <main id="main">
        <Section py="5" bgColor="scheme-main-bis">
          <Container>
            <Block>
              <StepFormSteps form={form} />
            </Block>
            <Columns isCentered>
              <Column sizeDesktop="8">
                <StepFormBody
                  form={form}
                  heading="h1"
                  sent={(_, answers) => <Finished answers={answers} />}
                />
              </Column>
              {beside && (
                <Column sizeDesktop="4">
                  <Aside />
                </Column>
              )}
            </Columns>
          </Container>
        </Section>
      </main>
    </>
  );
}
