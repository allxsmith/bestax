import type { ReactNode } from 'react';
import { Flex, Icon, Paragraph, Strong } from '@allxsmith/bestax-bulma';
import { IconTile } from '../blocks/marketing-kit';

/** An icon on a soft tile beside a bold line and a plain one. */
export function IconRow({
  icon,
  title,
  text,
}: {
  icon: string;
  title: ReactNode;
  text: ReactNode;
}) {
  return (
    <Flex gap="3" alignItems="flex-start" mb="4">
      <IconTile name={icon} />
      <div className="noon-words">
        <Strong display="block">{title}</Strong>
        <Paragraph>{text}</Paragraph>
      </div>
    </Flex>
  );
}

/** A line with a small icon before it, whose words wrap clear of the icon. */
export function IconLine({
  icon,
  children,
}: {
  icon: string;
  children: ReactNode;
}) {
  return (
    <Flex gap="2" mb="2">
      <Icon name={icon} textColor="primary" colorShade="on-scheme" />
      <span className="noon-words">{children}</span>
    </Flex>
  );
}
