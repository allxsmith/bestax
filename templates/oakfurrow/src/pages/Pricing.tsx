import { useState } from 'react';
import { Link } from 'react-router';
import {
  Block,
  Box,
  Button,
  Column,
  Columns,
  Flex,
  Icon,
  Paragraph,
  Section,
  Container,
  Slider,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import { useSession } from '../blocks/auth-kit';
import { Faq, type Question } from '../blocks/faq';
import { Band, Eyebrow, SectionHead } from '../blocks/marketing-kit';
import { CompareTable, PricingPlans } from '../blocks/pricing';
import { ClosingCall } from '../composites/ClosingCall';
import { COMPARE, PLANS } from '../data/plans';

const QUESTIONS: Question[] = [
  {
    question: 'Does a trade cost anything?',
    answer:
      'No, on any plan. A fund has a cost of its own, which comes out of what it holds and is written beside it.',
  },
  {
    question: 'What is an order that waits?',
    answer:
      'One you set a price on. It fills when the mock price gets there, while the app is open, and what it needs is set aside until then.',
  },
  {
    question: 'Can I change my plan?',
    answer:
      'Any time, on the Plan page in the app. To move to one with less room, you first pick the lists and orders that go.',
  },
  {
    question: 'Will I be charged?',
    answer:
      'Never. This is a demo, so there is nowhere to give a payment card, and the prices are as invented as the companies.',
  },
];

/** The plans: what each has room for, and nothing the app doesn't hold to. */
export function Pricing() {
  // Someone with an account changes its plan in the app.
  const session = useSession();
  return (
    <>
      <Section>
        <Container textAlign="centered">
          <Flex justifyContent="center">
            <Eyebrow icon="tag">Pricing</Eyebrow>
          </Flex>
          <Title
            as="h1"
            textSize="1"
            textSizeMobile="2"
            textWeight="bold"
            mt="4"
          >
            Trading is free. Pay only for more room around it.
          </Title>
          <Paragraph textSize="5">
            Every plan trades every invented stock and fund for nothing, and
            carries the same card.
          </Paragraph>
        </Container>
      </Section>
      <Band aria-label="The plans">
        <PricingPlans
          plans={PLANS}
          billing={false}
          action={plan => (
            <Button
              as={Link}
              to={
                session
                  ? '/app/plan'
                  : `/apply?plan=${PLANS.find(({ name }) => name === plan.name)?.id}`
              }
              color={plan.popular ? 'white' : 'primary'}
              isFullwidth
            >
              {session
                ? `See ${plan.name} in the app`
                : `Start with ${plan.name}`}
            </Button>
          )}
        />
      </Band>
      <Band tone="muted" aria-labelledby="room-title">
        <Columns isDesktop isVCentered gap="6">
          <Column>
            <SectionHead
              id="room-title"
              align="left"
              title="How much room do you need?"
              text="The plans differ in two things. Set both, and see which one has the room."
            />
          </Column>
          <Column>
            <Room />
          </Column>
        </Columns>
      </Band>
      <Band aria-labelledby="compare-title">
        <SectionHead id="compare-title" title="Every plan, side by side" />
        <CompareTable plans={PLANS} groups={COMPARE} />
      </Band>
      <Band tone="muted" aria-labelledby="questions-title">
        <Faq
          questions={QUESTIONS}
          head={
            <SectionHead
              id="questions-title"
              align="left"
              title="Questions about the plans"
            />
          }
        />
      </Band>
      <ClosingCall
        title="Start on Sapling"
        text="It costs nothing and it's enough to try everything."
      >
        <Button as={Link} to="/apply" color="primary" size="medium">
          Open an account
        </Button>
      </ClosingCall>
    </>
  );
}

/** The smallest plan with room for what the visitor sets. */
function Room() {
  const [lists, setLists] = useState(2);
  const [orders, setOrders] = useState(3);
  const plan =
    PLANS.find(one => one.lists >= lists && one.orders >= orders) ??
    PLANS[PLANS.length - 1];
  return (
    <Box>
      {(
        [
          ['Watchlists', lists, setLists, 8],
          ['Orders waiting at once', orders, setOrders, 15],
        ] as const
      ).map(([label, value, set, most]) => (
        <Block key={label} mb="5">
          <Flex justifyContent="space-between" alignItems="baseline" gap="3">
            <Strong>{label}</Strong>
            <Strong textSize="4" aria-hidden="true">
              {value}
            </Strong>
          </Flex>
          <Slider
            ariaLabel={label}
            color="primary"
            min={1}
            max={most}
            value={value}
            onChange={set}
            mt="3"
          />
        </Block>
      ))}
      <Flex alignItems="center" gap="3" role="status">
        <Icon
          name={plan.icon}
          textColor="primary"
          colorShade="on-scheme"
          size="medium"
        />
        <Paragraph>
          <Strong>{plan.name}</Strong> has room for that, at {`$${plan.price}`}{' '}
          a month.
        </Paragraph>
      </Flex>
    </Box>
  );
}
