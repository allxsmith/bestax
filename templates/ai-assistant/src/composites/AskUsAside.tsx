import { CopyButton, Flex, Paragraph, Strong } from '@allxsmith/bestax-bulma';
import { AskUs } from '../blocks/faq';
import { PRODUCT } from '../content';

/** The FAQ's aside: ask the demo, or write to a person, with a button that copies the address. */
export function AskUsAside() {
  return (
    <AskUs icon="comments" title="Still curious?">
      <Paragraph>
        Ask the demo, or write to us. A person answers within a day.
      </Paragraph>
      <Flex alignItems="center" flexWrap="wrap" gap="2" mt="2">
        <Strong textColor="primary" colorShade="on-scheme">
          {PRODUCT.email}
        </Strong>
        <CopyButton
          value={PRODUCT.email}
          showLabel={false}
          size="small"
          labels={{ copy: 'Copy the address' }}
        />
      </Flex>
    </AskUs>
  );
}
