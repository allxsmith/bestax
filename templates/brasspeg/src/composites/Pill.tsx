import type { ReactNode } from 'react';
import { Icon, Tag } from '@allxsmith/bestax-bulma';

/** A word or two on a tint, in the template's own colors for each tone. */
export function Pill({
  tone = 'plain',
  icon,
  className,
  children,
}: {
  tone?: 'plain' | 'bad' | 'old' | 'good';
  icon?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Tag
      isRounded
      className={['pill', `is-${tone}-pill`, className]
        .filter(Boolean)
        .join(' ')}
    >
      {icon && <Icon name={icon} size="small" />}
      <span>{children}</span>
    </Tag>
  );
}
