import { Box, Flex, Paragraph, Span, Strong } from '@allxsmith/bestax-bulma';
import { APP } from '../content';
import { Mark } from './Brand';

/** A reminder as it lands on a phone, laid over the hero's phones. */
export function PushCard() {
  return (
    <Box
      className="rain-push"
      p="3"
      mb="0"
      display="flex"
      gap="1.5"
      role="img"
      aria-label="A reminder from Rainpip: Marlo is thirsty, 10 ounces today. Skip the balcony, rain is coming."
    >
      <Mark size="medium" />
      <div className="rain-grow">
        <Flex justifyContent="space-between">
          <Strong>{APP.name}</Strong>
          <Span textSize="7" textColor="grey">
            now
          </Span>
        </Flex>
        <Paragraph className="rain-tinted" textSize="7">
          Marlo is thirsty: 10 oz today.
        </Paragraph>
        <Paragraph textColor="grey" textSize="7">
          Skip the balcony, rain is coming.
        </Paragraph>
      </div>
    </Box>
  );
}
