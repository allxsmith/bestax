import type { ReactNode } from 'react';
import { Icon, Span, Tag } from '@allxsmith/bestax-bulma';

/**
 * A tag on its color's soft shade, which follows the scheme: `Tag`'s own
 * `isLight` stays pale on a dark page.
 */
export function SoftTag({
  color,
  icon,
  children,
}: {
  color: 'info' | 'link' | 'success' | 'warning' | 'danger';
  icon: string;
  children: ReactNode;
}) {
  return (
    <Tag backgroundColor={color} backgroundColorShade="soft">
      <Icon
        name={icon}
        size="small"
        mr="1"
        textColor={color}
        colorShade="on-scheme"
      />
      <Span textColor={color} colorShade="on-scheme">
        {children}
      </Span>
    </Tag>
  );
}
