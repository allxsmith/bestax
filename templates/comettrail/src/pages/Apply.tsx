import { useEffect, useRef } from 'react';
import { Link, useSearchParams } from 'react-router';
import {
  Block,
  Box,
  Button,
  Buttons,
  Column,
  Columns,
  Container,
  DescriptionList,
  Input,
  Paragraph,
  RadioCard,
  Radios,
  Section,
  Title,
} from '@allxsmith/bestax-bulma';
import { ChoiceGrid, dollars } from '../blocks/fintech-kit';
import {
  StepFormBody,
  StepFormSteps,
  useStepForm,
  type FormStep,
  type StepContext,
} from '../blocks/step-form';
import { exchangeApi } from '../api';
import { CoinSelect } from '../composites/CoinSelect';
import { CardFace } from '../composites/CardFace';
import { CARDS, cardOf, ratesOf } from '../data/cards';
import { COINS, coinOf } from '../data/coins';

interface Answers {
  card: string;
  coin: string;
  holder: string;
  name: string;
  email: string;
  street: string;
  city: string;
  zip: string;
  speed: 'post' | 'courier';
}

// Filled in with an invented applicant, so nothing about the visitor is
// asked for. No ZIP code starts 000.
const APPLICANT: Answers = {
  card: CARDS[0].id,
  coin: 'BMTH',
  holder: 'Teodor Achterberg',
  name: 'Teodor Achterberg',
  email: 'teodor.achterberg@example.com',
  street: '12 Cinder Steps',
  city: 'Pellbrook',
  zip: '00041',
  speed: 'post',
};

/** The letters a card has room for. */
const NAME_LENGTH = 21;

/** Kept in this tab only, and cleared by finishing. */
const DRAFT = { storage: 'session', key: 'comettrail-application' } as const;

const SPEEDS = {
  post: { title: 'By post', description: '5 to 7 days' },
  courier: { title: 'By courier', description: '2 days, and free as well' },
};

const missing = (value: string, problem: string) =>
  value.trim() ? undefined : problem;

type Typed = 'holder' | 'name' | 'email' | 'street' | 'city' | 'zip';

/** A text answer: the browser's own saved details are kept out of it. */
function Answer({
  step: { answers, set, field },
  name,
  ...input
}: {
  step: StepContext<Answers>;
  name: Typed;
  label: string;
  type?: 'email';
  inputMode?: 'numeric';
  maxLength?: number;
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

const steps: FormStep<Answers>[] = [
  {
    id: 'card',
    label: 'Your card',
    title: 'Which card, and which coin?',
    validate: ({ holder }) => ({
      holder: missing(holder, 'Enter the name to print on the card'),
    }),
    render: step => (
      <>
        <Radios
          label="The card"
          name="card"
          value={step.answers.card}
          onChange={card => step.set('card', card)}
        >
          <ChoiceGrid columns={3}>
            {CARDS.map(card => (
              <RadioCard
                key={card.id}
                value={card.id}
                title={card.name}
                description={`${ratesOf(card)}, ${
                  card.monthly ? `${dollars(card.monthly)} a month` : 'free'
                }`}
              />
            ))}
          </ChoiceGrid>
        </Radios>
        <CoinSelect
          label="Pay me back in"
          coin={coinOf(step.answers.coin) ?? COINS[0]}
          onCoin={symbol => step.set('coin', symbol)}
        />
        <Answer
          step={step}
          name="holder"
          label="Name on the card"
          maxLength={NAME_LENGTH}
        />
      </>
    ),
  },
  {
    id: 'you',
    label: 'About you',
    title: 'About you',
    intro:
      'Filled in with an invented applicant. Change it to anyone else you would like to invent, but not to yourself.',
    validate: ({ name, email }) => ({
      name: missing(name, 'Enter a name'),
      email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
        ? undefined
        : 'Enter an email address, like name@example.com',
    }),
    render: step => (
      <>
        <Answer step={step} name="name" label="Full name" />
        <Answer step={step} name="email" label="Email" type="email" />
      </>
    ),
  },
  {
    id: 'delivery',
    label: 'Delivery',
    title: 'Where should it go?',
    intro: 'An invented address. Nothing is ever posted.',
    validate: ({ street, city, zip }) => ({
      street: missing(street, 'Enter a street'),
      city: missing(city, 'Enter a town'),
      zip: /^\d{5}$/.test(zip.trim())
        ? undefined
        : 'Enter a ZIP code, five digits',
    }),
    render: step => (
      <>
        <Answer step={step} name="street" label="Street" />
        <Columns mb="0">
          <Column sizeTablet="two-thirds">
            <Answer step={step} name="city" label="Town" />
          </Column>
          <Column>
            <Answer
              step={step}
              name="zip"
              label="ZIP code"
              inputMode="numeric"
            />
          </Column>
        </Columns>
        <Radios
          label="How fast"
          name="speed"
          value={step.answers.speed}
          onChange={speed => step.set('speed', speed as Answers['speed'])}
        >
          <ChoiceGrid columns={2}>
            {Object.entries(SPEEDS).map(([id, { title, description }]) => (
              <RadioCard
                key={id}
                value={id}
                title={title}
                description={description}
              />
            ))}
          </ChoiceGrid>
        </Radios>
      </>
    ),
  },
  {
    id: 'check',
    label: 'Check it',
    title: 'Is this right?',
    intro: 'Nothing is sent anywhere, and no card is made.',
    render: ({ answers }) => (
      <DescriptionList hasDividers>
        {[
          ['Card', cardOf(answers.card).name],
          ['Paid back in', coinOf(answers.coin)?.name],
          ['Name on it', answers.holder],
          ['For', `${answers.name}, ${answers.email}`],
          ['Goes to', `${answers.street}, ${answers.city} ${answers.zip}`],
          [
            'Arrives',
            `${SPEEDS[answers.speed].title}, ${SPEEDS[answers.speed].description}`,
          ],
        ].map(([label, value]) => (
          <DescriptionList.Item key={label} label={label} value={value} />
        ))}
      </DescriptionList>
    ),
  },
];

const NEVER = [
  'A real card or bank account',
  'A government number',
  'What you earn',
];

/** Four steps to a card nobody will ever post. */
export function Apply() {
  const [params, setParams] = useSearchParams();
  const form = useStepForm({
    steps,
    initial: APPLICANT,
    draft: DRAFT,
    submitLabel: 'Send the application',
    onSubmit: ({ card, coin, name }) => exchangeApi.apply({ card, coin, name }),
  });
  const { answers, set } = form.context;
  // The card a link asked for wins over the one in a half-filled draft, once:
  // the address then lets go of it, so a reload keeps what was picked since.
  const asked = params.get('card');
  // The form's functions are new on each render, so this runs on each too:
  // taking the same address twice would never let the page settle.
  const takenRef = useRef<string>(null);
  useEffect(() => {
    if (asked === takenRef.current) return;
    takenRef.current = asked;
    if (!asked) return;
    set('card', cardOf(asked).id);
    setParams({}, { replace: true });
  }, [asked, set, setParams]);
  const card = cardOf(answers.card);
  return (
    <Section aria-labelledby="apply-title">
      <Container>
        <Title as="h1" id="apply-title" textSize="2" mb="2">
          Apply for a card
        </Title>
        <Paragraph mb="5">
          Four short steps, and an answer at the end.
        </Paragraph>
        <Columns isDesktop>
          <Column sizeDesktop="8">
            <StepFormSteps form={form} />
            <StepFormBody
              form={form}
              sent={({ reference }) => (
                <>
                  <Title as="h2" textSize="3" mb="2">
                    Your {card.name} is approved
                  </Title>
                  <Paragraph mb="4">
                    A real one would be on its way to {answers.street} by now.
                    This one is invented, so nothing will come. Reference{' '}
                    {reference}.
                  </Paragraph>
                  <Buttons>
                    <Button as={Link} to="/app/card" color="primary">
                      See the card in the app
                    </Button>
                    <Button as={Link} to="/card/compare">
                      Compare the three
                    </Button>
                  </Buttons>
                </>
              )}
            />
          </Column>
          <Column>
            <Box p="5">
              <CardFace card={card} holder={answers.holder} />
              <Block mb="0" mt="4">
                <DescriptionList hasDividers>
                  <DescriptionList.Item label="Back" value={ratesOf(card)} />
                  <DescriptionList.Item
                    label="Cost a year"
                    value={dollars(card.monthly * 12)}
                  />
                  <DescriptionList.Item
                    label="Paid in"
                    value={coinOf(answers.coin)?.name}
                  />
                </DescriptionList>
              </Block>
            </Box>
            <Box p="5">
              <Title as="h2" textSize="5" mb="3">
                We never ask for
              </Title>
              <ul>
                {NEVER.map(text => (
                  <li key={text}>{text}</li>
                ))}
              </ul>
              <Paragraph textSize="7" mt="3">
                Nobody reads this. It stays in your browser.
              </Paragraph>
            </Box>
          </Column>
        </Columns>
      </Container>
    </Section>
  );
}
