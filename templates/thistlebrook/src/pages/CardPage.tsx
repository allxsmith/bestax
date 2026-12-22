import { useState } from 'react';
import { Link } from 'react-router';
import {
  Block,
  Box,
  Breadcrumb,
  Button,
  Buttons,
  Column,
  Columns,
  Container,
  DescriptionList,
  Flex,
  Icon,
  Paragraph,
  Section,
  SegmentedControl,
  Span,
  Table,
  Tbody,
  Td,
  Th,
  Thead,
  Title,
  Tr,
} from '@allxsmith/bestax-bulma';
import { AskUs, Faq } from '../blocks/faq';
import { StatusTag, Figure, dollars } from '../blocks/fintech-kit';
import { Band, SectionHead, SoftTag } from '../blocks/marketing-kit';
import { SectionBox } from '../blocks/section-box';
import { CARD_DESIGN_NAMES, type CardDesign } from '../scenes/card-art';
import { CardFace } from '../composites/CardFace';
import { RewardsCalculator } from '../composites/RewardsCalculator';
import { LINEUP, TERMS } from '../data/seed';

const DESIGNS: CardDesign[] = ['night', 'dawn', 'fern', 'glacier'];

const QUESTIONS = [
  {
    question: 'When can I use the card?',
    answer:
      "Right away: a virtual card is ready in the app the moment you're approved, behind a quick check that it's you. The plastic one follows in the mail.",
  },
  {
    question: 'How do I redeem cash back?',
    answer:
      'On the Rewards page, as a credit against your statement, as cash into savings, or as a gift card. It takes effect right away.',
  },
  {
    question: "Can I set limits for someone else's card?",
    answer:
      'Yes. Each card on the account has its own monthly limit, its own cap per purchase and its own list of what it works for.',
  },
  {
    question: 'What happens if I lose it?',
    answer:
      'Freeze it in a tap while you look. If it stays lost, replace it: the old number stops working at once and a new card is on its way.',
  },
  {
    question: 'Is any of this real?',
    answer:
      "No. Thistlebrook is invented, the rates are made up, and the application makes its decision from the income you type, with no credit check and no one's file.",
  },
];

const ROWS: [string, (card: (typeof LINEUP)[number]) => string][] = [
  ['Rewards', card => card.rewards],
  ['Annual fee', card => dollars(card.fee)],
  ['Foreign fees', card => card.foreign],
  ['Best for', card => card.best],
  ['Demo APR', card => card.apr],
];

function Apply({ card }: { card: (typeof LINEUP)[number] }) {
  return (
    <Button
      as={Link}
      to="/apply"
      size="small"
      color={card.popular ? 'primary' : undefined}
      aria-label={`Apply for the ${card.name}`}
    >
      Apply
    </Button>
  );
}

export function CardPage() {
  const [design, setDesign] = useState<CardDesign>('night');
  return (
    <>
      <Section>
        <Container>
          <Breadcrumb separator="arrow" aria-label="Breadcrumb" mb="4">
            <li>
              <Link to="/#cards">Cards</Link>
            </li>
            <li className="is-active">
              <Link to="/card" aria-current="page">
                Everyday card
              </Link>
            </li>
          </Breadcrumb>
          <Columns isVCentered>
            <Column sizeDesktop="6">
              <Flex gap="2" mb="3" flexWrap="wrap">
                <SoftTag icon="coins">Cash back</SoftTag>
                <SoftTag icon="check" color="success">
                  No annual fee
                </SoftTag>
              </Flex>
              <Title as="h1" textSize="1" textSizeMobile="2">
                The Everyday card
              </Title>
              <Paragraph textSize="5" textColor="grey" mb="5">
                2% back on everything, 3% at grocery stores, and every control
                in the app from the day you&apos;re approved.
              </Paragraph>
              <Flex gap="3" flexWrap="wrap" mb="5">
                {[
                  ['2%', 'back on everything'],
                  ['$0', 'annual fee'],
                  ['21.49%', 'demo APR'],
                ].map(([value, label]) => (
                  <Box
                    key={label}
                    hasShadow={false}
                    bgColor="scheme-main-bis"
                    p="4"
                    mb="0"
                  >
                    <Figure label={label} value={value} size="4" />
                  </Box>
                ))}
              </Flex>
              <Buttons mb="2">
                <Button as={Link} to="/apply" color="primary" size="medium">
                  Apply now
                </Button>
                <Button as={Link} to="/apply" size="medium">
                  <Icon name="circle-check" />
                  <Span>See the steps first</Span>
                </Button>
              </Buttons>
              <Paragraph textSize="7" textColor="grey">
                <Icon name="flask" size="small" /> A demo: there&apos;s no
                credit check and no score to affect.
              </Paragraph>
            </Column>
            <Column sizeDesktop="5" offsetDesktop="1">
              <CardFace design={design} />
              <Block mt="4" textAlign="centered">
                <SegmentedControl
                  aria-label="Card design"
                  size="small"
                  isCentered
                  value={design}
                  onChange={value => setDesign(value as CardDesign)}
                >
                  {DESIGNS.map(name => (
                    <SegmentedControl.Segment key={name} value={name}>
                      {CARD_DESIGN_NAMES[name]}
                    </SegmentedControl.Segment>
                  ))}
                </SegmentedControl>
                <Paragraph textSize="7" textColor="grey" mt="2">
                  Pick a design when you apply
                </Paragraph>
              </Block>
            </Column>
          </Columns>
        </Container>
      </Section>

      <Band tone="muted" aria-labelledby="earn-title">
        <Title as="h2" id="earn-title" visibility="sr-only">
          What the card earns, and what it costs
        </Title>
        <Columns>
          <Column sizeDesktop="6">
            <RewardsCalculator />
          </Column>
          <Column sizeDesktop="6">
            <SectionBox
              title="Rates and fees"
              level="h3"
              actions={
                <StatusTag color="warning" icon="flask">
                  Demo terms
                </StatusTag>
              }
              style={{ height: '100%' }}
            >
              <DescriptionList hasDividers>
                {TERMS.map(([label, value]) => (
                  <DescriptionList.Item
                    key={label}
                    label={label}
                    value={value}
                  />
                ))}
              </DescriptionList>
              <Paragraph textSize="7" textColor="grey" mt="3">
                Invented for the demo. No real terms apply, and the card
                can&apos;t be used anywhere.
              </Paragraph>
            </SectionBox>
          </Column>
        </Columns>
      </Band>

      <Band id="compare" aria-labelledby="compare-title">
        <SectionHead
          id="compare-title"
          align="left"
          eyebrow="Compare"
          title="Which card fits"
        />
        {/* A phone has no room for the columns, so each card gets a box. */}
        {LINEUP.map(card => (
          <Box key={card.id} displayTablet="none" mb="4">
            <Title as="h3" textSize="5" mb="3">
              {card.name}
            </Title>
            <DescriptionList hasDividers>
              {ROWS.map(([label, cell]) => (
                <DescriptionList.Item
                  key={label}
                  label={label}
                  value={cell(card)}
                />
              ))}
            </DescriptionList>
            <Block mt="4">
              <Apply card={card} />
            </Block>
          </Box>
        ))}
        <Box p="0" mb="0" overflow="hidden" displayMobile="none">
          <Table
            isResponsive
            aria-label="The cards compared"
            isFullwidth
            mb="0"
          >
            <Thead>
              <Tr>
                <Td />
                {LINEUP.map(card => (
                  <Th key={card.id} scope="col" p="4">
                    {/* A small card over each column's name, at a fixed
                          width no helper gives. */}
                    <Block mb="2" style={{ width: '6rem' }}>
                      <CardFace
                        design={card.design}
                        product={card.name}
                        still
                        label=""
                        aria-hidden="true"
                      />
                    </Block>
                    {card.name}
                  </Th>
                ))}
              </Tr>
            </Thead>
            <Tbody>
              {ROWS.map(([label, cell]) => (
                <Tr key={label}>
                  <Th scope="row" p="4">
                    <Span textWeight="normal" textColor="grey">
                      {label}
                    </Span>
                  </Th>
                  {LINEUP.map(card => (
                    <Td key={card.id} p="4">
                      {cell(card)}
                    </Td>
                  ))}
                </Tr>
              ))}
              <Tr>
                <Td />
                {LINEUP.map(card => (
                  <Td key={card.id} p="4">
                    <Apply card={card} />
                  </Td>
                ))}
              </Tr>
            </Tbody>
          </Table>
        </Box>
        <Paragraph textSize="7" textColor="grey" mt="3">
          The demo&apos;s application is for the Everyday card, whichever you
          pick here.
        </Paragraph>
      </Band>

      <Band id="questions" tone="muted" aria-labelledby="questions-title">
        <Faq
          questions={QUESTIONS}
          head={
            <Title as="h2" id="questions-title" textSize="2">
              Questions about the card
            </Title>
          }
          aside={
            <AskUs icon="life-ring" title="Still wondering?">
              The app&apos;s own pages show every control at work. Sign in with
              the demo account and try them.
              <Buttons mt="3">
                <Button as={Link} to="/sign-in" size="small">
                  Sign in to the demo
                </Button>
              </Buttons>
            </AskUs>
          }
        />
      </Band>
    </>
  );
}
