import { Flex, Icon, Strong } from '@allxsmith/bestax-bulma';
import { PRODUCT } from '../content';

/** Stargauge's mark: a star on a primary square, and the name. */
export function Brand({ inverted }: { inverted?: boolean }) {
  return (
    <Flex alignItems="center" gap="2">
      <Icon
        name="star"
        size="medium"
        bgColor="primary"
        textColor="white"
        radius="normal"
      />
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
