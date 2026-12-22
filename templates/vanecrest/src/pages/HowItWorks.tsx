import type { ReactNode } from 'react';
import { Link as RouterLink } from 'react-router';
import {
  Block,
  Box,
  Button,
  Column,
  Columns,
  Container,
  Flex,
  Grid,
  Icon,
  Link,
  Paragraph,
  Progress,
  Section,
  SubTitle,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import { useAccount, useChances } from '../account.ts';
import { CallToAction } from '../blocks/call-to-action';
import { Faq, type Question } from '../blocks/faq';
import { SplitHero } from '../blocks/hero';
import { DemoTag, StatusTag } from '../blocks/fintech-kit';
import { useLive } from '../blocks/live-data';
import { IconTile } from '../blocks/marketing-kit';
import { MarketLink } from '../composites/MarketCard.tsx';
import { count, play, price } from '../composites/format.ts';
import { TopicTile, YesNo, marketPath } from '../composites/marks.tsx';
import { bookOf, buying, costs } from '../data/engine.ts';
import { marketOf } from '../data/markets.ts';
import { Weathervane } from '../scenes/weathervane';

const STEPS = [
  {
    icon: 'magnifying-glass',
    title: 'Pick a question',
    text: 'Every market asks about an invented town, team or thing, and has a date it closes.',
  },
  {
    icon: 'hand-pointer',
    title: 'Buy Yes or No',
    text: 'A share costs from 1¢ to 99¢. The price is what traders think the chance is.',
  },
  {
    icon: 'chart-line',
    title: 'Watch it move',
    text: 'Prices change as people trade. Sell any time before the market closes.',
  },
  {
    icon: 'coins',
    title: 'Get paid if right',
    text: 'When it resolves, each share on the right side pays $1 of play money.',
  },
];

const RESOLVE = [
  {
    icon: 'scale-balanced',
    title: 'Rules up front',
    text: 'Every market says exactly what makes it Yes, in writing, before anyone trades.',
  },
  {
    icon: 'magnifying-glass-chart',
    title: 'A named source',
    text: 'One source decides each market: a station log, a match report, a town record.',
  },
  {
    icon: 'hourglass-half',
    title: 'Time to challenge',
    text: 'A proposed result waits two hours, so anyone can dispute it before the payout.',
  },
];

const QUESTIONS: Question[] = [
  {
    question: 'Is any of this real money?',
    answer:
      "No. Vanecrest is a demo. Your balance is play money, it can't be bought or cashed out, and every market, place and trader is invented.",
  },
  {
    question: 'Can I deposit or withdraw?',
    answer:
      'No. You start with $1,000.00 of play money, and there is no way to add to it or take it out, other than by trading.',
  },
  {
    question: 'Who are the other traders?',
    answer:
      'Nobody. The demo makes up their names, their trades and their comments, and moves the prices itself.',
  },
  {
    question: 'What happens if a market is cancelled?',
    answer: 'Every share in it is refunded at what it cost.',
  },
  {
    question: 'How do I start over?',
    answer: (
      <>
        Your <RouterLink to="/portfolio">portfolio</RouterLink> has a button
        that puts you back to $1,000.00 with nothing held.
      </>
    ),
  },
];

const SNOW = marketOf('port-wrenna-snow')!;

/** Ten dollars spent on a real market, at its price now. */
function Example() {
  const { tick } = useLive();
  const [chance] = useChances(SNOW);
  const fill = buying(bookOf(SNOW.outcomes[0], chance, tick), 1000);
  const pays = fill.shares * 100;
  const facts: [string, string, string?][] = [
    ['You spend', play(fill.cents)],
    ['You get', count(fill.shares), 'Yes shares'],
    ['If Yes', play(pays)],
  ];
  return (
    <Columns isVCentered gap="6">
      <Column>
        <Title as="h2" textSize="3" textWeight="bold">
          Reading a price
        </Title>
        <Paragraph textSize="5" mb="4">
          Yes at {price(costs(chance, 'yes'))} means traders put the chance at
          about {chance}%. Spend up to $10 on Yes and you get{' '}
          {count(fill.shares)} shares, which pay {play(pays)} if it happens and
          nothing if it doesn't.
        </Paragraph>
        <Paragraph>
          Yes and No add up to about a dollar. The cent over is the spread
          between buyers and sellers.
        </Paragraph>
      </Column>
      <Column>
        <Box>
          <Flex gap="1.5" mb="5">
            <TopicTile market={SNOW} />
            <Block mb="0" textWeight="semibold">
              <MarketLink market={SNOW} />
            </Block>
          </Flex>
          <Progress
            value={chance}
            max={100}
            color="success"
            size="large"
            mb="2"
            aria-label="Chance of Yes"
          />
          <Flex justifyContent="space-between" mb="4">
            <StatusTag color="success">Yes {chance}%</StatusTag>
            <StatusTag color="danger">No {100 - chance}%</StatusTag>
          </Flex>
          <Grid isFixed fixedCols={3} gap={1.5} mb="4">
            {facts.map(([label, figure, unit]) => (
              <Block
                key={label}
                mb="0"
                p="3"
                radius="large"
                style={{ background: 'var(--bulma-scheme-main-bis)' }}
                textAlign="centered"
              >
                <Paragraph textSize="7" textColor="grey">
                  {label}
                </Paragraph>
                <Paragraph textSize="5" textWeight="bold">
                  {figure}
                </Paragraph>
                {unit && (
                  <Paragraph textSize="7" textColor="grey">
                    {unit}
                  </Paragraph>
                )}
              </Block>
            ))}
          </Grid>
          <YesNo
            chance={chance}
            about={SNOW.title}
            to={side => marketPath(SNOW, { side })}
          />
        </Box>
      </Column>
    </Columns>
  );
}

const Head = ({ title, text }: { title: string; text?: ReactNode }) => (
  <>
    <Title as="h2" textSize="3" textWeight="bold" isSpaced={!!text}>
      {title}
    </Title>
    {text && (
      <SubTitle as="p" textSize="5">
        {text}
      </SubTitle>
    )}
  </>
);

export function HowItWorks() {
  const account = useAccount();
  return (
    <>
      <SplitHero
        eyebrow={<DemoTag />}
        title="Put a price on what happens next."
        text="Buy Yes or No on questions about invented towns, teams and festivals. The price is the crowd's guess at the chance, and a right call pays $1 a share. All of it in play money."
        actions={
          <>
            <Button as={RouterLink} to="/" color="primary" size="medium">
              <Icon name="chart-simple" />
              <span>Browse markets</span>
            </Button>
            {!account && (
              <Button as={RouterLink} to="/sign-up" size="medium">
                Sign up for $1,000 to play with
              </Button>
            )}
          </>
        }
        art={
          <Weathervane style={{ borderRadius: 'var(--bulma-radius-large)' }} />
        }
      />
      <Section id="steps">
        <Container>
          <Head
            title="How it works"
            text="Four steps from a question to a payout."
          />
          <Grid
            role="list"
            isFixed
            fixedCols={1}
            fixedColsTablet={2}
            fixedColsDesktop={4}
            gap={2.5}
          >
            {STEPS.map(({ icon, title, text }, at) => (
              <Block key={title} role="listitem" mb="0">
                <Flex alignItems="center" gap="1.5" mb="3">
                  <Tag
                    color="primary"
                    size="medium"
                    isRounded
                    textWeight="bold"
                    aria-hidden
                  >
                    {at + 1}
                  </Tag>
                  <Title as="h3" textSize="5">
                    {title}
                  </Title>
                  <Icon
                    name={icon}
                    textColor="primary"
                    colorShade="on-scheme"
                    ml="auto"
                  />
                </Flex>
                <Paragraph>{text}</Paragraph>
              </Block>
            ))}
          </Grid>
        </Container>
      </Section>
      <Section bgColor="scheme-main">
        <Container>
          <Example />
        </Container>
      </Section>
      <Section id="resolve">
        <Container>
          <Head title="How a market resolves" />
          <Columns>
            {RESOLVE.map(({ icon, title, text }) => (
              <Column key={title}>
                <Box style={{ height: '100%' }}>
                  <IconTile name={icon} />
                  <Title as="h3" textSize="5" mt="4" mb="2">
                    {title}
                  </Title>
                  <Paragraph>{text}</Paragraph>
                </Box>
              </Column>
            ))}
          </Columns>
        </Container>
      </Section>
      <Section bgColor="scheme-main" id="questions">
        <Container>
          <Faq
            questions={QUESTIONS}
            head={
              <Head
                title="Questions"
                text={
                  <>
                    Still curious? Each market's{' '}
                    <Link as={RouterLink} to={`${marketPath(SNOW)}#rules`}>
                      rules
                    </Link>{' '}
                    cover the details.
                  </>
                }
              />
            }
          />
        </Container>
      </Section>
      {!account && (
        <Section>
          <Container>
            <CallToAction
              title="Start with $1,000 in play money"
              text="Sign up with a passkey in a few seconds. Nothing to pay, nothing to win, everything to try."
              actions={
                <Button as={RouterLink} to="/sign-up" size="medium">
                  Sign up
                </Button>
              }
            />
          </Container>
        </Section>
      )}
    </>
  );
}
