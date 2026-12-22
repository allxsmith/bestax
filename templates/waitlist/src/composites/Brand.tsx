import { Flex, Icon, Title } from '@allxsmith/bestax-bulma';
import { PRODUCT } from '../content';

/** The mark, a tape on its loop, beside the tool's name as it's typed. */
export function Brand() {
  return (
    <Flex alignItems="center" gap="1">
      <Icon
        name="repeat"
        size="medium"
        radius="large"
        bgColor="primary"
        textColor="primary"
        colorShade="invert"
        flexShrink="0"
      />
      <Title
        as="p"
        textSize="5"
        textWeight="semibold"
        fontFamily="monospace"
        mb="0"
      >
        {PRODUCT.name}
      </Title>
    </Flex>
  );
}
