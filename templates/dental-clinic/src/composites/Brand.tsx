import { Flex, Icon, Span, Strong } from '@allxsmith/bestax-bulma';
import { PRACTICE } from '../content';

/** The practice's mark: a tooth on a primary circle, the name and a line. */
export function Brand() {
  return (
    <Flex alignItems="center" gap="3">
      <Icon
        name="tooth"
        size="medium"
        textSize="5"
        bgColor="primary"
        textColor="white"
        radius="rounded"
      />
      <span>
        <Strong display="block" textSize="5" textWeight="bold">
          {PRACTICE.name}
        </Strong>
        <Span display="block" textSize="7" textColor="grey">
          {PRACTICE.tagline}
        </Span>
      </span>
    </Flex>
  );
}
