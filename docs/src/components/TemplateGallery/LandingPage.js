import clsx from 'clsx';
import Link from '@docusaurus/Link';
import Layout from '@theme/Layout';
import Heading from '@theme/Heading';
import { AXES } from './gallery.mjs';
import { GALLERY, axisPath } from './paths.mjs';
import TemplateBrowser from './TemplateBrowser';
import Breadcrumbs from './Breadcrumbs';
import styles from './styles.module.css';

/** The filters a landing page leaves out: the axis it is narrowed to. */
const OMIT = Object.fromEntries(AXES.map(axis => [axis.id, [axis.id]]));

/**
 * A kind's or an industry's page, at /templates/kind/<value> or
 * /templates/industry/<value>, and the same for a subkind or subindustry:
 * the value's intro from templates/taxonomy.json, links to the values
 * below it (or beside it) that have templates, then its templates in the
 * grid with the other filters.
 */
export default function LandingPage({
  labels,
  axis,
  value,
  label,
  description,
  intro,
  parent,
  children,
  rows,
}) {
  const axisLabel = AXES.find(item => item.id === axis).label;
  const crumbs = [
    { label: 'Templates', to: GALLERY },
    ...(parent
      ? [{ label: parent.label, to: axisPath(axis, parent.value) }]
      : []),
    { label },
  ];
  return (
    <Layout title={`${label} templates`} description={description}>
      <main className="container margin-vert--lg">
        <Breadcrumbs items={crumbs} />
        <header className={styles.landingHeader}>
          <p className={styles.eyebrow}>{axisLabel}</p>
          <Heading as="h1">{label} templates</Heading>
          <p className={styles.intro}>{intro}</p>
        </header>
        {children.length > 0 && (
          <nav
            aria-label={
              parent
                ? `More in ${parent.label}`
                : `${axis === 'kind' ? 'Subkinds' : 'Subindustries'} of ${label}`
            }
            className={styles.homeSection}
          >
            <ul className={clsx('clean-list', styles.chipLinks)}>
              {children.map(child => (
                <li key={child.value}>
                  <Link
                    to={axisPath(axis, child.value)}
                    className={clsx(
                      styles.chipLink,
                      child.value === value && styles.chipLinkOn
                    )}
                    aria-current={child.value === value ? 'page' : undefined}
                  >
                    {child.label}
                    <span className={styles.count}>{child.count}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
        <TemplateBrowser
          labels={labels}
          rows={rows}
          omit={OMIT[axis]}
          title="Templates"
        />
      </main>
    </Layout>
  );
}
