import type { ReactNode } from 'react';
import { Icon, Span, Tag, type TagProps } from '@allxsmith/bestax-bulma';
import type { Company } from '../data/jobs';

/**
 * A tag in a color's soft shade, on either scheme. Tag's own `isLight`
 * stays near white on a dark page.
 */
export function SoftTag({
  tone,
  icon,
  size,
  children,
}: {
  tone: Company['tone'];
  icon?: string;
  size?: TagProps['size'];
  children: ReactNode;
}) {
  const color = { textColor: tone, colorShade: 'on-scheme' } as const;
  return (
    <Tag
      isRounded
      size={size}
      backgroundColor={tone}
      backgroundColorShade="soft"
    >
      {icon && <Icon name={icon} size="small" {...color} />}
      <Span {...color}>{children}</Span>
    </Tag>
  );
}
