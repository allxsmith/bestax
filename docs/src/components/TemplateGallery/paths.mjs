/**
 * Where each page of the template gallery lives. The plugin that adds the
 * pages (plugins/templates.js) and the pages that link to each other both
 * build their paths here, so a link always names a page the build made.
 *
 * Plain functions with no imports, so the plugin and the tests read this
 * file as it is.
 */

/** The gallery's home, and the root of every page under it. */
export const GALLERY = '/templates';

/**
 * The words under GALLERY that name a kind of page rather than a template,
 * so no template may take one as its slug.
 */
export const RESERVED_SLUGS = ['kind', 'industry', 'collections', 'blocks'];

/** A kind's landing page, for `store` or `store/storefront`. */
export const kindPath = value => `${GALLERY}/kind/${value}`;

/** An industry's landing page, for `retail` or `retail/grocery`. */
export const industryPath = value => `${GALLERY}/industry/${value}`;

/** A template's own page. */
export const templatePath = slug => `${GALLERY}/${slug}`;

/** The page of the blocks and scenes templates are built from. */
export const BLOCKS = `${GALLERY}/blocks`;

/**
 * The text of a page, for agents: its address with `.md` on the end, as each
 * docs page has. The gallery writes one for each template and for the Blocks
 * page (plugins/template-text.mjs).
 */
export const textPath = path => `${path}.md`;

/** The text of one block, which has no page of its own. */
export const blockTextPath = name => textPath(`${BLOCKS}/${name}`);

/** A collection's page. */
export const collectionPath = id => `${GALLERY}/collections/${id}`;

/** The landing page of a value on an axis, `kind` or `industry`. */
export const axisPath = (axis, value) =>
  axis === 'kind' ? kindPath(value) : industryPath(value);
