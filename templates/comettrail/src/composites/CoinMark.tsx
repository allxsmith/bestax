import { Avatar, Block, Flex, Paragraph } from '@allxsmith/bestax-bulma';
import type { Coin } from '../data/coins';

/** What a mark is drawn from, so the demo dollars have one too. */
type Marked = Pick<Coin, 'symbol' | 'name' | 'hue'>;

/**
 * A coin's mark: its first letters on a color of its own. Avatar's colors
 * are Bulma's, so each coin's gradient is a style.
 */
export function CoinMark({ coin, size = 36 }: { coin: Marked; size?: number }) {
  return (
    <Avatar
      aria-hidden="true"
      initials={coin.symbol.slice(0, 2)}
      size={size}
      style={{
        color: '#fff',
        background: `linear-gradient(135deg, hsl(${coin.hue} 60% 42%), hsl(${
          (coin.hue + 40) % 360
        } 65% 30%))`,
      }}
    />
  );
}

/** A coin's mark beside its name and its symbol. */
export function CoinName({ coin }: { coin: Marked }) {
  return (
    <Flex alignItems="center" gap="2">
      <CoinMark coin={coin} size={28} />
      <Block mb="0">
        <Paragraph textWeight="semibold">{coin.name}</Paragraph>
        <Paragraph textSize="7" textColor="grey">
          {coin.symbol}
        </Paragraph>
      </Block>
    </Flex>
  );
}
