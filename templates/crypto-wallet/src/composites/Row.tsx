import type { ReactNode } from 'react';
import { Icon, ListItem, Strong } from '@allxsmith/bestax-bulma';

/** One line of a card: a round picture, what it is, and what you can do with it. */
export const Row = ({
  icon,
  title,
  children,
  actions,
}: {
  icon: string;
  title: string;
  children: ReactNode;
  actions?: ReactNode;
}) => (
  <ListItem className="row">
    <span className="roundel">
      <Icon name={icon} />
    </span>
    <div className="row-words">
      <Strong>{title}</Strong>
      <div>{children}</div>
    </div>
    {actions && <div className="row-actions">{actions}</div>}
  </ListItem>
);
