import { Flex, Icon, Span, Title } from '@allxsmith/bestax-bulma';
import { PLACE } from '../content';

/** The flame on a round primary tile, the name in the display face, and the line under it. */
export function Brand({ inverted }: { inverted?: boolean }) {
  return (
    <Flex alignItems="center" gap="3">
      <Icon
        name="fire-flame-curved"
        size="large"
        textSize="5"
        radius="rounded"
        bgColor="primary"
        textColor="white"
      />
      <span>
        <Title
          as="p"
          textSize="4"
          textWeight="semibold"
          display="block"
          mb="0"
          textColor={inverted ? 'white' : undefined}
        >
          {PLACE.name}
        </Title>
        <Span
          display="block"
          textSize="7"
          textColor={inverted ? 'primary' : 'grey'}
          colorShade={inverted ? '80' : undefined}
        >
          {PLACE.line}
        </Span>
      </span>
    </Flex>
  );
}
