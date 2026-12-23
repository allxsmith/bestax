import { Link } from 'react-router';
import { Breadcrumb, Span } from '@allxsmith/bestax-bulma';

/** Where a page sits, from the help center's front page down. */
export function Trail({
  pages = [],
  here,
}: {
  pages?: { to: string; label: string }[];
  here: string;
}) {
  return (
    <Breadcrumb size="small" mb="4">
      {[{ to: '/', label: 'Help' }, ...pages].map(page => (
        <li key={page.to}>
          <Link to={page.to}>{page.label}</Link>
        </li>
      ))}
      <li>
        <Span px="2" aria-current="page">
          {here}
        </Span>
      </li>
    </Breadcrumb>
  );
}
