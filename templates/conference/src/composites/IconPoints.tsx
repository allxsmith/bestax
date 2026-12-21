import {
  Flex,
  Icon,
  ListItem,
  Span,
  UnorderedList,
} from '@allxsmith/bestax-bulma';

/** A list of points, each after an icon on a small soft tile. */
export function IconPoints({
  points,
  tone = 'primary',
}: {
  points: Array<[icon: string, text: string]>;
  tone?: 'primary' | 'success';
}) {
  return (
    <UnorderedList>
      {points.map(([icon, text]) => (
        <ListItem key={text} mb="3">
          <Flex alignItems="center" gap="3">
            <Icon
              name={icon}
              radius="normal"
              bgColor={tone}
              backgroundColorShade="soft"
              textColor={tone}
              colorShade="on-scheme"
              size="medium"
              flexShrink="0"
            />
            <Span>{text}</Span>
          </Flex>
        </ListItem>
      ))}
    </UnorderedList>
  );
}
