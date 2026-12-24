import { Avatar, Block, Flex, Paragraph } from '@allxsmith/bestax-bulma';
import type { Stock } from '../data/stocks';

/** Its ticker's letters: Oakfurrow's own funds all start with OF, so the rest. */
const initials = ({ symbol }: Stock) =>
  symbol.startsWith('OF') ? symbol.slice(2) : symbol.slice(0, 2);

/** A company's or fund's mark, two letters of its ticker, beside both names. */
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
