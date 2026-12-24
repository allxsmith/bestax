import { useState } from 'react';
import { Link } from 'react-router';
import {
  Block,
  Box,
  Button,
  Buttons,
  Cell,
  Column,
  Columns,
  Container,
  DescriptionList,
  Field,
  Flex,
  Grid,
  Paragraph,
  Section,
  SegmentedControl,
  Select,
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
import { BarChart } from '@allxsmith/bestax-charts';
import { CARDS } from '../data/cards';
import { CallToAction } from '../blocks/call-to-action';
import { ChartPanel } from '../blocks/chart-panel';
import { Faq } from '../blocks/faq';
import { Figure, dollars, money } from '../blocks/fintech-kit';
import { SplitHero } from '../blocks/hero';
import { LiveToggle } from '../blocks/live-data';
import { formatPrice, useQuote } from '../blocks/market-data';
import { Band, SectionHead, SoftTag } from '../blocks/marketing-kit';
import { SectionBox } from '../blocks/section-box';
import { COINS, FEE, coinOf } from '../data/coins';
import { FEE_TEXT, buying, selling } from '../data/costs';
import { SEND_FEE_TEXT } from '../data/moves';
import { lastMonths } from '../data/days';

const LISTS = [
  {
    icon: 'right-left',
    title: 'Trading',
    fees: [
      ['Market order', FEE_TEXT],
      ['Limit order, once it fills', FEE_TEXT],
      ['Limit order, while it waits', 'Free'],
      ['Canceling an order', 'Free'],
    ],
  },
  {
    icon: 'wallet',
    title: 'In and out',
    fees: [
      ['Depositing', 'Free'],
      ['Withdrawing demo dollars', 'Free'],
      ['Sending coins out', SEND_FEE_TEXT],
      ['Keeping coins here', 'Free'],
    ],
  },
  {
    icon: 'credit-card',
    title: 'Account and card',
    fees: [
      ['Having an account', 'Free'],
      ...CARDS.map(({ name, monthly }) => [
        `Having the ${name.replace(/ card$/, '')} card`,
        monthly ? `$${monthly}\u00a0a\u00a0month` : 'Free',
      ]),
      ['Freezing or replacing it', 'Free'],
      ['Changing your cashback coin', 'Free'],
    ],
  },
];

const QUESTIONS = [
  {
    question: 'When is the fee taken?',
    answer:
      'When the order fills. An order that waits, or one you cancel, costs nothing.',
  },
  {
    question: 'Is the price I see the price I get?',
    answer:
      'A market order fills at the price on the page when you place it. A limit order fills at your price once the market gets there, or right away at the market if it is there already.',
  },
  {
    question: 'Do bigger trades pay less?',
    answer: `No. It's ${FEE_TEXT} on ten demo dollars and ${FEE_TEXT} on ten thousand.`,
  },
  {
    question: 'Is any of this real?',
    answer:
      'No. Comettrail is invented for a template, so there are no coins to buy and no fee to pay.',
  },
];

/** What trading costs, a sum to try, and every fee there is. */
export function Fees() {
  return (
    <>
      <SplitHero
        eyebrow={
          <SoftTag icon="percent" isRounded>
            Fees
          </SoftTag>
        }
        title={`One fee on every trade: ${FEE_TEXT}.`}
        text="The same to buy or to sell, at any size, in every coin. You see it in the ticket before you place the order."
        footnote={
          <Flex gap="6" flexWrap="wrap">
            <Figure label="Trade" value={FEE_TEXT} size="4" />
            <Figure label="Cancel" value="$0" size="4" />
            <Figure label="Account" value="$0" size="4" />
          </Flex>
        }
        art={<Cost />}
      />

      <Band tone="muted" aria-labelledby="every-fee">
        <SectionHead
          id="every-fee"
          align="left"
          eyebrow="All of them"
          title="Every fee, in one place"
          text="If it isn't in these lists, there isn't one."
        />
        <Columns isDesktop>
          {LISTS.map(({ icon, title, fees }) => (
            <Column key={title}>
              <SectionBox icon={icon} title={title} level="h3" flush pb="3">
                <Table isFullwidth aria-label={`${title} fees`} mb="0">
                  <Thead>
                    <Tr>
                      <Th scope="col">What</Th>
                      <Th scope="col" textAlign="right">
                        Fee
                      </Th>
                    </Tr>
                  </Thead>
                  <Tbody>
                    {fees.map(([what, fee]) => (
                      <Tr key={what}>
                        <Th scope="row" textWeight="normal">
                          {what}
                        </Th>
                        <Td textAlign="right" textWeight="semibold">
                          {fee}
                        </Td>
                      </Tr>
                    ))}
                  </Tbody>
                </Table>
              </SectionBox>
            </Column>
          ))}
        </Columns>
      </Band>

      <Band aria-labelledby="year-title">
        <Year />
      </Band>

      <Section pt="0" aria-labelledby="asked-title">
        <Container>
          <Faq
            questions={QUESTIONS}
            head={
              <SectionHead
                id="asked-title"
                align="left"
                title="Asked about fees"
                text="Short answers, and the ticket shows the rest."
              />
            }
          />
        </Container>
      </Section>
      <Section pt="0" aria-labelledby="fees-start">
        <Container>
          <CallToAction
            titleId="fees-start"
            title="See it in the ticket"
            text="Open a demo account and place an order. The fee has a line of its own."
            actions={
              <Buttons>
                <Button as={Link} to="/sign-up" color="white" size="medium">
                  Get started
                </Button>
                <Button
                  as={Link}
                  to="/#markets"
                  color="white"
                  isOutlined
                  size="medium"
                >
                  See the markets
                </Button>
              </Buttons>
            }
          />
        </Container>
      </Section>
    </>
  );
}

/** A sum to try: an amount and a coin, at the coin's price now. */
function Cost() {
  const [side, setSide] = useState('buy');
  const [amount, setAmount] = useState(500);
  const [symbol, setSymbol] = useState('FNNL');
  const coin = coinOf(symbol)!;
  const { price } = useQuote(coin);
  const bought = buying(amount, price);
  const sold = selling(amount, price);
  const coins = (count: number) =>
    `${count.toLocaleString('en-US', { maximumFractionDigits: 4 })} ${symbol}`;
  const label = side === 'buy' ? 'You pay' : 'You sell, worth';
  return (
    <Box p="5" mb="0" role="group" aria-label="What would it cost?">
      <Flex
        justifyContent="space-between"
        alignItems="center"
        flexWrap="wrap"
        gap="3"
        mb="4"
      >
        <Title as="h2" textSize="5" mb="0">
          What would it cost?
        </Title>
        <SegmentedControl
          aria-label="Side"
          size="small"
          value={side}
          onChange={setSide}
        >
          <SegmentedControl.Segment value="buy">Buy</SegmentedControl.Segment>
          <SegmentedControl.Segment value="sell">Sell</SegmentedControl.Segment>
        </SegmentedControl>
      </Flex>
      <Flex justifyContent="space-between" alignItems="baseline" gap="3">
        <Strong aria-hidden="true">{label}</Strong>
        <Strong textSize="4">{dollars(amount)}</Strong>
      </Flex>
      <Slider
        ariaLabel={label}
        min={10}
        max={2000}
        step={10}
        color="primary"
        value={amount}
        onChange={setAmount}
        getAriaValueText={dollars}
      />
      <Field label="Coin" labelProps={{ htmlFor: 'cost-coin' }} mt="4">
        <Select
          id="cost-coin"
          isFullwidth
          value={symbol}
          onChange={event => setSymbol(event.target.value)}
        >
          {COINS.map(({ symbol: value, name }) => (
            <option key={value} value={value}>
              {name}
            </option>
          ))}
        </Select>
      </Field>
      <Box bgColor="scheme-main-bis" hasShadow={false} p="4" mb="4">
        <DescriptionList orientation="horizontal">
          {[
            ['Price', `$${formatPrice(coin, price)}`],
            [`Fee, ${FEE_TEXT}`, money(side === 'buy' ? bought.fee : sold.fee)],
            [
              'You get',
              <Strong key="get" textSize="5">
                {side === 'buy' ? coins(bought.coins) : money(sold.left)}
              </Strong>,
            ],
          ].map(([name, value]) => (
            <DescriptionList.Item
              key={String(name)}
              label={name}
              value={
                <Block mb="0" textAlign="right">
                  {value}
                </Block>
              }
            />
          ))}
        </DescriptionList>
      </Box>
      <Flex justifyContent="space-between" alignItems="center" gap="3">
        <Span textSize="7" textColor="grey">
          At a price that moves
        </Span>
        <LiveToggle />
      </Flex>
    </Box>
  );
}

// What the demo's customer traded each month of its year, in demo dollars.
const TRADED = [
  620, 880, 1310, 940, 1120, 470, 1850, 1240, 790, 1530, 1480, 2080,
];

function Year() {
  const months = lastMonths();
  const traded = TRADED.reduce((sum, month) => sum + month, 0);
  return (
    <Columns isDesktop isVCentered gap="6">
      <Column sizeDesktop="4">
        <SectionHead
          id="year-title"
          align="left"
          title="A demo year, added up"
          text={`Someone who traded ${dollars(traded)} over a year would have paid this in fees, and nothing else.`}
        />
        <Grid isFixed fixedCols={2} gap={4}>
          <Cell>
            <Figure label="Traded" value={dollars(traded)} size="4" />
          </Cell>
          <Cell>
            <Figure label="Fees" value={money(traded * FEE)} size="4" />
          </Cell>
        </Grid>
      </Column>
      <Column sizeDesktop="8">
        <ChartPanel
          icon="chart-column"
          title="Fees by month"
          note={`${FEE_TEXT} of each invented month's trades`}
          level="h3"
        >
          <BarChart
            label="Fees paid in each month of a demo year"
            data={TRADED.map((trades, at) => ({
              month: months[at].name,
              fee: Math.round(trades * FEE * 100) / 100,
            }))}
            dataKey="month"
            series={[{ name: 'fee', label: 'Fees', color: 'primary' }]}
            grid="horizontal"
            hasLegend={false}
            valueFormatter={value => money(Number(value))}
            xAxisProps={{ minTickGap: 4 }}
            height={260}
          />
        </ChartPanel>
        <Paragraph textSize="7" textColor="grey" mt="2">
          An example, not a forecast.
        </Paragraph>
      </Column>
    </Columns>
  );
}
