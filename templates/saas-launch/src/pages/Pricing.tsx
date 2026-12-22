import { useState } from 'react';
import {
  Box,
  Button,
  Flex,
  Icon,
  Paragraph,
  Strong,
} from '@allxsmith/bestax-bulma';
import { Band, IconTile, SectionHead } from '../blocks/marketing-kit';
import { CompareTable, PricingPlans } from '../blocks/pricing';
import { AskUs, Faq } from '../blocks/faq';
import { EmailCta } from '../composites/EmailCta';
import { NightHero } from '../composites/NightHero';
import { PageIntro } from '../composites/PageIntro';
import { PageviewSlider } from '../composites/PageviewSlider';
import {
  BILLING_QUESTIONS,
  COMPARE,
  PAGEVIEWS,
  PLANS,
  PRODUCT,
} from '../content';
import { useTrial } from '../composites/Trial';

export function Pricing() {
  const { openTrial } = useTrial();
  const [step, setStep] = useState(0);
  return (
    <>
      <NightHero>
        <PageIntro
          icon="tags"
          eyebrow="Pricing"
          title="Pay for the traffic you have, not the traffic you hope for"
          text="Every plan starts with a free 30-day trial of Growth. No card needed, and you can change plans whenever you like."
        />
      </NightHero>
      <Band tone="muted">
        <PageviewSlider step={step} onChange={setStep} />
        <PricingPlans
          plans={PLANS}
          scale={PAGEVIEWS[step].scale}
          action={plan => (
            <Button
              color={plan.popular ? 'white' : 'primary'}
              isOutlined={!plan.popular}
              isFullwidth
              onClick={() => openTrial()}
            >
              <Icon name="rocket" />
              <span>Start free trial</span>
            </Button>
          )}
        />
        <Box shadow="shadowless" bgColor="scheme-main-ter" mt="5">
          <Flex alignItems="center" gap="4" flexWrap="wrap">
            <IconTile name="building-columns" />
            <Box
              shadow="shadowless"
              p="0"
              mb="0"
              bgColor="inherit"
              flexGrow="1"
            >
              <Strong display="block">Enterprise</Strong>
              <Paragraph>
                More than 10 million pageviews, a contract or an invoice? We'll
                write a plan for you.
              </Paragraph>
            </Box>
            <Button as="a" href={`mailto:${PRODUCT.sales}`}>
              <Icon name="comments" />
              <span>Talk to sales</span>
            </Button>
          </Flex>
        </Box>
      </Band>
      <Band aria-labelledby="compare-title">
        <SectionHead
          id="compare-title"
          icon="table-list"
          eyebrow="Compare"
          title="Every plan, side by side"
        />
        <CompareTable plans={PLANS} groups={COMPARE} />
      </Band>
      <Band tone="muted" aria-labelledby="billing-title">
        <Faq
          questions={BILLING_QUESTIONS}
          head={
            <SectionHead
              id="billing-title"
              icon="circle-question"
              eyebrow="FAQ"
              title="Billing questions"
              align="left"
            />
          }
          aside={
            <AskUs icon="envelope" title="Still curious?" email={PRODUCT.email}>
              <Paragraph>A person answers within a day.</Paragraph>
            </AskUs>
          }
        />
      </Band>
      <EmailCta />
    </>
  );
}
