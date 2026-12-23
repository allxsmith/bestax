import { Link } from 'react-router';
import { Button, Icon } from '@allxsmith/bestax-bulma';
import { PricingPlans } from '../blocks/pricing';
import { PLANS } from '../content';
import { planKey } from '../joining';

/** The memberships side by side, each with its way to join, on the billing picked. */
export function Plans() {
  return (
    <PricingPlans
      plans={PLANS}
      action={(plan, period) => (
        <Button
          as={Link}
          to={`/join?plan=${planKey(plan.name)}${period === 'yearly' ? '&pay=yearly' : ''}`}
          color={plan.popular ? 'white' : 'primary'}
          isOutlined={!plan.popular}
          isFullwidth
        >
          <span>Join on {plan.name}</span>
          <Icon name="arrow-right" />
        </Button>
      )}
    />
  );
}
