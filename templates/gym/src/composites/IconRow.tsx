import type { ReactNode } from 'react';
import { Flex, Icon, Paragraph, Strong } from '@allxsmith/bestax-bulma';

/** An icon on a small soft tile beside a bold line and a plain one. */
export function IconRow({
  icon,
  title,
  text,
  onSoft,
}: {
  icon: string;
  title: ReactNode;
  text?: ReactNode;
  /** On the soft band, where a soft tile would vanish. */
  onSoft?: boolean;
}) {
  return (
    <Flex gap="1.5" alignItems="flex-start">
      <Icon
        name={icon}
        size="medium"
        radius="normal"
        bgColor="primary"
        backgroundColorShade={onSoft ? undefined : 'soft'}
        textColor={onSoft ? 'white' : 'primary'}
        colorShade={onSoft ? undefined : 'on-scheme'}
        flexShrink="0"
      />
      <div>
        <Strong display="block">{title}</Strong>
        {text && <Paragraph>{text}</Paragraph>}
      </div>
    </Flex>
  );
}
