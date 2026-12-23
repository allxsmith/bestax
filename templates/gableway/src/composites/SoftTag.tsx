import type { ReactNode } from 'react';
import { Icon, Span, Tag } from '@allxsmith/bestax-bulma';
import type { Tone } from '../data/homes';

/**
 * A tag in a color's soft shade, on either scheme, as the marketing kit
 * draws it, in every tone a home's status takes.
 */
export function SoftTag({
  color = 'primary',
  icon,
  children,
}: {
  color?: Tone;
  icon?: string;
  children: ReactNode;
}) {
  const words = { textColor: color, colorShade: 'on-scheme' } as const;
  return (
    <Tag isRounded backgroundColor={color} backgroundColorShade="soft">
      {icon && <Icon name={icon} size="small" {...words} />}
      <Span {...words}>{children}</Span>
    </Tag>
  );
}
