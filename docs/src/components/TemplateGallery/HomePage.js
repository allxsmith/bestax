import { useMemo } from 'react';
import clsx from 'clsx';
import Link from '@docusaurus/Link';
import Layout from '@theme/Layout';
import Heading from '@theme/Heading';
import {
  axisTiles,
  filterFacets,
  isFiltered,
  rails,
  toQuery,
  EMPTY_STATE,
} from './gallery.mjs';
import {
  BLOCKS,
  GALLERY,
  collectionPath,
  industryPath,
  kindPath,
} from './paths.mjs';
import SearchBox from './SearchBox';
import TemplateBrowser from './TemplateBrowser';
import TemplateCard from './TemplateCard';
import { useGalleryState } from './state';
import styles from './styles.module.css';

const TITLE = 'Templates';

/** How a rail's link names the order it opens the grid in. */
const SORT_LABELS = { newest: 'newest', updated: 'most recently updated' };
const DESCRIPTION =
  'Complete sites built with bestax, to browse by kind and industry, open in StackBlitz and make your own.';
const AWESOME = 'https://github.com/aldi/awesome-bulma-templates';

/** The kinds of site the templates are, each a link to its page. */
function KindTiles({ rows, labels }) {
  const tiles = axisTiles(rows, labels, 'kinds');
  return (
    <section className={styles.homeSection} aria-labelledby="by-kind">
      <Heading as="h2" id="by-kind" className={styles.sectionTitle}>
        Browse by kind
      </Heading>
      <ul className={clsx('clean-list', styles.tiles)}>
        {tiles.map(tile => (
          <li key={tile.id}>
            <Link to={kindPath(tile.id)} className={styles.tile}>
              <span className={styles.tileLabel}>{tile.label}</span>
              <span className={styles.tileCount}>
                {tile.count} {tile.count === 1 ? 'template' : 'templates'}
              </span>
              <span className={styles.tileDescription}>{tile.description}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The industries the templates are for, each a link to its page. */
function IndustryLinks({ rows, labels }) {
  const tiles = axisTiles(rows, labels, 'industries');
  if (tiles.length === 0) return null;
  return (
    <section className={styles.homeSection} aria-labelledby="by-industry">
      <Heading as="h2" id="by-industry" className={styles.sectionTitle}>
        Browse by industry
      </Heading>
      <ul className={clsx('clean-list', styles.chipLinks)}>
        {tiles.map(tile => (
          <li key={tile.id}>
            <Link to={industryPath(tile.id)} className={styles.chipLink}>
              {tile.label}
              <span className={styles.count}>{tile.count}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The hand-picked collections, each a link to its page. */
function Collections({ collections }) {
  if (collections.length === 0) return null;
  return (
    <section className={styles.homeSection} aria-labelledby="collections">
      <Heading as="h2" id="collections" className={styles.sectionTitle}>
        Collections
      </Heading>
      <ul className={clsx('clean-list', styles.tiles)}>
        {collections.map(collection => (
          <li key={collection.id}>
            <Link to={collectionPath(collection.id)} className={styles.tile}>
              <span className={styles.tileLabel}>{collection.title}</span>
              <span className={styles.tileCount}>
                {collection.count}{' '}
                {collection.count === 1 ? 'template' : 'templates'}
              </span>
              <span className={styles.tileDescription}>
                {collection.description}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The rails: Featured, New this month, Starters and what bestax alone has. */
function Rails({ rows, labels, today, facets }) {
  return rails(rows, { today }).map(rail => {
    const more = rail.more && {
      ...EMPTY_STATE,
      ...rail.more,
      filters: rail.more.filters ?? {},
    };
    return (
      <section
        key={rail.id}
        className={styles.homeSection}
        aria-labelledby={`rail-${rail.id}`}
      >
        <div className={styles.railHead}>
          <Heading
            as="h2"
            id={`rail-${rail.id}`}
            className={styles.sectionTitle}
          >
            {rail.title}
          </Heading>
          {more && rail.count > rail.rows.length && (
            <Link to={`${GALLERY}${toQuery(more, facets)}#results`}>
              {rail.more.filters ? (
                <>
                  See all {rail.count}
                  <span className={styles.srOnly}> in {rail.title}</span>
                </>
              ) : (
                `See every template, ${SORT_LABELS[more.sort]} first`
              )}
            </Link>
          )}
        </div>
        <ul className={clsx('clean-list', styles.grid)}>
          {rail.rows.map(row => (
            <TemplateCard key={row.slug} row={row} labels={labels} />
          ))}
        </ul>
      </section>
    );
  });
}

/**
 * The gallery's home, at /templates: the search, the kinds of site, the
 * industries, the collections, the rails, then every template in the grid. Once a search or a filter is set,
 * the grid is all it shows.
 */
export default function HomePage({ labels, rows, today, collections, blocks }) {
  const facets = useMemo(() => filterFacets(labels), [labels]);
  const [state, setState] = useGalleryState(facets);
  const filtered = isFiltered(state);
  return (
    <Layout title={TITLE} description={DESCRIPTION}>
      <main className="container margin-vert--lg">
        <header className={styles.header}>
          <Heading as="h1">{TITLE}</Heading>
          <p className={styles.lead}>{DESCRIPTION}</p>
          <p className={styles.credit}>
            A ported template credits its original author on its page. The first
            ports are free Bulma templates from aldi&apos;s{' '}
            <Link href={AWESOME}>awesome-bulma-templates</Link>, rebuilt with
            bestax components.
            {blocks && (
              <>
                {' '}
                Templates share their sections and pictures as{' '}
                <Link to={BLOCKS}>blocks and scenes</Link>.
              </>
            )}
          </p>
          <SearchBox
            state={state}
            setState={setState}
            className={styles.homeSearch}
          />
        </header>
        {!filtered && rows.length > 0 && (
          <>
            <KindTiles rows={rows} labels={labels} />
            <IndustryLinks rows={rows} labels={labels} />
            <Collections collections={collections} />
            <Rails rows={rows} labels={labels} today={today} facets={facets} />
          </>
        )}
        <TemplateBrowser
          labels={labels}
          rows={rows}
          title={filtered ? 'Matching templates' : 'All templates'}
          search={false}
        />
      </main>
    </Layout>
  );
}
