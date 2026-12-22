import type { ComponentProps, ReactNode } from 'react';
import { Flex, Icon } from '@allxsmith/bestax-bulma';

/**
 * A line with an icon in the firm's gold before it. A line too long for its
 * column wraps beside the icon, where an IconText would drop under it.
 */
export function IconLine({
  icon,
  iconSize,
  onDark,
  children,
  ...rest
}: {
  icon: string;
  /** `small` sits level with a line of small text. */
  iconSize?: 'small';
  onDark?: boolean;
  children: ReactNode;
} & Pick<ComponentProps<typeof Flex>, 'textWeight' | 'textSize'>) {
  return (
    <Flex alignItems="flex-start" gap="1" {...rest}>
      <Icon
        name={icon}
        size={iconSize}
        textColor="warning"
        colorShade={onDark ? undefined : 'bold'}
        flexShrink="0"
      />
      <span>{children}</span>
    </Flex>
  );
}
