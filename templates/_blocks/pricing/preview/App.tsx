import {
  Button,
  Container,
  Icon,
  Section,
  Title,
} from '@allxsmith/bestax-bulma';
import { CompareTable, PricingPlans, type Plan } from './blocks/pricing';

const PLANS: Plan[] = [
  {
    name: 'Browser',
    icon: 'book',
    price: 0,
    unit: 'for good',
    note: 'No card, just your library card',
    blurb: 'For dipping in now and then.',
    features: ['The club newsletter', 'Our reading lists', '5% off the shop'],
  },
  {
    name: 'Shelf',
    icon: 'book-open',
    price: 12,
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
    price: 120,
    note: 'Ask us about school rates',
    blurb: 'For a book club or a classroom.',
    features: [
      'Thirty books a month',
      '20% off the shop',
      'A private event a year',
      'Orders through classrooms@fernhillbooks.example',
    ],
  },
];

// Priced a seat, with nothing to bill: no switch, and a note in place of
// the billing line where a plan has one.
const EVENINGS: Plan[] = [
  {
    name: 'A reading',
    icon: 'microphone',
    price: 8,
    note: 'Shelf members come free',
    blurb: 'An author reads from a new book.',
    features: ['An hour with the author', 'Questions after', 'Tea and cake'],
  },
  {
    name: 'Supper and a reading',
    icon: 'utensils',
    price: 35,
    blurb: 'A long table, then the reading.',
    popular: true,
    features: [
      'Two courses at the long table',
      'A seat near the front',
      'A signed copy of the book',
    ],
  },
  {
    name: 'The whole shop',
    icon: 'key',
    price: 1250,
    unit: 'an evening',
    blurb: 'The author, the shop and your guests.',
    features: [
      'Up to forty guests',
      'Supper at the long table',
      'A signed copy for everyone',
    ],
  },
];

// Priced with cents, each with a yearly bill of its own.
const AUDIO: Plan[] = [
  {
    name: 'One pair of ears',
    icon: 'headphones',
    price: 3.99,
    yearly: 29.99,
    blurb: 'For the walk to work.',
    popular: true,
    features: ['Ten hours a month', 'Keep your place on any phone'],
  },
  {
    name: 'The whole house',
    icon: 'house',
    price: 5.99,
    yearly: 44.99,
    blurb: 'For up to six people.',
    features: ['Thirty hours a month', 'A shelf for each person'],
  },
];

// The block on its own, as an invented bookshop's reading club, its author
// evenings and its audiobooks.
export default function App() {
  return (
    <Section>
      <Container>
        <Title as="h2" textSize="4" textAlign="centered" mb="5">
          The reading club
        </Title>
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
                  { label: 'Books a month', values: [false, '3', '30'] },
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
        <Title as="h2" textSize="4" textAlign="centered" mb="5">
          Author evenings
        </Title>
        <PricingPlans
          plans={EVENINGS}
          unit="a seat"
          billing={false}
          popularLabel="Sells out first"
          action={plan => (
            <Button
              color={plan.popular ? 'white' : 'primary'}
              isOutlined={!plan.popular}
              isFullwidth
            >
              <Icon name="ticket" />
              <span>Book a seat</span>
            </Button>
          )}
        />
        <Title as="h2" textSize="4" textAlign="centered" mt="6" mb="5">
          Audiobooks
        </Title>
        <PricingPlans
          plans={AUDIO}
          popularInk="invert"
          yearlyNote="Yearly saves 37%"
          action={plan => (
            <Button color={plan.popular ? 'white' : 'primary'} isFullwidth>
              Listen as {plan.name.toLowerCase()}
            </Button>
          )}
        />
      </Container>
    </Section>
  );
}
