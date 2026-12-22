import { Flex, Icon, Span, Strong } from '@allxsmith/bestax-bulma';
import { SITE } from '../content';

/** An airliner on a primary circle, the airline's name, and what this is. */
export function Brand() {
  return (
    <Flex alignItems="center" gap="2">
      <Icon
        name="plane-up"
        size="medium"
        radius="rounded"
        bgColor="primary"
        textColor="white"
      />
      <Strong textSize="5">{SITE.name}</Strong>
      <Span textSize="5">Help</Span>
    </Flex>
  );
}
