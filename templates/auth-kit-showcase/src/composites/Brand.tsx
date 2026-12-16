import { Flex, Strong } from '@allxsmith/bestax-bulma';
import { BrandMark } from '../blocks/auth-kit';
import { PRODUCT } from '../content';

/** Keyfold's mark, the auth kit's key tile, and the name beside it. */
export function Brand({ inverted }: { inverted?: boolean }) {
  return (
    <Flex alignItems="center" gap="2">
      <BrandMark onNight={inverted} />
      <Strong
        textSize="5"
        textWeight="bold"
        textColor={inverted ? 'white' : undefined}
      >
        {PRODUCT.name}
      </Strong>
    </Flex>
  );
}
