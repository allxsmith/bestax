import { useEffect, useRef } from 'react';
import { Form, Link, useNavigation, useSearchParams } from 'react-router';
import {
  Block,
  Box,
  Button,
  Buttons,
  Column,
  Columns,
  Container,
  Flex,
  Icon,
  Input,
  Link as TextLink,
  Paragraph,
  RadioCard,
  Radios,
  Section,
  Span,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import {
  Callout,
  ChoiceGrid,
  dollars,
  money,
  typedAmount,
} from '../blocks/fintech-kit';
import {
  StepFormBody,
  StepFormSteps,
  useStepForm,
  type FormStep,
  type StepContext,
} from '../blocks/step-form';
import { brokerApi } from '../api';
import {
  APPLICATION_DRAFT,
  EMPTY,
  holderOf,
  type Answers,
} from '../composites/application';
import { CardFace } from '../composites/CardFace';
import { PLANS, planOf, writeRoom, type PlanId } from '../data/plans';
import { CARD } from '../data/seed';
import { LISTED, stockOf } from '../data/stocks';

const DEPOSITS = ['0', '1000', '5000', '10000'];

const missing = (value: string, problem: string) =>
  value.trim() ? undefined : problem;

const steps: FormStep<Answers>[] = [
  {
    id: 'you',
    label: 'About you',
    title: 'About you',
    intro:
      'Make someone up. Nothing here is checked, and none of it leaves your browser.',
    validate: ({ firstName, lastName, email }) => ({
      firstName: missing(firstName, 'Enter a first name'),
      lastName: missing(lastName, 'Enter a last name'),
      email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
        ? undefined
        : 'Enter an email address, like name@example.com',
    }),
    summary: answers => [
      ['Name', holderOf(answers)],
      ['Email', answers.email],
    ],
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
        <Answer step={step} name="email" label="Email" type="email" />
      </>
    ),
  },
  {
    id: 'plan',
    label: 'Plan',
    title: 'Pick a plan',
    intro: 'Trading is free on all three. You can change it later in the app.',
    summary: ({ plan }) => {
      const { name, price } = planOf(plan)!;
      return [['Plan', `${name}, $${price} a month`]];
    },
    render: ({ answers, set }) => (
      <Radios
        aria-label="Plan"
        name="plan"
        value={answers.plan}
        onChange={id => set('plan', id as PlanId)}
      >
        <ChoiceGrid columns={1}>
          {PLANS.map(({ id, name, price, lists, orders }) => (
            <RadioCard
              key={id}
              value={id}
              title={`${name}, $${price} a month`}
              description={
                <>
                  Room for {writeRoom(lists, 'watchlist')}
                  <br />
                  And {writeRoom(orders, 'waiting order')}
                </>
              }
            />
          ))}
        </ChoiceGrid>
      </Radios>
    ),
  },
  {
    id: 'deposit',
    label: 'First deposit',
    title: 'Your first deposit',
    intro: 'In demo dollars, so be generous. You can move more in later.',
    summary: ({ deposit }) => [['First deposit', money(typedAmount(deposit))]],
    render: ({ answers, set }) => (
      <Radios
        aria-label="First deposit"
        name="deposit"
        value={answers.deposit}
        onChange={amount => set('deposit', amount)}
      >
        <ChoiceGrid columns={2}>
          {DEPOSITS.map(amount => (
            <RadioCard
              key={amount}
              value={amount}
              title={Number(amount) ? dollars(Number(amount)) : 'Nothing yet'}
              description={
                Number(amount) ? 'Lands at once' : 'Move some in from the app'
              }
            />
          ))}
        </ChoiceGrid>
      </Radios>
    ),
  },
  {
    id: 'rewards',
    label: 'Rewards',
    title: 'What should the card plant?',
    intro: `${CARD.rate}% of each purchase buys shares in the one you pick.`,
    summary: ({ rewardsBuy }) => [
      ['Rewards buy', stockOf(rewardsBuy)?.name ?? rewardsBuy],
    ],
    render: ({ answers, set }) => (
      <Radios
        aria-label="Rewards buy"
        name="rewards"
        value={answers.rewardsBuy}
        onChange={symbol => set('rewardsBuy', symbol)}
      >
        <ChoiceGrid columns={2}>
          {LISTED.map(({ symbol, name, sector }) => (
            <RadioCard
              key={symbol}
              value={symbol}
              title={name}
              description={`${symbol} · ${sector}`}
            />
          ))}
        </ChoiceGrid>
      </Radios>
    ),
  },
];

/** A text answer: the browser's own saved details are kept out of it. */
function Answer({
  step: { answers, set, field },
  name,
  ...input
}: {
  step: StepContext<Answers>;
  name: 'firstName' | 'lastName' | 'email';
  label: string;
  type?: 'email';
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

/** Opening an account: a page of the site, and a demo account at its end. */
export function Apply() {
  const [asked, setAsked] = useSearchParams();
  const wanted = planOf(asked.get('plan') ?? undefined)?.id;
  const form = useStepForm({
    steps,
    initial: EMPTY,
    draft: APPLICATION_DRAFT,
    review: {
      intro:
        'Opening it starts the demo over with this account. Reset the data, in the app, brings the first one back.',
      acknowledgement: (
        <>
          I agree to the{' '}
          <TextLink as={Link} to="/legal/terms" textTransform="underlined">
            terms of service
          </TextLink>
          , the{' '}
          <TextLink as={Link} to="/legal/privacy" textTransform="underlined">
            privacy policy
          </TextLink>{' '}
          and the{' '}
          <TextLink
            as={Link}
            to="/agreements#account"
            textTransform="underlined"
          >
            account and card agreements
          </TextLink>
          . The card comes with the account.
        </>
      ),
      acknowledgementProblem: 'Agree to the terms to open the account',
    },
    submitLabel: 'Open the account',
    onSubmit: ({ plan, deposit, rewardsBuy }) =>
      brokerApi.open({ plan, deposit: typedAmount(deposit), rewardsBuy }),
  });
  const { answers, set } = form.context;
  // A plan's button on the pricing page names it, over the one a half-filled
  // form has. The address lets go of it then, so a reload keeps a later pick.
  // The form hands out a new `set` each render, so the plan asked for is taken
  // once, not each time this runs.
  const takenRef = useRef<PlanId>(undefined);
  useEffect(() => {
    if (wanted === takenRef.current) return;
    takenRef.current = wanted;
    if (!wanted) return;
    set('plan', wanted);
    setAsked({}, { replace: true, preventScrollReset: true });
  }, [wanted, set, setAsked]);
  return (
    <Section py="5" bgColor="scheme-main-bis">
      <Container>
        <Title as="h1" textSize="3" mb="5">
          Open an account
        </Title>
        <Block>
          <StepFormSteps form={form} />
        </Block>
        <Columns>
          <Column sizeDesktop="8">
            <StepFormBody
              form={form}
              heading="h2"
              sent={(_, sent) => <Opened answers={sent} />}
            />
          </Column>
          <Column sizeDesktop="4">
            <Box>
              <CardFace holder={holderOf(answers)} />
              <Title as="h2" textSize="6" mt="4" mb="1">
                What comes with it
              </Title>
              <Paragraph>
                Stocks and funds with no fee. The card comes with the account,
                with nothing more to apply for, and gives {CARD.rate}% back in
                shares.
              </Paragraph>
            </Box>
            <Box>
              <Flex gap="2" mb="1">
                <Icon name="lock" textColor="primary" colorShade="on-scheme" />
                <Strong>The answers stay here</Strong>
              </Flex>
              <Paragraph textSize="7">
                They&apos;re kept in this tab until you finish. Nobody asks for
                a Social Security number or a bank login.
              </Paragraph>
            </Box>
          </Column>
        </Columns>
      </Container>
    </Section>
  );
}

/**
 * The account is open, and its holder signs up with what they've already
 * said: the auth kit's own first step takes it, and emails the code.
 */
function Opened({ answers }: { answers: Answers }) {
  const isSending = useNavigation().formData !== undefined;
  return (
    <Box p="5">
      <Callout color="success" icon="check" title="Your demo account is open">
        It&apos;s on {planOf(answers.plan)?.name}, with{' '}
        {money(typedAmount(answers.deposit))} to invest.
      </Callout>
      <Paragraph mb="5">
        One thing is left, {answers.firstName.trim()}: a way to sign in. Make up
        a password, since it stays in this browser too.
      </Paragraph>
      <Form method="post" action="/sign-up">
        <input type="hidden" name="name" value={holderOf(answers)} />
        <input type="hidden" name="email" value={answers.email.trim()} />
        <input type="hidden" name="terms" value="on" />
        <Buttons>
          <Button
            type="submit"
            color="primary"
            size="medium"
            isLoading={isSending}
          >
            <Span>Make a sign-in</Span>
            <Icon name="arrow-right" />
          </Button>
          <Button as={Link} to="/" size="medium">
            Back to Oakfurrow
          </Button>
        </Buttons>
      </Form>
    </Box>
  );
}
