import { Block, Flex } from '@allxsmith/bestax-bulma';

/**
 * How much a fund swings, as bars out of five. A Rate would read as stars it
 * had earned, and a Progress as a job under way.
 */
export function Swings({ value }: { value: number }) {
  return (
    <Flex display="inline-flex" gap="1" role="img" aria-label={`${value} of 5`}>
      {[1, 2, 3, 4, 5].map(bar => (
        <Block
          key={bar}
          mb="0"
          bgColor={bar <= value ? 'primary' : 'grey-light'}
          radius="normal"
          // No helper sets a width or a height.
          style={{ width: 6, height: bar <= value ? 16 : 6, marginTop: 'auto' }}
        />
      ))}
    </Flex>
  );
}
