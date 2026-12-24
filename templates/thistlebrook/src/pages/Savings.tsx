import { Link } from 'react-router';
import {
  Block,
  Box,
  Button,
  Column,
  Columns,
  Container,
  Flex,
  Icon,
  Paragraph,
  Section,
  Span,
  Title,
} from '@allxsmith/bestax-bulma';
import { StatusTag } from '../blocks/fintech-kit';
import { Band, SectionHead } from '../blocks/marketing-kit';
import { PageOpener } from '../composites/PageOpener';
import { SavingsCalculator } from '../composites/SavingsCalculator';
import { CERTIFICATE_APY, SAVINGS_APY, percent } from '../data/rates';

const WAYS = [
  {
    name: 'Savings',
    rate: SAVINGS_APY,
    note: 'APY, and it can change',
    points: [
      'Take money out on any day',
      'No minimum',
      'Cash back from the card can go straight in',
    ],
    to: '/sign-up',
    action: 'Open savings',
  },
  {
    name: '12-month certificate',
    rate: CERTIFICATE_APY,
    note: 'APY, fixed for the whole term',
    points: [
      'The rate stays put, whatever rates do',
      'From $500',
      "Take it out early for 90 days' interest",
    ],
    to: '/rates#paid',
    action: 'See every term',
  },
];

export function Savings() {
  return (
    <>
      <Section>
        <Container>
          <PageOpener
            icon="piggy-bank"
            eyebrow="Savings"
            title={`${percent(SAVINGS_APY)} on every dollar, from the first one`}
            text="Interest is worked out daily and paid monthly. No tiers to climb, and no teaser rate that runs out in spring."
            tag={
              <StatusTag color="warning" icon="flask">
                Demo rate
              </StatusTag>
            }
          />
          <SavingsCalculator />
        </Container>
      </Section>
      <Band tone="muted" aria-labelledby="ways-title">
        <SectionHead
          id="ways-title"
          align="left"
          eyebrow="Two ways to save"
          title="Keep it handy, or lock in a rate"
        />
        <Columns>
          {WAYS.map(({ name, rate, note, points, to, action }, at) => (
            <Column key={name} sizeTablet="half">
              <Box
                p="5"
                mb="0"
                style={{ height: '100%' }}
                display="flex"
                flexDirection="column"
              >
                <Title as="h3" textSize="5" mb="1">
                  {name}
                </Title>
                <Paragraph textSize="2" textWeight="bold">
                  {percent(rate)}
                </Paragraph>
                <Paragraph textSize="7" textColor="grey" mb="4">
                  {note}
                </Paragraph>
                <Block flexGrow="1">
                  {points.map(point => (
                    <Flex key={point} gap="2" mb="2">
                      <Icon name="check" size="small" textColor="success" />
                      <Span>{point}</Span>
                    </Flex>
                  ))}
                </Block>
                <Block>
                  <Button
                    as={Link}
                    to={to}
                    color={at === 0 ? 'primary' : undefined}
                  >
                    {action}
                  </Button>
                </Block>
              </Box>
            </Column>
          ))}
        </Columns>
      </Band>
    </>
  );
}
