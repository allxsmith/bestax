import { useEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import Link from '@docusaurus/Link';
import Heading from '@theme/Heading';
import categories from '@site/src/data/componentCategories';
import CATEGORY_ICONS from './icons';
import styles from './styles.module.css';

function FadeInCard({ children, index }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    if (ref.current) {
      observer.observe(ref.current);
    }
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={clsx(styles.fadeIn, visible && styles.visible)}
      style={{ transitionDelay: `${(index % 3) * 60}ms` }}
    >
      {children}
    </div>
  );
}

function CategoryCard({ cat, index }) {
  const Icon = CATEGORY_ICONS[cat.icon];
  return (
    <FadeInCard index={index}>
      <div className={styles.card}>
        <div className={styles.cardHeader}>
          <div className={styles.iconChip}>
            <Icon />
          </div>
          <Heading as="h3" className={styles.cardHeading}>
            {cat.heading}
          </Heading>
          {cat.package && <code className={styles.package}>{cat.package}</code>}
        </div>
        <p className={styles.cardBlurb}>{cat.blurb}</p>
        <div className={styles.pillRow}>
          {cat.items.map(item => (
            <Link key={item.name} to={item.link} className={styles.pill}>
              {item.name}
            </Link>
          ))}
        </div>
      </div>
    </FadeInCard>
  );
}

/**
 * The library's categories, then the packages beside it under a heading of
 * their own, since their components aren't Bulma's.
 */
export default function CategoryCards() {
  const library = categories.filter(cat => !cat.package);
  const packages = categories.filter(cat => cat.package);
  return (
    <section className={styles.section}>
      <div className="container">
        <Heading as="h2" className={styles.sectionHeading}>
          Bulma Supported Components
        </Heading>
        {library.map((cat, i) => (
          <CategoryCard key={cat.heading} cat={cat} index={i} />
        ))}
        {packages.length > 0 && (
          <>
            <Heading
              as="h2"
              className={clsx(styles.sectionHeading, styles.packagesHeading)}
            >
              Packages Built on Bestax
            </Heading>
            {packages.map((cat, i) => (
              <CategoryCard key={cat.heading} cat={cat} index={i} />
            ))}
          </>
        )}
      </div>
    </section>
  );
}
