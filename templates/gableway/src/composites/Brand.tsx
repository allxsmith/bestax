import { Flex, Icon, Paragraph, Span, Strong } from '@allxsmith/bestax-bulma';
import { SITE } from '../data/homes';

/** Gableway's mark, a house on a primary tile, its name and what it is. */
export function Brand() {
  return (
    <Flex alignItems="center" gap="1">
      <Icon
        name="house-chimney"
        size="medium"
        radius="normal"
        bgColor="primary"
        textColor="white"
      />
      <Paragraph>
        <Strong display="block" textSize="5" textWeight="bold">
          {SITE.name}
        </Strong>
        <Span textSize="7" textColor="grey">
          {SITE.line}
        </Span>
      </Paragraph>
    </Flex>
  );
}
