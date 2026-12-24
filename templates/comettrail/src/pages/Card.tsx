import { useState } from 'react';
import { Link } from 'react-router';
import {
  Box,
  Button,
  Column,
  Columns,
  Flex,
  Icon,
  Paragraph,
  Slider,
  Span,
  Strong,
  Table,
  Tbody,
  Td,
  Th,
  Thead,
  Title,
  Tr,
} from '@allxsmith/bestax-bulma';
import { FeatureGrid } from '../blocks/feature-grid';
import { Figure, dollars, money } from '../blocks/fintech-kit';
import { SplitHero } from '../blocks/hero';
import { Band, SectionHead, SoftTag } from '../blocks/marketing-kit';
import { CardFace } from '../composites/CardFace';
import {
  CARDS,
  SPENDINGS,
  mostBack,
  yearBack,
  type Spend,
} from '../data/cards';

const WHAT = [
  {
    icon: 'coins',
    title: 'Back in the coin you pick',
    text: 'Any of the six invented coins, and you can change it whenever you like.',
  },
  {
    icon: 'snowflake',
    title: 'Frozen with one switch',
    text: 'Stop the card while you look down the back of the sofa, and start it again after.',
  },
  {
    icon: 'receipt',
    title: 'Every cashback listed',
    text: 'What you spent, the coins it brought and the day they came.',
  },
];

/** What the card does, and the three kinds side by side. */
export function Card() {
  return (
    <>
      <SplitHero
        eyebrow={
          <SoftTag icon="credit-card" isRounded>
            An invented card
          </SoftTag>
        }
        title="Spend dollars, get coins back"
        text="A demo card that spends demo dollars, and pays a share of each purchase back in the coin you choose."
        art={<CardFace />}
        actions={
          <>
            <Button as={Link} to="/card/apply" color="primary" size="medium">
              Apply for a card
            </Button>
            <Button as={Link} to="/card/compare" size="medium">
              Compare the three
            </Button>
          </>
        }
      />
      <Band aria-labelledby="what-title">
        <SectionHead id="what-title" title="What the card does" />
        <FeatureGrid features={WHAT} />
      </Band>
    </>
  );
}

const START = Object.fromEntries(
  SPENDINGS.map(({ id, start }) => [id, start])
) as Spend;

/** The three cards, worked out for what the visitor spends. */
export function CompareCards() {
  const [spend, setSpend] = useState(START);
  const best = mostBack(spend);
  return (
    <>
      <Band aria-labelledby="compare-title">
        <SoftTag icon="scale-balanced" isRounded>
          Compare
        </SoftTag>
        <Title as="h1" id="compare-title" textSize="2" mt="3" mb="2">
          Three cards, one kind of cashback
        </Title>
        <Paragraph mb="5">
          Each pays you back in the coin you pick. They differ in where, how
          much, and what they cost.
        </Paragraph>
        <Box p="5" mb="5">
          <Columns>
            {SPENDINGS.map(({ id, label }) => (
              <Column key={id}>
                <Flex justifyContent="space-between" gap="3">
                  <Span id={`spend-${id}`}>{label}</Span>
                  <Strong>{dollars(spend[id])}</Strong>
                </Flex>
                <Slider
                  aria-labelledby={`spend-${id}`}
                  min={0}
                  max={1000}
                  step={10}
                  color="primary"
                  value={spend[id]}
                  onChange={value => setSpend({ ...spend, [id]: value })}
                  getAriaValueText={value => `${dollars(value)} a month`}
                />
              </Column>
            ))}
          </Columns>
          <Paragraph textSize="7">
            What you spend in a month. Move them, and the cards below work out a
            year.
          </Paragraph>
        </Box>
        <Columns isDesktop>
          {CARDS.map(card => {
            const isBest = best.includes(card);
            return (
              <Column key={card.id} display="flex">
                <Box
                  role="article"
                  aria-labelledby={`${card.id}-name`}
                  p="5"
                  display="flex"
                  flexDirection="column"
                  style={{
                    width: '100%',
                    outline: isBest
                      ? '2px solid var(--bulma-primary)'
                      : undefined,
                  }}
                >
                  <CardFace card={card} />
                  <Flex
                    alignItems="center"
                    justifyContent="space-between"
                    flexWrap="wrap"
                    gap="2"
                    mt="5"
                  >
                    <Title as="h2" id={`${card.id}-name`} textSize="4" mb="0">
                      {card.name}
                    </Title>
                    {isBest && (
                      <SoftTag icon="trophy">
                        {best.length > 1 ? 'Joint most back' : 'Most back'}
                      </SoftTag>
                    )}
                  </Flex>
                  <Paragraph mt="1" mb="4" flexGrow="1">
                    {card.line}
                  </Paragraph>
                  <Columns isMobile mb="3">
                    <Column>
                      <Figure
                        label="A year, after fees"
                        value={money(yearBack(card, spend))}
                        size="4"
                      />
                    </Column>
                    <Column>
                      <Figure
                        label="Costs"
                        value={
                          card.monthly
                            ? `${dollars(card.monthly)} a month`
                            : 'Nothing'
                        }
                      />
                    </Column>
                  </Columns>
                  <Button
                    as={Link}
                    to={`/card/apply?card=${card.id}`}
                    color={isBest ? 'primary' : undefined}
                    isFullwidth
                  >
                    Apply for {card.name}
                  </Button>
                </Box>
              </Column>
            );
          })}
        </Columns>
      </Band>
      <Band tone="muted" aria-labelledby="side-title">
        <SectionHead id="side-title" title="Side by side" />
        <Box p="0">
          <Table
            isResponsive
            isFullwidth
            isNarrow
            textSizeMobile="7"
            aria-labelledby="side-title"
            mb="0"
          >
            <Thead>
              <Tr>
                <Th scope="col">Back on</Th>
                {CARDS.map(({ id, name }) => (
                  <Th key={id} scope="col" textAlign="right">
                    {name}
                  </Th>
                ))}
              </Tr>
            </Thead>
            <Tbody>
              {SPENDINGS.map(({ id, label }) => (
                <Tr key={id}>
                  <Th scope="row">{label}</Th>
                  {CARDS.map(card => (
                    <Td key={card.id} textAlign="right">
                      {card.back[id]}%
                    </Td>
                  ))}
                </Tr>
              ))}
              <Tr>
                <Th scope="row">Cost a year</Th>
                {CARDS.map(({ id, monthly }) => (
                  <Td key={id} textAlign="right">
                    {dollars(monthly * 12)}
                  </Td>
                ))}
              </Tr>
            </Tbody>
          </Table>
        </Box>
        <Paragraph textSize="7">
          <Icon name="flask" size="small" /> Three invented cards. Nobody can
          have one, and no rate here is an offer.
        </Paragraph>
      </Band>
    </>
  );
}
