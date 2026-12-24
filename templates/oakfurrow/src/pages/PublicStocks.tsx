import { useState } from 'react';
import { Link } from 'react-router';
import {
  Block,
  Button,
  Flex,
  Paragraph,
  SegmentedControl,
  Table,
  Tbody,
  Td,
  Th,
  Thead,
  Tr,
} from '@allxsmith/bestax-bulma';
import { Sparkline } from '../blocks/chart-panel';
import { LiveToggle, useLive } from '../blocks/live-data';
import { Band } from '../blocks/marketing-kit';
import { Change, candlesAt, formatPrice, quoteAt } from '../blocks/market-data';
import { SectionBox } from '../blocks/section-box';
import { ClosingCall } from '../composites/ClosingCall';
import { MockPrices } from '../composites/MockPrices';
import { PageOpening } from '../composites/PageOpening';
import { Sectors } from '../composites/Sectors';
import { StockName } from '../composites/StockName';
import { STOCKS } from '../data/stocks';

const MONTH = { count: 22, minutes: 1440 };

/** Every invented company, for a visitor with no account. */
export function PublicStocks() {
  const { tick } = useLive();
  const [show, setShow] = useState('all');
  const rows = STOCKS.map(stock => ({
    stock,
    quote: quoteAt(stock, tick),
    month: candlesAt(stock, tick, MONTH).map(({ close }) => close),
  })).filter(({ quote }) =>
    show === 'up'
      ? quote.change >= 0
      : show === 'down'
        ? quote.change < 0
        : true
  );
  return (
    <>
      <PageOpening
        icon="chart-line"
        eyebrow="Stocks"
        title="Six companies that were never founded."
        text="Each has a line of work, a history and a price that moves on a timer. Buy a whole share or a dollar of one."
      >
        <Flex
          justifyContent="space-between"
          alignItems="center"
          flexWrap="wrap"
          gap="3"
          mb="4"
        >
          <SegmentedControl
            aria-label="Which stocks"
            size="small"
            color="primary"
            value={show}
            onChange={setShow}
          >
            <SegmentedControl.Segment value="all">All</SegmentedControl.Segment>
            <SegmentedControl.Segment value="up">
              Up today
            </SegmentedControl.Segment>
            <SegmentedControl.Segment value="down">
              Down today
            </SegmentedControl.Segment>
          </SegmentedControl>
          <LiveToggle />
        </Flex>
        <SectionBox flush overflow="hidden">
          {rows.length ? (
            <Table isResponsive isFullwidth aria-label="Invented stocks" mb="0">
              <Thead>
                <Tr>
                  <Th scope="col">Company</Th>
                  <Th scope="col" displayTouch="none">
                    What it does
                  </Th>
                  <Th scope="col" displayMobile="none">
                    Last month
                  </Th>
                  <Th scope="col" textAlign="right">
                    Price
                  </Th>
                  <Th scope="col" textAlign="right" displayMobile="none">
                    Today
                  </Th>
                </Tr>
              </Thead>
              <Tbody>
                {rows.map(({ stock, quote, month }) => (
                  <Tr key={stock.symbol}>
                    <Th scope="row">
                      <Link to={`/app/stocks/${stock.symbol}`}>
                        <StockName stock={stock} />
                      </Link>
                    </Th>
                    <Td isVcentered displayTouch="none">
                      {stock.about}
                    </Td>
                    <Td
                      isVcentered
                      displayMobile="none"
                      style={{ minWidth: '8rem' }}
                    >
                      <Sparkline
                        label={`${stock.name}, the last month`}
                        values={month}
                        color={
                          month[month.length - 1] >= month[0]
                            ? 'success'
                            : 'danger'
                        }
                      />
                    </Td>
                    <Td
                      isVcentered
                      textAlign="right"
                      textWeight="semibold"
                      style={{ fontVariantNumeric: 'tabular-nums' }}
                    >
                      {`$${formatPrice(stock, quote.price)}`}
                      <Block mb="0" displayTablet="none">
                        <Change value={quote.change} />
                      </Block>
                    </Td>
                    <Td isVcentered textAlign="right" displayMobile="none">
                      <Change value={quote.change} />
                    </Td>
                  </Tr>
                ))}
              </Tbody>
            </Table>
          ) : (
            <Paragraph p="5" textAlign="centered" textColor="grey">
              None of them is {show} today.
            </Paragraph>
          )}
        </SectionBox>
        <MockPrices>
          They come from a number we picked, and say nothing about any real
          company.
        </MockPrices>
      </PageOpening>
      <Band tone="muted" aria-label="Sectors">
        <Sectors />
      </Band>
      <ClosingCall
        title="Start with a dollar of any of them"
        text="Every account opens with demo dollars, and nothing you do costs a real one."
      >
        <Button as={Link} to="/sign-up" color="primary" size="medium">
          Open an account
        </Button>
        <Button as={Link} to="/funds" size="medium">
          See the funds
        </Button>
      </ClosingCall>
    </>
  );
}
