import { Flex, Icon, Span } from '@allxsmith/bestax-bulma';

const WORDS = ['Easy going', 'Moderate', 'High'];

/** How hard a class is: one to three bolts, and the word for it. */
export function Intensity({ level }: { level: 1 | 2 | 3 }) {
  return (
    <Flex alignItems="center" gap="0.5" textSize="7">
      <Span visibility="sr-only">Intensity:</Span>
      {WORDS.map((word, i) => (
        <Icon
          key={word}
          name="bolt"
          size="small"
          textColor={i < level ? 'primary' : 'grey-light'}
          colorShade={i < level ? 'on-scheme' : undefined}
        />
      ))}
      <Span ml="1">{WORDS[level - 1]}</Span>
    </Flex>
  );
}
