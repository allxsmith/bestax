import { Link } from 'react-router';
import {
  Block,
  Box,
  Button,
  Buttons,
  Column,
  Columns,
  Container,
  Flex,
  Icon,
  Paragraph,
  Section,
  Span,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import { Sparkline } from '../blocks/chart-panel';
import { useColorMode } from '../blocks/color-scheme';
import { SplitHero } from '../blocks/hero';
import { LiveToggle } from '../blocks/live-data';
import {
  Change,
  formatPrice,
  useCandles,
  useQuote,
} from '../blocks/market-data';
import { Band, IconTile, SectionHead, SoftTag } from '../blocks/marketing-kit';
import { SaplingOnAChart } from '../scenes/sapling-on-a-chart';
import { CardFace } from '../composites/CardFace';
import { LISTED, type Stock } from '../data/stocks';

function QuoteTile({ stock }: { stock: Stock }) {
  const quote = useQuote(stock);
  const day = useCandles(stock).map(({ close }) => close);
  return (
    <Box style={{ height: '100%' }}>
      <Flex justifyContent="space-between" gap="3">
        <Block mb="0">
          <Strong>{stock.symbol}</Strong>
          <Paragraph textSize="7" textColor="grey">
            {stock.name}
          </Paragraph>
        </Block>
        <Change value={quote.change} />
      </Flex>
      <Title as="p" size="4" mt="2" mb="2">
        ${formatPrice(stock, quote.price)}
      </Title>
      <Sparkline
        label={`${stock.name}, today`}
        values={day}
        color={quote.change >= 0 ? 'success' : 'danger'}
      />
    </Box>
  );
}

const PLANTS = [
  ['seedling', 'Rewards go into the demo index, or any company you pick'],
  ['snowflake', 'Freeze the card with a switch, and thaw it the same way'],
  ['chart-pie', 'What each purchase planted, beside your portfolio'],
];

export function Home() {
  const { scheme } = useColorMode();
  return (
    <>
      <SplitHero
        eyebrow={
          <SoftTag icon="seedling" isRounded>
            Rewards that invest themselves
          </SoftTag>
        }
        title="Invest in invented companies from a single demo dollar."
        text="Shares on mock prices, a portfolio that moves on a timer, and a card whose rewards buy shares. None of it is money."
        actions={
          <Buttons>
            <Button as={Link} to="/sign-up" color="primary" size="medium">
              <Span>Open an account</Span>
              <Icon name="arrow-right" />
            </Button>
            <Button as={Link} to="/#stocks" size="medium">
              See the stocks
            </Button>
          </Buttons>
        }
        art={
          <Box p="0" mb="0" overflow="hidden">
            <SaplingOnAChart palette={scheme === 'dark' ? 'night' : 'day'} />
          </Box>
        }
      />

      <Band id="stocks" tone="soft" aria-labelledby="stocks-title">
        <Flex
          alignItems="flex-end"
          justifyContent="space-between"
          flexWrap="wrap"
          gap="4"
          mb="5"
        >
          <Block mb="0">
            <Title as="h2" id="stocks-title" textSize="3" mb="0">
              Today, on an invented market
            </Title>
          </Block>
          <LiveToggle />
        </Flex>
        <Columns isMultiline>
          {LISTED.slice(0, 4).map(stock => (
            <Column
              key={stock.symbol}
              sizeTablet="half"
              sizeDesktop="one-quarter"
            >
              <QuoteTile stock={stock} />
            </Column>
          ))}
        </Columns>
        <Buttons>
          <Button as={Link} to="/stocks">
            Every stock
          </Button>
          <Button as={Link} to="/funds">
            Every fund
          </Button>
        </Buttons>
      </Band>

      <Section id="card" aria-labelledby="card-title">
        <Container>
          <Columns isVCentered>
            <Column sizeDesktop="7">
              <SectionHead
                id="card-title"
                align="left"
                eyebrow="The card"
                title="Every purchase plants a share"
                text="1.5% back on everything, in shares of whatever you pick, the day a purchase posts."
              />
              {PLANTS.map(([icon, line]) => (
                <Flex key={icon} alignItems="center" gap="3" mb="3">
                  <IconTile name={icon} />
                  <Span>{line}</Span>
                </Flex>
              ))}
              <Button as={Link} to="/card" color="primary" mt="4">
                How the card works
              </Button>
            </Column>
            <Column sizeDesktop="5">
              <CardFace />
            </Column>
          </Columns>
        </Container>
      </Section>
    </>
  );
}
