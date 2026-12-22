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
import { SplitHero } from '../blocks/hero';
import { LiveToggle } from '../blocks/live-data';
import { Change, formatPrice, useQuote } from '../blocks/market-data';
import { Band, SectionHead, SoftTag } from '../blocks/marketing-kit';
import { CometCoin } from '../scenes/comet-coin';
import { CardFace } from '../composites/CardFace';
import { CoinMark } from '../composites/CoinMark';
import { MarketsTable } from '../composites/MarketsTable';
import { COINS, type Coin } from '../data/coins';

function Ticker({ coin }: { coin: Coin }) {
  const quote = useQuote(coin);
  return (
    <Flex alignItems="center" gap="2">
      <CoinMark coin={coin} size={28} />
      <Strong textSize="7">{coin.symbol}</Strong>
      <Span textSize="7">${formatPrice(coin, quote.price)}</Span>
      <Span textSize="7">
        <Change value={quote.change} />
      </Span>
    </Flex>
  );
}

export function Home() {
  return (
    <>
      <SplitHero
        eyebrow={
          <SoftTag icon="meteor" isRounded>
            Cashback in the coin you pick
          </SoftTag>
        }
        title="Trade invented coins on a real-feeling exchange."
        text="Live prices that tick on a timer, an order book, a candlestick chart and a card that pays you back in coins. None of it is money."
        actions={
          <Buttons>
            <Button as={Link} to="/sign-up" color="primary" size="medium">
              <Span>Get started</Span>
              <Icon name="arrow-right" />
            </Button>
            <Button as={Link} to="/#markets" size="medium">
              <Icon name="chart-line" />
              <Span>See the markets</Span>
            </Button>
          </Buttons>
        }
        art={
          // The scene keeps its own night sky in both color modes, so its
          // panel is dark in both.
          <Box bgColor="black-bis" p="0" mb="0" overflow="hidden">
            <CometCoin />
          </Box>
        }
      />

      <Section bgColor="scheme-main-bis" py="4">
        <Container>
          <Flex
            alignItems="center"
            justifyContent="space-between"
            flexWrap="wrap"
            columnGap="5"
            rowGap="3"
          >
            {COINS.slice(0, 5).map(coin => (
              <Ticker key={coin.symbol} coin={coin} />
            ))}
            <LiveToggle />
          </Flex>
        </Container>
      </Section>

      <Band id="markets" aria-labelledby="markets-title">
        <SectionHead
          id="markets-title"
          align="left"
          eyebrow="Markets"
          title="Today's invented markets"
        />
        <MarketsTable />
      </Band>

      <Section id="card" pt="0" aria-labelledby="card-title">
        <Container>
          <Box
            hasShadow={false}
            bgColor="primary"
            backgroundColorShade="light"
            p="6"
          >
            <Columns isVCentered>
              <Column sizeDesktop="5">
                <CardFace />
              </Column>
              <Column sizeDesktop="7">
                <Block pl="4">
                  <SoftTag icon="coins">The card</SoftTag>
                  <Title
                    as="h2"
                    id="card-title"
                    size="3"
                    mt="3"
                    mb="2"
                    textColor="primary"
                    colorShade="bold"
                  >
                    Spend demo dollars, earn 2% back in coins
                  </Title>
                  <Paragraph
                    mb="4"
                    textColor="primary"
                    colorShade="bold"
                  >
                    Pick the coin your cashback lands in, and freeze the card
                    with a switch when you can't find it.
                  </Paragraph>
                  <Button as={Link} to="/app/card" color="primary">
                    See it in the app
                  </Button>
                </Block>
              </Column>
            </Columns>
          </Box>
        </Container>
      </Section>
    </>
  );
}
