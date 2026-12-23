import { Link } from 'react-router';
import {
  Button,
  Column,
  Columns,
  Icon,
  Paragraph,
  Title,
} from '@allxsmith/bestax-bulma';
import { Faq } from '../blocks/faq';
import { Band } from '../blocks/marketing-kit';
import { CompareTable, PricingPlans } from '../blocks/pricing';
import { PageHead } from '../composites/PageHead';
import { BILLING, COMPARE, PLANS, YEARLY_NOTE } from '../content';

export function Pricing() {
  return (
    <>
      <PageHead
        icon="tag"
        eyebrow="Pricing"
        title="Simple plans for every windowsill"
        text="Start free. Upgrade inside the app when your jungle outgrows ten plants."
      />
      <Band>
        <PricingPlans
          plans={PLANS}
          popularLabel="Most loved"
          popularInk="invert"
          yearlyNote={YEARLY_NOTE}
          action={plan => (
            <Button
              as={Link}
              to="/download"
              isFullwidth
              {...(plan.popular
                ? { color: 'white' }
                : {
                    bgColor: 'primary',
                    backgroundColorShade: 'soft',
                    textColor: 'primary',
                    colorShade: 'on-scheme',
                  })}
            >
              {plan.price > 0 ? 'Start 7 days free' : 'Download free'}
            </Button>
          )}
        />
        <Paragraph textAlign="centered" textSize="7" textColor="grey" mt="5">
          <Icon name="mobile-screen-button" size="small" /> Plans are paid
          through the App Store or Google Play, and canceled there.
        </Paragraph>
      </Band>
      <Band tone="muted" aria-labelledby="compare">
        <Title
          as="h2"
          id="compare"
          textSize="3"
          textWeight="bold"
          textAlign="centered"
          mb="5"
        >
          Compare the plans
        </Title>
        <CompareTable plans={PLANS} groups={COMPARE} />
      </Band>
      <Band aria-labelledby="billing">
        <Columns isCentered>
          <Column sizeDesktop="8">
            <Title
              as="h2"
              id="billing"
              textSize="3"
              textWeight="bold"
              textAlign="centered"
              mb="5"
            >
              Billing questions
            </Title>
            <Faq questions={BILLING} />
          </Column>
        </Columns>
      </Band>
    </>
  );
}
