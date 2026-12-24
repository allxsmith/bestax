import { Link } from 'react-router';
import {
  Block,
  Button,
  Buttons,
  Column,
  Columns,
  Container,
  Paragraph,
  Section,
  Title,
} from '@allxsmith/bestax-bulma';
import { Faq } from '../blocks/faq';
import { FeatureGrid } from '../blocks/feature-grid';
import { PaymentRow, money } from '../blocks/fintech-kit';
import { Band, SectionHead } from '../blocks/marketing-kit';
import { SectionBox } from '../blocks/section-box';
import { Fees } from '../composites/Fees';
import { PageOpener } from '../composites/PageOpener';
import { FEES } from '../data/rates';

const WEEK = [
  { icon: 'building', title: 'Your paycheck', day: 'Tuesday', amount: 2650 },
  {
    icon: 'bolt',
    title: 'Northwick Power & Light',
    day: 'Monday',
    amount: -92.6,
  },
  { icon: 'piggy-bank', title: 'To Savings', day: 'Saturday', amount: -400 },
  { icon: 'wifi', title: 'Pipit Fiber', day: 'Friday', amount: -55 },
];

const FEATURES = [
  {
    icon: 'ban',
    title: 'No monthly fee',
    text: "Not after the first year, and not when the balance is low. There isn't one.",
  },
  {
    icon: 'calendar-day',
    title: 'Payday when it arrives',
    text: 'Your pay is yours to spend the moment your employer sends it.',
  },
  {
    icon: 'money-bill-1',
    title: 'Free cash all over town',
    text: "Our branches and ATMs cost nothing. Another bank's machine is $2.50.",
  },
  {
    icon: 'life-ring',
    title: 'A $25 cushion',
    text: 'Go under zero by $25 or less and nothing happens. Past that a payment is declined, never charged for.',
  },
  {
    icon: 'credit-card',
    title: 'The card pays itself',
    text: 'Autopay takes the statement from checking on the day you pick.',
  },
  {
    icon: 'chart-area',
    title: 'Ninety days at a glance',
    text: 'See the balance rise and fall, and what is about to leave it.',
  },
];

const QUESTIONS = [
  {
    question: 'How do I open an account?',
    answer:
      'Sign up with an email address, and it opens in a minute or two. The demo keeps it in your browser.',
  },
  {
    question: 'What happens if I go under zero?',
    answer:
      'By $25 or less, nothing. A payment that would take you further is declined, and that costs nothing either.',
  },
  {
    question: 'Is my money insured?',
    answer:
      "There's no money here to insure. Thistlebrook is invented for a template, so a real bank says who insures it in this spot.",
  },
  {
    question: 'Can I have paper checks?',
    answer: 'Yes. A book of 25 is $8, and stopping one is free.',
  },
];

export function Checking() {
  return (
    <>
      <Section>
        <Container>
          <Columns isVCentered>
            <Column sizeDesktop="6">
              <PageOpener
                icon="building-columns"
                eyebrow="Checking"
                title="Checking that costs nothing to keep"
                text="No monthly fee, no minimum balance, and no charge for going under zero. Every payment shows up as it happens."
              >
                <Buttons mb="0">
                  <Button as={Link} to="/sign-up" color="primary" size="medium">
                    Open an account
                  </Button>
                  <Button as={Link} to="/rates#fees" size="medium">
                    See every fee
                  </Button>
                </Buttons>
              </PageOpener>
            </Column>
            <Column sizeDesktop="5" offsetDesktop="1">
              <SectionBox
                icon="receipt"
                title="A week in checking"
                note="As the app shows it"
                flush
                pb="3"
              >
                {WEEK.map(({ icon, title, day, amount }) => (
                  <PaymentRow
                    key={title}
                    icon={icon}
                    title={title}
                    detail={day}
                    amount={money(amount, { sign: true })}
                    tone={amount > 0 ? 'success' : undefined}
                  />
                ))}
              </SectionBox>
            </Column>
          </Columns>
        </Container>
      </Section>

      <Band tone="muted" aria-labelledby="features-title">
        <SectionHead
          id="features-title"
          align="left"
          eyebrow="What you get"
          title="Everything a paycheck needs"
        />
        <FeatureGrid features={FEATURES} />
      </Band>

      <Section>
        <Container>
          <Columns>
            <Column sizeDesktop="5">
              <SectionBox
                icon="scale-balanced"
                title="What it costs"
                note="The whole list, not the highlights"
              >
                <Fees fees={FEES} />
              </SectionBox>
            </Column>
            <Column sizeDesktop="7">
              <Title as="h2" textSize="4">
                Questions about checking
              </Title>
              <Faq questions={QUESTIONS} />
              <Block mt="4">
                <Paragraph>
                  Something else?{' '}
                  <Link to="/help?topic=accounts">
                    See every answer about accounts
                  </Link>
                  .
                </Paragraph>
              </Block>
            </Column>
          </Columns>
        </Container>
      </Section>
    </>
  );
}
