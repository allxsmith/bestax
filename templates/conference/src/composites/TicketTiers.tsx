import { Link as RouterLink } from 'react-router';
import {
  Block,
  Button,
  Icon,
  Paragraph,
  Progress,
} from '@allxsmith/bestax-bulma';
import { PricingPlans } from '../blocks/pricing';
import { TIERS } from '../content';

/**
 * The three tickets side by side, the early bird picked out on primary
 * with how many are left under its price.
 */
export function TicketTiers() {
  return (
    <PricingPlans
      plans={TIERS}
      billing={false}
      popularLabel="Best value"
      action={plan => {
        const tier = TIERS.find(each => each.name === plan.name);
        if (!tier) return null;
        return (
          <>
            {tier.left && (
              <Block mb="4">
                <Progress
                  value={tier.left[1] - tier.left[0]}
                  max={tier.left[1]}
                  size="small"
                  color="white"
                  mb="2"
                  aria-label={`${tier.left[1] - tier.left[0]} of ${tier.left[1]} early bird tickets sold`}
                />
                <Paragraph textSize="7" textWeight="medium" textColor="white">
                  {tier.left[0]} of {tier.left[1]} left
                </Paragraph>
              </Block>
            )}
            {tier.soon ? (
              <Button isFullwidth disabled>
                <Icon name="clock" />
                <span>On sale February 1</span>
              </Button>
            ) : (
              <Button
                as={RouterLink}
                to={`/tickets/checkout?ticket=${tier.id}`}
                isFullwidth
                color={tier.popular ? 'white' : 'primary'}
              >
                <Icon name="ticket" />
                <span>{tier.cta}</span>
              </Button>
            )}
          </>
        );
      }}
    />
  );
}
