import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Breadcrumb } from '@allxsmith/bestax-bulma';

/** The trail over a status page's heading: Status, then where this is. */
export function PageTop({
  crumbs,
}: {
  crumbs: Array<[label: string, to?: string]>;
}): ReactNode {
  return (
    <Breadcrumb size="small">
      <li>
        <Link to="/">Status</Link>
      </li>
      {crumbs.map(([label, to]) =>
        to ? (
          <li key={label}>
            <Link to={to}>{label}</Link>
          </li>
        ) : (
          <li key={label} className="is-active">
            <a href="#main" aria-current="page">
              {label}
            </a>
          </li>
        )
      )}
    </Breadcrumb>
  );
}
