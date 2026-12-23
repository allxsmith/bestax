import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router';
import { Breadcrumb, Span } from '@allxsmith/bestax-bulma';

/**
 * Where a page sits: a Breadcrumb whose last item is the page itself. `on`
 * gives every item the text color of a filled band it sits on, which a
 * link's own color doesn't follow.
 */
export function Crumbs({
  items,
  on,
}: {
  /** Each item's words and where it goes. The last is this page. */
  items: [ReactNode, string?][];
  on?: 'primary' | 'link' | 'info' | 'success' | 'warning' | 'danger';
}) {
  const { pathname } = useLocation();
  const words = (label: ReactNode) =>
    on ? (
      <Span textColor={on} colorShade="invert">
        {label}
      </Span>
    ) : (
      label
    );
  return (
    <Breadcrumb aria-label="Where this page sits">
      {items.map(([label, to], i) =>
        i < items.length - 1 ? (
          <li key={i}>
            <Link to={to ?? pathname}>{words(label)}</Link>
          </li>
        ) : (
          <li key={i} className="is-active">
            <Link to={pathname} aria-current="page">
              {words(label)}
            </Link>
          </li>
        )
      )}
    </Breadcrumb>
  );
}
