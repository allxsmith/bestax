import { Button, Container, Icon, Section } from '@allxsmith/bestax-bulma';
import { CompareTable, PricingPlans, type Plan } from './blocks/pricing';

const PLANS: Plan[] = [
  {
    name: 'Reader',
    icon: 'book',
    monthly: 5,
    blurb: 'A book a month, chosen for you.',
    features: ['One book a month', '10% off the shop', 'The club newsletter'],
  },
  {
    name: 'Shelf',
    icon: 'book-open',
    monthly: 12,
    blurb: 'For someone who reads every night.',
    popular: true,
    features: [
      'Three books a month',
      '15% off the shop',
      'A seat at every event',
      'Free delivery',
    ],
  },
  {
    name: 'Library',
    icon: 'building-columns',
    monthly: 30,
    blurb: 'For a book club or a classroom.',
    features: [
      'Ten books a month',
      '20% off the shop',
      'A private event a year',
      'Free delivery',
    ],
  },
];

// The block on its own, as an invented bookshop's reading club.
export default function App() {
  return (
    <Section>
      <Container>
        <PricingPlans
          plans={PLANS}
          action={plan => (
            <Button
              color={plan.popular ? 'white' : 'primary'}
              isOutlined={!plan.popular}
              isFullwidth
            >
              <Icon name="book" />
              <span>Join {plan.name}</span>
            </Button>
          )}
        />
        <Section px="0">
          <CompareTable
            plans={PLANS}
            groups={[
              {
                icon: 'book',
                title: 'Books',
                rows: [
                  { label: 'Books a month', values: ['1', '3', '10'] },
                  { label: 'Delivery', values: [false, true, true] },
                ],
              },
              {
                icon: 'calendar',
                title: 'Events',
                rows: [
                  { label: 'Seats at events', values: [false, true, true] },
                  { label: 'A private event', values: [false, false, true] },
                ],
              },
            ]}
          />
        </Section>
      </Container>
    </Section>
  );
}
