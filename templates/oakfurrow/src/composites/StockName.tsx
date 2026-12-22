import { Avatar, Block, Flex, Paragraph } from '@allxsmith/bestax-bulma';
import type { Stock } from '../data/stocks';

/** A company's mark, its ticker's first letters, beside both its names. */
export function StockName({
  stock,
  size = 36,
}: {
  stock: Stock;
  size?: number;
}) {
  return (
    <Flex alignItems="center" gap="3">
      <Avatar
        aria-hidden="true"
        initials={stock.symbol.slice(0, 2)}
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
