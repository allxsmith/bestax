import { Link } from 'react-router';
import { Breadcrumb } from '@allxsmith/bestax-bulma';

/** The way back up from a page. The last is the page itself. */
export function Crumbs({ items }: { items: [label: string, to: string][] }) {
  return (
    <Breadcrumb size="small" mb="4">
      {items.map(([label, to], i) =>
        i === items.length - 1 ? (
          <li key={to} className="is-active">
            <Link to={to} aria-current="page">
              {label}
            </Link>
          </li>
        ) : (
          <li key={to}>
            <Link to={to}>{label}</Link>
          </li>
        )
      )}
    </Breadcrumb>
  );
}
