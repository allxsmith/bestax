import React, { useMemo } from 'react';
import clsx from 'clsx';
import Head from '@docusaurus/Head';
import Link from '@docusaurus/Link';
import useBaseUrl from '@docusaurus/useBaseUrl';
import Layout from '@theme/Layout';
import Heading from '@theme/Heading';
import IconExternalLink from '@theme/Icon/ExternalLink';
import {
  AXES,
  EMPTY_STATE,
  SCANNED,
  filterFacets,
  toQuery,
  valueOf,
} from './gallery.mjs';
import { GALLERY, axisPath } from './paths.mjs';
import Breadcrumbs from './Breadcrumbs';
import Preview from './Preview';
import TemplateCard, { badgesOf } from './TemplateCard';
import styles from './styles.module.css';

/** The facet whose values say what has been tested for accessibility. */
const ACCESSIBILITY = 'accessibility';

/** A day, YYYY-MM-DD, as a reader writes it. */
const longDate = day =>
  new Intl.DateTimeFormat('en', { dateStyle: 'long', timeZone: 'UTC' }).format(
    new Date(`${day}T00:00:00Z`)
  );

/** A link to another site, in a new tab, saying so to a screen reader. */
function NewTab({ href, className, children }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
    >
      {children}
      <span className={styles.srOnly}> (opens in a new tab)</span>
    </a>
  );
}

/** A picture of one of the template's pages, under the base URL. */
function Shot({ image, alt, className }) {
  const src = useBaseUrl(image.src);
  return (
    <img
      src={src}
      alt={alt}
      width={image.width}
      height={image.height}
      className={className}
      loading="lazy"
      decoding="async"
    />
  );
}

/** A kind or industry value as links to its page and its parent's. */
function AxisLinks({ axis, value, labels }) {
  const facet = filterFacets(labels).find(item => item.id === axis);
  const parentId = value.split('/')[0];
  const parent = valueOf(facet, parentId);
  const own = valueOf(facet, value);
  return (
    <>
      <Link to={axisPath(axis, parentId)}>{parent.label}</Link>
      {own !== parent && (
        <>
          {' / '}
          <Link to={axisPath(axis, value)}>{own.label}</Link>
        </>
      )}
    </>
  );
}

/** The kind, industries and facets, each value a link to what lists it. */
function Details({ template, labels }) {
  const facets = useMemo(() => filterFacets(labels), [labels]);
  const facetLink = (facetId, value) =>
    `${GALLERY}${toQuery(
      { ...EMPTY_STATE, filters: { [facetId]: [value] } },
      facets
    )}`;
  const rows = [
    {
      term: 'Kind',
      value: <AxisLinks axis="kind" value={template.kind} labels={labels} />,
    },
    template.industries.length > 0 && {
      term: template.industries.length === 1 ? 'Industry' : 'Industries',
      value: template.industries.map((value, i) => (
        <React.Fragment key={value}>
          {i > 0 && ', '}
          <AxisLinks axis="industry" value={value} labels={labels} />
        </React.Fragment>
      )),
    },
    ...facets
      .filter(facet => !AXES.some(axis => axis.id === facet.id))
      .filter(facet => facet.id !== ACCESSIBILITY)
      .filter(facet => (template.facets[facet.id] ?? []).length > 0)
      .map(facet => ({
        term: facet.label,
        value: template.facets[facet.id].map((id, i) => (
          <React.Fragment key={id}>
            {i > 0 && ', '}
            <Link
              to={facetLink(facet.id, id)}
              title={valueOf(facet, id)?.description}
            >
              {valueOf(facet, id)?.label ?? id}
            </Link>
          </React.Fragment>
        )),
      })),
    template.tags.length > 0 && {
      term: 'Tags',
      value: template.tags.map((tag, i) => (
        <React.Fragment key={tag}>
          {i > 0 && ', '}
          <Link to={`${GALLERY}${toQuery({ ...EMPTY_STATE, q: tag }, facets)}`}>
            {tag}
          </Link>
        </React.Fragment>
      )),
    },
    { term: 'Added', value: longDate(template.added) },
    template.updated !== template.added && {
      term: 'Last updated',
      value: longDate(template.updated),
    },
  ].filter(Boolean);
  return (
    <dl className={styles.details}>
      {rows.map(row => (
        <div key={row.term} className={styles.detailRow}>
          <dt>{row.term}</dt>
          <dd>{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * The template's custom pieces, by category (customPiecesOf in the plugin):
 * a block or scene linked to its entry on the Blocks page, a file linked to
 * it in the repo, with what more there is to say of each.
 */
function CustomPieces({ custom }) {
  const name = item => {
    if (item.to) return <Link to={item.to}>{item.name}</Link>;
    if (item.href) {
      return (
        <Link href={item.href}>
          <code>{item.name}</code>
        </Link>
      );
    }
    return <code>{item.name}</code>;
  };
  return (
    <dl className={styles.details}>
      {custom.map(category => (
        <div key={category.key} className={styles.detailRow}>
          <dt>{category.label}</dt>
          <dd>
            <ul className={clsx('clean-list', styles.customList)}>
              {/* Two parts may share a title, so the place keeps each key apart. */}
              {category.items.map((item, i) => (
                <li key={`${i}-${item.name}`}>
                  {name(item)}
                  {item.detail && (
                    <span className={styles.customDetail}>
                      {' '}
                      ({item.detail})
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * The template's pages, each with its own picture where there is one, and a
 * link to it in the live demo where there is one.
 */
function Pages({ template }) {
  const shots = new Map(template.preview.pages.map(page => [page.path, page]));
  const withShots = template.pages.some(page => shots.has(page.path));
  return (
    <ol
      className={clsx(
        'clean-list',
        withShots ? styles.pageShots : styles.pageList
      )}
    >
      {template.pages.map(page => {
        const body = (
          <>
            {shots.has(page.path) && (
              <Shot
                image={shots.get(page.path).card}
                alt=""
                className={styles.pageShot}
              />
            )}
            <span>{page.title}</span>
          </>
        );
        return (
          <li key={page.path}>
            {page.url ? (
              <NewTab href={page.url} className={styles.pageLink}>
                {body}
              </NewTab>
            ) : (
              body
            )}
          </li>
        );
      })}
    </ol>
  );
}

/** Who made it, where a port comes from, and its license. */
function Credit({ template }) {
  const { origin, license, source } = template;
  const author = origin.author.url ? (
    <NewTab href={origin.author.url}>{origin.author.name}</NewTab>
  ) : (
    origin.author.name
  );
  return (
    <>
      {origin.type === 'ported' ? (
        <p>
          Ported to bestax from{' '}
          <NewTab href={origin.source}>the original</NewTab> by {author}, as it
          stood at commit{' '}
          <NewTab href={`${origin.source}/tree/${origin.sourceSha}`}>
            <code>{origin.sourceSha.slice(0, 7)}</code>
          </NewTab>
          .
        </p>
      ) : (
        <p>Made by {author}.</p>
      )}
      <p>
        Licensed under {license}
        {origin.copyright && (
          <>
            , and its <NewTab href={`${source}/LICENSE`}>LICENSE</NewTab> keeps
            the original&apos;s notice, {origin.copyright}
          </>
        )}
        .
      </p>
    </>
  );
}

/** What a scan's result says, or that there is none yet. */
const SCAN_STATES = new Map([
  [true, 'Passes'],
  [false, 'Fails'],
  [null, 'No scan yet'],
]);

/**
 * What has been checked for accessibility, value by value. The scan's row
 * comes from the scan's result alone (`template.scan`, which the plugin's
 * a11yScanOf gives), never from the manifest, which may not claim it; the
 * others are checks a person makes, which the manifest records.
 */
function Accessibility({ template, labels }) {
  const facet = labels.facets.find(item => item.id === ACCESSIBILITY);
  if (!facet) return null;
  const stateOf = value =>
    value.id === SCANNED
      ? {
          text: SCAN_STATES.get(template.scan ?? null),
          done: template.scan === true,
        }
      : {
          text: template.accessibility.includes(value.id)
            ? 'Tested'
            : 'Not tested yet',
          done: template.accessibility.includes(value.id),
        };
  return (
    <ul className={clsx('clean-list', styles.checks)}>
      {facet.values.map(value => {
        const { text, done } = stateOf(value);
        return (
          <li key={value.id}>
            <span className={styles.checkLabel}>{value.label}</span>
            <span className={clsx(styles.checkState, done && styles.checkDone)}>
              {text}
            </span>
            <span className={styles.checkDescription}>{value.description}</span>
          </li>
        );
      })}
    </ul>
  );
}

/** A section of the page, with its heading. */
function Section({ id, title, children }) {
  return (
    <section className={styles.detailSection} aria-labelledby={id}>
      <Heading as="h2" id={id}>
        {title}
      </Heading>
      {children}
    </section>
  );
}

/**
 * A template's page, at /templates/<slug>: a look at it, the ways to start
 * from it that work today, its pages, the components it uses and its custom
 * pieces apart from them, how it is tagged, its credit and license, what has
 * been tested for accessibility, and the templates nearest to it.
 */
export default function TemplatePage({ labels, template, related }) {
  const kindId = template.kind.split('/')[0];
  const kind = labels.kinds.find(item => item.id === kindId);
  const image = useBaseUrl(template.preview.social.src, { absolute: true });
  return (
    <Layout
      title={`${template.title} template`}
      description={template.description}
    >
      <Head>
        <meta property="og:image" content={image} />
        <meta name="twitter:image" content={image} />
      </Head>
      <main className="container margin-vert--lg">
        <Breadcrumbs
          items={[
            { label: 'Templates', to: GALLERY },
            { label: kind.label, to: axisPath('kind', kindId) },
            { label: template.title },
          ]}
        />
        <div className={styles.hero}>
          <Preview template={template} />
          <div className={styles.summary}>
            <Heading as="h1">{template.title}</Heading>
            <p className={styles.lead}>{template.description}</p>
            <ul className={clsx('clean-list', styles.badges)}>
              {badgesOf(template, labels).map(badge => (
                <li
                  key={badge.label}
                  title={badge.title}
                  className={clsx(
                    styles.badge,
                    badge.isKind && styles.kindBadge
                  )}
                >
                  {badge.label}
                </li>
              ))}
            </ul>
            <div className={styles.actions}>
              <NewTab
                href={template.stackblitz}
                className="button button--primary"
              >
                Open in StackBlitz <IconExternalLink width={12} height={12} />
              </NewTab>
              {template.demo && (
                <NewTab
                  href={template.demo}
                  className="button button--secondary"
                >
                  Open the live demo <IconExternalLink width={12} height={12} />
                </NewTab>
              )}
              <NewTab
                href={template.source}
                className="button button--secondary"
              >
                View the code <IconExternalLink width={12} height={12} />
              </NewTab>
            </div>
          </div>
        </div>
        <div className={styles.detailBody}>
          <Section id="pages" title="Pages">
            <Pages template={template} />
          </Section>
          {template.components && (
            <Section id="components" title="Components used">
              <ul className={clsx('clean-list', styles.chipLinks)}>
                {template.components.map(component => (
                  <li key={component.name}>
                    <Link
                      to={`/docs/api/${component.page}`}
                      className={styles.chipLink}
                    >
                      <code>{component.name}</code>
                    </Link>
                  </li>
                ))}
              </ul>
            </Section>
          )}
          {template.custom?.length > 0 && (
            <Section id="custom" title="Custom pieces">
              <p className={styles.customIntro}>
                What the template brings beyond the bestax-bulma components: the
                shared blocks and scenes it holds, and what it builds or styles
                on its own.
              </p>
              <CustomPieces custom={template.custom} />
            </Section>
          )}
          <Section id="details" title="About this template">
            <Details template={template} labels={labels} />
          </Section>
          <Section id="credit" title="Credit and license">
            <Credit template={template} />
          </Section>
          <Section id="accessibility" title="Accessibility">
            <Accessibility template={template} labels={labels} />
          </Section>
          {related.length > 0 && (
            <Section id="related" title="Related templates">
              <ul className={clsx('clean-list', styles.grid)}>
                {related.map(row => (
                  <TemplateCard key={row.slug} row={row} labels={labels} />
                ))}
              </ul>
            </Section>
          )}
        </div>
      </main>
    </Layout>
  );
}
