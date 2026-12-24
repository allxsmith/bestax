import { useState } from 'react';
import { Link } from 'react-router';
import {
  Block,
  Box,
  Button,
  Cell,
  Column,
  Columns,
  DescriptionList,
  Flex,
  Grid,
  Icon,
  Paragraph,
  RadioCard,
  Radios,
  Span,
  Title,
} from '@allxsmith/bestax-bulma';
import { AreaChart } from '@allxsmith/bestax-charts';
import { ChartPanel } from '../blocks/chart-panel';
import { Figure, PaymentRow, dollars, money } from '../blocks/fintech-kit';
import { SplitHero } from '../blocks/hero';
import { Band, Eyebrow, IconTile, SectionHead } from '../blocks/marketing-kit';
import { formatPrice } from '../blocks/market-data';
import { CardFace } from '../composites/CardFace';
import { ClosingCall } from '../composites/ClosingCall';
import { cardYear } from '../data/cardYear';
import { CARD, rewards } from '../data/seed';
import { FUNDS, INDEX, STOCKS, stockOf, writeShares } from '../data/stocks';

const COLORS = ['primary', 'info', 'warning'];
const TERMS = [
  ['Back on everything', `${CARD.rate}% in shares`],
  ['A year', '$0'],
  ['Spends from', 'Your demo dollars'],
  ['Selling the shares', 'Any time, no fee'],
  ["Can't find it", 'Freeze it with a switch'],
];
const back = (spent: number) => money((spent * CARD.rate) / 100);

/** What a purchase would buy of each company or fund. */
function Planter({ spent }: { spent: number }) {
  const [pick, setPick] = useState(INDEX.symbol);
  const stock = stockOf(pick) ?? INDEX;
  const sliver = writeShares((spent * CARD.rate) / 100 / stock.price);
  return (
    <Band tone="muted" aria-labelledby="pick-title">
      <SectionHead
        id="pick-title"
        align="left"
        title="What would you plant?"
        text="Any company or fund listed here. In the app, a new pick counts from the next purchase on."
      />
      <Paragraph mb="4" role="status">
        At a mock price of {`$${formatPrice(stock, stock.price)}`}, that{' '}
        {money(spent)} shop would plant {sliver} {stock.symbol}.
      </Paragraph>
      <Radios
        aria-label="What to plant"
        name="plant"
        value={pick}
        onChange={setPick}
      >
        <Block flexGrow="1" mb="0">
          <Grid
            isFixed
            fixedColsMobile={1}
            fixedCols={2}
            fixedColsDesktop={4}
            gap={4}
          >
            {[INDEX, ...STOCKS].map(({ symbol, name, sector }) => (
              <RadioCard
                key={symbol}
                value={symbol}
                title={name}
                description={`${symbol} · ${sector}`}
              />
            ))}
            <Box
              hasShadow={false}
              p="4"
              mb="0"
              bgColor="inherit"
              display="flex"
              flexDirection="column"
              justifyContent="center"
            >
              <Link to="/funds">Or a fund</Link>
              <Paragraph textSize="7">
                {FUNDS.length - 1} more, from bonds to energy.
              </Paragraph>
            </Box>
          </Grid>
        </Block>
      </Radios>
    </Band>
  );
}

/** The card, for a visitor: what it gives back, and what that adds up to. */
export function PublicCard() {
  const year = cardYear();
  const planted = rewards();
  const [shop] = planted;
  const coffee = planted[planted.length - 1];
  const steps = [
    [
      'cart-shopping',
      'You buy something',
      `${money(shop.spent)} at ${shop.title}, from your demo dollars.`,
    ],
    [
      'percent',
      `${CARD.rate}% is set aside`,
      `That's ${back(shop.spent)}. No minimum, no points, nothing to claim.`,
    ],
    [
      'seedling',
      'It buys a share, or some of one',
      `The same day, ${writeShares(shop.shares)} of the ${INDEX.name}, beside your other holdings.`,
    ],
  ];
  return (
    <>
      <SplitHero
        eyebrow={<Eyebrow icon="seedling">The Oakfurrow card</Eyebrow>}
        title="Buy a coffee. Plant a sliver of a share."
        text={`${CARD.rate}% of every purchase buys shares in a company or fund you pick, the day the purchase posts.`}
        actions={
          <>
            <Button as={Link} to="/sign-up" color="primary" size="medium">
              <Span>Open an account</Span>
              <Icon name="arrow-right" />
            </Button>
            <Button as={Link} to="/app/card" size="medium">
              See it in the app
            </Button>
          </>
        }
        art={
          <Box
            hasShadow={false}
            bgColor="primary"
            backgroundColorShade="soft"
            p="4"
            mb="0"
          >
            <CardFace />
            <Box p="0" mt="4" mb="0">
              <PaymentRow
                icon="mug-hot"
                title={coffee.title}
                detail={`${coffee.when} · ${money(coffee.spent)}`}
                amount={
                  // On two lines, which the narrowest phone has room for.
                  <Block mb="0" textAlign="right">
                    +{coffee.shares}
                    <br />
                    {coffee.symbol}
                  </Block>
                }
                tone="success"
              />
            </Box>
          </Box>
        }
      />

      <Band tone="muted" aria-labelledby="steps-title">
        <SectionHead
          id="steps-title"
          align="left"
          title="From the register to your portfolio"
        />
        <Grid isFixed fixedCols={1} fixedColsDesktop={3} gap={5}>
          {steps.map(([icon, title, text], at) => (
            <Cell key={title}>
              <Box fullHeight>
                <Flex justifyContent="space-between" alignItems="center" mb="4">
                  <IconTile name={icon} />
                  <Span textSize="3" textWeight="bold" textColor="grey">
                    {at + 1}
                  </Span>
                </Flex>
                <Title as="h3" textSize="5" mb="1">
                  {title}
                </Title>
                <Paragraph>{text}</Paragraph>
              </Box>
            </Cell>
          ))}
        </Grid>
      </Band>

      <Band aria-labelledby="year-title">
        <Columns isDesktop isVCentered gap="6">
          <Column sizeDesktop="4">
            <SectionHead
              id="year-title"
              align="left"
              eyebrow="A demo year"
              title="Small amounts, all year"
            />
            <Paragraph mb="5">
              What Priya&apos;s card set aside for shares, month by month. She
              started with the index, moved to{' '}
              {stockOf(year.picks[1].symbol)?.name} in {year.picks[1].since} and
              to {stockOf(year.picks[2].symbol)?.name} in {year.picks[2].since}.
            </Paragraph>
            <Flex flexWrap="wrap" gap="6">
              <Figure label="Spent" value={dollars(year.spent)} size="3" />
              <Figure label="Planted" value={money(year.planted)} size="3" />
            </Flex>
          </Column>
          <Column sizeDesktop="8">
            <ChartPanel
              icon="chart-area"
              title="Planted so far"
              note="Dollars put in, not what the shares are worth now"
            >
              <AreaChart
                label="Dollars planted in each pick, month by month"
                type="stacked"
                data={year.growth}
                dataKey="month"
                series={year.picks.map(({ symbol }, at) => ({
                  name: symbol,
                  label: symbol,
                  color: COLORS[at],
                }))}
                height={300}
                grid="horizontal"
                hasDots={false}
                hasLegend
                valueFormatter={value => money(value)}
                xAxisProps={{ tickFormatter: month => month.slice(0, 3) }}
                yAxisProps={{ width: 64 }}
              />
            </ChartPanel>
          </Column>
        </Columns>
      </Band>

      <Planter spent={shop.spent} />

      <Band aria-labelledby="terms-title">
        <Columns isDesktop gap="6">
          <Column sizeDesktop="4">
            <SectionHead
              id="terms-title"
              align="left"
              title="The terms, on one screen"
              text="Demo terms for a demo card. Not an offer."
            />
          </Column>
          <Column sizeDesktop="8">
            <Box>
              <DescriptionList hasDividers>
                {TERMS.map(([label, value]) => (
                  <DescriptionList.Item
                    key={label}
                    label={label}
                    value={value}
                  />
                ))}
              </DescriptionList>
            </Box>
          </Column>
        </Columns>
      </Band>

      <ClosingCall
        title="Start with a coffee"
        text="The card comes with every demo account. It's never a real card."
      >
        <Button as={Link} to="/sign-up" color="primary" size="medium">
          Open an account
        </Button>
      </ClosingCall>
    </>
  );
}
