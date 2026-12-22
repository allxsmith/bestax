import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Button, Icon } from '@allxsmith/bestax-bulma';

/** A quiet link on to more, with an arrow. */
export function MoreLink({
  to,
  children,
}: {
  to: string;
  children: ReactNode;
}) {
  return (
    <Button as={Link} to={to} color="ghost" pl="0">
      <span>{children}</span>
      <Icon name="arrow-right" />
    </Button>
  );
}
