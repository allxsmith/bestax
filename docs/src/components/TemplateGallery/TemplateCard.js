import { useState } from 'react';
import clsx from 'clsx';
import Link from '@docusaurus/Link';
import useBaseUrl from '@docusaurus/useBaseUrl';
import Heading from '@theme/Heading';
import { rowValues } from './gallery.mjs';
import { templatePath } from './paths.mjs';
import styles from './styles.module.css';

/**
 * The small badges a card shows after its kind, each when the template has
 * one of `values` in its `facet`; the tooltip is that facet value's
 * description in the taxonomy.
 */
const BADGES = [
  // A dark scheme on its own or beside a light one: the Color scheme filter
  // tells those apart, the badge says a dark scheme is there.
  { label: 'Dark mode', facet: 'scheme', values: ['dark', 'both'] },
  { label: 'Charts', facet: 'uses', values: ['charts'] },
  { label: 'AI', facet: 'uses', values: ['ai'] },
  { label: 'Ported', facet: 'origin', values: ['ported'] },
];

/** A facet value's description, for a badge's tooltip. */
function describe(labels, facetId, valueId) {
  return labels.facets
    .find(facet => facet.id === facetId)
    ?.values.find(value => value.id === valueId)?.description;
}

/** The badges a row earns: its kind first, then BADGES in order. */
export function badgesOf(row, labels) {
  const kind = labels.kinds.find(item => item.id === row.kind.split('/')[0]);
  const badges = kind
    ? [{ label: kind.label, title: kind.description, isKind: true }]
    : [];
  for (const badge of BADGES) {
    const value = rowValues(row, badge.facet).find(id =>
      badge.values.includes(id)
    );
    if (value) {
      badges.push({
        label: badge.label,
        title: describe(labels, badge.facet, value),
      });
    }
  }
  return badges;
}

/**
 * One template in a grid: its screenshot, title, description and badges.
 * The title's link covers the whole card, so the card opens the template's
 * page from anywhere on it with one stop for the keyboard. Where the
 * template has a capture of its whole home page, hovering the card scrolls
 * slowly down it. That capture is the largest picture a card has, so it
 * loads on the first hover, not with the grid, and the scroll waits for it.
 */
export default function TemplateCard({ row, labels, headingLevel = 'h3' }) {
  const { slug, title, description, image, tall } = row;
  const src = useBaseUrl(image.src);
  const tallSrc = useBaseUrl(tall?.src ?? '');
  const [hovered, setHovered] = useState(false);
  const [tallLoaded, setTallLoaded] = useState(false);
  // Under reduced motion the capture never scrolls, so it never loads.
  const hover = () => {
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setHovered(true);
    }
  };
  return (
    <li
      className={styles.card}
      // On the card, which the title's link covers, not on the picture.
      onMouseEnter={tall ? hover : undefined}
    >
      <div className={styles.shot}>
        <img
          src={src}
          alt=""
          width={image.width}
          height={image.height}
          loading="lazy"
          decoding="async"
        />
        {tall && hovered && (
          <img
            className={clsx(styles.tall, tallLoaded && styles.tallReady)}
            onLoad={() => setTallLoaded(true)}
            src={tallSrc}
            alt=""
            width={tall.width}
            height={tall.height}
            decoding="async"
          />
        )}
      </div>
      <div className={styles.body}>
        <Heading as={headingLevel} className={styles.cardTitle}>
          <Link to={templatePath(slug)} className={styles.cardLink}>
            {title}
          </Link>
        </Heading>
        <p className={styles.cardDescription}>{description}</p>
        <ul className={clsx('clean-list', styles.badges)}>
          {badgesOf(row, labels).map(badge => (
            <li
              key={badge.label}
              title={badge.title}
              className={clsx(styles.badge, badge.isKind && styles.kindBadge)}
            >
              {badge.label}
            </li>
          ))}
        </ul>
      </div>
    </li>
  );
}
