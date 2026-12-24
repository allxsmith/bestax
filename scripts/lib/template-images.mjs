/**
 * Every image a ported template ships was made for the port, and the
 * template's `image-provenance.json` records how: an entry per image file,
 * favicons included, with that file's SHA-256. templates/CLAUDE.md ("Every
 * image is made for the port") gives the record's format and why it exists,
 * and the field lists below are the ones it names.
 *
 * The hash ties an entry to the file it describes, so an image swapped after
 * its record was written fails until someone writes the record anew. The
 * other files are read for the images a file cannot show, by one rule each:
 * code names no outside URL but on ALLOWED_HOSTS, and none that looks like an
 * image (codeUrls), so no reading of where an image loads from is needed;
 * prose shows no outside image, and links freely (proseImages); and an SVG
 * draws nothing from outside itself (svgReferences), since a drawing that
 * wraps a photo would otherwise pass on its hash alone. A `data:image/` URI
 * fails in all three. The record is left out, since its `replaces` may name
 * the hot-link an image replaced, and so is the template's manifest, which
 * no visitor's copy holds (projectFiles in scripts/lib/templates.mjs) and
 * whose links credit the upstream.
 *
 * The base (#2721), which ships into every template, keeps no image but in
 * its preview shell, and its files are read as a template's are.
 *
 * A block's and a scene's folder (#2721) are held to the same rules, with a
 * record of their own whose `block` or `scene` names them in place of
 * `template`. A part ships code alone, so it keeps an image only where
 * nothing ships from (PART_IMAGE_DIRS), such as the drawing a scene's test
 * holds it to.
 *
 * An original is drawn as SVG. The one original raster is an export: a PNG a
 * page or a device needs as pixels (a link preview, an icon), rendered from
 * an SVG source in the template's design/ folder, whose entry names that
 * source in `exportOf` with the source's hash and the scale it was rendered
 * at. A source changed since its export fails until the PNG is exported
 * again, by docs/scripts/template-art/export.mjs, which writes the entry too.
 *
 * A template is what git tracks under its folder, as scripts/lib/templates.mjs
 * defines it, so `root` must be a git checkout.
 */
import { createHash } from 'node:crypto';
import { lstatSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { extname, join } from 'node:path';
import {
  BASE_DIR,
  BASE_SHELL,
  BLOCK_MANIFEST,
  MANIFEST,
  PART_KINDS,
  PROVENANCE,
  TEMPLATES_DIR,
  parsePartId,
  sharedPaths,
  templatePaths,
  trackedTemplates,
} from './templates.mjs';

/** The record's name, at the top of a template's, a block's or a scene's folder. */
export const RECORD = PROVENANCE;

/**
 * What a file is an image by: the formats a browser draws, with the other
 * names a JPEG goes by, the formats a phone or an editor saves a photo in
 * (HEIC, TIFF, JPEG XL), and a CSS cursor. Fonts and video are not images
 * here.
 */
export const IMAGE_EXTENSIONS = [
  'apng',
  'avif',
  'bmp',
  'cur',
  'gif',
  'heic',
  'heif',
  'ico',
  'jfif',
  'jp2',
  'jpe',
  'jpeg',
  'jpg',
  'jxl',
  'pjp',
  'pjpeg',
  'png',
  'svg',
  'svgz',
  'tif',
  'tiff',
  'webp',
];

/**
 * The images whose own markup is read, for what svgReferences says an SVG
 * must not draw from; an `.svgz` is that markup gzipped.
 */
export const SVG_EXTENSIONS = ['svg', 'svgz'];

/**
 * The code a template ships: its scripts, stylesheets, pages and data. Any
 * outside URL in one fails unless ALLOWED_HOSTS lists its host
 * (codeUrls).
 */
export const CODE_EXTENSIONS = [
  'cjs',
  'css',
  'cts',
  'htm',
  'html',
  'js',
  'json',
  'jsx',
  'less',
  'mjs',
  'mts',
  'sass',
  'scss',
  'ts',
  'tsx',
  'webmanifest',
  'xml',
];

/**
 * The prose a template ships: Markdown, plain text, and the files with no
 * extension, such as LICENSE. Its links credit the upstreams, so only an
 * image in it fails (proseImages).
 */
export const PROSE_EXTENSIONS = ['', 'markdown', 'md', 'txt'];

/**
 * The hosts a template's code may name, each for something that is not an
 * image, with the reason. Everything else outside the template fails, so a
 * new use goes here, with its reason, after checking that it loads no image.
 * A listed host still fails for a URL that looks like an image (isImageUrl),
 * so `bulma.io` lets a page link Bulma but not show `bulma.io/assets`. An
 * entry with a path holds only that path and what is under it, and a host
 * matches its subdomains.
 */
export const ALLOWED_HOSTS = [
  // Web fonts: the stylesheet index.html loads, and the files it names.
  'fonts.googleapis.com',
  'fonts.gstatic.com',
  // The map a contact section embeds in an <iframe>.
  'google.com/maps',
  // Identifiers that are never fetched: SVG's namespace in JSX, and the
  // vocabulary structured data names.
  'schema.org',
  'w3.org',
  // The scaffold's link to Vite's documentation, in vite.config.ts.
  'vite.dev',
  // An identifier that is never fetched: the auth kit's mock API accepts a
  // passkey made in a frame on this site, whose editor shows StackBlitz's
  // preview in one (allowedTopOrigins in the kit's mocks/rp.ts).
  'stackblitz.com',
  // Never fetched by a template: where the page viewer's test checks its
  // "Built with bestax" links go, and the live demo's address it answers for
  // itself (the viewer's test/browser.mjs).
  'bestax.io/templates',
  'templates.bestax.io',
  // The top-level domain set aside for examples (RFC 2606): the stand-in
  // sites a part's browser tests serve to the browser themselves, which
  // never reach the network (the auth kit's test/browser.mjs).
  'example',
  // Links that credit Bulma and the upstream authors.
  'aldi.github.io',
  'aldi.st',
  'bulma.io',
  'github.com',
  // Social profile links, placeholders for the reader's own.
  'facebook.com',
  'foursquare.com',
  'instagram.com',
  'linkedin.com',
  'twitter.com',
  'x.com',
  'youtube.com',
];

/**
 * Hosts that serve images whatever the URL's path ends in. An entry with a
 * path holds only that path and what is under it. A host matches its
 * subdomains too. check-conformance's `image-hosts` rule holds the stories,
 * the docs pages and the skills to this list as well (imageHostUrls).
 */
export const IMAGE_HOSTS = [
  'bulma.io/assets',
  'bulma.io/images',
  'cdn.pixabay.com',
  'dummyimage.com',
  'i.imgur.com',
  'images.pexels.com',
  'images.unsplash.com',
  'img.icons8.com',
  'loremflickr.com',
  'picsum.photos',
  'placehold.co',
  'placehold.it',
  'placeholder.com',
  'plus.unsplash.com',
  'source.unsplash.com',
];

/** Every entry's fields. */
const COMMON_FIELDS = ['path', 'sha256', 'origin', 'depicts', 'license'];

/** The fields each origin adds, all of them required. */
export const ORIGIN_FIELDS = {
  original: ['made', 'madeBy', 'method'],
  'third-party': ['source', 'author', 'licenseName', 'licenseUrl', 'retrieved'],
};

/** Fields an entry may leave out, said in words. */
const OPTIONAL_FIELDS = ['replaces'];

/**
 * Where a template keeps the SVG sources its raster images are exported
 * from: a link preview, an icon, anything a page or a device needs as
 * pixels. Each export's entry names its source in `exportOf`.
 */
export const DESIGN_DIR = 'design/';

/** What an export's `exportOf` holds: its source, that source's hash, its scale. */
const EXPORT_FIELDS = ['path', 'sha256', 'scale'];

/** The largest scale an export takes, a phone's 3x and one more. */
export const MAX_SCALE = 4;

/** Whether `path` can be an export's source: an SVG in design/. */
const isSourcePath = path =>
  nonEmpty(path) && path.startsWith(DESIGN_DIR) && extensionOf(path) === 'svg';

/** Whether `value` is a scale an export takes. */
const isScale = value =>
  Number.isInteger(value) && value >= 1 && value <= MAX_SCALE;

/**
 * What an export's entry takes from its source's, since the export shows
 * what the source draws, made by its maker, under its license.
 */
export const SOURCE_FIELDS = ['madeBy', 'depicts', 'license'];

/** The command that writes a template's exports and their entries. */
export const EXPORT_COMMAND =
  'pnpm --filter @allxsmith/bestax-docs export:template-art';

const DATE_FIELDS = ['made', 'retrieved'];
const URL_FIELDS = ['source', 'licenseUrl'];
const HEX = /^[0-9a-f]{64}$/;

const GUIDE = 'templates/CLAUDE.md, "Every image is made for the port"';

const nonEmpty = value => typeof value === 'string' && value.trim() !== '';
const isObject = value =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const extensionOf = path => extname(path).slice(1).toLowerCase();

/** Whether `path` names an image file. */
export const isImagePath = path => IMAGE_EXTENSIONS.includes(extensionOf(path));

/** A real calendar date written YYYY-MM-DD. */
export function isIsoDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

/** The lowercase hex SHA-256 of `bytes`. */
export const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');

/** The URL `url` parses to, or null; protocol-relative is taken as https. */
function parseUrl(url) {
  try {
    return new URL(url.startsWith('//') ? `https:${url}` : url);
  } catch {
    return null;
  }
}

/**
 * Whether `parsed` is on one of `hosts`, written as IMAGE_HOSTS and
 * ALLOWED_HOSTS are: a host, which matches its subdomains, with an optional
 * path that matches itself and what is under it.
 */
function onHosts(parsed, hosts) {
  const host = parsed.hostname.toLowerCase();
  return hosts.some(entry => {
    const [name, ...rest] = entry.split('/');
    if (host !== name && !host.endsWith(`.${name}`)) return false;
    const prefix = rest.length ? `/${rest.join('/')}` : '';
    return (
      !prefix ||
      parsed.pathname === prefix ||
      parsed.pathname.startsWith(`${prefix}/`)
    );
  });
}

/** Whether `url`, absolute, loads an image: by its path or by its host. */
export function isImageUrl(url) {
  const parsed = parseUrl(url);
  if (!parsed) return false;
  return isImagePath(parsed.pathname) || onHosts(parsed, IMAGE_HOSTS);
}

/** Whether `url`, absolute, is on one of IMAGE_HOSTS, whatever its path. */
export const isImageHostUrl = url => {
  const parsed = parseUrl(url);
  return parsed !== null && onHosts(parsed, IMAGE_HOSTS);
};

/**
 * Whether `url`, absolute, is on one of `hosts`, each written as
 * ALLOWED_HOSTS's entries are.
 */
export const isUrlOnHosts = (url, hosts) => {
  const parsed = parseUrl(url);
  return parsed !== null && onHosts(parsed, hosts);
};

/** Whether ALLOWED_HOSTS lists the host of `url`, absolute. */
export const isAllowedUrl = url => isUrlOnHosts(url, ALLOWED_HOSTS);

/**
 * Each outside URL in `text`: an http(s) one, and a protocol-relative one
 * (`//host/...`) after a quote, a `(` or an `=`, which leaves a `// comment`
 * alone. A sentence's closing stop is not the URL's.
 */
export function outsideUrls(text) {
  const found = [];
  for (const match of text.matchAll(/(https?:)?\/\/[^\s"'`()<>\\]+/gi)) {
    if (!match[1] && !['"', "'", '(', '='].includes(text[match.index - 1])) {
      continue;
    }
    found.push(match[0].replace(/[.,;:!?]+$/, ''));
  }
  return found;
}

/** Each outside URL in `text` on one of IMAGE_HOSTS (isImageHostUrl). */
export const imageHostUrls = text => outsideUrls(text).filter(isImageHostUrl);

/** Each `data:image/` URI in `text`, named by its type. */
const dataImages = text =>
  [...text.matchAll(/data:image\/[\w.+-]+/gi)].map(match => `${match[0]} URI`);

/**
 * The images `text` loads from elsewhere or embeds: each outside URL that
 * isImageUrl takes, and each `data:image/` URI.
 */
export function externalImages(text) {
  return [...outsideUrls(text).filter(isImageUrl), ...dataImages(text)];
}

/**
 * What a template's code may not name: each outside URL whose host
 * ALLOWED_HOSTS does not list, or that looks like an image wherever it is
 * (`image`), and each `data:image/` URI. The rule is deny by default, so it
 * holds wherever a URL sits, in an attribute, a stylesheet, a comment or
 * data.
 */
export function codeUrls(text) {
  const found = [];
  for (const url of outsideUrls(text)) {
    if (isImageUrl(url)) found.push({ url, image: true });
    else if (!isAllowedUrl(url)) found.push({ url, image: false });
  }
  for (const url of dataImages(text)) found.push({ url, image: true });
  return found;
}

/**
 * The images prose shows from elsewhere: the outside URL of each Markdown
 * image, inline (`![alt](url)`) or by reference (`![alt][label]` with its
 * `[label]: url`), each outside URL in an HTML `<img>`, `<picture>` or
 * `<source>` tag, and each `data:image/` URI. Its links are left alone.
 */
export function proseImages(text) {
  const targets = [];
  for (const match of text.matchAll(/!\[[^\]]*\]\(([^)]*)\)/g)) {
    targets.push(match[1]);
  }
  const definitions = new Map();
  for (const match of text.matchAll(/^ {0,3}\[([^\]]+)\]:[ \t]*(\S+)/gm)) {
    definitions.set(match[1].toLowerCase(), match[2]);
  }
  for (const match of text.matchAll(/!\[([^\]]*)\]\[([^\]]*)\]/g)) {
    const label = (match[2] || match[1]).toLowerCase();
    if (definitions.has(label)) targets.push(definitions.get(label));
  }
  for (const match of text.matchAll(/<(?:img|picture|source)\b[^>]*>/gi)) {
    targets.push(match[0]);
  }
  // Each target is read as if after a `(`, as an inline one is.
  return [
    ...targets.flatMap(target => outsideUrls(`(${target}`)),
    ...dataImages(text),
  ];
}

/** A reference as a message names it: a `data:` URI by its type alone. */
const describeTarget = target => {
  const data = /^data:([^;,]*)/i.exec(target);
  if (data) return `a data:${data[1]} URI`;
  return target.length > 120 ? `${target.slice(0, 117)}...` : target;
};

/** The entities XML predefines, by name. */
const XML_ENTITIES = { amp: '&', apos: "'", gt: '>', lt: '<', quot: '"' };

/**
 * `text` with its XML character and entity references decoded, as the
 * parser reads it: `&#100;ata:` is `data:`, and `&#x23;id` is `#id`. A
 * reference XML does not define is left as written.
 */
export function decodeXml(text) {
  return text.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (reference, name) => {
    if (!name.startsWith('#')) return XML_ENTITIES[name] ?? reference;
    const code = /^#x/i.test(name)
      ? parseInt(name.slice(2), 16)
      : Number(name.slice(1));
    return code <= 0x10ffff ? String.fromCodePoint(code) : reference;
  });
}

/**
 * What an SVG draws from outside itself: the target of each `href` or `src`
 * attribute, under any namespace prefix (XLink's is `xlink:` by custom, but
 * a file may bind it to any other), each `url(...)` and each `@import` that
 * is not a fragment of the same file (`#id`), read after decodeXml as the
 * parser reads it. An SVG drawn for the port holds every shape it shows, so
 * any other target is an image, a font or a stylesheet from elsewhere, or a
 * file embedded as a `data:` URI, and the record can vouch for none of them.
 * Namespace declarations (`xmlns`, `xmlns:xlink`) are attributes of another
 * name, and an empty target loads nothing.
 */
export function svgReferences(text) {
  const found = [];
  for (const re of [
    /\s(?:[\w.-]+:)?(?:href|src)\s*=\s*(["'])(.*?)\1/gis,
    /url\(\s*(["']?)(.*?)\1\s*\)/gis,
    /@import\s+(["'])(.*?)\1/gi,
  ]) {
    for (const match of text.matchAll(re)) {
      const target = decodeXml(match[2]).trim();
      if (target !== '' && !target.startsWith('#')) {
        found.push(describeTarget(target));
      }
    }
  }
  return found;
}

/**
 * Problems with one record entry's own fields: the shape every entry needs,
 * before its path and hash are held to the folder.
 */
export function entryFieldProblems(at, entry) {
  const problems = [];
  const origin = ORIGIN_FIELDS[entry.origin] ? entry.origin : null;
  if (!origin) {
    problems.push(
      `${at}: \`origin\` must be "original" or "third-party" (${GUIDE})`
    );
  }
  const required = [...COMMON_FIELDS, ...(origin ? ORIGIN_FIELDS[origin] : [])];
  const known = [
    ...COMMON_FIELDS,
    ...Object.values(ORIGIN_FIELDS).flat(),
    ...OPTIONAL_FIELDS,
    'exportOf',
  ];
  for (const key of Object.keys(entry)) {
    if (!known.includes(key)) {
      problems.push(
        `${at} has an unknown field \`${key}\`; the fields are ` +
          known.join(', ')
      );
    } else if (
      origin &&
      !required.includes(key) &&
      !OPTIONAL_FIELDS.includes(key) &&
      key !== 'exportOf'
    ) {
      problems.push(
        `${at}: \`${key}\` belongs to the other origin; an image is ` +
          `"${origin}" with ${ORIGIN_FIELDS[origin].join(', ')}`
      );
    }
  }
  for (const key of [...required, ...OPTIONAL_FIELDS]) {
    if (key === 'origin') continue;
    const optional = OPTIONAL_FIELDS.includes(key);
    if (optional && entry[key] === undefined) continue;
    if (!nonEmpty(entry[key])) {
      problems.push(`${at} needs a non-empty \`${key}\` (${GUIDE})`);
    } else if (DATE_FIELDS.includes(key) && !isIsoDate(entry[key])) {
      problems.push(`${at}: \`${key}\` must be a date written YYYY-MM-DD`);
    } else if (
      URL_FIELDS.includes(key) &&
      !/^https:\/\/\S+$/.test(entry[key])
    ) {
      problems.push(`${at}: \`${key}\` must be an https URL`);
    }
  }
  if (nonEmpty(entry.sha256) && !HEX.test(entry.sha256)) {
    problems.push(`${at}: \`sha256\` must be 64 lowercase hex digits`);
  }
  // A drawing made for the port is SVG, its own source; a raster image is a
  // photo or a render of something, so only a third-party entry may name
  // one, or an export, which names the SVG it renders.
  if (entry.exportOf !== undefined) {
    problems.push(...exportFieldProblems(at, entry, origin));
  } else if (
    origin === 'original' &&
    nonEmpty(entry.path) &&
    !SVG_EXTENSIONS.includes(extensionOf(entry.path))
  ) {
    problems.push(
      `${at}: an original image is drawn as SVG, so its file must be an ` +
        `.svg or .svgz; draw it as one, or export it from an SVG source in ` +
        `${DESIGN_DIR} (${GUIDE})`
    );
  }
  return problems;
}

/**
 * Problems with an export's own fields: an original PNG outside design/,
 * whose `exportOf` names an SVG source in design/, that source's hash and a
 * whole scale.
 */
function exportFieldProblems(at, entry, origin) {
  const problems = [];
  if (origin === 'third-party') {
    problems.push(
      `${at}: \`exportOf\` is an original's; a third-party image is its ` +
        "owner's file, not an export of a source drawn here"
    );
  }
  if (
    nonEmpty(entry.path) &&
    (extensionOf(entry.path) !== 'png' || entry.path.startsWith(DESIGN_DIR))
  ) {
    problems.push(
      `${at}: an export is a .png outside ${DESIGN_DIR}, which holds its ` +
        `source (${GUIDE})`
    );
  }
  const source = entry.exportOf;
  if (!isObject(source)) {
    problems.push(
      `${at}: \`exportOf\` must be an object with the source's ` +
        `${EXPORT_FIELDS.join(', ')}`
    );
    return problems;
  }
  for (const key of Object.keys(source)) {
    if (!EXPORT_FIELDS.includes(key)) {
      problems.push(
        `${at}: \`exportOf\` has an unknown field \`${key}\`; its fields ` +
          `are ${EXPORT_FIELDS.join(', ')}`
      );
    }
  }
  if (!isSourcePath(source.path)) {
    problems.push(
      `${at}: \`exportOf.path\` must name the .svg in ${DESIGN_DIR} it is ` +
        'exported from'
    );
  }
  if (!HEX.test(source.sha256 ?? '')) {
    problems.push(
      `${at}: \`exportOf.sha256\` must be the source's hash, 64 lowercase ` +
        `hex digits; ${EXPORT_COMMAND} writes it`
    );
  }
  if (!isScale(source.scale)) {
    problems.push(
      `${at}: \`exportOf.scale\` must be a whole number from 1 to ` +
        `${MAX_SCALE}, the PNG's pixels per pixel of its source`
    );
  }
  return problems;
}

/**
 * The size a PNG says it is, in its header: `{ width, height }`, or null for
 * bytes that are not a PNG.
 */
export function pngSize(bytes) {
  const signature = '89504e470d0a1a0a';
  if (
    bytes.length < 24 ||
    bytes.subarray(0, 8).toString('hex') !== signature ||
    bytes.subarray(12, 16).toString('latin1') !== 'IHDR'
  ) {
    return null;
  }
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

/**
 * The size an SVG's root declares in whole pixels, `width="180"` or
 * `width="180px"`: `{ width, height }`, or null when either is missing, in
 * another unit or not a whole number above zero. An export is sized from it.
 */
export function svgSize(text) {
  // The root is the first <svg> tag outside a comment: read the comments
  // and the tags in order, and take the first tag. A comment left open runs
  // to the end, as a parser reads it.
  const root =
    [...text.matchAll(/<!--[\s\S]*?(?:-->|$)|<svg\b[^>]*>/gi)].find(
      match => !match[0].startsWith('<!--')
    )?.[0] ?? '';
  const read = name => {
    const match = new RegExp(
      `\\s${name}\\s*=\\s*(["'])\\s*(\\d+)(?:px)?\\s*\\1`,
      'i'
    ).exec(root);
    const value = match ? Number(match[2]) : 0;
    return value > 0 ? value : null;
  };
  const width = read('width');
  const height = read('height');
  return width && height ? { width, height } : null;
}

/**
 * The folder a record belongs to: a template's, by its slug, or a block's
 * or a scene's, by its part name (`scene:key-shield`). `{ dir, field, name }`:
 * the folder, the record's field that names its owner, and that name.
 */
export function ownerOf(target) {
  const part = parsePartId(target);
  if (!part) {
    return {
      dir: `${TEMPLATES_DIR}/${target}`,
      field: 'template',
      name: target,
    };
  }
  return {
    dir: `${PART_KINDS[part.kind].dir}/${part.name}`,
    field: part.kind,
    name: part.name,
  };
}

/**
 * Problems with a folder's record, read against `images`, a map from each
 * image file's path in the folder to its SHA-256, and `sizes`, a map from
 * each PNG's and SVG's path to the size pngSize or svgSize reads in it.
 * `target` is a template's slug or a part's name (ownerOf), and `record` the
 * parsed JSON, or undefined for a folder without one.
 */
export function recordProblems(target, record, images, sizes = new Map()) {
  const { dir, field, name } = ownerOf(target);
  const at = `${dir}/${RECORD}`;
  if (record === undefined) {
    if (images.size === 0) return [];
    return [
      `${dir} holds ${[...images.keys()].join(', ')} with no ` +
        `${RECORD} to say where they came from; write one, an entry per ` +
        `image (${GUIDE})`,
    ];
  }
  if (!isObject(record) || !Array.isArray(record.images)) {
    return [`${at} must be an object with an \`images\` array (${GUIDE})`];
  }
  const problems = [];
  if (record[field] !== name) {
    problems.push(`${at}: \`${field}\` must be "${name}", its folder's name`);
  }
  const recorded = new Set();
  record.images.forEach((entry, index) => {
    if (!isObject(entry)) {
      problems.push(`${at}: images[${index}] must be an object`);
      return;
    }
    const path = entry.path;
    const where = nonEmpty(path)
      ? `${at}, "${path}"`
      : `${at}, images[${index}]`;
    problems.push(...entryFieldProblems(where, entry));
    if (!nonEmpty(path)) return;
    if (recorded.has(path)) {
      problems.push(`${where} is recorded twice; keep one entry per image`);
      return;
    }
    recorded.add(path);
    if (!images.has(path)) {
      problems.push(
        `${where} names no image git tracks in ${dir}; give the path from ` +
          'the folder, as `public/...`, or drop an entry whose image is gone'
      );
      return;
    }
    if (HEX.test(entry.sha256 ?? '') && entry.sha256 !== images.get(path)) {
      problems.push(
        `${where}: the file's sha256 is ${images.get(path)}, not the ` +
          'recorded one, so it changed after its record was written. If it ' +
          'is still the image the entry describes, record that hash; if not, ' +
          'write the entry anew'
      );
    }
  });
  for (const path of images.keys()) {
    if (!recorded.has(path)) {
      problems.push(
        `${dir}/${path} has no entry in ${at}; draw it for the ` +
          `port and record it, or drop it (${GUIDE})`
      );
    }
  }
  problems.push(
    ...exportProblems(ownerOf(target), record.images, images, sizes)
  );
  return problems;
}

/**
 * Problems with a folder's exports, read against the folder: each source is
 * an image it tracks, not someone else's, and unchanged since its export was
 * written; each PNG is its source's size at its scale; and in a template,
 * every image in design/ is some export's source. `owner` is ownerOf's, and
 * `images` and `sizes` are recordProblems'.
 */
function exportProblems({ dir, field, name }, entries, images, sizes) {
  const problems = [];
  const at = `${dir}/${RECORD}`;
  const again = `export it again with ${EXPORT_COMMAND} ${name}`;
  const byPath = new Map(
    entries.filter(isObject).map(entry => [entry.path, entry])
  );
  const sources = new Set();
  for (const entry of entries) {
    if (!isObject(entry) || !isObject(entry.exportOf)) continue;
    const { path: source, sha256: hash, scale } = entry.exportOf;
    // A source that is no SVG in design/ is its fields' to name.
    if (!isSourcePath(source)) continue;
    sources.add(source);
    // An export git doesn't track is reported as an entry with no image.
    if (!images.has(entry.path)) continue;
    const where = `${at}, "${entry.path}"`;
    if (!images.has(source)) {
      problems.push(
        `${where} is exported from ${source}, which git does not track in ` +
          `${dir}; commit the source beside its export`
      );
      continue;
    }
    const drawnEntry = byPath.get(source);
    if (drawnEntry?.origin === 'third-party') {
      problems.push(
        `${where} is exported from ${source}, a third-party image; an ` +
          'export renders a source drawn here'
      );
    } else if (drawnEntry && entry.origin === 'original') {
      const differ = SOURCE_FIELDS.filter(
        key => entry[key] !== drawnEntry[key]
      );
      if (differ.length) {
        problems.push(
          `${where}: its ${differ.map(key => `\`${key}\``).join(', ')} ` +
            `should be ${source}'s, which an export takes; ` +
            `${EXPORT_COMMAND} ${name} writes ${differ.length > 1 ? 'them' : 'it'} again`
        );
      }
    }
    if (HEX.test(hash ?? '') && hash !== images.get(source)) {
      problems.push(
        `${where} was exported from ${source} when its sha256 was ${hash}, ` +
          `and the source has changed since; ${again}`
      );
    }
    // A PNG at a scale it takes, or its fields name the problem.
    if (extensionOf(entry.path) !== 'png' || !isScale(scale)) continue;
    const png = sizes.get(entry.path);
    const drawn = sizes.get(source);
    // Sizes a caller didn't read leave the size unchecked.
    if (png === undefined || drawn === undefined) continue;
    if (png === null) {
      problems.push(`${where} is not a PNG file; ${again}`);
    } else if (drawn === null) {
      problems.push(
        `${dir}/${source} declares no width and height in whole pixels on ` +
          `its root <svg>, which ${entry.path} is sized from`
      );
    } else if (
      png.width !== drawn.width * scale ||
      png.height !== drawn.height * scale
    ) {
      problems.push(
        `${where} is ${png.width}x${png.height}, not its source's ` +
          `${drawn.width}x${drawn.height} at ${scale}x; ${again}`
      );
    }
  }
  if (field !== 'template') return problems;
  for (const path of images.keys()) {
    if (path.startsWith(DESIGN_DIR) && !sources.has(path)) {
      problems.push(
        `${dir}/${path} is in ${DESIGN_DIR}, which holds the sources of ` +
          'raster exports, but no entry is exported from it; export it, or ' +
          `move a picture a page shows to public/ (${GUIDE})`
      );
    }
  }
  return problems;
}

/** A tracked file's bytes, or null for one that is not a regular file. */
function readRegular(path) {
  try {
    return lstatSync(path).isFile() ? readFileSync(path) : null;
  } catch {
    return null;
  }
}

/**
 * Where a part may keep an image: only in what it never ships, its tests and
 * its preview, since a part ships code alone and its pictures are drawn
 * inline (a scene) or are the template's own.
 */
const PART_IMAGE_DIRS = ['test/', 'preview/'];

/**
 * Problems with the images of one folder: a template's, by its slug, or a
 * block's or a scene's, by its part name (ownerOf). `files` are the paths
 * git tracks in the folder, relative to it.
 */
export function templateImageProblems(root, target, files) {
  const owner = ownerOf(target);
  const dir = join(root, owner.dir);
  const problems = [];
  const images = new Map();
  const sizes = new Map();
  for (const file of files.filter(isImagePath)) {
    if (
      owner.field !== 'template' &&
      !PART_IMAGE_DIRS.some(kept => file.startsWith(kept))
    ) {
      problems.push(
        `${owner.dir}/${file}: a ${owner.field} ships no image file, so ` +
          `keep a reference in ${PART_IMAGE_DIRS.join(' or ')}, draw the ` +
          'picture as a scene, or leave the image to the template'
      );
    }
    const bytes = readRegular(join(dir, file));
    // A tracked file that is missing or a link is the templates test's to
    // report; with no bytes it has no hash, so its entry fails here too.
    if (!bytes) continue;
    images.set(file, sha256(bytes));
    // What an export is held to: its own size, and its source's.
    const extension = extensionOf(file);
    if (extension === 'png') sizes.set(file, pngSize(bytes));
    if (extension === 'svg') sizes.set(file, svgSize(bytes.toString('utf8')));
  }
  // Undefined when the folder has no record.
  let record;
  let parsed = true;
  if (files.includes(RECORD)) {
    try {
      record = JSON.parse(readRegular(join(dir, RECORD)) ?? '');
    } catch {
      problems.push(`${owner.dir}/${RECORD} is not valid JSON`);
      parsed = false;
    }
  }
  if (parsed) problems.push(...recordProblems(target, record, images, sizes));
  problems.push(...filesTextProblems(dir, owner.dir, files));
  return problems;
}

/**
 * What the files of the folder `dir` (named `label` in messages) name
 * outside it, each read as textProblems reads it, but the record and the
 * manifests.
 */
function filesTextProblems(dir, label, files) {
  const problems = [];
  for (const file of files) {
    const kind = readAs(file);
    if ([RECORD, MANIFEST, BLOCK_MANIFEST].includes(file) || !kind) continue;
    const bytes = readRegular(join(dir, file));
    if (!bytes) continue;
    const at = `${label}/${file}`;
    let text;
    try {
      text = (file.endsWith('.svgz') ? gunzipSync(bytes) : bytes).toString(
        'utf8'
      );
    } catch {
      problems.push(
        `${at} is not gzip-compressed, as an .svgz must be, so what it ` +
          'draws cannot be read; save it as a plain .svg'
      );
      continue;
    }
    problems.push(...textProblems(at, kind, text));
  }
  return problems;
}

/**
 * Problems with the base (templates/_base/), which ships into every
 * template: it keeps no image file but under its preview shell (BASE_SHELL),
 * which only a part's own project gets, and its files name nothing outside
 * them that a template's may not.
 */
export function baseImageProblems(root, files) {
  return [
    ...files
      .filter(file => isImagePath(file) && !file.startsWith(BASE_SHELL))
      .map(
        file =>
          `${BASE_DIR}/${file}: the base ships into every template, so it ` +
          'keeps no image file; leave the image to the template that shows it'
      ),
    ...filesTextProblems(join(root, BASE_DIR), BASE_DIR, files),
  ];
}

/** How a file is read: as an SVG's markup, as code, as prose, or not. */
function readAs(file) {
  const extension = extensionOf(file);
  if (SVG_EXTENSIONS.includes(extension)) return 'svg';
  if (CODE_EXTENSIONS.includes(extension)) return 'code';
  return PROSE_EXTENSIONS.includes(extension) ? 'prose' : null;
}

/**
 * Problems with what the file at `at`, read as `kind`, names outside the
 * template: what an SVG draws from elsewhere (svgReferences), the URLs code
 * may not name (codeUrls), and the images prose shows (proseImages). Each
 * URL is reported once.
 */
function textProblems(at, kind, text) {
  const problems = [];
  const loads = image =>
    `${at} loads ${image}, an image the template does not ship; draw one ` +
    `for the port into public/, record it in ${RECORD}, and point at that ` +
    `(${GUIDE})`;
  if (kind === 'svg') {
    const drawn = svgReferences(text);
    for (const target of drawn) {
      problems.push(
        `${at} draws ${target} from outside the file; an SVG drawn for the ` +
          'port holds every shape it shows, so draw that into the file and ' +
          `point at it with a #fragment (${GUIDE})`
      );
    }
    // Read as its parser reads it, so a reference written with character
    // references is found, and matches the one reported above.
    for (const image of new Set(externalImages(decodeXml(text)))) {
      if (!drawn.some(target => target.includes(image))) {
        problems.push(loads(image));
      }
    }
  } else if (kind === 'code') {
    const seen = new Set();
    for (const { url, image } of codeUrls(text)) {
      if (seen.has(url)) continue;
      seen.add(url);
      problems.push(
        image
          ? loads(url)
          : `${at} names ${url}, outside the template on a host ` +
              'ALLOWED_HOSTS in scripts/lib/template-images.mjs does not ' +
              'list. If it loads an image, draw that for the port; if not, ' +
              `add its host there with the reason (${GUIDE})`
      );
    }
  } else {
    for (const image of new Set(proseImages(text))) problems.push(loads(image));
  }
  return problems;
}

/**
 * Every problem with the images of the templates, blocks and scenes in
 * `tracked`, a listing of what git tracks under templates/ in the checkout
 * at `root`.
 */
export function imagesProblems(root, tracked) {
  const { slugs, files } = templatePaths(tracked);
  return [
    ...slugs.flatMap(slug =>
      templateImageProblems(
        root,
        slug,
        files
          .filter(file => file.path.startsWith(`${slug}/`))
          .map(file => file.path.slice(slug.length + 1))
      )
    ),
    ...[...sharedPaths(tracked).parts].flatMap(([id, partFiles]) =>
      templateImageProblems(root, id, partFiles)
    ),
    ...baseImageProblems(root, sharedPaths(tracked).base),
  ];
}

/** Every problem with the template images in the checkout at `root`. */
export function checkTemplateImages(root) {
  return imagesProblems(root, trackedTemplates(root));
}
