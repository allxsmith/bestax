import { Link, useSearchParams } from 'react-router';
import {
  Button,
  Icon,
  Paragraph,
  SegmentedControl,
  Title,
} from '@allxsmith/bestax-bulma';
import { Art } from '../composites/Art';
import { useTitle } from '../composites/hooks';
import { PLANS, priceOf, type Billing } from '../data/plans';

/** The plans, by the month or the year. */
export function Subscribe() {
  useTitle('Subscribe');
  const [params, setParams] = useSearchParams();
  const billing: Billing =
    params.get('bill') === 'yearly' ? 'yearly' : 'monthly';
  return (
    <>
      <div data-theme="light" className="brass-band">
        <div className="page-width subscribe-head">
          <div>
            <Title as="h1" className="hd is-story" mb="0">
              Somebody has to sit through the meeting
            </Title>
            <Paragraph className="read is-story-dek">
              Six reporters, one town. Supporters pay for every hour of it.
            </Paragraph>
          </div>
          <Art art="council-chamber" className="is-wide" isDescribed />
        </div>
      </div>
      <div className="page-width page-body">
        <SegmentedControl
          aria-label="Pay"
          color="primary"
          isCentered
          value={billing}
          onChange={value =>
            setParams(value === 'yearly' ? { bill: value } : {}, {
              replace: true,
              preventScrollReset: true,
            })
          }
        >
          <SegmentedControl.Segment value="monthly">
            Monthly
          </SegmentedControl.Segment>
          <SegmentedControl.Segment value="yearly">
            Yearly, two months free
          </SegmentedControl.Segment>
        </SegmentedControl>
        <div className="plans">
          {PLANS.map(plan => {
            const { amount, every } = priceOf(plan, billing);
            return (
              <section
                key={plan.id}
                className={`plan ${plan.isPicked ? 'is-picked' : ''}`}
                aria-labelledby={plan.id}
              >
                <Title as="h2" className="hd is-28" id={plan.id} mb="0">
                  {plan.name}
                </Title>
                <Paragraph className="plan-price">
                  <strong>{amount}</strong> {every}
                </Paragraph>
                <ul className="ticks">
                  {plan.gives.map(line => (
                    <li key={line}>
                      <Icon name="check" size="small" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
                <Button
                  as={Link}
                  to={`/subscribe/join?plan=${plan.id}${plan.monthly && billing === 'yearly' ? '&bill=yearly' : ''}`}
                  color={plan.isPicked ? 'primary' : undefined}
                  isFullwidth
                >
                  {plan.action}
                </Button>
              </section>
            );
          })}
        </div>
        <Paragraph className="is-quiet is-small plans-note">
          A demo. No card is asked for and nothing is charged.
        </Paragraph>
      </div>
    </>
  );
}
