import { Link } from 'react-router';
import { Breadcrumb } from '@allxsmith/bestax-bulma';

/** The page this one is under, and this one. */
export function Crumbs({
  under,
  to,
  here,
}: {
  under: string;
  to: string;
  here: string;
}) {
  return (
    <Breadcrumb className="noon-crumbs" mb="4">
      <li>
        <Link to={to}>{under}</Link>
      </li>
      <li className="is-active">
        <a aria-current="page" href="#main">
          {here}
        </a>
      </li>
    </Breadcrumb>
  );
}
