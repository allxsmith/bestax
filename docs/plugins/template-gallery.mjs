/**
 * The template gallery's pages and their data, built from the templates as
 * scripts/lib/templates.mjs reads them. plugins/templates.js calls
 * loadGallery and adds a route for each page it returns.
 *
 * Every page is a static page the build writes, so a search engine indexes
 * each one:
 *
 * - the gallery's home, at /templates;
 * - a landing page for each kind and industry a template carries, and each
 *   subkind and subindustry, opening with the value's intro from
 *   templates/taxonomy.json (a value no template carries gets no page);
 * - a page for each hand-picked collection in templates/collections.json;
 * - a page for each template.
 *
 * A listing page gets the rows of its own templates, a compact index of what
 * a card shows and the search reads, never the full records, and every page
 * shares one module of the taxonomy's labels. The shapes are in
 * src/components/TemplateGallery/gallery.mjs, which works with them in the
 * browser, and paths.mjs there says where each page lives.
 *
 * What a template's manifest leaves out and a tool works out comes in here,
 * each from one function, so a tool that starts producing it plugs in at one
 * point: previewOf (the screenshots, from #2704's index), demoOf (the live
 * demo, from #2705's), usageOf (the components and the Uses facet, from the
 * coverage scan), a11yScanOf (whether its pages pass the accessibility scan)
 * and lastUpdated (the day its files last changed).
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { docsRoute } from '../../scripts/lib/docs-url.mjs';
import { hostedDemoUrl } from '../../scripts/lib/demo-host.mjs';
import { checkDemoIndex } from '../../scripts/lib/template-demos.mjs';
import {
  INDEX_FILE,
  cardPage,
  checkShotIndex,
  schemesOf,
  shotUrl,
} from '../../scripts/lib/template-shots.mjs';
import {
  CUSTOM_CATEGORIES,
  controlLabel,
  readComponentIndex,
  templateUsage,
} from '../../scripts/lib/template-imports.mjs';
import {
  CARD_PAGE,
  TEMPLATES_DIR,
  featuredFirst,
  hasPreview,
  pageUrl,
  partDir,
  partId,
  partOfPath,
  partSlug,
  projectDirs,
  readTemplates,
  sourceUrl,
  stackblitzUrl,
  trackedTemplates,
} from '../../scripts/lib/templates.mjs';
import {
  AXES,
  QUERY_KEYS,
  SCANNED,
} from '../src/components/TemplateGallery/gallery.mjs';
import {
  BLOCKS,
  GALLERY,
  RESERVED_SLUGS,
  axisPath,
  collectionPath,
  templatePath,
} from '../src/components/TemplateGallery/paths.mjs';

/** The component each kind of page renders. */
export const COMPONENTS = {
  home: '@site/src/components/TemplateGallery/HomePage',
  landing: '@site/src/components/TemplateGallery/LandingPage',
  collection: '@site/src/components/TemplateGallery/CollectionPage',
  template: '@site/src/components/TemplateGallery/TemplatePage',
  blocks: '@site/src/components/TemplateGallery/BlocksPage',
};

/** Related templates a template's page shows, at most. */
export const RELATED_SIZE = 4;

/**
 * What the pages need of the taxonomy: each value's id, label and
 * description. The intros go only to the landing page that opens with one.
 */
export function labelsOf(taxonomy) {
  const value = ({ id, label, description }) => ({ id, label, description });
  const group = item => ({
    ...value(item),
    children: item.children.map(value),
  });
  return {
    kinds: taxonomy.kinds.map(group),
    industries: taxonomy.industries.map(group),
    facets: taxonomy.facets.map(facet => ({
      ...value(facet),
      values: facet.values.map(value),
    })),
  };
}

/**
 * Where the docs build finds the generated indexes, relative to the docs
 * folder, when it has them: the screenshots' (#2704), which the screenshot
 * script writes beside its images, and the demos' (#2705), which the docs
 * deploy fetches from HOST_INDEX_URL in scripts/lib/demo-host.mjs.
 * Git ignores both, so a checkout without them builds the gallery with its
 * fallback pictures and no demos.
 */
export const SHOT_INDEX = join('static', 'template-shots', INDEX_FILE);
export const DEMO_INDEX = 'template-demos.json';

/**
 * A generated index, read and checked with `check`, or null when the build
 * has none or the one it has can't be read or is not what its module
 * writes. A bad index is left out with a warning, so the gallery builds no
 * address from it and falls back to what the docs hold. The deploy fetches
 * these from storage, where the last run of their own workflow wrote them,
 * so one written for older code must not stop the site's deploy.
 * `warn` hears the warning.
 */
export function readIndex(file, check, warn = console.warn) {
  let text;
  try {
    text = readFileSync(file, 'utf8');
  } catch (err) {
    // No file is no index. A file the build can't read is a problem.
    if (err.code === 'ENOENT') return null;
    warn(
      `${file} can't be read, so the gallery builds without it: ${err.message}`
    );
    return null;
  }
  let problems;
  let value;
  try {
    value = JSON.parse(text);
    problems = check(value);
  } catch (err) {
    problems = [`it is not valid JSON: ${err.message}`];
  }
  if (problems.length) {
    warn(
      `${file} is not the index the gallery reads, so the gallery builds ` +
        `without it:\n${problems.map(p => `  ${p}`).join('\n')}\n` +
        'Write it again with its script, or delete it.'
    );
    return null;
  }
  return value;
}

/** The card screenshot every template keeps in the docs, the fallback. */
const fallbackShot = slug => ({
  src: `/img/templates/${slug}.jpg`,
  width: 1280,
  height: 800,
});

/**
 * A template's pictures, from the screenshot index `shots` (or none):
 * `{ card, full, tall, views, pages }`, each image `{ src, width, height }`.
 *
 * - `card` and `full`: the card's page (cardPage: the manifest's `card`, or
 *   the home page) on a desktop, in the first scheme the template shows, at
 *   a card's size and at its own. Without a capture, both are the card
 *   screenshot the docs keep.
 * - `tall`: the whole card's page at a card's width, for the card's hover
 *   scroll, or null.
 * - `views`: the card's page in each viewport and scheme captured, `{
 *   viewport, scheme, image }`, for the template page's preview to switch
 *   between; empty without captures.
 * - `page`: the card's page itself, `{ path, title }` from the manifest, for
 *   the preview's description and its live demo's first page.
 * - `pages`: each page with a capture, `{ path, card }`, in the manifest's
 *   order.
 * - `social`: the picture a link to the page unfurls with: the docs' JPEG,
 *   since not every site that unfurls a link shows a WebP.
 */
export function previewOf(record, shots = null) {
  const fallback = fallbackShot(record.slug);
  // The index's own entries only: a slug such as `constructor` names one
  // every object inherits.
  const entry =
    shots?.templates && Object.hasOwn(shots.templates, record.slug)
      ? shots.templates[record.slug]
      : undefined;
  const page = record.pages.find(item => item.path === cardPage(record));
  const none = {
    page,
    card: fallback,
    full: fallback,
    tall: null,
    views: [],
    pages: [],
    social: fallback,
  };
  if (!entry) return none;
  const image = shot => ({
    src: shotUrl(shots, shot),
    width: shot.width,
    height: shot.height,
  });
  const [scheme] = schemesOf(record);
  const home = entry.pages[page.path] ?? {};
  const desktop = home.desktop?.[scheme];
  const views = [];
  for (const viewport of ['desktop', 'phone']) {
    for (const each of schemesOf(record)) {
      const shot = home[viewport]?.[each];
      if (shot) views.push({ viewport, scheme: each, image: image(shot.full) });
    }
  }
  return {
    page,
    social: fallback,
    card: desktop ? image(desktop.card) : fallback,
    full: desktop ? image(desktop.full) : fallback,
    tall: home.tall?.[scheme] ? image(home.tall[scheme].card) : null,
    views,
    pages: record.pages
      .filter(page => entry.pages[page.path]?.desktop?.[scheme])
      .map(page => ({
        path: page.path,
        card: image(entry.pages[page.path].desktop[scheme].card),
      })),
  };
}

/**
 * The Blocks page's data: each block and each scene, `{ id, slug, title,
 * description, preview, templates }`, in the order of their names, `slug`
 * being its partSlug, which names its entry's anchor on the page. `preview`
 * is the capture of the part's own project (its partSlug's entry in the
 * screenshot index `shots`) on a desktop, `{ light, dark }` images, or null
 * before one is taken: the scene alone (CARD_PAGE) where its preview has
 * that page, and otherwise the preview's page; `templates` are the rows (title and path) of the
 * templates that hold the part, by title.
 */
export function partsOf(parts, records, shots = null) {
  const image = shot =>
    shot
      ? { src: shotUrl(shots, shot), width: shot.width, height: shot.height }
      : null;
  const part = item => {
    const slug = partSlug(item.id);
    const entry =
      shots?.templates && Object.hasOwn(shots.templates, slug)
        ? shots.templates[slug]
        : undefined;
    const desktop = (entry?.pages[CARD_PAGE] ?? entry?.pages['/'])?.desktop;
    return {
      id: item.id,
      slug,
      title: item.title,
      description: item.description,
      preview: desktop
        ? { light: image(desktop.light?.card), dark: image(desktop.dark?.card) }
        : null,
      templates: records
        .filter(record => record.parts.includes(item.id))
        .map(record => ({
          title: record.title,
          path: templatePath(record.slug),
        }))
        .sort((a, b) => a.title.localeCompare(b.title, 'en')),
    };
  };
  const sorted = [...parts].sort((a, b) => a.name.localeCompare(b.name, 'en'));
  return {
    blocks: sorted.filter(item => item.kind === 'block').map(part),
    scenes: sorted.filter(item => item.kind === 'scene').map(part),
  };
}

/**
 * A template's live demo, from the demo index `demos` (or none): its
 * address, or null for a template with no demo.
 */
export const demoOf = (slug, demos = null) => hostedDemoUrl(demos, slug);

/**
 * What a template uses, read from its imports by the coverage scan in
 * scripts/lib/template-imports.mjs: `{ components, uses, custom }`, each
 * component `{ name, page }` with the path of its API page under /docs/api/,
 * `uses` the template's values of the Uses facet, and `custom` its custom
 * pieces as its page lists them (customPiecesOf). `context` holds what the
 * scan can share across templates (`tracked`, `taxonomy`, `index`,
 * `shared`).
 */
export async function usageOf(root, slug, context) {
  const { components, uses, custom } = await templateUsage(root, slug, context);
  return {
    components: components.map(component => ({
      name: component.name,
      page: docsRoute(component.slug),
    })),
    uses,
    custom: customPiecesOf(custom, slug, context.shared.parts),
  };
}

/**
 * A template's custom pieces as its page lists them, apart from its bestax
 * components: from `custom` (customOf in scripts/lib/template-imports.mjs),
 * each category that has any, in CUSTOM_CATEGORIES' order, as `{ key,
 * label, items }`. An item is `{ name, detail, to, href }`, with only what
 * it has: a block or scene by its title, `to` its entry on the Blocks page
 * where it has one (`parts` is the reader's, by id); a composite or a
 * stylesheet by its path, `href` the file in the repo, a stylesheet's
 * `detail` its count of rules; a control by its element, its `detail` how
 * many and in which files.
 */
export function customPiecesOf(custom, slug, parts) {
  const file = path => `${sourceUrl(slug).replace('/tree/', '/blob/')}/${path}`;
  const part = kind => name => {
    const found = parts.get(partId(kind, name));
    return {
      name: found?.title ?? name,
      ...(found &&
        hasPreview(found) && { to: `${BLOCKS}#${partSlug(found.id)}` }),
    };
  };
  const items = {
    blocks: custom.blocks.map(part('block')),
    scenes: custom.scenes.map(part('scene')),
    composites: custom.composites.map(path => ({
      name: path,
      href: file(path),
    })),
    styles: custom.styles.map(({ path, rules }) => ({
      name: path,
      detail: `${rules} ${rules === 1 ? 'rule' : 'rules'}`,
      href: file(path),
    })),
    controls: custom.controls.map(({ element, count, files }) => ({
      name: controlLabel(element),
      detail: `${count} in ${files.join(', ')}`,
    })),
  };
  return CUSTOM_CATEGORIES.filter(({ key }) => items[key].length).map(
    ({ key, label }) => ({ key, label, items: items[key] })
  );
}

/**
 * Whether every page of a template passes the accessibility scan: true or
 * false from a scan's result, or null where there is none. No tool scans a
 * template's pages yet (#2700 plans one in CI), so a template's page says
 * so, and the Accessibility facet's SCANNED value comes from here alone.
 */
export function a11yScanOf() {
  return null;
}

/**
 * The day the files of each folder a project is written from last changed
 * in git, by folder, as YYYY-MM-DD, read in one pass over the history of
 * templates/: each template's (`templates/<slug>`), each block's and
 * scene's (`templates/_blocks/<name>`), and the base's. A template's
 * manifest counts too, since it names the packages and the parts its
 * project ships, so a change to its tags alone moves the day as well. A
 * shallow clone, or a repository with no commit, has no history to read, so
 * it gives nothing and each template falls back to the day it was added.
 */
export function lastUpdated(root) {
  const git = (...args) =>
    execFileSync('git', ['-C', root, ...args], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      maxBuffer: 256 * 1024 * 1024,
    });
  const dates = new Map();
  if (git('rev-parse', '--is-shallow-repository').trim() === 'true') {
    return dates;
  }
  // A repository with no commit yet has no history either.
  try {
    git('rev-parse', '--verify', '--quiet', 'HEAD');
  } catch {
    return dates;
  }
  // No rename detection, which reads file contents: a blobless clone
  // (`--filter=blob:none`) then reads commits and trees alone, fetching
  // nothing. Paths come as they are, not quoted for a character outside
  // ASCII.
  const log = git(
    '-c',
    'core.quotePath=false',
    'log',
    '--format=%x00%cs',
    '--name-only',
    '--no-renames',
    '--',
    TEMPLATES_DIR
  );
  for (const entry of log.split('\0').slice(1)) {
    const [date, ...files] = entry.split('\n').filter(Boolean);
    for (const file of files) {
      const part = partOfPath(file);
      const match = /^([^/]+\/[^/]+)\/(.+)$/.exec(file);
      if (!match) continue;
      const dir = part ? partDir(part) : match[1];
      if (!dates.has(dir)) dates.set(dir, date);
    }
  }
  return dates;
}

/** The words the search reads beyond a row's text: tags and components. */
function wordsOf(record, usage) {
  return [...record.tags, ...(usage?.components ?? []).map(c => c.name)].join(
    ' '
  );
}

/**
 * A template's facets as the pages read them: the Uses facet from the scan
 * of its imports, and SCANNED among its Accessibility values only when the
 * accessibility scan passed.
 */
function facetsOf(record, usage, scan) {
  const facets = { ...record.facets };
  if (usage) facets.uses = usage.uses;
  if (scan === true) {
    facets.accessibility = [SCANNED, ...(facets.accessibility ?? [])];
  }
  return Object.fromEntries(
    Object.entries(facets).filter(([, values]) => values.length > 0)
  );
}

/**
 * A template's row in the compact index: what its card shows and the search
 * reads. Empty fields are left out, so a row stays a few hundred bytes.
 */
export function rowOf(
  record,
  { usage = null, updated, scan = null, preview = previewOf(record) } = {}
) {
  const words = wordsOf(record, usage);
  return {
    slug: record.slug,
    title: record.title,
    description: record.description,
    kind: record.kind,
    ...(record.industries.length > 0 && { industries: record.industries }),
    facets: facetsOf(record, usage, scan),
    ...(record.featured && { featured: true }),
    added: record.added,
    // Never before the day it was added, which the manifest gives by hand
    // and its files can predate.
    updated: updated && updated > record.added ? updated : record.added,
    image: preview.card,
    ...(preview.tall && { tall: preview.tall }),
    ...(words && { words }),
  };
}

/** A kind or industry value and its parent, `store/storefront` and `store`. */
const familyOf = value => [value, value.split('/')[0]];

/**
 * How near another template is to one: the same kind counts most, then a
 * shared industry, each a little more for the subkind or subindustry too.
 */
function nearness(record, other) {
  const kinds = familyOf(record.kind);
  const otherKinds = familyOf(other.kind);
  let score = 0;
  if (kinds[0] === otherKinds[0]) score += 4;
  else if (kinds[1] === otherKinds[1]) score += 3;
  const industries = new Set(record.industries.flatMap(familyOf));
  for (const value of other.industries) {
    if (industries.has(value)) score += 2;
    else if (industries.has(value.split('/')[0])) score += 1;
  }
  return score;
}

/**
 * The templates related to one, nearest first (same kind, then same
 * industry), then featured first and by title. One with nothing in common
 * is no relation, so a template can have none.
 */
export function relatedTo(record, records, size = RELATED_SIZE) {
  return featuredFirst(records)
    .filter(other => other.slug !== record.slug)
    .map(other => ({ other, score: nearness(record, other) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, size)
    .map(({ other }) => other);
}

/** A value of an axis, with its parent when it is a child. */
function axisValue(groups, value) {
  const [parentId, childId] = value.split('/');
  const parent = groups.find(group => group.id === parentId);
  const child = childId
    ? parent?.children.find(item => item.id === childId)
    : undefined;
  return { parent, child, own: child ?? parent };
}

/**
 * A landing page for each value of each axis a template carries, parent and
 * child alike: `{ path, props }`, the props holding the value's label,
 * description and intro, where it sits on its axis, the values below it (or
 * beside it, for a child) that have pages, and the rows of its templates.
 */
export function landingPages(taxonomy, rows) {
  const pages = [];
  for (const axis of AXES) {
    const groups = taxonomy[axis.from];
    const valuesOf = row =>
      axis.id === 'kind' ? [row.kind] : (row.industries ?? []);
    const carried = new Set(
      rows.flatMap(row => valuesOf(row).flatMap(familyOf))
    );
    const rowsOf = value =>
      rows.filter(row =>
        valuesOf(row).some(own => own === value || own.startsWith(`${value}/`))
      );
    const childLinks = parent =>
      parent.children
        .map(child => `${parent.id}/${child.id}`)
        .filter(value => carried.has(value))
        .map(value => ({
          value,
          label: axisValue(groups, value).own.label,
          count: rowsOf(value).length,
        }));
    for (const group of groups) {
      for (const value of [
        group.id,
        ...group.children.map(child => `${group.id}/${child.id}`),
      ]) {
        if (!carried.has(value)) continue;
        const { parent, child, own } = axisValue(groups, value);
        pages.push({
          path: axisPath(axis.id, value),
          props: {
            axis: axis.id,
            value,
            label: own.label,
            description: own.description,
            intro: own.intro,
            parent: child ? { value: parent.id, label: parent.label } : null,
            children: childLinks(parent),
            rows: rowsOf(value),
          },
        });
      }
    }
  }
  return pages;
}

/**
 * A page for each collection: `{ path, props }`, the props holding its
 * title, description and intro and the rows of its templates.
 */
export function collectionPages(collections, rows) {
  return collections.map(collection => ({
    path: collectionPath(collection.id),
    props: {
      id: collection.id,
      title: collection.title,
      description: collection.description,
      intro: collection.intro,
      rows: rows.filter(row => collection.templates.includes(row.slug)),
    },
  }));
}

/**
 * A template's own page's props: the manifest's fields, less what only the
 * tools read, with its pictures, its live demo and each page's address in
 * it, its links, what it uses and its related templates' rows.
 */
export function templateProps(
  record,
  { usage, row, related, scan = null, preview = previewOf(record), demo = null }
) {
  const {
    slug,
    title,
    description,
    kind,
    industries,
    tags,
    pages,
    origin,
    license,
    accessibility,
    featured,
    added,
  } = record;
  // The upstream's live site is there to check a port against, and nothing
  // links it, so it stays out of the page.
  const credit = { ...origin };
  delete credit.demo;
  return {
    template: {
      slug,
      title,
      description,
      kind,
      industries,
      facets: row.facets,
      tags,
      origin: credit,
      license,
      accessibility,
      featured,
      added,
      updated: row.updated,
      preview,
      demo,
      // Each page's address in the live demo, where there is one.
      pages: pages.map(page => ({
        ...page,
        ...(demo && { url: pageUrl(demo, page.path) }),
      })),
      stackblitz: stackblitzUrl(slug),
      source: sourceUrl(slug),
      components: usage?.components,
      custom: usage?.custom,
      scan,
    },
    related,
  };
}

/** Why the gallery cannot be built from these templates, if it cannot. */
export function galleryProblems(taxonomy, records) {
  const problems = [];
  for (const record of records) {
    if (record.accessibility.includes(SCANNED)) {
      problems.push(
        `${record.dir}/template.json: \`accessibility\` lists "${SCANNED}", ` +
          "which only the scan of the template's pages gives; drop it"
      );
    }
    if (RESERVED_SLUGS.includes(record.slug)) {
      problems.push(
        `${record.dir}: ${GALLERY}/${record.slug} is where the gallery's ` +
          `${record.slug} pages live, so rename the folder`
      );
    }
  }
  const taken = [...AXES.map(axis => axis.id), ...QUERY_KEYS];
  for (const facet of taxonomy.facets) {
    if (taken.includes(facet.id)) {
      problems.push(
        `templates/taxonomy.json: facet "${facet.id}" would share its ` +
          'query string key with the gallery, which keeps ' +
          `${taken.join(', ')}; give it another id`
      );
    }
  }
  return problems;
}

/**
 * The gallery's pages from the templates' records and the collections:
 * `{ labels, routes }`, each route `{ path, component, props }`. `usage`,
 * `scans` and `updated` map a slug to what usageOf and a11yScanOf give and a
 * folder to what lastUpdated gives, a template's date being the latest of
 * the folders its project is written from (projectDirs); `shots` and `demos` are the generated
 * indexes, or null; `today` is the day of the build, which the home page's
 * New rail counts from.
 */
export function buildGallery({
  taxonomy,
  templates,
  collections = [],
  parts = [],
  usage,
  updated,
  scans = new Map(),
  shots = null,
  demos = null,
  today,
}) {
  const records = featuredFirst(templates);
  const previews = new Map(
    records.map(record => [record.slug, previewOf(record, shots)])
  );
  const rows = records.map(record =>
    rowOf(record, {
      usage: usage.get(record.slug) ?? null,
      updated: projectDirs(record)
        .map(dir => updated.get(dir))
        .filter(Boolean)
        .sort()
        .at(-1),
      scan: scans.get(record.slug) ?? null,
      preview: previews.get(record.slug),
    })
  );
  const rowBySlug = new Map(rows.map(row => [row.slug, row]));
  const routes = [
    {
      path: GALLERY,
      component: COMPONENTS.home,
      props: {
        rows,
        today,
        blocks: parts.length > 0,
        collections: collections.map(collection => ({
          id: collection.id,
          title: collection.title,
          description: collection.description,
          count: collection.templates.length,
        })),
      },
    },
    ...landingPages(taxonomy, rows).map(page => ({
      ...page,
      component: COMPONENTS.landing,
    })),
    ...collectionPages(collections, rows).map(page => ({
      ...page,
      component: COMPONENTS.collection,
    })),
    // The Blocks page, once there is a part to show.
    ...(parts.length
      ? [
          {
            path: BLOCKS,
            component: COMPONENTS.blocks,
            props: partsOf(parts, records, shots),
          },
        ]
      : []),
    ...records.map(record => ({
      path: templatePath(record.slug),
      component: COMPONENTS.template,
      props: templateProps(record, {
        usage: usage.get(record.slug) ?? null,
        scan: scans.get(record.slug) ?? null,
        preview: previews.get(record.slug),
        demo: demoOf(record.slug, demos),
        row: rowBySlug.get(record.slug),
        related: relatedTo(record, records).map(other =>
          rowBySlug.get(other.slug)
        ),
      }),
    })),
  ];
  return { labels: labelsOf(taxonomy), routes };
}

/**
 * The gallery for the repo at `root`, read through the reader, with the
 * generated indexes the docs folder `docs` holds, or a thrown error naming
 * every problem and its fix. Beside buildGallery's pages it gives `source`,
 * what they were read from, for the templates' texts (template-text.mjs).
 */
export async function loadGallery(
  root,
  {
    today = new Date().toISOString().slice(0, 10),
    docs = join(root, 'docs'),
  } = {}
) {
  const tracked = trackedTemplates(root);
  const { taxonomy, templates, collections, problems, shared } = readTemplates(
    root,
    { tracked }
  );
  // The gallery's own rules, beside the reader's, so one build names both;
  // each problem names its fix.
  if (taxonomy) problems.push(...galleryProblems(taxonomy, templates));
  if (problems.length) {
    throw new Error(
      `The templates under ${root}/${TEMPLATES_DIR} failed their checks:\n` +
        `${problems.map(p => `  ${p}`).join('\n')}`
    );
  }
  const usage = new Map();
  const scans = new Map();
  const context = { tracked, taxonomy, index: readComponentIndex(), shared };
  for (const record of templates) {
    usage.set(record.slug, await usageOf(root, record.slug, context));
    scans.set(record.slug, a11yScanOf(root, record.slug));
  }
  const gallery = buildGallery({
    taxonomy,
    templates,
    collections,
    // A part the Blocks page can show: one with a project of its own.
    parts: [...shared.parts.values()].filter(hasPreview),
    usage,
    updated: lastUpdated(root),
    scans,
    shots: readIndex(join(docs, SHOT_INDEX), checkShotIndex),
    demos: readIndex(join(docs, DEMO_INDEX), checkDemoIndex),
    today,
  });
  return {
    ...gallery,
    source: { templates, parts: shared.parts, tracked, usage },
  };
}
