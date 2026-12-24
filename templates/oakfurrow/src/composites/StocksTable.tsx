// Stocks with their live prices, as a table each row of which opens one.
import { Link } from 'react-router';
import {
  Block,
  Button,
  Icon,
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
import { SectionBox } from '../blocks/section-box';
import { Change, candlesAt, formatPrice, quoteAt } from '../blocks/market-data';
import type { Stock } from '../data/stocks';
import { StockName } from './StockName';

const MONTH = { count: 22, minutes: 1440 };

export function StocksTable({
  title,
  icon,
  stocks,
  label,
  empty,
  onRemove,
}: {
  /** The card's heading and its icon, where the page's own isn't enough. */
  title?: string;
  icon?: string;
  stocks: Stock[];
  label: string;
  /** What to say when there are none. */
  empty: string;
  /** Gives each row a button that takes the stock out. */
  onRemove?: (stock: Stock) => void;
}) {
  const { tick } = useLive();
  if (!stocks.length) {
    return (
      <SectionBox title={title} icon={icon}>
        <Paragraph textAlign="centered" textColor="grey">
          {empty}
        </Paragraph>
      </SectionBox>
    );
  }
  return (
    <SectionBox
      title={title}
      icon={icon}
      flush
      overflow="hidden"
      pb={title ? '4' : undefined}
    >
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
            {onRemove && (
              <Th scope="col">
                <Span visibility="sr-only">Remove</Span>
              </Th>
            )}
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
                    <StockName stock={stock} isTight={!!onRemove} />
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
                  {`$${formatPrice(stock, quote.price)}`}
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
                {onRemove && (
                  <Td isVcentered textAlign="right">
                    <Button
                      size="small"
                      aria-label={`Remove ${stock.name}`}
                      onClick={() => onRemove(stock)}
                    >
                      <Icon name="xmark" />
                    </Button>
                  </Td>
                )}
              </Tr>
            );
          })}
        </Tbody>
      </Table>
    </SectionBox>
  );
}
