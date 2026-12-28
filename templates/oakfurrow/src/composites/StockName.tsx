import { Avatar, Block, Flex, Paragraph } from '@allxsmith/bestax-bulma';
import type { Stock } from '../data/stocks';

/**
 * Two letters of its ticker. Oakfurrow's own funds all start with OF, so they
 * have their name's instead.
 */
const initials = ({ symbol, name }: Stock) =>
  symbol.startsWith('OF')
    ? name
        .split(' ')
        .filter(word => /^[A-Z]/.test(word))
        .slice(0, 2)
        .map(word => word[0])
        .join('')
    : symbol.slice(0, 2);

/** A company's or fund's mark, two letters beside both names. */
export function StockName({
  stock,
  size = 36,
  isTight,
}: {
  stock: Stock;
  size?: number;
  /** Leaves the mark out on a phone, in a row with no room for it. */
  isTight?: boolean;
}) {
  return (
    <Flex alignItems="center" gap="3">
      <Avatar
        aria-hidden="true"
        displayMobile={isTight ? 'none' : undefined}
        initials={initials(stock)}
        shape="square"
        color="primary"
        size={size}
      />
      <Block mb="0">
        <Paragraph textWeight="semibold">{stock.symbol}</Paragraph>
        <Paragraph textSize="7" textColor="grey">
          {stock.name}
        </Paragraph>
      </Block>
    </Flex>
  );
}
