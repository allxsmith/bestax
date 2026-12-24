import { Link } from 'react-router';
import { Breadcrumb } from '@allxsmith/bestax-bulma';

/** The way back up from a page, whose own name comes last. */
export function Crumbs({ items }: { items: { label: string; to: string }[] }) {
  return (
    <Breadcrumb aria-label="Where you are">
      {items.map(({ label, to }, index) => {
        const here = index === items.length - 1;
        return (
          <li key={to} className={here ? 'is-active' : undefined}>
            <Link to={to} aria-current={here ? 'page' : undefined}>
              {label}
            </Link>
          </li>
        );
      })}
    </Breadcrumb>
  );
}
