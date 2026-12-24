import { Flex, Icon, Paragraph, Strong } from '@allxsmith/bestax-bulma';

/** The line under a table of prices that says what they are. */
export function MockPrices({ children }: { children: string }) {
  return (
    <Flex gap="2" mt="4">
      <Icon
        name="flask"
        size="small"
        textColor="warning"
        colorShade="on-scheme"
      />
      <Paragraph textSize="7" textColor="grey">
        <Strong textColor="warning" colorShade="on-scheme">
          Mock prices.
        </Strong>{' '}
        {children}
      </Paragraph>
    </Flex>
  );
}
