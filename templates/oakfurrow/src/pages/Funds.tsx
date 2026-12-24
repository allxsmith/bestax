import { useState } from 'react';
import { Link } from 'react-router';
import {
  Block,
  Box,
  Button,
  Checkbox,
  Checkboxes,
  Column,
  Columns,
  Flex,
  Icon,
  Media,
  Paragraph,
  Popover,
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
import { BarChart, LineChart, PieChart } from '@allxsmith/bestax-charts';
import { ChartPanel, Sparkline } from '../blocks/chart-panel';
import { dollars, money } from '../blocks/fintech-kit';
import { LiveToggle, useLive } from '../blocks/live-data';
import { Band, IconTile, SectionHead } from '../blocks/marketing-kit';
import { Change, candlesAt, formatPrice, quoteAt } from '../blocks/market-data';
import { SectionBox } from '../blocks/section-box';
import { ClosingCall } from '../composites/ClosingCall';
import { MockPrices } from '../composites/MockPrices';
import { PageOpening } from '../composites/PageOpening';
import { StockName } from '../composites/StockName';
import { Swings } from '../composites/Swings';
import { onMarketDays } from '../data/days';
import { FUNDS, stockOf, writeCost } from '../data/stocks';

const SEASON = { count: 66, minutes: 1440 };
/** One for each fund, wherever a chart draws it. */
const COLORS = ['primary', 'danger', 'warning', 'success', 'info', 'grey'];
const PARTS = ['primary', 'info', 'warning', 'success', 'danger', 'grey'];
const MOST = 3;

const POINTS = [
  [
    'layer-group',
    'What is in it',
    'The companies or loans it holds. Many together tend to swing less than one alone.',
  ],
  [
    'wave-square',
    'How much it swings',
    'One bar moves a little, five move a lot, both ways.',
  ],
  [
    'coins',
    'What it costs',
    'A share of what you hold, each year, whatever the price does.',
  ],
];

/** Every fund's price over the last three months, and how far it moved. */
function useSeason() {
  const { tick } = useLive();
  return FUNDS.map((stock, at) => {
    const days = onMarketDays(candlesAt(stock, tick, SEASON));
    const first = days[0].open;
    const price = quoteAt(stock, tick).price;
    return {
      stock,
      price,
      days,
      moved: (price / first - 1) * 100,
      color: COLORS[at],
    };
  });
}

type Season = ReturnType<typeof useSeason>;

/** The funds: what each holds, costs and swings, side by side. */
export function Funds() {
  const season = useSeason();
  return (
    <>
      <PageOpening
        icon="layer-group"
        eyebrow="Funds"
        title="A basket of companies, bought as one."
        text="Six invented funds, each with what it holds, what it costs and how much it swings, in the same words."
      >
        <Listing season={season} />
        <MockPrices>
          They come from a number we picked. How a line moved here says nothing
          about what any fund will do.
        </MockPrices>
      </PageOpening>
      <Band tone="muted" aria-label="The funds in charts">
        <Columns isDesktop>
          <Column sizeDesktop="7">
            <SideBySide season={season} />
          </Column>
          <Column sizeDesktop="5">
            <Inside />
          </Column>
        </Columns>
      </Band>
      <Band aria-labelledby="cost-title">
        <Columns isDesktop isVCentered gap="6">
          <Column>
            <SectionHead
              id="cost-title"
              align="left"
              eyebrow="Cost"
              title="What a percent comes to"
              text="A fund takes its cost from what it holds, a sliver each day, so it never shows up as a bill. Here it is as one."
            />
          </Column>
          <Column>
            <Costs />
          </Column>
        </Columns>
        <Columns mt="5">
          {POINTS.map(([icon, title, text]) => (
            <Column key={title}>
              <Media>
                <Media.Left>
                  <IconTile name={icon} />
                </Media.Left>
                <Media.Content>
                  <Title as="h3" textSize="6" mb="1">
                    {title}
                  </Title>
                  <Paragraph>{text}</Paragraph>
                </Media.Content>
              </Media>
            </Column>
          ))}
        </Columns>
      </Band>
      <ClosingCall
        title="Hold one from a single demo dollar"
        text="Funds trade like the stocks do here: in dollars or shares, with no fee."
      >
        <Button as={Link} to="/sign-up" color="primary" size="medium">
          Open an account
        </Button>
        <Button as={Link} to="/stocks" size="medium">
          See the stocks
        </Button>
      </ClosingCall>
    </>
  );
}

function Listing({ season }: { season: Season }) {
  const [kind, setKind] = useState('All');
  const rows = season.filter(
    ({ stock }) => kind === 'All' || stock.fund.kind === kind
  );
  return (
    <>
      <Flex
        justifyContent="space-between"
        alignItems="center"
        flexWrap="wrap"
        gap="3"
        mb="4"
      >
        <SegmentedControl
          aria-label="Which funds"
          size="small"
          color="primary"
          value={kind}
          onChange={setKind}
        >
          {['All', 'Stocks', 'Bonds', 'Mixed'].map(name => (
            <SegmentedControl.Segment key={name} value={name}>
              {name}
            </SegmentedControl.Segment>
          ))}
        </SegmentedControl>
        <LiveToggle />
      </Flex>
      <SectionBox flush overflow="hidden">
        <Table isResponsive isFullwidth aria-label="Invented funds" mb="0">
          <Thead>
            <Tr>
              <Th scope="col">Fund</Th>
              <Th scope="col" displayTouch="none">
                What it holds
              </Th>
              <Th scope="col" textAlign="right">
                Price
              </Th>
              <Th scope="col" displayMobile="none">
                Three months
              </Th>
              <Th scope="col" displayMobile="none">
                Swings
              </Th>
              <Th scope="col" textAlign="right" displayMobile="none">
                Cost a year
              </Th>
            </Tr>
          </Thead>
          <Tbody>
            {rows.map(({ stock, price, days, moved }) => (
              <Tr key={stock.symbol}>
                <Th scope="row">
                  <Link to={`/app/stocks/${stock.symbol}`}>
                    <StockName stock={stock} />
                  </Link>
                  <Block mt="2" mb="0" displayTablet="none">
                    <Paragraph textSize="7" textWeight="normal" mb="1">
                      {writeCost(stock.fund.cost)} a year
                    </Paragraph>
                    <Swings value={stock.fund.swings} />
                  </Block>
                </Th>
                <Td isVcentered displayTouch="none">
                  {stock.fund.holds}
                </Td>
                <Td
                  isVcentered
                  textAlign="right"
                  textWeight="semibold"
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  {`$${formatPrice(stock, price)}`}
                  <Block mb="0" displayTablet="none">
                    <Change value={moved} decimals={1} />
                    <Paragraph
                      textSize="7"
                      textWeight="normal"
                      textColor="grey"
                    >
                      in three months
                    </Paragraph>
                  </Block>
                </Td>
                <Td
                  isVcentered
                  displayMobile="none"
                  style={{ minWidth: '8rem' }}
                >
                  <Sparkline
                    label={`${stock.name}, the last three months`}
                    values={days.map(({ close }) => close)}
                    color={moved >= 0 ? 'success' : 'danger'}
                    height={28}
                  />
                  <Change value={moved} decimals={1} />
                </Td>
                <Td isVcentered displayMobile="none">
                  <Swings value={stock.fund.swings} />
                </Td>
                <Td
                  isVcentered
                  textAlign="right"
                  textWeight="semibold"
                  displayMobile="none"
                >
                  {writeCost(stock.fund.cost)}
                </Td>
              </Tr>
            ))}
          </Tbody>
        </Table>
      </SectionBox>
    </>
  );
}

/** How far each picked fund moved, all from the same start. */
function SideBySide({ season }: { season: Season }) {
  const [picked, setPicked] = useState(['BMDX', 'OFKL', 'OFQB']);
  const shown = season.filter(({ stock }) => picked.includes(stock.symbol));
  const data = season[0].days.map(({ time }, day) => ({
    time,
    ...Object.fromEntries(
      shown.map(({ stock, days }) => [
        stock.symbol,
        Math.round((days[day].close / days[0].open - 1) * 1000) / 10,
      ])
    ),
  }));
  return (
    <ChartPanel
      icon="chart-line"
      title="Side by side"
      note={`Percent moved since ${data[0].time}, on mock prices`}
      actions={
        <Popover
          ariaLabel="Pick funds"
          trigger={
            <Button size="small">
              <Icon name="plus" />
              <Span>Pick funds</Span>
            </Button>
          }
        >
          <Popover.Header>Up to three funds</Popover.Header>
          {/* Narrow enough to clear both edges of a phone. */}
          <Popover.Body style={{ maxWidth: '15rem' }}>
            <Checkboxes
              aria-label="Funds in the chart"
              value={picked}
              onChange={setPicked}
            >
              {FUNDS.map(({ symbol, name }) => {
                const on = picked.includes(symbol);
                return (
                  <Block key={symbol} mb="2" style={{ flexBasis: '100%' }}>
                    <Checkbox
                      value={symbol}
                      // Never more than fit, and never none.
                      disabled={
                        on ? picked.length === 1 : picked.length === MOST
                      }
                    >
                      {' '}
                      {name}
                    </Checkbox>
                  </Block>
                );
              })}
            </Checkboxes>
          </Popover.Body>
        </Popover>
      }
      style={{ height: '100%' }}
    >
      <LineChart
        label="How far each fund moved, in percent"
        data={data}
        dataKey="time"
        series={shown.map(({ stock, color }) => ({
          name: stock.symbol,
          label: stock.symbol,
          color,
        }))}
        height={330}
        grid="horizontal"
        hasDots={false}
        hasLegend
        valueFormatter={value => `${value}%`}
        yAxisProps={{ width: 52 }}
        xAxisProps={{ minTickGap: 40 }}
      />
    </ChartPanel>
  );
}

/** What one fund is made of. */
function Inside() {
  const [symbol, setSymbol] = useState(FUNDS[0].symbol);
  const stock = stockOf(symbol) ?? FUNDS[0];
  const { parts } = stock.fund ?? FUNDS[0].fund;
  return (
    <ChartPanel
      icon="chart-pie"
      title={`Inside ${stock.name}`}
      note={`${stock.symbol}, by what it holds`}
      actions={
        <Select
          aria-label="Fund to look inside"
          size="small"
          value={symbol}
          onChange={event => setSymbol(event.target.value)}
        >
          {FUNDS.map(fund => (
            <option key={fund.symbol} value={fund.symbol}>
              {fund.name}
            </option>
          ))}
        </Select>
      }
      style={{ height: '100%' }}
    >
      <PieChart
        isDonut
        label={`What ${stock.name} is made of`}
        data={parts.map(([name, value], at) => ({
          name,
          value,
          color: PARTS[at],
        }))}
        valueFormatter={value => `${value}%`}
        hasLegend={false}
        height={210}
      />
      <Columns isMobile isMultiline mt="3" mb="0">
        {parts.map(([name, share], at) => (
          <Column key={name} size="half" py="1">
            <Flex alignItems="center" gap="1" textSizeMobile="7">
              {/* The slice's own color: a text color gets lighter on a dark
                  page, where a slice stays as it is. */}
              <Icon
                name="circle"
                size="small"
                style={{ color: `var(--bulma-${PARTS[at]})` }}
              />
              <Span mr="auto">{name}</Span>
              <Strong>{share}%</Strong>
            </Flex>
          </Column>
        ))}
      </Columns>
    </ChartPanel>
  );
}

/** What each fund's cost comes to in a year, on a sum the visitor sets. */
function Costs() {
  const [held, setHeld] = useState(2000);
  const costs = [...FUNDS]
    .sort((a, b) => a.fund.cost - b.fund.cost)
    .map(({ symbol, fund }) => ({
      symbol,
      cost: Math.round(held * fund.cost) / 100,
    }));
  return (
    <Box>
      <Flex justifyContent="space-between" alignItems="baseline" gap="3">
        <Strong>In a fund for a year</Strong>
        <Strong textSize="4" aria-hidden="true">
          {dollars(held)}
        </Strong>
      </Flex>
      <Slider
        ariaLabel="In a fund for a year"
        color="primary"
        min={500}
        max={10000}
        step={500}
        value={held}
        onChange={setHeld}
        getAriaValueText={dollars}
        mt="3"
        mb="4"
      />
      <BarChart
        label={`What each fund costs in a year on ${dollars(held)}`}
        orientation="vertical"
        data={costs}
        dataKey="symbol"
        series={[{ name: 'cost', label: 'A year', color: 'primary' }]}
        hasLegend={false}
        grid="none"
        hasXAxis={false}
        // Room past the longest bar for its label.
        xAxisProps={{ domain: [0, (most: number) => most * 1.4] }}
        showLabels
        valueFormatter={value => money(value)}
        yAxisProps={{ width: 60 }}
        height={240}
      />
    </Box>
  );
}
