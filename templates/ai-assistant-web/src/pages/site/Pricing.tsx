import type { ReactNode } from 'react';
import { Link } from 'react-router';
import {
  Box,
  Button,
  Column,
  Columns,
  Flex,
  Icon,
  Message,
  Paragraph,
  Strong,
} from '@allxsmith/bestax-bulma';
import { Band, IconTile, SectionHead } from '../../blocks/marketing-kit';
import { CompareTable, PricingPlans, type Plan } from '../../blocks/pricing';
import { Faq } from '../../blocks/faq';
import { PageHead } from '../../composites/site/PageHead.tsx';
import { COMPARE, PLANS, PLAN_QUESTIONS, SUPPORT } from '../../site/content.ts';

const action = (plan: Plan) => (
  <Button
    as={Link}
    // Team is set up in the app; the others start from choosing a plan.
    to={
      plan.name === 'Team'
        ? '/app/settings/team'
        : `/plan?plan=${plan.name.toLowerCase()}`
    }
    isFullwidth
    color={plan.popular ? 'white' : 'primary'}
    isLight={!plan.popular}
  >
    {plan.name === 'Free'
      ? 'Start free'
      : plan.name === 'Team'
        ? 'Set up a team'
        : `Get ${plan.name}`}
  </Button>
);

const TEAM = PLANS[PLANS.length - 1];

/** A plan that is sold by the seat or by a conversation, in a row of its own. */
function Wide({
  icon,
  title,
  text,
  children,
}: {
  icon: string;
  title: string;
  text: string;
  children: ReactNode;
}) {
  return (
    <Box
      hasShadow={false}
      bgColor="scheme-main-bis"
      display="flex"
      flexDirection="column"
      gap="4"
      mb="0"
      style={{ height: '100%' }}
    >
      <Flex alignItems="flex-start" gap="4" style={{ flex: 1 }}>
        <IconTile name={icon} />
        <Flex flexDirection="column">
          <Strong>{title}</Strong>
          <Paragraph>{text}</Paragraph>
        </Flex>
      </Flex>
      {children}
    </Box>
  );
}

export function Pricing() {
  return (
    <>
      <PageHead
        icon="tags"
        eyebrow="Plans"
        title="Start free. Upgrade when it earns it."
        text="Every plan shows its thinking and keeps your chats private. Paid plans add Headwater, more messages and projects."
      />

      <Band>
        {/* The block lays plans three across, so Team sits under them, beside Enterprise. */}
        <PricingPlans
          plans={PLANS.filter(plan => plan !== TEAM)}
          popularLabel="Most picked"
          action={action}
        />
        <Columns mt="5">
          <Column>
            <Wide
              icon={TEAM.icon}
              title={`${TEAM.name}, $${TEAM.price} a seat a month`}
              text={`${TEAM.blurb} ${TEAM.features
                .map((feature, k) => (k ? feature.toLowerCase() : feature))
                .join(', ')}.`}
            >
              {action(TEAM)}
            </Wide>
          </Column>
          <Column>
            <Wide
              icon="building-columns"
              title="Enterprise"
              text="More than 150 seats, an invoice, or your own data region? We’ll write a plan with you."
            >
              <Button as="a" href={SUPPORT} isFullwidth>
                <Icon name="comments" />
                <span>Talk to us</span>
              </Button>
            </Wide>
          </Column>
        </Columns>
      </Band>

      <Band tone="muted" aria-labelledby="compare-title">
        <SectionHead
          id="compare-title"
          icon="table-columns"
          eyebrow="Compare"
          title="Every plan, side by side"
        />
        <CompareTable plans={PLANS} groups={COMPARE} />
      </Band>

      <Band aria-labelledby="questions-title">
        <Faq
          questions={PLAN_QUESTIONS}
          head={
            <SectionHead
              id="questions-title"
              icon="circle-question"
              eyebrow="Billing"
              title="Plan questions"
              align="left"
            />
          }
          aside={
            <Message color="primary" title="A demo checkout">
              This template’s checkout takes test card numbers only and charges
              nothing.
            </Message>
          }
        />
      </Band>
    </>
  );
}
