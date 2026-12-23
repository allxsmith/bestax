import { Link as RouterLink } from 'react-router';
import { Icon, Link } from '@allxsmith/bestax-bulma';

/** A link on to another page, with an arrow. */
export function MoreLink({ to, children }: { to: string; children: string }) {
  return (
    <Link as={RouterLink} to={to} textWeight="semibold">
      {children} <Icon name="arrow-right" size="small" />
    </Link>
  );
}
