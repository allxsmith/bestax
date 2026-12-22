import { Icon, Span, Tag } from '@allxsmith/bestax-bulma';

/** A mark to notice, such as a spoiler, in a yellow that follows the color scheme. */
export function NoteTag({
  icon,
  isRounded,
  mb,
  children,
}: {
  icon: string;
  isRounded?: boolean;
  mb?: '1';
  children: string;
}) {
  return (
    <Tag
      isRounded={isRounded}
      backgroundColor="warning"
      backgroundColorShade="soft"
      mb={mb}
    >
      <Icon
        name={icon}
        size="small"
        textColor="warning"
        colorShade="on-scheme"
      />
      <Span textColor="warning" colorShade="on-scheme">
        {children}
      </Span>
    </Tag>
  );
}
