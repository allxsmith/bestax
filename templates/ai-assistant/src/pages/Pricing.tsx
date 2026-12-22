import { Link } from 'react-router';
import {
  Button,
  Column,
  Columns,
  Icon,
  Paragraph,
  SubTitle,
  Title,
} from '@allxsmith/bestax-bulma';
import { Band, SectionHead, SoftTag } from '../blocks/marketing-kit';
import { CompareTable, PricingPlans, type Plan } from '../blocks/pricing';
import { AskUs, Faq } from '../blocks/faq';
import { CallToAction } from '../blocks/call-to-action';
import {
  BILLING_QUESTIONS,
  COMPARE,
  DEMO,
  PLANS,
  PRODUCT,
  SIGN_UP,
} from '../content';

/** Each plan's button: the free plan and the trial start the sign-up, and Business writes to sales. */
function PlanAction({ plan }: { plan: Plan }) {
  if (plan.popular) {
    return (
      <Button as={Link} to={SIGN_UP} color="white" isFullwidth>
        <Icon name="rocket" />
        <span>Start a free trial</span>
      </Button>
    );
  }
  if (plan.price === 0) {
    return (
      <Button as={Link} to={SIGN_UP} color="primary" isLight isFullwidth>
        <Icon name="rocket" />
        <span>Start free</span>
      </Button>
    );
  }
  return (
    <Button
      as="a"
      href={`mailto:${PRODUCT.sales}`}
      color="primary"
      isLight
      isFullwidth
    >
      <Icon name="briefcase" />
      <span>Talk to sales</span>
    </Button>
  );
}

export function Pricing() {
  return (
    <>
      <Band>
        <Columns isCentered mb="5">
          <Column sizeDesktop="7" textAlign="centered">
            <SoftTag icon="tags" isRounded>
              Pricing
            </SoftTag>
            <Title
              as="h1"
              textSize="2"
              textSizeMobile="3"
              textWeight="bold"
              mt="4"
            >
              Start free. Pay when your team leans on it.
            </Title>
            <SubTitle as="p" textSize="5" mt="3">
              Every plan answers from your own docs, shows its sources and asks
              before it acts. Pay for each person, by the month or the year.
            </SubTitle>
          </Column>
        </Columns>
        <PricingPlans
          plans={PLANS}
          unit="/ person / month"
          action={plan => <PlanAction plan={plan} />}
        />
      </Band>

      <Band tone="muted" aria-labelledby="compare-title">
        <SectionHead
          id="compare-title"
          icon="table-list"
          eyebrow="Compare"
          title="Every plan, side by side"
        />
        <CompareTable plans={PLANS} groups={COMPARE} />
      </Band>

      <Band aria-labelledby="billing-title">
        <Faq
          questions={BILLING_QUESTIONS}
          head={
            <SectionHead
              id="billing-title"
              icon="circle-question"
              eyebrow="FAQ"
              title="Questions about billing"
              align="left"
            />
          }
          aside={
            <AskUs icon="comments" title="Still curious?" email={PRODUCT.email}>
              <Paragraph>
                Ask the demo, or write to us. A person answers within a day.
              </Paragraph>
            </AskUs>
          }
        />
      </Band>

      <Band aria-labelledby="demo-cta-title">
        <CallToAction
          tone="deep"
          icon="comments"
          titleId="demo-cta-title"
          title="Still deciding? Ask the demo first."
          text="It runs right in your browser, with no account and no key."
          actions={
            <>
              <Button as={Link} to={DEMO} color="white">
                <Icon name="comments" />
                <span>Try the live demo</span>
              </Button>
              <Button as={Link} to={SIGN_UP} color="white" isOutlined>
                <Icon name="rocket" />
                <span>Get started free</span>
              </Button>
            </>
          }
        />
      </Band>
    </>
  );
}
