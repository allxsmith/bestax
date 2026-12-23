import { Flex, Icon, Strong } from '@allxsmith/bestax-bulma';
import { SITE } from '../content';

/** A route on a primary tile, and the product's name. */
export function Brand() {
  return (
    <Flex alignItems="center" gap="2">
      <Icon
        name="route"
        size="medium"
        radius="normal"
        bgColor="primary"
        textColor="white"
      />
      <Strong textSize="5">{SITE.name}</Strong>
    </Flex>
  );
}
