// An order book: the asks, the last price and the spread, then the bids,
// each level with its depth drawn as a bar behind its row. It serves an
// exchange's pair and a prediction market's contract alike: the columns'
// names and how each number is written are the caller's.
import type { CSSProperties, ReactNode } from 'react';
import {
  Box,
  Button,
  Flex,
  Span,
  Strong,
  Table,
  Tbody,
  Td,
  Th,
  Thead,
  Tr,
} from '@allxsmith/bestax-bulma';
import { PaleTag } from '../pale-tones';
import { SectionBox, type SectionBoxProps } from '../section-box';

export interface BookLevel {
  price: number;
  size: number;
  /** The size of this level and every better one, which its bar draws. */
  total: number;
}

export interface OrderBookProps extends Omit<SectionBoxProps, 'children'> {
  /** The asks as the book lists them, the best ask last. */
  asks: readonly BookLevel[];
  /** The bids, the best bid first. */
  bids: readonly BookLevel[];
  /** The last price, written out. */
  last: ReactNode;
  /** The gap between the best ask and the best bid, written out. */
  spread: ReactNode;
  /** How a price, a size and a total are written. */
  formatPrice?: (price: number) => string;
  formatSize?: (size: number) => string;
  formatTotal?: (total: number) => string;
  /** The columns' names. */
  labels?: { price?: string; size?: string; total?: string };
  /** The two sides' names. */
  sides?: { asks?: string; bids?: string };
  /**
   * Makes each price a button that hands its level back, so a ticket beside
   * the book can take the price.
   */
  onPick?: (level: BookLevel, side: 'ask' | 'bid') => void;
}

const fixed = (digits: number) => (value: number) => value.toFixed(digits);

/**
 * The bar behind a level's row: the side's soft color from the row's start
 * to the level's share of the deepest total. No helper draws part of a
 * background, so it's a style, in Bulma's own colors.
 */
const depth = (share: number, color: 'danger' | 'success'): CSSProperties => {
  const stop = `${Math.round(share * 72)}%`;
  const tint = `hsla(var(--bulma-${color}-h), var(--bulma-${color}-s), var(--bulma-${color}-l), 0.18)`;
  return {
    backgroundImage: `linear-gradient(to right, ${tint} ${stop}, transparent ${stop})`,
  };
};

export function OrderBook({
  asks,
  bids,
  last,
  spread,
  formatPrice = fixed(2),
  formatSize = fixed(3),
  formatTotal = fixed(2),
  labels,
  sides,
  onPick,
  title = 'Order book',
  icon = 'fas fa-layer-group',
  ...box
}: OrderBookProps) {
  // An empty book has no deepest level to measure against.
  const deepest =
    Math.max(0, ...[...asks, ...bids].map(level => level.total)) || 1;
  const price = labels?.price ?? 'Price';
  const names = { asks: sides?.asks ?? 'Asks', bids: sides?.bids ?? 'Bids' };

  const rows = (levels: readonly BookLevel[], side: 'ask' | 'bid') => {
    const color = side === 'ask' ? 'danger' : 'success';
    return levels.map(level => (
      <Tr key={level.price} style={depth(level.total / deepest, color)}>
        <Th scope="row" pl="5" py="1" textWeight="semibold">
          {onPick ? (
            <Button
              type="button"
              color="ghost"
              size="small"
              p="0"
              aria-label={`${side === 'ask' ? names.asks : names.bids}, ${price} ${formatPrice(level.price)}`}
              onClick={() => onPick(level, side)}
            >
              <Span
                textSize="6"
                textWeight="semibold"
                textColor={color}
                colorShade="on-scheme"
              >
                {formatPrice(level.price)}
              </Span>
            </Button>
          ) : (
            <Span textColor={color} colorShade="on-scheme">
              {formatPrice(level.price)}
            </Span>
          )}
        </Th>
        <Td py="1" textAlign="right">
          {formatSize(level.size)}
        </Td>
        <Td pr="5" py="1" textAlign="right">
          <Span textColor="grey">{formatTotal(level.total)}</Span>
        </Td>
      </Tr>
    ));
  };

  const head = (name: string) => (
    <Span textSize="7" textColor="grey" textTransform="uppercase">
      {name}
    </Span>
  );

  const side = (name: string, color: 'danger' | 'success') => (
    <Tr>
      <Th colSpan={3} scope="rowgroup" pl="5" py="2">
        <PaleTag color={color}>{name}</PaleTag>
      </Th>
    </Tr>
  );

  return (
    <SectionBox title={title} icon={icon} flush {...box}>
      {/* Figures line up when every digit is as wide as the next. */}
      <Table
        isFullwidth
        isNarrow
        mb="0"
        style={{ fontVariantNumeric: 'tabular-nums' }}
      >
        <Thead>
          <Tr>
            <Th pl="5">{head(price)}</Th>
            <Th textAlign="right">{head(labels?.size ?? 'Size')}</Th>
            <Th pr="5" textAlign="right">
              {head(labels?.total ?? 'Total')}
            </Th>
          </Tr>
        </Thead>
        {/* A body each, so a side's heading covers its own rows and no more. */}
        <Tbody>
          {side(names.asks, 'danger')}
          {rows(asks, 'ask')}
        </Tbody>
        <Tbody>
          <Tr>
            <Td colSpan={3} p="0">
              <Box
                hasShadow={false}
                radius="radiusless"
                bgColor="scheme-main-bis"
                px="5"
                py="2"
                mb="0"
              >
                <Flex justifyContent="space-between" gap="3" flexWrap="wrap">
                  <Span textColor="grey">
                    Last <Strong>{last}</Strong>
                  </Span>
                  <Span textColor="grey">
                    Spread <Strong>{spread}</Strong>
                  </Span>
                </Flex>
              </Box>
            </Td>
          </Tr>
        </Tbody>
        <Tbody>
          {side(names.bids, 'success')}
          {rows(bids, 'bid')}
        </Tbody>
      </Table>
    </SectionBox>
  );
}
