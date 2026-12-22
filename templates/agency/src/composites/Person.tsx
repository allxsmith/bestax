import { Avatar, Flex, Span, Strong } from '@allxsmith/bestax-bulma';

/** Who said or does something: their initials on primary's soft shade, their name and a line. */
export function Person({
  name,
  heading = name,
  line,
  size = 48,
}: {
  name: string;
  /** The bold line, where it isn't their name. */
  heading?: string;
  line: string;
  size?: 40 | 48;
}) {
  return (
    <Flex alignItems="center" gap="3">
      <Avatar
        name={name}
        alt=""
        size={size}
        backgroundColor="primary"
        backgroundColorShade="soft"
        className="has-text-primary-bold"
      />
      <span>
        <Strong display="block">{heading}</Strong>
        <Span display="block" textSize="7">
          {line}
        </Span>
      </span>
    </Flex>
  );
}
