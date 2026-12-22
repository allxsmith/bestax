// Stocks with their live prices, as a table each row of which opens one.
import { Link } from 'react-router';
import {
  Block,
  Box,
  Paragraph,
  Table,
  Tbody,
  Td,
  Th,
  Thead,
  Tr,
  Span,
} from '@allxsmith/bestax-bulma';
import { Sparkline } from '../blocks/chart-panel';
import { useLive } from '../blocks/live-data';
import { Change, candlesAt, formatPrice, quoteAt } from '../blocks/market-data';
import type { Stock } from '../data/stocks';
import { StockName } from './StockName';

const MONTH = { count: 22, minutes: 1440 };

export function StocksTable({
  stocks,
  label,
  empty,
}: {
  stocks: Stock[];
  label: string;
  /** What to say when there are none. */
  empty: string;
}) {
  const { tick } = useLive();
  if (!stocks.length) {
    return (
      <Box>
        <Paragraph textAlign="centered" textColor="grey">
          {empty}
        </Paragraph>
      </Box>
    );
  }
  return (
    <Box p="0">
      <Table isResponsive isFullwidth aria-label={label} mb="0">
        <Thead>
          <Tr>
            <Th scope="col">Stock</Th>
            <Th scope="col" displayMobile="none">
              Sector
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
            <Th scope="col" textAlign="right" displayMobile="none">
              Market cap
            </Th>
          </Tr>
        </Thead>
        <Tbody>
          {stocks.map(stock => {
            const quote = quoteAt(stock, tick);
            const month = candlesAt(stock, tick, MONTH).map(c => c.close);
            return (
              <Tr key={stock.symbol}>
                <Th scope="row">
                  <Link to={`/app/stocks/${stock.symbol}`}>
                    <StockName stock={stock} />
                  </Link>
                </Th>
                <Td isVcentered displayMobile="none">
                  {stock.sector}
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
                      month[month.length - 1] >= month[0] ? 'success' : 'danger'
                    }
                  />
                </Td>
                <Td
                  isVcentered
                  textAlign="right"
                  textWeight="semibold"
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  ${formatPrice(stock, quote.price)}
                  <Block mb="0" displayTablet="none">
                    <Change value={quote.change} />
                  </Block>
                </Td>
                <Td isVcentered textAlign="right" displayMobile="none">
                  <Change value={quote.change} />
                </Td>
                <Td isVcentered textAlign="right" displayMobile="none">
                  <Span textColor="grey">{stock.cap}</Span>
                </Td>
              </Tr>
            );
          })}
        </Tbody>
      </Table>
    </Box>
  );
}
