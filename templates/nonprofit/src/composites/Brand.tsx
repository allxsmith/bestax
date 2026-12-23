import { Flex, Icon, Span, Title } from '@allxsmith/bestax-bulma';
import { ORG } from '../content';

/**
 * A seedling on a green disc, the name and the line under it. `compact` is
 * the navbar's: on a phone the disc and the line hide, so the brand fits
 * beside the button and the burger.
 */
export function Brand({ compact }: { compact?: boolean }) {
  return (
    <Flex alignItems="center" gap="1">
      <Icon
        name="seedling"
        size="large"
        textSize="5"
        radius="rounded"
        bgColor="success"
        textColor="success"
        colorShade="invert"
        visibilityMobile={compact ? 'hidden' : undefined}
      />
      <span>
        <Title as="p" textSize="4" textWeight="bold" mb="0">
          {ORG.name}
        </Title>
        <Span
          display="block"
          textSize="7"
          visibilityMobile={compact ? 'hidden' : undefined}
        >
          {ORG.line}
        </Span>
      </span>
    </Flex>
  );
}
