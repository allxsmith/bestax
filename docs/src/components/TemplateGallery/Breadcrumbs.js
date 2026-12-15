import Link from '@docusaurus/Link';

/**
 * Where a gallery page sits, in Infima's breadcrumbs: each item `{ label,
 * to }`, the last one the page itself, with no link.
 */
export default function Breadcrumbs({ items }) {
  return (
    <nav aria-label="Breadcrumbs" className="margin-bottom--md">
      <ul className="breadcrumbs">
        {items.map((item, i) =>
          i === items.length - 1 ? (
            <li
              key={item.label}
              className="breadcrumbs__item breadcrumbs__item--active"
            >
              <span className="breadcrumbs__link" aria-current="page">
                {item.label}
              </span>
            </li>
          ) : (
            <li key={item.label} className="breadcrumbs__item">
              <Link className="breadcrumbs__link" to={item.to}>
                {item.label}
              </Link>
            </li>
          )
        )}
      </ul>
    </nav>
  );
}
