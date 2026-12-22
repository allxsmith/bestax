import { Block } from '@allxsmith/bestax-bulma';
import { MoonRecord } from '../scenes/moon-record';
import { useLook } from '../themes';

/** The album's picture, in the page's look. */
export function Cover({
  size,
  isDecorative,
}: {
  size: 'small' | 'medium' | 'large';
  /** True where the words beside it already say what it is. */
  isDecorative?: boolean;
}) {
  const { palette } = useLook();
  return (
    <Block
      className={`cover is-${size}`}
      radius="large"
      overflow="hidden"
      mb="0"
      aria-hidden={isDecorative || undefined}
    >
      <MoonRecord palette={palette} still={size === 'small'} />
    </Block>
  );
}
