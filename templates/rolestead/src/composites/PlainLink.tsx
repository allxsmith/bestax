import { Link as RouterLink, type LinkProps } from 'react-router';
import { Link } from '@allxsmith/bestax-bulma';

/** A link in the color of the words around it, for a card's title. */
export function PlainLink({
  to,
  children,
}: Pick<LinkProps, 'to' | 'children'>) {
  return (
    <Link as={RouterLink} to={to} textColor="inherit">
      {children}
    </Link>
  );
}
