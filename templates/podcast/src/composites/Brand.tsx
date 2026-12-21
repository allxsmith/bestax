import { Flex, Icon, Span } from '@allxsmith/bestax-bulma';
import { SHOW } from '../content';

/** A microphone on a primary tile and the show's name. */
export function Brand() {
  return (
    <Flex alignItems="center" gap="2">
      <Icon
        name="microphone-lines"
        size="medium"
        radius="normal"
        bgColor="primary"
        textColor="white"
      />
      <Span textSize="5" textWeight="bold">
        {SHOW.name}
      </Span>
    </Flex>
  );
}
