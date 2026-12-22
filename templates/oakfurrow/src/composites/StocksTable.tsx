// Stocks with their live prices, as a table each row of which opens one.
import { Link } from 'react-router';
import { Box, Paragraph, Table, Tbody, Td, Th, Thead, Tr } from '@allxsmith/bestax-bulma';
import { Sparkline } from '../blocks/chart-panel';
import { useLive } from '../blocks/live-data';
import {
  Change,
  candlesAt,
  formatPrice,
  quoteAt,
} from '../blocks/market-data';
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
            <Th scope="col">Sector</Th>
            <Th scope="col">Last month</Th>
            <Th scope="col" textAlign="right">
              Price
            </Th>
            <Th scope="col" textAlign="right">
              Today
            </Th>
            <Th scope="col" textAlign="right">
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
                <Td verticalAlign="middle">{stock.sector}</Td>
                <Td verticalAlign="middle" style={{ minWidth: '8rem' }}>
                  <Sparkline
                    label={`${stock.name}, the last month`}
                    values={month}
                    color={
                      month[month.length - 1] >= month[0] ? 'success' : 'danger'
                    }
                  />
                </Td>
                <Td
                  verticalAlign="middle"
                  textAlign="right"
                  textWeight="semibold"
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  ${formatPrice(stock, quote.price)}
                </Td>
                <Td verticalAlign="middle" textAlign="right">
                  <Change value={quote.change} />
                </Td>
                <Td verticalAlign="middle" textAlign="right" textColor="grey">
                  {stock.cap}
                </Td>
              </Tr>
            );
          })}
        </Tbody>
      </Table>
    </Box>
  );
}
