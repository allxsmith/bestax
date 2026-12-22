import type { ReactNode } from 'react';
import { Flex, Tag, type TagProps } from '@allxsmith/bestax-bulma';

/** A tag in a color's soft shade, which follows the page into dark mode. */
export function SoftTag({
  color,
  children,
  ...props
}: Omit<TagProps, 'color' | 'children'> & {
  color: 'primary' | 'info' | 'success' | 'warning' | 'danger';
  children: ReactNode;
}) {
  return (
    <Tag backgroundColor={color} backgroundColorShade="soft" {...props}>
      <Flex
        as="span"
        alignItems="center"
        gap="1.5"
        textColor={color}
        colorShade="on-scheme"
      >
        {children}
      </Flex>
    </Tag>
  );
}
