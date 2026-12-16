import { Flex, Icon, Strong } from '@allxsmith/bestax-bulma';
import { PRODUCT } from '../content';

/** Farbeam's mark: a compass on a primary square, and the name. */
export function Brand() {
  return (
    <Flex alignItems="center" gap="2">
      <Icon
        name="compass"
        size="medium"
        bgColor="primary"
        textColor="white"
        radius="normal"
      />
      <Strong textSize="5" textWeight="bold">
        {PRODUCT.name}
      </Strong>
    </Flex>
  );
}
