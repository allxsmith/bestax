import {
  CodeBlock,
  Icon,
  ListItem,
  Flex,
  Stack,
  Paragraph,
} from '@allxsmith/bestax-bulma';
import { Callout } from '../blocks/doc-parts';
import { KINDS, type Change } from '../content';

/** What a release did of one kind: its words, its points and its code. */
export function ChangeView({ change }: { change: Change }) {
  const { icon, color } = KINDS[change.kind];
  return (
    <>
      {change.text && <Paragraph mb="4">{change.text}</Paragraph>}
      {change.points.length > 0 && (
        <Stack as="ul" gap="2" mb="4">
          {change.points.map(point => (
            <ListItem key={point}>
              <Flex gap="2">
                <Icon
                  name={icon}
                  size="small"
                  textColor={color}
                  colorShade="on-scheme"
                  mt="1"
                />
                <span>{point}</span>
              </Flex>
            </ListItem>
          ))}
        </Stack>
      )}
      {change.code && (
        <CodeBlock
          title={change.code.title}
          language={change.code.language}
          code={change.code.code}
          mb="4"
        />
      )}
      {change.callout && (
        <Callout kind={change.callout.kind} title={change.callout.title}>
          {change.callout.text}
        </Callout>
      )}
    </>
  );
}
